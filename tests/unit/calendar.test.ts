import { describe, expect, it } from 'vitest';
import { AROUND, DAYS, MONTHS_FR, ODD_MONTHS, OFTEN, SPANS, STEPS, aroundFr, dateJp, dayKana, isOddDay, makeAroundQuiz, makeCalendarQuiz, makeDayQuiz, makeMonthQuiz, makeSpanQuiz, spanFr, monthGrid, monthJp, yearJp } from '../../src/domain/calendar';
import { FESTIVALS, FESTIVAL_IDS, HOLIDAYS, holidayDay, holidaysIn, nextFestival } from '../../src/domain/culture';
import { seededRng, type Choice } from '../../src/domain/exercises';
import { toKana } from '../../src/domain/japanese';

const bare = (s: string): boolean => /[々\u3400-\u9fff]/.test(toKana(s));
const sound = (q: Choice): void => { expect(new Set(q.options).size, q.prompt).toBe(4); expect(q.options).toContain(q.answer); expect(bare(q.answer + q.explain), q.explain).toBe(false); };

describe('jours du mois', () => {
  it('les treize noms à part, et les nombres pour le reste', () => {
    expect(Array.from({ length: 10 }, (_, i) => dayKana(i + 1))).toEqual(['ついたち', 'ふつか', 'みっか', 'よっか', 'いつか', 'むいか', 'なのか', 'ようか', 'ここのか', 'とおか']);
    expect([11, 14, 17, 19, 20, 24, 27, 29, 30, 31].map(dayKana)).toEqual(['じゅういちにち', 'じゅうよっか', 'じゅうしちにち', 'じゅうくにち', 'はつか', 'にじゅうよっか', 'にじゅうしちにち', 'にじゅうくにち', 'さんじゅうにち', 'さんじゅういちにち']);
    expect(Array.from({ length: 31 }, (_, i) => i + 1).filter(isOddDay)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 20, 24]);
  });
  it('mois et années', () => {
    expect([4, 7, 9, 12].map((m) => toKana(monthJp(m)))).toEqual(['しがつ', 'しちがつ', 'くがつ', 'じゅうにがつ']); expect(ODD_MONTHS).toEqual([4, 7, 9]); expect(MONTHS_FR).toHaveLength(12);
    expect(toKana(yearJp(2026))).toBe('にせんにじゅうろくねん'); expect(toKana(yearJp(2024))).toBe('にせんにじゅうよねん');
  });
  it('une date entière va du plus grand au plus petit', () => { expect(toKana(dateJp(new Date(2026, 6, 7)))).toBe('にせんにじゅうろくねん しちがつ なのか かようび'); });
  it('le mois commence le dimanche', () => {
    const july = monthGrid(2026, 7); // le 1er est un mercredi
    expect(july.slice(0, 5)).toEqual([null, null, null, 1, 2]); expect(july.length % 7).toBe(0); expect(Math.max(...july.map((x) => x ?? 0))).toBe(31);
    expect(monthGrid(2028, 2).filter(Boolean)).toHaveLength(29); expect(DAYS.map((d) => d.sign).join('')).toBe('日月火水木金土');
  });
});

describe('repères de temps', () => {
  it('chaque case a son mot et sa traduction', () => {
    for (const r of AROUND) for (const s of STEPS) { expect(bare(r[s])).toBe(false); expect(aroundFr(r, s)).toBeTruthy(); }
    expect(new Set(AROUND.flatMap((r) => STEPS.map((s) => r[s]))).size).toBe(24);
  });
  it('durées : les contractions sont les bonnes', () => {
    expect(SPANS.map((s) => s.name)).toEqual(['Années', 'Mois', 'Semaines', 'Jours', 'Heures', 'Minutes']);
    const [ans, mois, semaines, jours, heures, minutes] = SPANS.map((s) => s.forms);
    expect(jours!.slice(0, 3)).toEqual(['いちにち', 'ふつかかん', 'みっかかん']); expect(semaines![0]).toBe('いっしゅうかん'); expect(mois![5]).toBe('ろっかげつ'); expect(ans![3]).toBe('よねん');
    expect([heures![3], heures![6], heures![8]]).toEqual(['よじかん', 'しちじかん', 'くじかん']); expect(minutes!.map((m) => m.endsWith('ぷん'))).toEqual([true, false, true, true, false, true, false, true, false, true]);
    for (const s of SPANS) { expect(s.forms).toHaveLength(10); expect(new Set(s.forms).size).toBe(10); }
  });
});

