import type { AppStore } from '../storage/store';
import { FileError, MAX_FILE_BYTES, needsBackup, parseFile } from '../domain/files';
import { AFTER, knownCount } from '../domain/known';
import { THEMES, type Theme } from '../domain/progress';
import { dayKey } from '../domain/srs';
import { PREVIEW, button, confirmDialog, h, heading, segments, toast, type Screen } from './dom';
import { wear } from './theme';
import { voiceSettings } from './voice';

const LOOKS: Record<Theme, string> = { base: 'Pastel', indigo: 'Indigo', cafe: 'Café rétro' };

export async function downloadBackup(store: AppStore): Promise<void> {
  const url = URL.createObjectURL(new Blob([await store.exportBackup()], { type: 'application/json' }));
  h('a', { href: url, download: `hiori-${dayKey(store.now())}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function settingsScreen(store: AppStore, changed: () => void): Screen {
  const el = h('main', { class: 'page' });
  const picker = h('input', { type: 'file', accept: '.json,application/json', hidden: true, 'aria-label': 'Fichier à importer', change: () => void load() });

  async function load(): Promise<void> {
    const file = picker.files?.[0];
    picker.value = '';
    if (!file) return;
    try {
      if (file.size > MAX_FILE_BYTES) throw new FileError('Ce fichier est trop lourd (5 Mo maximum).');
      const parsed = parseFile(await file.text());
      if (parsed.kind === 'backup' && !store.isEmpty()
        && !(await confirmDialog('Restaurer cette sauvegarde remplace ta progression et tes leçons actuelles.', 'Remplacer'))) return;
      await store.importFile(parsed);
      changed(); draw();
      toast(parsed.kind === 'pack' ? `Leçons ajoutées : ${parsed.pack.title}` : 'Sauvegarde restaurée.');
    } catch (e) {
      toast(e instanceof FileError ? e.message : 'Import impossible. Rien n’a été modifié.', true);
    }
  }

  /** Tous, sauf ceux des kanji connus, ou aucun. */
  function furigana(): HTMLElement {
    const { settings } = store.save, names = ['Tous', 'Sauf connus', 'Aucun'] as const, { known, all } = knownCount(store.library, store.save);
    return h('section', { class: 'card' }, h('h2', {}, 'Furigana'),
      segments('Furigana', names, names[!settings.furigana ? 2 : settings.fade ? 1 : 0]!, (n) => { void store.update((s) => { s.settings.furigana = n !== 'Aucun'; if (n !== 'Aucun') s.settings.fade = n !== 'Tous'; }).then(changed); }),
      h('p', { class: 'hint' }, `Un kanji est connu ${AFTER} leçons après celle où tu l’as appris${all ? ` : ${known} sur ${all} aujourd’hui` : ''}. Si tu le manques à un exercice, ses furigana reviennent.`),
      h('p', { class: 'hint' }, 'Touche un mot pour revoir sa lecture.'));
  }

  /** La charte change tout de suite, et reste celle d'avant si la nouvelle ne se charge pas. */
  function looks(): HTMLElement {
    const mark = (): void => all.forEach((b, i) => b.setAttribute('aria-pressed', String(THEMES[i] === store.save.settings.theme)));
    const pick = async (theme: Theme): Promise<void> => {
      if (!(await wear(theme))) { toast('Ce thème n’a pas pu se charger. Vérifie ta connexion, puis réessaie.', true); return; }
      await store.update((s) => { s.settings.theme = theme; }); changed(); mark();
    };
    const all = THEMES.map((t) => button('look', () => void pick(t), h('span', { class: `mini ${t}`, 'aria-hidden': 'true' }, ...['', '', '', ''].map(() => h('i'))), LOOKS[t]));
    mark();
    return h('section', { class: 'card' }, h('h2', {}, 'Thème'), h('div', { class: 'looks', role: 'group', 'aria-label': 'Thème' }, ...all));
  }

  function draw(): void {
    const last = store.save.lastExport;
    el.replaceChildren(heading('Réglages'),
      PREVIEW ? h('section', { class: 'card' }, h('h2', {}, 'Version d’essai'), h('p', {}, 'volatile' in document.documentElement.dataset ? 'Ici, le stockage est bloqué : tes révisions seront perdues à la fermeture.' : 'Tes révisions sont gardées dans ce navigateur.'), h('p', { class: 'hint' }, 'L’export et le mode hors ligne arriveront avec le site en ligne.')) : h('section', { class: `card${needsBackup(store.save, store.now()) ? ' warn' : ''}` }, h('h2', {}, 'Sauvegarde'),
        h('p', {}, 'Ta progression et tes leçons restent sur ce téléphone. Exporte un fichier pour ne rien perdre.'),
        h('p', { class: 'hint' }, last ? `Dernier export : ${new Date(last).toLocaleDateString('fr-FR')}` : 'Jamais exportée'),
        button('btn primary', () => void downloadBackup(store).then(() => { changed(); draw(); toast('Sauvegarde exportée dans tes téléchargements.'); }, () => toast('Export impossible.', true)), 'Exporter ma sauvegarde')),
      looks(),
      h('section', { class: 'card' }, h('h2', {}, 'Leçons'),
        h('ul', { class: 'packs' }, ...store.library.packs.map((p) => h('li', {}, h('span', {}, p.title), button('close', () => void remove(p.id, p.title), 'Retirer')))),
        button('btn', () => picker.click(), 'Importer un fichier'), picker),
      furigana(),
      voiceSettings(store.save.settings.slow, (on) => { void store.update((s) => { s.settings.slow = on; }).then(changed); }, (on, pick) => segments('Vitesse de la voix', ['Normale', 'Lente'], on ? 'Lente' : 'Normale', (n) => pick(n === 'Lente'))),
      h('p', { class: 'hint' }, 'Tracés des kanji et des kana : KanjiVG, © Ulrich Apel, licence CC BY-SA 3.0.'));
  }
  async function remove(id: string, title: string): Promise<void> {
    if (!(await confirmDialog(`Retirer « ${title} » ? Ta progression est gardée si tu la réimportes.`, 'Retirer'))) return;
    await store.removePack(id); changed(); draw();
  }
  draw();
  return { el };
}
