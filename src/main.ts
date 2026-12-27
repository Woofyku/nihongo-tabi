import './style.css';
import demo from '../content/demo.tabi.json';
import type { Pack } from './domain/pack';
import { needsBackup } from './domain/files';
import { AppStore } from './storage/store';
import { reader } from './domain/known';
import { lessonName, type Library } from './domain/library';
import logo from './logo.svg';
import { BUNDLED, PREVIEW, button, forget, h, icon, mixed, readOnTouch, setReader, toast, type Screen } from './ui/dom';
import { homeScreen } from './ui/home';
import { nuancesScreen } from './ui/scales';
import { dress, grammarScreen, referenceScreen } from './ui/reference';
import { wear } from './ui/theme';
import { hush, setPace, watchVoice } from './ui/voice';

const TABS = [['cours', 'Cours'], ['reperes', 'Repères'], ['exercices', 'Réviser']] as const;
type Tab = (typeof TABS)[number][0];
type Make = (store: AppStore, sync: () => void) => Screen;
/** Deux modules arrivent juste après le démarrage : l'onglet Réviser, et les leçons avec les pages de Repères et les réglages. */
let practice: typeof import('./ui/workshop') | undefined, guides: typeof import('./ui/guides') | undefined;
const loadPractice = (): Promise<void> => import('./ui/workshop').then((m) => { practice = m; });
const loadGuides = (): Promise<void> => import('./ui/guides').then((m) => { guides = m; });
const LATER = ['kanji', 'glossaire', 'verbes', 'adjectifs', 'compter', 'heure', 'corps', 'formes', 'calendrier', 'fetes', 'habits', 'kana', 'reglages'];
/** Écran : onglet allumé, titre, contenu. Les écrans d'un onglet autre que sa racine ont un lien de retour. */
const SCREENS: Record<string, [tab: Tab | '', title: string, screen: Make]> = {
  cours: ['cours', 'Cours', homeScreen], reperes: ['reperes', 'Repères', referenceScreen], exercices: ['exercices', 'Réviser', (store) => practice!.workshopScreen(store)],
  cartes: ['exercices', 'Cartes', (store) => practice!.reviewScreen(store)], reglages: ['', 'Réglages', (store, sync) => guides!.settingsScreen(store, sync)], glossaire: ['reperes', 'Mots de A à Z', (store) => guides!.glossaryScreen(store)],
  grammaire: ['reperes', 'Grammaire', grammarScreen], verbes: ['reperes', 'Verbes', (store) => guides!.verbsScreen(store)], formes: ['reperes', 'Formes', (store) => guides!.formsScreen(store)], adjectifs: ['reperes', 'Adjectifs', (store) => guides!.adjectivesScreen(store)], kanji: ['reperes', 'Kanji', (store) => guides!.kanjiScreen(store)],
  kana: ['reperes', 'Kana', (store) => guides!.kanaScreen(store)], compter: ['reperes', 'Classificateurs', (store) => guides!.countersScreen(store)], heure: ['reperes', 'L’heure', (store) => guides!.clockScreen(store)], corps: ['reperes', 'Le corps', (store) => guides!.bodyScreen(store)], nuances: ['reperes', 'Nuances', nuancesScreen],
  calendrier: ['reperes', 'Calendrier', (store) => guides!.calendarScreen(store)], fetes: ['reperes', 'Fêtes et culture', (store) => guides!.festivalsScreen(store)], habits: ['reperes', 'Les habits', () => guides!.clothesScreen()],
};