describe('durées et fréquence', () => {
  it('le français accorde l’unité', () => { expect(SPANS.map((s) => spanFr(s, 1))).toEqual(['1 an', '1 mois', '1 semaine', '1 jour', '1 heure', '1 minute']); expect([spanFr(SPANS[0]!, 3), spanFr(SPANS[1]!, 6), spanFr(SPANS[4]!, 2)]).toEqual(['3 ans', '6 mois', '2 heures']); });
  it('quatre réponses, avec l’erreur habituelle', () => {
    for (const s of SPANS) for (let n = 1; n <= 10; n++) for (let i = 0; i < 4; i++) { const q = makeSpanQuiz(s, n, seededRng(i + n)); sound(q); expect(q.answer).toBe(s.forms[n - 1]); }
    const all = (unit: number, n: number) => makeSpanQuiz(SPANS[unit]!, n, seededRng(2)).options;
    expect(all(4, 7)).not.toContain('ななじかん'); expect(all(5, 8)).not.toContain('はちふん');
    expect(all(3, 1)).toContain('ついたち'); expect(all(1, 1)).toContain('いちがつ'); expect(all(4, 4)).toContain('よんじかん'); expect(all(5, 3)).toContain('さんふん'); expect(all(0, 4)).toContain('よんねん'); expect(all(2, 1)).toContain('いちしゅうかん');
  });
  it('chaque fréquence a ses furigana', () => { for (const [jp, fr] of OFTEN) { expect(bare(jp)).toBe(false); expect(jp).toMatch(/に .+回\[/); expect(fr).toMatch(/par/); } });
});

describe('exercices de dates', () => {
  it('quatre réponses, une seule juste', () => {
    for (let i = 0; i < 5; i++) {
      for (let d = 1; d <= 31; d++) sound(makeDayQuiz(d, seededRng(d + i * 40)));
      for (let m = 1; m <= 12; m++) sound(makeMonthQuiz(m, seededRng(m + i * 13)));
      for (const r of AROUND) for (const s of STEPS) sound(makeAroundQuiz(r, s, seededRng(i)));
    }
    const rng = seededRng(4); for (let i = 0; i < 40; i++) sound(makeCalendarQuiz(rng, i));
  });
  it('propose les confusions habituelles', () => {
    expect(makeDayQuiz(20, seededRng(1)).options).toEqual(expect.arrayContaining(['ふつか', 'にじゅうにち'])); expect(makeDayQuiz(4, seededRng(1)).options).toContain('ようか');
    expect(makeMonthQuiz(9, seededRng(1)).options).toContain('きゅうがつ');
  });
});

describe('fêtes et jours fériés', () => {
  it('rangés dans l’année, avec leurs furigana', () => {
    expect(FESTIVALS.map((f) => f.id)).toEqual([...FESTIVAL_IDS]);
    const order = FESTIVALS.map((f) => f.month * 100 + f.day); expect(order).toEqual([...order].sort((a, b) => a - b));
    for (const s of [...FESTIVALS.flatMap((f) => [f.jp, f.text, ...f.words.flat()]), ...HOLIDAYS.flatMap((x) => [x.jp, x.about])]) expect(bare(s), s).toBe(false);
    expect(HOLIDAYS).toHaveLength(16);
  });
  it('les dates mobiles tombent juste', () => {
    const day = (fr: string, y: number) => holidayDay(HOLIDAYS.find((x) => x.fr.startsWith(fr))!, y);
    expect([2024, 2025, 2026, 2027].map((y) => day('Équinoxe de printemps', y))).toEqual([20, 20, 20, 21]);
    expect([2024, 2025, 2026, 2027].map((y) => day('Équinoxe d’automne', y))).toEqual([22, 23, 23, 23]);
    expect([day('Jour des nouveaux adultes', 2026), day('Jour de la mer', 2026), day('Jour des personnes', 2026), day('Jour du sport', 2026)]).toEqual([12, 20, 21, 12]);
  });
  it('un férié du dimanche libère le jour suivant', () => {
    // 2026 : le 3 mai est un dimanche, les 4 et 5 sont déjà fériés, donc le 6 est libre.
    const may = holidaysIn(2026, 5); expect([...may.keys()].sort((a, b) => a - b)).toEqual([3, 4, 5, 6]); expect(may.get(6)).toBe('remplacement');
    expect(holidaysIn(2026, 6).size).toBe(0);
    // Septembre 2026 : 21 et 23 fériés, le 22 l’est donc aussi. En 2025, le 15 et le 23 sont trop loin.
    expect(holidaysIn(2026, 9).get(22)).toBe('pont'); expect([...holidaysIn(2025, 9).keys()]).toEqual([15, 23]);
  });
  it('annonce la prochaine fête, même après le 31 décembre', () => {
    expect(nextFestival(new Date(2026, 11, 24))).toMatchObject({ festival: { id: 'oomisoka' }, days: 7 });
    expect(nextFestival(new Date(2026, 11, 31)).days).toBe(0); expect(nextFestival(new Date(2026, 0, 1)).festival.id).toBe('shougatsu');
    expect(nextFestival(new Date(2026, 6, 8)).festival.id).toBe('obon');
  });
});
