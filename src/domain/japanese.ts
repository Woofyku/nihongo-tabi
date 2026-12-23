/** Notation des furigana : `飲[の]む`. Le crochet porte la lecture des kanji qui le précèdent. */
export interface RubyPart { text: string; ruby?: string }

const RUBY = /([0-9０-９々〆ヶ\u3400-\u9fff]+)\[([\u3041-\u309fー\u30a0-\u30ff]+)\]/g;

export function parseRuby(source: string): RubyPart[] {
  const parts: RubyPart[] = [];
  let last = 0;
  for (const m of source.matchAll(RUBY)) {
    if (m.index > last) parts.push({ text: source.slice(last, m.index) });
    parts.push({ text: m[1]!, ruby: m[2]! });
    last = m.index + m[0].length;
  }
  if (last < source.length) parts.push({ text: source.slice(last) });
  return parts;
}

export const toSurface = (s: string): string => parseRuby(s).map((p) => p.text).join('');
export const toKana = (s: string): string => parseRuby(s).map((p) => p.ruby ?? p.text).join('');
