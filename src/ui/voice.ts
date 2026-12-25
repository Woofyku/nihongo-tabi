import { japaneseVoice, speakable } from '../domain/speech';
import { button, h, icon, toast, type Child } from './dom';

/** La voix du téléphone lit le japonais : rien n'est envoyé, rien n'est téléchargé par le site. */
const synth = typeof speechSynthesis === 'undefined' ? undefined : speechSynthesis;
const RATE = { normal: 0.9, slow: 0.6 };
let slow = false;
/** La réplique en cours. On la garde : sans référence, Chrome peut l'oublier avant la fin. */
let current: SpeechSynthesisUtterance | undefined, finish: (() => void) | undefined;

const voice = (): SpeechSynthesisVoice | undefined => japaneseVoice(synth?.getVoices() ?? []);
/** Sans voix japonaise, aucun bouton d'écoute ne s'affiche. */
export const hasVoice = (): boolean => document.documentElement.classList.contains('voice');
const found = (): void => { document.documentElement.classList.add('voice'); };
/** Certains navigateurs parlent sans donner la liste de leurs voix : un essai tranche. */
const unsure = (): boolean => !!synth && !synth.getVoices().length;

/** La liste des voix arrive parfois après la page. `changed` : pour redessiner un écran ouvert trop tôt. */
export function watchVoice(changed: () => void): void {
  if (!synth) return;
  const look = (): void => { if (!hasVoice() && voice()) { found(); changed(); } };
  synth.onvoiceschanged = look; look();
}
export const setPace = (on: boolean): void => { slow = on; };
/** Le navigateur refuse de parler avant le premier toucher. */
export const maySpeak = (): boolean => hasVoice() && navigator.userActivation?.hasBeenActive !== false;

export function hush(): void { const end = finish; finish = current = undefined; synth?.cancel(); end?.(); }

interface How { pitch?: number; slowly?: boolean; end?: () => void; lost?: () => void }
/** Lit un texte déjà préparé par `speakable`. Une nouvelle demande coupe la précédente. */
export function say(text: string, { pitch = 1, slowly = slow, end, lost }: How = {}): void {
  hush();
  if (!synth) { lost?.(); return; }
  const u = new SpeechSynthesisUtterance(text), v = voice();
  u.lang = 'ja-JP'; u.rate = slowly ? RATE.slow : RATE.normal; u.pitch = pitch; if (v) u.voice = v;
  current = u; finish = end;
  const over = (): void => { if (current === u) { finish = current = undefined; end?.(); } };
  u.onstart = () => { if (unsure()) found(); }; u.onend = over;
  u.onerror = (e) => {
    if (current !== u || e.error === 'interrupted' || e.error === 'canceled') return;
    over(); if (lost) lost(); else toast('La voix n’a pas répondu. Regarde les réglages.', true);
  };
  synth.speak(u);
}

/** Le petit haut-parleur. `name` ajoute un texte, `pitch` distingue deux personnages. */
export function sayButton(jp: string, { name, pitch, text = speakable(jp) }: { name?: string; pitch?: number; text?: string } = {}): HTMLButtonElement {
  const b = button(name ? 'ear named' : 'ear', () => {
    if (b.classList.contains('on')) { hush(); return; }
    say(text, { ...(pitch ? { pitch } : {}), end: () => b.classList.remove('on') }); b.classList.add('on');
  }, icon('say'), name ?? h('span', { class: 'sr' }, 'Écouter'));
  return b;
}

export interface Line { el: HTMLElement; jp: string; pitch?: number }
/** Lit plusieurs lignes à la suite, en montrant celle qui parle. */
export function sayAll(name: string, lines: () => Line[]): HTMLButtonElement {
  /** Chaque lecture a son numéro : arrêter, puis relancer aussitôt, n'en laisse courir qu'une. */
  let turn = 0, busy = false;
  const text = h('span', {}, name);
  const stop = (): void => { turn++; busy = false; text.textContent = name; };
  const b = button('btn listen-all', () => {
    if (busy) { stop(); hush(); return; }
    const all = lines(), mine = ++turn;
    busy = true; text.textContent = 'Arrêter';
    const next = (i: number): void => {
      const l = all[i];
      if (mine !== turn) return;
      if (!l || !b.isConnected) { stop(); return; }
      l.el.classList.add('speaking'); l.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      say(speakable(l.jp), { ...(l.pitch ? { pitch: l.pitch } : {}), end: () => {
        l.el.classList.remove('speaking');
        // Une courte respiration. Si un autre bouton a pris la parole entre-temps, on s'arrête là.
        setTimeout(() => { if (mine === turn) { if (current) stop(); else next(i + 1); } }, 350);
      } });
    };
    next(0);
  }, icon('say'), text);
  return b;
}

const HELP = 'Sur Android, ouvre le site dans Chrome. S’il reste muet, va dans les paramètres du téléphone, cherche « synthèse vocale », installe le japonais dans les voix de Google, puis recharge la page.';
/** La rubrique des réglages. */
export function voiceSettings(isSlow: boolean, change: (slow: boolean) => void, pace: (on: boolean, pick: (on: boolean) => void) => Child): HTMLElement {
  const box = h('section', { class: 'card' });
  const draw = (): void => {
    const ok = hasVoice(), trial = (name: string): HTMLElement => button('btn', () => say('はじめまして。どうぞ よろしく おねがいします。', { end: () => { if (hasVoice() !== ok) draw(); }, lost: () => toast('Pas de voix japonaise ici.', true) }), name);
    box.replaceChildren(h('h2', {}, 'Voix japonaise'), ...[h('p', { class: 'hint' }, ok ? 'La voix de ton téléphone lit les mots et les phrases, même hors ligne si elle est installée.' : `Aucune voix japonaise trouvée. ${HELP}`),
      ok ? pace(isSlow, (on) => { isSlow = on; change(on); }) : null, ok || unsure() ? trial(ok ? 'Écouter un exemple' : 'Essayer quand même') : null].filter((x): x is HTMLElement => !!x));
  };
  draw();
  return box;
}
