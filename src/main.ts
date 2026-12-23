import './style.css';
import demo from '../content/demo.tabi.json';
import type { Pack } from './domain/pack';
import { needsBackup } from './domain/files';
import { AppStore } from './storage/store';
import { adventureScreen, type Screen } from './ui/adventure';
import { bagScreen } from './ui/bag';
import { button, h, jp, toast } from './ui/dom';
import { notebookScreen } from './ui/notebook';
import { reviewScreen } from './ui/review';
import { workshopScreen } from './ui/workshop';

const TABS = [
  ['aventure', '旅', 'Aventure', adventureScreen],
  ['carnet', '帳', 'Carnet', notebookScreen],
  ['atelier', '形', 'Atelier', workshopScreen],
  ['cartes', '覚', 'Cartes', reviewScreen],
  ['sac', '鞄', 'Sac', null],
] as const;

async function start(): Promise<void> {
  const app = document.getElementById('app')!;
  const store = await AppStore.open(demo as Pack);
  const view = h('div', { id: 'view' });
  const nav = h('nav', { 'aria-label': 'Navigation' }, ...TABS.map(([id, kanji, name]) => h('a', { href: `#${id}`, 'data-tab': id }, jp(kanji), h('span', {}, name))));
  const reminder = h('div', { id: 'reminder' });
  app.replaceChildren(reminder, view, nav);
  let screen: Screen | null = null;

  function sync(): void {
    document.documentElement.classList.toggle('no-furigana', !store.save.settings.furigana);
    const late = needsBackup(store.save, store.now()) && location.hash !== '#sac';
    reminder.replaceChildren(...(late ? [h('span', {}, 'Pense à exporter ta sauvegarde.'), h('a', { href: '#sac' }, 'Exporter')] : []));
  }
  function route(): void {
    const tab = TABS.find(([id]) => `#${id}` === location.hash) ?? TABS[0];
    screen?.destroy?.();
    screen = tab[3] ? tab[3](store) : bagScreen(store, sync);
    view.replaceChildren(screen.el);
    nav.querySelectorAll('a').forEach((a) => { if (a.dataset['tab'] === tab[0]) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.title = `${tab[2]} · Nihongo Tabi`;
    sync();
  }
  addEventListener('hashchange', route);
  route();
  if (store.recovered) toast('Ta sauvegarde était illisible. Une nouvelle partie a commencé : restaure ton dernier export depuis le sac.', true);
  // Demande à Android de ne pas effacer les données quand la place manque.
  void navigator.storage?.persist?.();
}

start().catch(() => {
  document.getElementById('app')!.replaceChildren(h('div', { class: 'fatal' }, h('h1', {}, 'Le jeu n’a pas pu démarrer'),
    h('p', {}, 'Le stockage de Chrome est peut-être bloqué, par exemple en navigation privée.'), button('btn primary', () => location.reload(), 'Réessayer')));
});

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => undefined); });
}
