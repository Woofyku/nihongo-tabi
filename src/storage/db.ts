const NAME = 'nihongo-tabi';
const STORES = ['packs', 'state'] as const;
export type StoreName = (typeof STORES)[number];

const done = <T>(r: IDBRequest<T>): Promise<T> => new Promise((ok, ko) => {
  r.onsuccess = () => ok(r.result);
  r.onerror = () => ko(r.error ?? new Error('IndexedDB'));
});

export async function openDatabase(): Promise<IDBDatabase> {
  const r = indexedDB.open(NAME, 1);
  r.onupgradeneeded = () => { for (const s of STORES) r.result.createObjectStore(s); };
  const db = await done(r);
  db.onversionchange = () => db.close();
  return db;
}

export const deleteDatabase = async (): Promise<void> => { await done(indexedDB.deleteDatabase(NAME)); };

export const get = (db: IDBDatabase, store: StoreName, key: string): Promise<unknown> =>
  done(db.transaction(store).objectStore(store).get(key));
export const getAll = (db: IDBDatabase, store: StoreName): Promise<unknown[]> =>
  done(db.transaction(store).objectStore(store).getAll());

/** Une seule transaction : tout est écrit, ou rien. */
export function write(db: IDBDatabase, work: (s: (name: StoreName) => IDBObjectStore) => void): Promise<void> {
  return new Promise((ok, ko) => {
    const tx = db.transaction(STORES, 'readwrite');
    tx.oncomplete = () => ok();
    tx.onabort = tx.onerror = () => ko(tx.error ?? new Error('IndexedDB'));
    work((name) => tx.objectStore(name));
  });
}
