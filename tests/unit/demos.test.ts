import { describe, expect, it } from 'vitest';
import { DEMO_IDS } from '../../src/domain/pack';
import { ACTS, BUILDS, DEMOS, GOING, SEASONS, SPOTS, TASTES, TRIPS, VERBS, actLine, buildSteps, compareLine, demoOf, durationLine, goingLine, seasonLine, spotLine, tasteLine, thingLine, tripLine, whenLine, type Line } from '../../src/domain/demos';
import { parseRuby, toKana } from '../../src/domain/japanese';

const said = (l: Line): string => l.parts.filter(Boolean).join(' ');
const read = (l: Line): string => toKana(said(l));

/** Toutes les phrases que les animations peuvent afficher. */
const every = (): Line[] => [
  ...SPOTS.flatMap((s) => (['cat', 'ball'] as const).map((w) => spotLine(s.id, w))),
  ...(['me', 'you', 'far'] as const).flatMap((w) => (['thing', 'noun', 'place'] as const).map((m) => thingLine(w, m).line)),
  ...TRIPS.how.flatMap((h) => TRIPS.where.flatMap((w) => [true, false].map((f) => tripLine(h.id, w.id, f)))),
  ...GOING.map((g) => goingLine(g.id)), ...ACTS.flatMap((a) => [actLine(a.id, 'giver'), actLine(a.id, 'taker')]),
  ...Array.from({ length: 11 }, (_, i) => [durationLine(i + 1, 12, 'clock'), durationLine(i + 1, 12, 'span')]).flat(),
  ...BUILDS.flatMap((b) => (['before', 'now', 'after'] as const).flatMap((t) => [whenLine(b.id, t, false), whenLine(b.id, t, true)])),
  ...[-1, 0, 1].flatMap((d) => [compareLine(d, false), compareLine(d, true)]), ...SEASONS.map((s) => seasonLine(s.id)), ...TASTES.flatMap((t) => [0, 1, 2].map((s) => tasteLine(t.id, s as 0))),
];

describe('les phrases des animations', () => {
  it('ont toutes leurs furigana, une traduction et une fin', () => {
    for (const l of every()) {
      const bare = parseRuby(said(l)).filter((p) => !p.ruby).map((p) => p.text).join('');
      expect(bare, said(l)).not.toMatch(/[\u3400-\u9fff]/);
      expect(l.fr.length).toBeGreaterThan(5);
      expect(said(l)).not.toMatch(/[a-z]/i);
    }
  });
  it('un même jeu garde le même nombre de morceaux : seul ce qui change est surligné', () => {
    const same = (ls: Line[]): void => { expect(new Set(ls.map((l) => l.parts.length)).size).toBe(1); };
    same(SPOTS.map((s) => spotLine(s.id, 'cat'))); same(GOING.map((g) => goingLine(g.id))); same([compareLine(1, false), compareLine(0, false), compareLine(-1, false)]);
    same(TRIPS.how.map((h) => tripLine(h.id, 'umi', false)).concat(tripLine('bus', 'umi', true)));
  });

  it('に います pour le chat, に あります pour la balle', () => {
    expect(read(spotLine('ue', 'cat'))).toBe('ねこは はこの うえに います。');
    expect(read(spotLine('shita', 'ball'))).toBe('ボールは はこの したに あります。');
    expect(read(spotLine('aida', 'cat'))).toBe('ねこは はこと きの あいだに います。');
    expect(spotLine('naka', 'ball').fr).toBe('La balle est dans la boîte.');
  });
  it('これ, それ, あれ : chacun parle de sa place', () => {
    expect(thingLine('me', 'thing')).toMatchObject({ mine: 'これ', yours: 'それ' });
    expect(thingLine('you', 'thing')).toMatchObject({ mine: 'それ', yours: 'これ' });
    expect(thingLine('far', 'noun')).toMatchObject({ mine: 'あの 本[ほん]', yours: 'あの 本[ほん]' });
    expect(thingLine('you', 'place')).toMatchObject({ mine: 'そこ', yours: 'ここ' });
    expect(read(thingLine('you', 'thing').line)).toBe('それは ほんです。');
    expect(read(thingLine('far', 'place').line)).toBe('ほんは あそこに あります。');
  });
  it('le voyage : で pour le moyen, sauf à pied ; と pour l’ami ; に pour le but', () => {
    expect(read(tripLine('bus', 'umi', true))).toBe('わたしは ともだちと バスで うみに いきます。');
    expect(read(tripLine('walk', 'gakkou', false))).toBe('わたしは あるいて がっこうに いきます。');
    expect(tripLine('bike', 'yama', true).fr).toBe('Je vais à la montagne à vélo, avec un ami.');
  });
  it('aller, venir, rentrer, vus d’ici', () => {
    expect(GOING.map((g) => read(goingLine(g.id)))).toEqual(['ともだちは うみに いきます。', 'ともだちは ここに きます。', 'ともだちは いえに かえります。']);
  });
  it('donner et recevoir : la même scène, le verbe change avec celui qui parle', () => {
    expect(read(actLine('hana', 'giver'))).toBe('ハルさんは ユキさんに はなを あげます。');
    expect(read(actLine('hana', 'taker'))).toBe('ユキさんは ハルさんに はなを もらいます。');
    expect(read(actLine('nihongo', 'taker'))).toBe('ユキさんは ハルさんに にほんごを ならいます。');
    expect(read(actLine('hon', 'taker'))).toBe('ユキさんは ハルさんに ほんを かります。');
  });
  it('de quand à quand, puis combien de temps, avec les lectures irrégulières', () => {
    expect(read(durationLine(4, 9, 'clock'))).toBe('よじから くじまで べんきょうします。');
    expect(durationLine(4, 9, 'clock').fr).toBe('J’étudie de 16 h à 21 h.');
    expect(read(durationLine(3, 7, 'span'))).toBe('よじかん べんきょうします。');
    expect(durationLine(3, 4, 'span').fr).toBe('J’étudie pendant 1 heure.');
    expect(durationLine(1, 12, 'clock').fr).toBe('J’étudie de 13 h à minuit.');
    expect(read(durationLine(1, 12, 'span'))).toBe('じゅういちじかん べんきょうします。');
  });
  it('avant, pendant, après, dans une phrase ou devant un nom', () => {
    expect((['before', 'now', 'after'] as const).map((t) => read(whenLine('coffee', t, false)))).toEqual(['これから コーヒーを のみます。', 'いま コーヒーを のんで います。', 'もう コーヒーを のみました。']);
    expect((['before', 'now', 'after'] as const).map((t) => read(whenLine('coffee', t, true)))).toEqual(['これから のむ コーヒー', 'いま のんで いる コーヒー', 'もう のんだ コーヒー']);
    expect(whenLine('letter', 'now', true).fr).toBe('La lettre que je suis en train d’écrire');
  });
  it('comparer : より après ce qui sert de repère, のほうが après le plus grand', () => {
    expect(read(compareLine(1, false))).toBe('いぬは ねこより おおきいです。');
    expect(read(compareLine(-1, false))).toBe('ねこは いぬより おおきいです。');
    expect(read(compareLine(-1, true))).toBe('ねこの ほうが おおきいです。');
    expect(read(compareLine(0, true))).toBe('どちらも おおきいです。');
  });
  it('devenir : く pour un adjectif en い, に pour un nom ou un adjectif en な', () => {
    expect(read(seasonLine('natsu'))).toBe('なつに なりました。 あつく なりました。');
    expect(read(seasonLine('yoru'))).toBe('よるに なりました。 しずかに なりました。');
  });
  it('avoir l’air, être, avoir été', () => {
    expect([0, 1, 2].map((s) => read(tasteLine('cake', s as 0)))).toEqual(['この ケーキは おいしそうです。', 'この ケーキは おいしいです。', 'この ケーキは おいしかったです。']);
  });
});

