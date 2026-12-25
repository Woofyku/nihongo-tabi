export type Rating = 'again' | 'hard' | 'good' | 'easy';
/** `due` est un jour local AAAA-MM-JJ. */
export interface Card { due: string; interval: number; ease: number; reps: number; lapses: number }

const MAX_INTERVAL = 365;

export function dayKey(date: Date): string {
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

/** Calcul en UTC pour ne pas dépendre du changement d'heure. */
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const newCard = (day: string): Card => ({ due: day, interval: 0, ease: 2.5, reps: 0, lapses: 0 });

export function review(card: Card, rating: Rating, today: string): Card {
  if (rating === 'again') {
    return { due: today, interval: 0, reps: 0, lapses: card.lapses + 1, ease: Math.max(1.3, card.ease - 0.2) };
  }
  const ease = Math.min(3, Math.max(1.3, card.ease + { hard: -0.15, good: 0, easy: 0.15 }[rating]));
  let interval: number;
  if (card.reps === 0) interval = rating === 'easy' ? 3 : 1;
  else if (card.reps === 1) interval = { hard: 2, good: 3, easy: 5 }[rating];
  else interval = Math.max(card.interval + 1, Math.round(card.interval * { hard: 1.2, good: ease, easy: ease * 1.3 }[rating]));
  interval = Math.min(MAX_INTERVAL, interval);
  return { due: addDays(today, interval), interval, ease, reps: card.reps + 1, lapses: card.lapses };
}

/** Une carte du français au japonais : la même que l'autre sens, avec sa propre progression. */
export const BACK = 'retour:';
/** Les mots que l'on reconnaît déjà d'abord : retrouver un mot jamais vu n'apprend rien. */
export function backCards(ids: string[], cards: Record<string, Card>): string[] {
  const words = ids.filter((id) => id.startsWith('vocab:')), known = (id: string): boolean => !!cards[id]?.reps;
  return [...words.filter(known), ...words.filter((id) => !known(id))].map((id) => BACK + id);
}

export function pickDue(ids: string[], cards: Record<string, Card>, today: string, newLimit: number): string[] {
  const known = ids.filter((id) => cards[id] && cards[id].due <= today);
  known.sort((a, b) => cards[a]!.due.localeCompare(cards[b]!.due));
  return [...known, ...ids.filter((id) => !cards[id]).slice(0, Math.max(0, newLimit))];
}
