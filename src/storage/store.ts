import { FileError, parseFile, serializeBackup, type ImportedFile } from '../domain/files';
import { Library } from '../domain/library';
import { PackSchema, type Pack } from '../domain/pack';
import { SaveSchema, newSave, type Save, type Section } from '../domain/progress';
import { mark } from '../domain/reading';
import { cardNotion, record } from '../domain/answers';
import { dayKey, newCard, pickDue, review, type Rating } from '../domain/srs';
import { get, getAll, openDatabase, write } from './db';

export const NEW_PER_DAY = 10;

/** Seul point d'accès aux données du joueur. Chaque changement est écrit aussitôt sur le téléphone. */
export class AppStore {
  library: Library;
  /** Vrai si la sauvegarde était illisible et a été mise de côté. */
  recovered = false;

  private constructor(private readonly db: IDBDatabase, public save: Save, packs: Pack[], readonly now: () => Date) {
    this.library = new Library(packs);
  }

  /** `refresh` : le lot fourni remplace la copie déjà enregistrée (version d'essai, site livré avec ses leçons). */
  static async open(demo: Pack, now: () => Date = () => new Date(), refresh = false): Promise<AppStore> {
    const db = await openDatabase();
    const [raw, rawPacks] = await Promise.all([get(db, 'state', 'save'), getAll(db, 'packs')]);
    const packs = rawPacks.flatMap((p) => { const r = PackSchema.safeParse(p); return r.success ? [r.data] : []; });
    const parsed = SaveSchema.safeParse(raw);
    if (parsed.success) {
      const known = new AppStore(db, parsed.data, packs, now);
      if (refresh) await known.importPack(demo);
      return known;
    }
    const store = new AppStore(db, newSave(now()), packs.length ? packs : [demo], now);
    store.recovered = raw !== undefined;
    await write(db, (s) => {
      if (raw !== undefined) s('state').put(raw, 'save-abimee');
      s('state').put(store.save, 'save');
      if (!packs.length) s('packs').put(demo, demo.id);
    });
    return store;
  }

  isEmpty(): boolean { return !Object.keys(this.save.cards).length && !Object.keys(this.save.read).length && !Object.keys(this.save.answers).length; }
  today(): string { return dayKey(this.now()); }

  async update(change: (save: Save) => void): Promise<void> {
    change(this.save);
    await write(this.db, (s) => { s('state').put(this.save, 'save'); });
  }

  due(): string[] {
    const used = this.save.newCards.day === this.today() ? this.save.newCards.count : 0;
    return pickDue(this.library.cardIds(), this.save.cards, this.today(), NEW_PER_DAY - used);
  }

  async rate(id: string, rating: Rating): Promise<void> {
    const today = this.today();
    await this.update((save) => {
      const card = save.cards[id];
      if (!card) {
        if (save.newCards.day !== today) save.newCards = { day: today, count: 0 };
        save.newCards.count++;
      }
      save.cards[id] = review(card ?? newCard(today), rating, today);
      record(save, cardNotion(id), rating !== 'again', id, this.now());
    });
  }

  /** Note une réponse d'exercice pour la notion travaillée. `item` : le mot, le verbe ou le kanji en jeu. */
  answer(notion: string, ok: boolean, item?: string): Promise<void> {
    return this.update((save) => { record(save, notion, ok, item, this.now()); });
  }

  /** Coche une partie de leçon comme lue, ou retire la coche. */
  read(key: string, part: Section, done: boolean): Promise<void> {
    return this.update((save) => { mark(save, key, part, done, this.now()); });
  }

  async importPack(pack: Pack): Promise<void> {
    await write(this.db, (s) => { s('packs').put(pack, pack.id); });
    this.library = new Library([...this.library.packs.filter((p) => p.id !== pack.id), pack]);
  }

  async removePack(id: string): Promise<void> {
    await write(this.db, (s) => { s('packs').delete(id); });
    this.library = new Library(this.library.packs.filter((p) => p.id !== id));
  }

  /** Ajoute une leçon, ou remplace tout par une sauvegarde. */
  async importText(text: string): Promise<ImportedFile> {
    const file = parseFile(text);
    await this.importFile(file);
    return file;
  }

  async importFile(file: ImportedFile): Promise<void> {
    if (file.kind === 'pack') return this.importPack(file.pack);
    const { save, packs } = file.backup;
    await write(this.db, (s) => {
      s('packs').clear();
      for (const p of packs) s('packs').put(p, p.id);
      s('state').put(save, 'save');
    });
    this.save = save;
    this.library = new Library(packs);
  }

  async exportBackup(): Promise<string> {
    const now = this.now();
    await this.update((save) => { save.lastExport = now.toISOString(); });
    return serializeBackup(this.save, this.library.packs, now);
  }

  rawGet(key: string): Promise<unknown> { return get(this.db, 'state', key); }
  rawPut(key: string, value: unknown): Promise<void> { return write(this.db, (s) => { s('state').put(value, key); }); }
}

export { FileError };
