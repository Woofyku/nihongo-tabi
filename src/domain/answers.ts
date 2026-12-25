import type { Save } from './progress';
import { BACK } from './srs';

/** Les réponses gardées par notion : les anciennes erreurs s'effacent quand on réussit. */
export const KEPT = 12, MISSED = 8;

export function record(save: Save, key: string, ok: boolean, item: string | undefined, now: Date): void {
  const old = save.answers[key], rest = (old?.missed ?? []).filter((m) => m !== item);
  save.answers[key] = { log: ((old?.log ?? '') + (ok ? '1' : '0')).slice(-KEPT), missed: (ok || !item ? rest : [item, ...rest]).slice(0, MISSED), at: now.toISOString() };
  // Lire ou reconnaître un kanji, pas l'écrire : c'est la lecture que les furigana donnent.
  if (item && key.startsWith('kanji/') && key !== 'kanji/ecriture') save.forgot = [...save.forgot.filter((k) => k !== item), ...(ok ? [] : [item])];
}

/** La notion que fait travailler une carte de révision. */
export function cardNotion(card: string): string {
  const id = card.replace(BACK, '');
  const [kind, path] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)];
  return kind === 'grammar' ? `regle/${path}` : kind === 'counter' ? `compter/${path}` : kind === 'kanji' ? 'kanji/lecture' : `mots/${path.split('/').slice(0, 2).join('/')}`;
}
