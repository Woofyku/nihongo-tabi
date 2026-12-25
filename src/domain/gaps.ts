import type { FormId } from './conjugation';
import { FORMS } from './conjugation';
import { lessonName, type Library, type LessonRef } from './library';
import type { Save } from './progress';
import { SHEETS } from './senses';

/**
 * Les points à retravailler, tirés des réponses. Une notion est une adresse courte :
 * `regle/<lot>/<leçon>/<règle>`, `mots/<lot>/<leçon>`, `phrases/<lot>/<leçon>`, `particule/に`, `forme/te`, `kanji/lecture`, `compter/<lot>/<leçon>/<id>`, `heure`…
 */
export interface Notion { key: string; name: string; right: number; total: number; /** Ce qui a été manqué récemment : clés de mots, de verbes ou de kanji. */ missed: string[]; at: string }
/** Trop peu de réponses ne dit rien ; en dessous de ce taux, la notion est à revoir. */
export const ENOUGH = 3, GOAL = 0.8;

const NAMES: Record<string, string> = {
  groupes: 'Les trois groupes de verbes', heure: 'Lire l’heure', nombres: 'Lire les nombres', nuances: 'Les mots de nuance', dates: 'Les dates et les repères de temps', durees: 'Compter une durée', dialogue: 'Les phrases',
  'verbes/images': 'Le sens des verbes', 'kanji/lecture': 'Kanji : les lectures', 'kanji/sens': 'Kanji : le sens', 'kanji/signe': 'Kanji : les reconnaître', 'kanji/ecriture': 'Kanji : les écrire',
  'adjectifs/images': 'Le sens des adjectifs', 'adjectifs/contraires': 'Les contraires', 'adjectifs/formes': 'Conjuguer les adjectifs', 'adjectifs/passe': 'Les adjectifs au passé', 'adjectifs/devenir': '« Devenir » avec un adjectif', 'adjectifs/air': '« Avoir l’air » avec un adjectif', 'compter/choses': 'Choisir le classificateur',
  'ecoute/sons': 'Reconnaître un son à l’oreille', 'ecoute/mots': 'Reconnaître un mot à l’oreille', 'ecoute/phrases': 'Comprendre une phrase à l’oreille',
  'kana/hiragana': 'Les hiragana', 'kana/katakana': 'Les katakana', 'habits/verbe': 'Quel verbe pour quel vêtement', 'habits/mots': 'Les noms des vêtements', 'habits/etat': 'Mettre ou porter',
};
const SOUNDS: Partial<Record<FormId, string>> = { te: 'La forme en て', ta: 'La forme en た', nai: 'La forme en ない', dictionary: 'La forme du dictionnaire' };

const lessonOf = (lib: Library, parts: string[]): LessonRef | undefined => lib.source(parts.slice(1, 3).join('/'));
/** Le nom d'une notion, ou rien si sa leçon n'est plus là. */
export function notionName(lib: Library, key: string): string | undefined {
  const parts = key.split('/'), [kind, a] = parts as [string, string?], ref = lessonOf(lib, parts);
  const from = ref ? (lessonName(ref.lesson) || ref.lesson.title).toLowerCase() : '';
  switch (kind) {
    case 'regle': return ref?.lesson.grammar.find((g) => g.id === parts[3])?.title;
    case 'mots': return ref && (ref === lib.own ? 'Mes mots' : `Les mots, ${from}`);
    case 'phrases': return ref && `Construire une phrase, ${from}`;
    case 'questions': return ref && `Les questions, ${from}`;
    case 'particule': return `La particule ${a}`;
    case 'forme': return SOUNDS[a as FormId] ?? (a! in FORMS ? `Construire : ${FORMS[a as FormId].label}` : undefined);
    case 'sens': { const s = SHEETS.find((x) => x.id === a); return s && (s.rule ? s.title : `Le sens de ${s.sign}`); }
    case 'compter': if (parts.length === 4) return ref?.lesson.counters?.find((c) => c.id === parts[3]) && `Compter avec ${ref.lesson.counters!.find((c) => c.id === parts[3])!.jp}`;
  }
  return NAMES[key];
}

