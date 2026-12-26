import { describe, expect, it } from 'vitest';
import { ADJ_FORM_IDS, adjForms, adjective, makeAdjForm, makeOpposite, makeSceneQuiz } from '../../src/domain/adjectives';
import { makeScaleQuiz, makeWordQuiz, seededRng } from '../../src/domain/exercises';
import { parseFile } from '../../src/domain/files';
import { Library, taught } from '../../src/domain/library';
import { richRaw } from '../helpers';

const all = (jp: string, kind: 'i' | 'na') => (['desu', 'kunai', 'nom', 'te'] as const).map((f) => adjective(jp, kind, f).jp);
const more = (jp: string, kind: 'i' | 'na') => (['katta', 'kunakatta', 'naru', 'sou'] as const).map((f) => adjective(jp, kind, f).jp);
const pack = (edit: (l: any) => void = () => undefined) => {
  const raw = richRaw(); edit(raw.lessons[0]);
  const f = parseFile(JSON.stringify(raw)); if (f.kind !== 'pack') throw new Error();
  return new Library([f.pack]);
};

describe('formes des adjectifs', () => {
  it('en い : い tombe devant la négation et la liaison', () => {
    expect(all('高[たか]い', 'i')).toEqual(['高[たか]いです', '高[たか]くないです', '高[たか]い 〜', '高[たか]くて']);
  });
  it('en な : な n’apparaît que devant un nom', () => {
    expect(all('静[しず]か', 'na')).toEqual(['静[しず]かです', '静[しず]かじゃ ありません', '静[しず]かな 〜', '静[しず]かで']);
    expect(adjective('きれい', 'na', 'kunai').jp).toBe('きれいじゃ ありません');
  });
  it('いい devient よ, mais pas ちいさい ni かわいい', () => {
    expect(all('いい', 'i')).toEqual(['いいです', 'よくないです', 'いい 〜', 'よくて']);
    expect(adjective('かっこいい', 'i', 'kunai').jp).toBe('かっこよくないです');
    expect(adjective('ちいさい', 'i', 'kunai').jp).toBe('ちいさくないです');
    expect(adjective('かわいい', 'i', 'te').jp).toBe('かわいくて');
  });
  it('passé, passé négatif, devenir, avoir l’air', () => {
    expect(more('寒[さむ]い', 'i')).toEqual(['寒[さむ]かったです', '寒[さむ]くなかったです', '寒[さむ]く なります', '寒[さむ]そうです']);
    expect(more('静[しず]か', 'na')).toEqual(['静[しず]かでした', '静[しず]かじゃ ありませんでした', '静[しず]かに なります', '静[しず]かそうです']);
    expect(more('いい', 'i')).toEqual(['よかったです', 'よくなかったです', 'よく なります', 'よさそうです']);
    expect(more('かっこいい', 'i')[0]).toBe('かっこよかったです'); expect(more('かわいい', 'i')[0]).toBe('かわいかったです');
  });
  it('« avoir l’air » ne se propose pas pour ce qui se voit déjà', () => {
    for (const [jp, kind] of [['かわいい', 'i'], ['赤[あか]い', 'i'], ['きれい', 'na'], ['ハンサム', 'na'], ['美[うつく]しい', 'i']] as const) expect(adjForms(jp, kind)).not.toContain('sou');
    expect(adjForms('いい', 'i')).toEqual(ADJ_FORM_IDS); expect(adjForms('静[しず]か', 'na')).toContain('sou');
  });
  it('refuse un adjectif en い qui ne finit pas par い', () => { expect(() => adjective('しずか', 'i', 'desu')).toThrow(); });
});

