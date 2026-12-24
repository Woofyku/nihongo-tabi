import './style.css';
import demo from '../content/demo.tabi.json';
import type { Pack } from './domain/pack';
import { needsBackup } from './domain/files';
import { AppStore } from './storage/store';
import { adjectivesScreen } from './ui/adjectives';
import { bodyScreen } from './ui/body';
import { clockScreen } from './ui/clock';
import { countersScreen } from './ui/counters';
import { coursesScreen } from './ui/courses';
import { PREVIEW, button, h, icon, toast, type Screen } from './ui/dom';
import { kanaScreen } from './ui/kana';
import { nuancesScreen } from './ui/scales';
import { reviewScreen } from './ui/review';
import { settingsScreen } from './ui/settings';
import { verbsScreen } from './ui/verbs';
import { workshopScreen } from './ui/workshop';

const TABS = [
  ['cours', 'Cours', coursesScreen],
  ['verbes', 'Verbes', verbsScreen],
  ['adjectifs', 'Adjectifs', adjectivesScreen],
  ['compter', 'Compter', countersScreen],
  ['exercices', 'Exercices', workshopScreen],
  ['cartes', 'Cartes', reviewScreen],
] as const;
/** Écrans sans onglet : ils s'ouvrent depuis l'accueil ou une fiche. */
const EXTRA = {
  reglages: ['Réglages', (store: AppStore, sync: () => void) => settingsScreen(store, sync)],
  kana: ['Kana', () => kanaScreen()],
  corps: ['Le corps', (store: AppStore) => bodyScreen(store)],
  heure: ['L’heure', () => clockScreen()],
  nuances: ['Nuances', (store: AppStore) => nuancesScreen(store)],
} as const;

async function start(): Promise<void> {
  const app = document.getElementById('app')!;
  const store = await AppStore.open(demo as Pack, undefined, PREVIEW);
  const view = h('div', { id: 'view' });
  const nav = h('nav', { 'aria-label': 'Navigation' }, ...TABS.map(([id, name]) => h('a', { href: `#${id}`, 'data-tab': id }, icon(id), h('span', {}, name))));
  const top = h('div', { id: 'top' }, h('a', { href: '#cours', class: 'brand' }, 'Nihongo Tabi'), h('a', { href: '#reglages', class: 'round', 'data-tab': 'reglages', 'aria-label': 'Réglages' }, icon('reglages')));
  const reminder = h('div', { id: 'reminder' });
  app.replaceChildren(top, reminder, view, nav);

  function sync(): void {
    document.documentElement.classList.toggle('no-furigana', !store.save.settings.furigana);
    const late = !PREVIEW && needsBackup(store.save, store.now()) && location.hash !== '#reglages';
    reminder.replaceChildren(...(late ? [h('span', {}, 'Pense à exporter ta sauvegarde.'), h('a', { href: '#reglages' }, 'Exporter')] : []));
  }
  function route(): void {
    const id = location.hash.slice(1).split('/')[0];
    const tab = TABS.find((t) => t[0] === id) ?? TABS[0];
    const settings = id === 'reglages';
    const extra = Object.hasOwn(EXTRA, id!) ? EXTRA[id as keyof typeof EXTRA] : null;
    const screen: Screen = extra ? extra[1](store, sync) : tab[2](store);
    view.replaceChildren(screen.el);
    app.querySelectorAll<HTMLElement>('[data-tab]').forEach((a) => { if (a.dataset['tab'] === (settings ? id : tab[0])) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.title = `${extra ? extra[0] : tab[1]} · Nihongo Tabi`;
    sync();
  }
  addEventListener('hashchange', route);
  route();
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
