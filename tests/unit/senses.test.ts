import { describe, expect, it } from 'vitest';
import { FORM_IDS, FORMS } from '../../src/domain/conjugation';
import { GARMENTS, GARMENT_IDS, garment, makeGarmentQuiz, makeWearQuiz, makeWornQuiz, putOn, removing, wearing } from '../../src/domain/clothes';
import { seededRng } from '../../src/domain/exercises';
import { toKana, toSurface } from '../../src/domain/japanese';
import { SHEETS, makeSenseQuiz } from '../../src/domain/senses';

const bare = (s: string): boolean => /[々\u3400-\u9fff]/.test(toKana(s));

describe('formes et leurs idées', () => {
  it('て います a trois idées, た en a quatre, avec leur schéma', () => {
    const three = (id: string) => SHEETS.find((s) => s.id === id)!.senses;
    expect(three('te-imasu').map((s) => s.name)).toEqual(['Action en cours', 'État qui dure', 'Habitude']);
    expect(three('ta').map((s) => s.name)).toEqual(['Passé familier', 'Expérience', 'Entre autres', 'Conseiller']); expect(three('nai').map((s) => s.name)).toContain('Déconseiller');
    for (const s of [...three('te-imasu'), ...three('ta').slice(0, 3), ...three('nom')]) expect(s.moment).toBeTruthy();
  });
  it('phrases : furigana partout, mot surligné présent, et bien à la forme annoncée', () => {
    for (const sheet of SHEETS) {
      expect(new Set(sheet.senses.map((s) => s.id)).size).toBe(sheet.senses.length);
      for (const s of sheet.senses) {
        expect(FORM_IDS).toContain(s.form); expect(s.examples.length).toBeGreaterThan(1); expect(bare(s.clue + s.name), s.clue).toBe(false);
        const tail = toKana(FORMS[s.form].tail).replaceAll(' ', '').replace('いいです', 'いいです');
        for (const e of s.examples) {
          // Devant un nom, le verbe surligné est suivi du nom, sans rien entre les deux.
          if (sheet.id === 'nom') expect(e.jp.slice(e.jp.indexOf(e.key) + e.key.length), e.jp).toMatch(/^ [^はがをにで、。]/);
          expect(e.jp).toContain(e.key); expect(e.key).not.toBe(''); expect(bare(e.jp), e.jp).toBe(false); expect(/。$/.test(e.jp)).toBe(true);
          if (tail) expect(toKana(e.key).replaceAll(' ', ''), e.jp).toContain(tail);
        }
      }
    }
  });
  it('exercice : l’idée juste parmi celles de la même forme', () => {
    for (const sheet of SHEETS) for (const s of sheet.senses) for (const e of s.examples) for (let i = 0; i < 4; i++) {
      const q = makeSenseQuiz(sheet, s, e, seededRng(i));
      expect(q.options).toContain(q.answer); expect(new Set(q.options).size).toBe(Math.min(4, sheet.senses.length));
    }
    const teimasu = SHEETS[0]!; expect(makeSenseQuiz(teimasu, teimasu.senses[0]!, teimasu.senses[0]!.examples[0]!, seededRng(1)).ask).toContain('て います');
  });
});

describe('habits', () => {
  it('chaque vêtement a son verbe', () => {
    expect(GARMENTS.map((g) => g.id).sort()).toEqual([...GARMENT_IDS].sort());
    const say = (id: (typeof GARMENT_IDS)[number]) => toSurface(wearing(garment(id), 'masu'));
    expect([say('boushi'), say('megane'), say('kutsu'), say('seetaa'), say('nekutai')]).toEqual(['帽子を かぶります', 'めがねを かけます', '靴を はきます', 'セーターを 着ます', 'ネクタイを つけます']);
    expect([say('herumetto'), say('iyaringu'), say('suutsu'), say('kasa')]).toEqual(['ヘルメットを かぶります', 'イヤリングを つけます', 'スーツを 着ます', '傘を 持ちます']);
    expect(toKana(wearing(garment('kutsu'), 'teimasu'))).toBe('くつを はいています');
    expect([removing(garment('kutsu')), removing(garment('megane')), removing(garment('iyaringu')), removing(garment('kasa'))].map(toKana)).toEqual(['くつを ぬぎます', 'めがねを とります', 'イヤリングを とります', 'かさを おきます']);
    for (const g of GARMENTS) expect(bare(`${g.jp}${g.note ?? ''}`), g.id).toBe(false);
  });
  it('on ne porte pas deux choses au même endroit', () => {
    expect(putOn(['zubon', 'kutsu'], 'sukaato')).toEqual(['kutsu', 'sukaato']); expect(putOn(['sukaato', 'seetaa', 'boushi'], 'kimono')).toEqual(['boushi', 'kimono']);
    expect(putOn(['kimono'], 'zubon')).toEqual(['zubon']); expect(putOn(['shatsu'], 'nekutai')).toEqual(['shatsu', 'nekutai']); expect(putOn(['shatsu'], 'shatsu')).toEqual(['shatsu']);
    expect(putOn(['boushi', 'megane'], 'herumetto')).toEqual(['megane', 'herumetto']); expect(putOn(['shatsu', 'nekutai', 'zubon'], 'suutsu')).toEqual(['shatsu', 'nekutai', 'suutsu']); expect(putOn(['suutsu'], 'kimono')).toEqual(['kimono']);
  });
  it('exercices : réponses distinctes, une seule juste', () => {
    for (const g of GARMENTS) for (let i = 0; i < 6; i++) for (const q of [makeWearQuiz(g, seededRng(i)), makeWornQuiz(g, seededRng(i)), makeGarmentQuiz(g, 'jp', seededRng(i)), makeGarmentQuiz(g, 'fr', seededRng(i))]) {
      expect(new Set(q.options).size).toBe(q.options.length); expect(q.options).toContain(q.answer); expect(q.options.length).toBeGreaterThan(2);
    }
  });
});