describe('exercices sur les adjectifs', () => {
  it('propose toujours quatre réponses différentes', () => {
    for (const [jp, kind] of [['静[しず]か', 'na'], ['きれい', 'na'], ['元気[げんき]', 'na'], ['いい', 'i'], ['大[おお]きい', 'i']] as const) for (const form of ADJ_FORM_IDS) if (form !== 'desu') for (let n = 0; n < 8; n++)
      expect(new Set(makeAdjForm(jp, kind, form, seededRng(n)).options).size, `${jp} ${form}`).toBe(4);
  });
  it('proposent la bonne forme une seule fois, avec l’erreur classique さむいくない', () => {
    for (const [jp, kind] of [['さむい', 'i'], ['いい', 'i'], ['かっこいい', 'i'], ['きれい', 'na'], ['しずか', 'na']] as const) {
      for (const form of ['kunai', 'nom', 'te', 'katta', 'kunakatta', 'naru', 'sou'] as const) for (let s = 0; s < 20; s++) {
        const q = makeAdjForm(jp, kind, form, seededRng(s));
        expect(q.answer).toBe(adjective(jp, kind, form).jp);
        expect(new Set(q.options).size, `${jp} ${form}`).toBe(q.options.length); expect(q.options.length).toBeGreaterThanOrEqual(3);
        expect(q.options.filter((o) => o === q.answer)).toHaveLength(1);
      }
    }
    const seen = new Set(Array.from({ length: 30 }, (_, s) => makeAdjForm('さむい', 'i', 'kunai', seededRng(s)).options).flat());
    expect(seen).toContain('さむいくないです');
    // Les deux pièges du passé et de l'apparence.
    expect(makeAdjForm('さむい', 'i', 'katta', seededRng(1)).options).toContain('さむいでした'); expect(makeAdjForm('さむい', 'i', 'sou', seededRng(1)).options).toContain('さむいそうです');
    expect(makeAdjForm('いい', 'i', 'sou', seededRng(1)).options).toContain('いいそうです');
  });
  const W = (jp: string, fr: string, scene?: string) => ({ jp, fr, scene }) as { jp: string; fr: string; scene?: 'samui' };
  const pool = [W('寒[さむ]い', 'froid', 'samui'), W('涼[すず]しい', 'frais', 'suzushii'), W('暑[あつ]い', 'chaud', 'atsui'), W('熱[あつ]い', 'brûlant', 'atsui2'), W('長[なが]い', 'long', 'nagai'), W('高[たか]い', 'cher', 'takai'), W('高[たか]い', 'haut', 'takai2'), W('甘[あま]い', 'sucré', 'amai'), W('赤[あか]い', 'rouge', 'akai')];
  it('un dessin ambigu ne met jamais deux bonnes réponses', () => {
    for (let s = 0; s < 80; s++) {
      expect(makeSceneQuiz(pool[0]!, pool, seededRng(s)).options).not.toContain('涼[すず]しい');
      const hot = makeSceneQuiz(pool[2]!, pool, seededRng(s)).options;
      expect(hot).toContain('暑[あつ]い'); expect(hot).not.toContain('熱[あつ]い'); expect(new Set(hot).size).toBe(4);
    }
  });
  it('le contraire : ni le mot lui-même, ni son homonyme', () => {
    for (let s = 0; s < 80; s++) {
      const q = makeOpposite(pool[2]!, pool[0]!, pool, seededRng(s));
      expect(q.answer).toBe('寒[さむ]い'); expect(q.options).toHaveLength(4);
      expect(q.options).not.toContain('暑[あつ]い'); expect(q.options).not.toContain('熱[あつ]い');
    }
  });
  it('deux homonymes ne sont jamais opposés dans le vocabulaire', () => {
    for (let s = 0; s < 80; s++) expect(makeWordQuiz(pool[2]!, pool, 'jp', seededRng(s)).options).not.toContain('brûlant');
  });
});

describe('adjectifs dans une leçon', () => {
  const adj = (l: any): void => { l.vocab.push({ id: 'takai', jp: '高[たか]い', fr: 'cher', adj: 'i', about: 'prix', scene: 'takai', opposite: 'yasui' }, { id: 'yasui', jp: 'やすい', fr: 'pas cher', adj: 'i' }, { id: 'shizuka', jp: 'しずか', fr: 'calme', adj: 'na' }); };
  it('se rangent par contraires, dans les deux sens', () => {
    const lib = pack(adj), get = (id: string) => lib.adjectives().find((e) => e.item.id === id)!;
    expect(lib.adjectives().map((e) => e.item.id)).toEqual(['takai', 'yasui', 'shizuka']);
    expect(lib.opposite(get('takai'))?.item.id).toBe('yasui'); expect(lib.opposite(get('yasui'))?.item.id).toBe('takai'); expect(lib.opposite(get('shizuka'))).toBeUndefined();
  });
  it('s’affichent comme dans le cours : しずか [な]', () => { expect(pack(adj).adjectives().map((e) => taught(e.item))).toEqual(['高[たか]い', 'やすい', 'しずか [な]']); });
  it('se trouvent aussi par leur négation', () => { expect(pack(adj).search('takakunai').map((e) => e.item.id)).toEqual(['takai']); expect(pack(adj).search('yasukatta').map((e) => e.item.id)).toEqual(['yasui']); });
  it.each([
    ['adjectif en い mal formé', (l: any) => { l.vocab.push({ id: 'x', jp: 'しずか', fr: 'calme', adj: 'i' }); }],
    ['contraire absent', (l: any) => { l.vocab.push({ id: 'x', jp: 'たかい', fr: 'cher', adj: 'i', opposite: 'nulle-part' }); }],
    ['verbe et adjectif à la fois', (l: any) => { l.vocab.push({ id: 'x', jp: 'いる', fr: 'être là', adj: 'na', group: 'ichidan' }); }],
    ['partie du corps inconnue', (l: any) => { l.vocab.push({ id: 'x', jp: 'しっぽ', fr: 'queue', part: 'shippo' }); }],
    ['échelle à une seule marche', (l: any) => { l.scales = [{ id: 's', title: 'Degré', start: 'これは', rows: [{ word: 'とても', end: 'たかいです。', fr: 'Très cher.' }] }]; }],
  ])('refuse : %s', (_n, edit) => { expect(() => pack(edit)).toThrow(); });
});

it('échelle : on retrouve le mot qui manque', () => {
  const scale = pack().lessons[0]!.lesson.scales![0]!;
  for (let s = 0; s < 20; s++) {
    const q = makeScaleQuiz(scale, 0, seededRng(s));
    expect(q.answer).toBe('とても'); expect(q.prompt).toBe('これは ＿＿ おおきいです。'); expect(q.options).toHaveLength(4); expect(new Set(q.options).size).toBe(4);
  }
});
