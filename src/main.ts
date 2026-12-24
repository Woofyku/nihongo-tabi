import './style.css';
import demo from '../content/demo.tabi.json';
import type { Pack } from './domain/pack';
import { needsBackup } from './domain/files';
import { AppStore } from './storage/store';
import { lessonName } from './domain/library';
import { adjectivesScreen } from './ui/adjectives';
import { bodyScreen } from './ui/body';
import { clockScreen } from './ui/clock';
import { countersScreen } from './ui/counters';
import { PREVIEW, button, forget, h, icon, mixed, toast, type Screen } from './ui/dom';
import { homeScreen } from './ui/home';
import { kanaScreen } from './ui/kana';
import { kanjiScreen } from './ui/kanji';
import { lessonScreen } from './ui/lesson';
import { nuancesScreen } from './ui/scales';
import { grammarScreen, referenceScreen } from './ui/reference';
import { settingsScreen } from './ui/settings';
import { verbsScreen } from './ui/verbs';

const TABS = [['cours', 'Cours'], ['reperes', 'Repères'], ['exercices', 'Réviser']] as const;
type Tab = (typeof TABS)[number][0];
type Make = (store: AppStore, sync: () => void) => Screen;
/** L'onglet Réviser, exercices et cartes, arrive juste après le démarrage. */
let practice: typeof import('./ui/workshop') | undefined;
const loadPractice = (): Promise<void> => import('./ui/workshop').then((m) => { practice = m; });
/** Écran : onglet allumé, titre, contenu. Les écrans d'un onglet autre que sa racine ont un lien de retour. */
const SCREENS: Record<string, [tab: Tab | '', title: string, screen: Make]> = {
  cours: ['cours', 'Cours', homeScreen], reperes: ['reperes', 'Repères', referenceScreen], exercices: ['exercices', 'Réviser', (store) => practice!.workshopScreen(store)],
  cartes: ['exercices', 'Cartes', (store) => practice!.reviewScreen(store)], reglages: ['', 'Réglages', settingsScreen],
  grammaire: ['reperes', 'Grammaire', grammarScreen], verbes: ['reperes', 'Verbes', verbsScreen], adjectifs: ['reperes', 'Adjectifs', adjectivesScreen], kanji: ['reperes', 'Kanji', kanjiScreen],
  kana: ['reperes', 'Kana', () => kanaScreen()], compter: ['reperes', 'Classificateurs', countersScreen], heure: ['reperes', 'L’heure', () => clockScreen()], corps: ['reperes', 'Le corps', bodyScreen], nuances: ['reperes', 'Nuances', nuancesScreen],
};