async function start(): Promise<void> {
  const app = document.getElementById('app')!;
  const store = await AppStore.open(demo as Pack, undefined, BUNDLED);
  await wear(store.save.settings.theme); // sans réseau ni copie, la charte d'origine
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

  /** La barre du téléphone prend la couleur du haut de page. */
  const paint = (): void => document.querySelector('meta[name=theme-color]')!.setAttribute('content', getComputedStyle(top).backgroundColor);

  let taught: Library | undefined;
  function sync(): void {
    void wear(store.save.settings.theme).then(paint); // choisi dans les réglages, ou venu d'une sauvegarde restaurée
    if (taught !== store.library) { taught = store.library; setReader(reader(taught, () => store.save)); }
    const { furigana, fade } = store.save.settings, page = document.documentElement.classList;
    page.toggle('no-furigana', !furigana); page.toggle('fade-furigana', furigana && fade); setPace(store.save.settings.slow);
    const late = !PREVIEW && needsBackup(store.save, store.now()) && location.hash !== '#reglages';
    reminder.replaceChildren(...(late ? [h('span', {}, 'Pense à exporter ta sauvegarde.'), h('a', { href: '#reglages' }, 'Exporter')] : []));
  }
  /** Une fiche ouverte depuis la page de sa rubrique : un kanji, un adjectif, une forme… */
  const isSheet = (id: string, depth: number): boolean => depth > (({ adjectifs: 3, kanji: 3, compter: 3, formes: 1, fetes: 1, kana: 1 } as Record<string, number>)[id] ?? 9);
  /** Un seul lien de retour, toujours au même endroit, qui dit où il mène. */
  function backTo(id: string, depth: number): Screen['back'] | null {
    const lesson = store.library.lesson(origin.split('/').slice(1, 3).join('/'));
    if (SCREENS[id]![0] === 'reperes' && lesson) return [origin, lessonName(lesson.lesson) || mixed(lesson.lesson.title)];
    if (isSheet(id, depth)) return [`#${id}`, SCREENS[id]![1]];
    const tab = TABS.find(([t]) => t === (SCREENS[id]![0] || 'cours'))!;
    return id === tab[0] && !(id === 'cours' && depth > 1) ? null : [`#${tab[0]}`, tab[1]];
  }
  function route(e?: HashChangeEvent): void {
    const asked = location.hash;
    const review = /^#(exercices|cartes)/.test(asked), later = LATER.includes(asked.slice(1).split('/')[0]!) || /^#cours\/./.test(asked);
    if ((review && !practice) || (later && !guides)) {
      void (review ? loadPractice() : loadGuides()).then(() => { if (location.hash === asked) route(e); }, () => toast(`${review ? 'Les exercices n’ont' : 'Cette page n’a'} pas pu se charger. Vérifie ta connexion, puis réessaie.`, true));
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
    const screen: Screen = lesson ? guides!.lessonScreen(store, lesson, path[3] ?? '', path[4]) : SCREENS[id]![2](store, sync);
    if (SCREENS[id]![0] === 'reperes' && !root) dress(store, id, screen, !screen.back && !isSheet(id, path.length));
    // La couleur du lieu gagne la barre du haut, jusqu'à celle du téléphone.
    app.className = screen.tone === undefined ? '' : `toned tone-${screen.tone}`;
    if (e) hush();
    view.replaceChildren(screen.el);
    screen.el.scrollTop = reading.get(hash) ?? 0;
    const back = screen.back ?? backTo(id, lesson ? 2 : id === 'cours' ? 1 : path.length);
    place.replaceChildren(back ? h('a', { class: 'back-link', href: back[0] }, icon('back'), h('span', { class: 'sr' }, 'Retour : '), h('span', {}, back[1])) : h('a', { href: '#cours', class: 'brand' }, h('img', { src: logo, alt: '' }), 'Hiori'));
    app.querySelectorAll<HTMLElement>('[data-tab]').forEach((a) => { if (a.dataset['tab'] === (SCREENS[id]![0] || id)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.title = `${SCREENS[id]![1]} · Hiori`;
    sync();
  }
  // Deux pages demandées coup sur coup : seule la dernière compte, sinon elle s'afficherait deux fois et refermerait la règle ouverte.
  addEventListener('hashchange', (e) => { if (new URL(e.newURL).hash === location.hash) route(e); });
  sync(); readOnTouch(view); route();
  // Une voix trouvée après coup : seuls Réviser et Réglages changent de contenu, les boutons d'écoute apparaissent d'eux-mêmes.
  watchVoice(() => { if (/^#(exercices|reglages)$/.test(location.hash)) route(); });
  setTimeout(() => { for (const load of [loadPractice, loadGuides]) void load().catch(() => undefined); }, 300);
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