describe('la machine à verbes', () => {
  const step = (jp: string, form: 'te' | 'nai' | 'ta' | 'dictionary') => buildSteps(VERBS.find((v) => toKana(v.jp) === jp)!, form);
  it('ますtombe, le dernier son change, la fin arrive', () => {
    expect(step('のむ', 'te')).toMatchObject({ keep: '飲[の]', from: 'み', to: 'ん', end: 'で' });
    expect(step('のむ', 'nai')).toMatchObject({ keep: '飲[の]', from: 'み', to: 'ま', end: 'ない' });
    expect(step('かう', 'ta')).toMatchObject({ keep: '買[か]', from: 'い', to: 'っ', end: 'た' });
    expect(step('かく', 'dictionary')).toMatchObject({ keep: '書[か]', from: 'き', to: 'く', end: '' });
    expect(step('はなす', 'te')).toMatchObject({ from: 'し', to: 'し', end: 'て' });
  });
  it('groupe 2 : rien ne change devant la fin ; groupe 3 : le début change', () => {
    expect(step('たべる', 'te')).toMatchObject({ keep: '食[た]べ', from: '', to: '', end: 'て' });
    expect(step('する', 'nai')).toMatchObject({ keep: '', from: 'し', to: 'し', end: 'ない' });
    expect(step('する', 'dictionary')).toMatchObject({ keep: '', from: 'し', to: 'す', end: 'る' });
    expect(step('くる', 'nai')).toMatchObject({ keep: '', from: '来[き]', to: '来[こ]', end: 'ない' });
  });
  it('chaque verbe donne bien sa forme, et une phrase dit pourquoi', () => {
    for (const v of VERBS) for (const f of ['te', 'ta', 'nai', 'dictionary'] as const) { const s = buildSteps(v, f); expect(s.why.length).toBeGreaterThan(10); expect(toKana(s.keep + s.to + s.end)).toMatch(/[てでただいるうくぐすつぬぶむ]$/); }
  });
});

describe('le catalogue', () => {
  it('chaque animation citée par une leçon existe, avec son départ', () => {
    for (const id of DEMO_IDS) expect(demoOf(id), id).toBeDefined();
    expect(demoOf('machine-nai')).toMatchObject({ start: 'nai' });
    expect(demoOf('positions')).toMatchObject({ start: '' });
    expect(new Set(DEMO_IDS.map((id) => demoOf(id)!.demo.id)).size).toBe(DEMOS.length);
  });
});