/** Où relire la notion : la règle de la leçon, ou la page de Repères. */
export function notionPage(lib: Library, key: string): { href: string; name: string } {
  const parts = key.split('/'), [kind, a] = parts as [string, string?], ref = lessonOf(lib, parts);
  const rule = (test: (g: { form?: string | undefined; adj?: string | undefined; title: string }) => boolean): string | undefined => {
    const g = lib.grammar.filter((e) => test(e.item)).at(-1);
    return g && `#cours/${g.lesson.key}/grammaire/${g.item.id}`;
  };
  const read = (href: string): { href: string; name: string } => ({ href, name: 'Relire la règle' });
  switch (kind) {
    case 'regle': return read(`#cours/${parts.slice(1, 3).join('/')}/grammaire/${parts[3]}`);
    case 'mots': return { href: ref && ref === lib.own ? '#glossaire/ajouts' : `#cours/${ref?.key ?? ''}/mots`, name: 'Revoir les mots' };
    case 'phrases': case 'questions': return { href: `#cours/${ref?.key ?? ''}`, name: 'Relire la leçon' };
    case 'particule': return read(rule((g) => new RegExp(`^〜?${a} `).test(g.title) || g.title.includes(`〜${a} `)) ?? '#grammaire');
    case 'forme': { const sheet = SHEETS.find((s) => s.table === a) ?? SHEETS.find((s) => s.senses.some((x) => x.form === a)); return sheet?.table === a ? { href: `#formes/${sheet!.id}`, name: 'Revoir le tableau' } : read(rule((g) => g.form === a) ?? (sheet ? `#formes/${sheet.id}` : '#verbes')); }
    case 'sens': return { href: `#formes/${a}`, name: 'Revoir les idées' };
    case 'compter': return parts.length === 4 ? { href: `#compter/${parts.slice(1).join('/')}`, name: 'Revoir le tableau' } : { href: '#compter', name: 'Revoir les classificateurs' };
    case 'groupes': return { href: '#verbes/groupes', name: 'Revoir les groupes' };
    case 'verbes': return { href: '#verbes', name: 'Revoir les verbes' };
    case 'kanji': return { href: '#kanji', name: 'Revoir les fiches' };
    case 'adjectifs': { const adj = { passe: 'katta', devenir: 'naru', air: 'sou' }[a!], page = adj && rule((g) => g.adj === adj); return page ? read(page) : { href: '#adjectifs', name: 'Revoir les adjectifs' }; }
    case 'ecoute': return a === 'sons' ? { href: '#kana', name: 'Réécouter les kana' } : { href: '#cours', name: 'Réécouter une leçon' };
    case 'dates': case 'durees': return { href: '#calendrier', name: 'Ouvrir le calendrier' };
    case 'heure': return { href: '#heure', name: 'Ouvrir l’horloge' };
    case 'nombres': { const l = lib.lessons.find((x) => x.lesson.numbers); return { href: l ? `#cours/${l.key}` : '#cours', name: 'Revoir la leçon' }; }
    default: return { href: `#${kind}`, name: 'Revoir la page' };
  }
}

/** Toutes les notions déjà travaillées, la plus fragile d'abord. */
export function notions(lib: Library, save: Save): Notion[] {
  return Object.entries(save.answers).flatMap(([key, { log, missed, at }]) => {
    const name = notionName(lib, key);
    return name ? [{ key, name, right: [...log].filter((c) => c === '1').length, total: log.length, missed, at }] : [];
  }).sort((a, b) => strength(a) - strength(b) || b.at.localeCompare(a.at));
}
/** De 0 à 1. Deux erreurs sur trois inquiètent moins que huit sur dix : on tempère les petits nombres. */
export const strength = (n: Pick<Notion, 'right' | 'total'>): number => (n.right + 1) / (n.total + 1.5);
export const isWeak = (n: Pick<Notion, 'right' | 'total'>): boolean => n.total >= ENOUGH && n.right / n.total < GOAL;
export const weakest = (lib: Library, save: Save): Notion[] => notions(lib, save).filter(isWeak);

/** La leçon à relire en premier : celle qui réunit le plus de notions fragiles, si elles sont au moins deux. */
export function lessonToReview(lib: Library, save: Save): { lesson: LessonRef; count: number } | null {
  const found = new Map<LessonRef, number>();
  for (const n of weakest(lib, save)) {
    // Une forme ou une particule compte pour la leçon qui l'explique.
    const ref = lib.lesson(notionPage(lib, n.key).href.split('/').slice(1, 3).join('/')) ?? lessonOf(lib, n.key.split('/'));
    if (ref && ref !== lib.own) found.set(ref, (found.get(ref) ?? 0) + 1);
  }
  const [best] = [...found].sort((a, b) => b[1] - a[1]);
  return best && best[1] > 1 ? { lesson: best[0], count: best[1] } : null;
}
