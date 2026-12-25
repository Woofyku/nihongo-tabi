import { toSurface } from './japanese';
import type { GoalItem, GrammarItem, LessonData } from './pack';

/** Un point de la leçon, une page chacun : ce que l'on saura dire, et la règle qui l'explique. L'un des deux peut manquer. */
export interface Point { id: string; goal?: GoalItem; rule?: GrammarItem }

/** Les buts dans l'ordre, puis les règles qu'aucun but ne cite. Un point porte le nom de sa règle ; deux buts sur la même règle ont chacun leur page. */
export function pointsOf(l: LessonData): Point[] {
  const used = new Set<string>();
  const aims = (l.goals ?? []).map((goal, i): Point => {
    const rule = l.grammar.find((g) => g.id === goal.rule), id = rule && !used.has(rule.id) ? rule.id : `but-${i + 1}`;
    used.add(id);
    return { id, goal, ...(rule ? { rule } : {}) };
  });
  return [...aims, ...l.grammar.filter((g) => !used.has(g.id)).map((rule) => ({ id: rule.id, rule }))];
}

const JAPANESE = /[〜\u3000-\u30ff\u3400-\u9fff][〜[\]\u3000-\u30ff\u3400-\u9fff ]*/g;
/** Au-delà, un signe ne tient plus en grand sur une demi-largeur. */
const SHORT = 9;
/** Le japonais en grand sur la tuile : celui du fichier, sinon le début de la règle, le mot surligné, ou le premier exemple. */
export function signOf({ goal, rule }: Point): string {
  if (goal?.sign) return goal.sign;
  const head = (rule?.title.split(' : ')[0] ?? '').replace(/ \(\d\)$/, ''), bits = head.match(JAPANESE) ?? [];
  if (bits[0] === head && !/[,、]/.test(head) && (!goal || toSurface(head).length <= SHORT)) return head;
  if (goal?.key) return /^[ぁ-ゖ]{1,2}$/.test(goal.key) ? `〜${goal.key}` : goal.key;
  const row = goal?.rows?.[0], bit = (bits[0] ?? '').trim();
  if (row) return (row.stem ?? row.jp) + (row.end ?? '');
  return bit && head.includes(`+ ${bit}`) ? `〜${bit}` : bit; // « lieu + に 送ります »
}
