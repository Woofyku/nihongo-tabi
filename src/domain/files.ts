import { z } from 'zod';
import { PACK_FORMAT, PackSchema, type Pack } from './pack';
import { SaveSchema, type Save } from './progress';

export const BACKUP_FORMAT = 'nihongo-tabi-save';
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const BACKUP_DAYS = 7;

/** Erreur dont le message peut être montré tel quel au joueur. */
export class FileError extends Error { override name = 'FileError'; }

const BackupSchema = z.strictObject({
  format: z.literal(BACKUP_FORMAT), version: z.literal(1), exportedAt: z.iso.datetime(), save: SaveSchema, packs: z.array(PackSchema).max(200),
});
export type Backup = z.infer<typeof BackupSchema>;
export type ImportedFile = { kind: 'pack'; pack: Pack } | { kind: 'backup'; backup: Backup };

const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype']);

export function parseFile(text: string): ImportedFile {
  if (text.length > MAX_FILE_BYTES) throw new FileError('Ce fichier est trop lourd (5 Mo maximum).');
  let data: unknown;
  try {
    data = JSON.parse(text, (key, value: unknown) => {
      if (FORBIDDEN.has(key)) throw new FileError(`Fichier refusé : clé interdite « ${key} ».`);
      return value;
    });
  } catch (e) {
    if (e instanceof FileError) throw e;
    throw new FileError('Ce fichier est illisible ou incomplet.');
  }
  const format = data && typeof data === 'object' ? (data as { format?: unknown }).format : undefined;
  if (format === PACK_FORMAT) return { kind: 'pack', pack: check(PackSchema, data) };
  if (format === BACKUP_FORMAT) return { kind: 'backup', backup: check(BackupSchema, data) };
  throw new FileError('Ce n’est ni une leçon ni une sauvegarde Hiori.');
}

function check<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data);
  if (r.success) return r.data;
  const first = r.error.issues[0]!;
  throw new FileError(`Fichier refusé : ${first.path.join(' › ') || 'racine'} (${first.message}).`);
}

export function serializeBackup(save: Save, packs: Pack[], now: Date): string {
  return JSON.stringify({ format: BACKUP_FORMAT, version: 1, exportedAt: now.toISOString(), save, packs } satisfies Backup);
}

/** Rien à perdre : aucune carte, lecture, réponse, ni mot noté. */
export const isBlank = (save: Save): boolean => ![save.cards, save.read, save.answers, save.words, save.glossary].some((x) => Object.keys(x).length);

export function needsBackup(save: Save, now: Date): boolean {
  if (isBlank(save)) return false;
  return now.getTime() - Date.parse(save.lastExport ?? save.createdAt) > BACKUP_DAYS * 864e5;
}