async function start(): Promise<void> {
  const app = document.getElementById('app')!;
  const store = await AppStore.open(demo as Pack, undefined, PREVIEW);
  const view = h('div', { id: 'view' });
  const nav = h('nav', { id: 'tabs', 'aria-label': 'Navigation' }, ...TABS.map(([id, name]) => h('a', { href: `#${id}`, 'data-tab': id }, icon(id), h('span', {}, name))));
  const place = h('div', { class: 'place' });
  const top = h('div', { id: 'top' }, place, h('a', { href: '#reglages', class: 'round', 'data-tab': 'reglages', 'aria-label': 'Réglages' }, icon('reglages')));
  const reminder = h('div', { id: 'reminder' });
  app.replaceChildren(top, reminder, view, nav);

  /** Leçon d'où l'on est parti consulter un repère : le retour y ramène. */
  let origin = '';
  /** Position de lecture de chaque adresse, le temps d'un aller-retour. */
  const reading = new Map<string, number>();

  function sync(): void {
    document.documentElement.classList.toggle('no-furigana', !store.save.settings.furigana);
    const late = !PREVIEW && needsBackup(store.save, store.now()) && location.hash !== '#reglages';
    reminder.replaceChildren(...(late ? [h('span', {}, 'Pense à exporter ta sauvegarde.'), h('a', { href: '#reglages' }, 'Exporter')] : []));
  }
  /** Un seul lien de retour, toujours au même endroit, qui dit où il mène. */
  function backTo(id: string, depth: number): Screen['back'] | null {
    const lesson = store.library.lesson(origin.split('/').slice(1, 3).join('/'));
    if (SCREENS[id]![0] === 'reperes' && lesson) return [origin, lessonName(lesson.lesson) || mixed(lesson.lesson.title)];
    if (['adjectifs', 'kanji', 'compter'].includes(id) && depth > 3) return [`#${id}`, SCREENS[id]![1]];
    const tab = TABS.find(([t]) => t === (SCREENS[id]![0] || 'cours'))!;
    return id === tab[0] && !(id === 'cours' && depth > 1) ? null : [`#${tab[0]}`, tab[1]];
  }
  function route(e?: HashChangeEvent): void {
    const asked = location.hash;
    if (!practice && /^#(exercices|cartes)/.test(asked)) {
      void loadPractice().then(() => { if (location.hash === asked) route(e); }, () => toast('Les exercices n’ont pas pu se charger. Vérifie ta connexion, puis réessaie.', true));
      return;
    }
    const old = e ? new URL(e.oldURL).hash || '#cours' : '';
    if (old) reading.set(old, view.firstElementChild?.scrollTop ?? 0);
    const hash = location.hash || '#cours';
    const path = hash.slice(1).split('/');
    const id = Object.hasOwn(SCREENS, path[0]!) ? path[0]! : 'cours';
    const lesson = id === 'cours' ? store.library.lesson(path.slice(1, 3).join('/')) : undefined;
    const root = id === 'cours' ? !lesson : TABS.some(([t]) => t === id);
    if (SCREENS[id]![0] !== 'reperes' || root) origin = ''; else if (/^#cours\/./.test(old)) origin = old;
    if (root) { forget(hash); for (const k of [...reading.keys()]) if (k !== hash) reading.delete(k); }
    const screen: Screen = lesson ? lessonScreen(store, lesson, path[3] ?? '', path[4]) : SCREENS[id]![2](store, sync);
    view.replaceChildren(screen.el);
    if (screen.focus) screen.focus.scrollIntoView(); else screen.el.scrollTop = reading.get(hash) ?? 0;
    // Une règle ouverte depuis le résumé y ramène, là où on l'avait laissé.
    const back = screen.back ?? (screen.focus && lesson ? [old.startsWith(`#cours/${lesson.key}`) ? old : `#cours/${lesson.key}`, 'Essentiel'] as [string, string] : null) ?? backTo(id, lesson ? 2 : id === 'cours' ? 1 : path.length);
    place.replaceChildren(back ? h('a', { class: 'back-link', href: back[0] }, icon('back'), h('span', { class: 'sr' }, 'Retour : '), h('span', {}, back[1])) : h('a', { href: '#cours', class: 'brand' }, 'Nihongo Tabi'));
    app.querySelectorAll<HTMLElement>('[data-tab]').forEach((a) => { if (a.dataset['tab'] === (SCREENS[id]![0] || id)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.title = `${SCREENS[id]![1]} · Nihongo Tabi`;
    sync();
  }
  addEventListener('hashchange', (e) => route(e));
  route();
  setTimeout(() => { void loadPractice().catch(() => undefined); }, 300);
  if (store.recovered) toast('Ta sauvegarde était illisible. Restaure ton dernier export depuis les réglages.', true);
  // Demande à Android de ne pas effacer les données quand la place manque.
  void navigator.storage?.persist?.();
}

start().catch(() => {
  document.getElementById('app')!.replaceChildren(h('div', { class: 'fatal' }, h('h1', {}, 'Le site n’a pas pu démarrer'),
    h('p', {}, 'Le stockage de Chrome est peut-être bloqué, par exemple en navigation privée.'), button('btn primary', () => location.reload(), 'Réessayer')));
});

if (import.meta.env.PROD && !PREVIEW && 'serviceWorker' in navigator) {
  addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => undefined); });
}
