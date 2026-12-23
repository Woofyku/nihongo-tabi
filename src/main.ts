import './style.css';
import demo from '../content/demo.tabi.json';
import type { Pack } from './domain/pack';
import { needsBackup } from './domain/files';
import { AppStore } from './storage/store';
import { coursesScreen } from './ui/courses';
import { button, h, jp, toast, type Screen } from './ui/dom';
import { reviewScreen } from './ui/review';
import { settingsScreen } from './ui/settings';
import { verbsScreen } from './ui/verbs';
import { workshopScreen } from './ui/workshop';

const TABS = [
  ['cours', '本', 'Cours', coursesScreen],
  ['verbes', '形', 'Verbes', verbsScreen],
  ['exercices', '練', 'Exercices', workshopScreen],
  ['cartes', '覚', 'Cartes', reviewScreen],
  ['reglages', '設', 'Réglages', null],
] as const;

async function start(): Promise<void> {
  const app = document.getElementById('app')!;
  const store = await AppStore.open(demo as Pack);
  const view = h('div', { id: 'view' });
  const nav = h('nav', { 'aria-label': 'Navigation' }, ...TABS.map(([id, kanji, name]) => h('a', { href: `#${id}`, 'data-tab': id }, jp(kanji), h('span', {}, name))));
  const reminder = h('div', { id: 'reminder' });
  app.replaceChildren(reminder, view, nav);

  function sync(): void {
    document.documentElement.classList.toggle('no-furigana', !store.save.settings.furigana);
    const late = needsBackup(store.save, store.now()) && location.hash !== '#reglages';
    reminder.replaceChildren(...(late ? [h('span', {}, 'Pense à exporter ta sauvegarde.'), h('a', { href: '#reglages' }, 'Exporter')] : []));
  }
  function route(): void {
    const tab = TABS.find(([id]) => id === location.hash.slice(1).split('/')[0]) ?? TABS[0];
    const screen: Screen = tab[3] ? tab[3](store) : settingsScreen(store, sync);
    view.replaceChildren(screen.el);
    nav.querySelectorAll('a').forEach((a) => { if (a.dataset['tab'] === tab[0]) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.title = `${tab[2]} · Nihongo Tabi`;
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

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => undefined); });
}
