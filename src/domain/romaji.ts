/** Chaque kana et son écriture latine. */
export const T: Record<string, string> = {};
const row = (kana: string, latin: string): void => { latin.split(' ').forEach((l, i) => { T[[...kana][i]!] = l; }); };
row('あいうえお', 'a i u e o'); row('かきくけこ', 'ka ki ku ke ko'); row('がぎぐげご', 'ga gi gu ge go');
row('さしすせそ', 'sa shi su se so'); row('ざじずぜぞ', 'za ji zu ze zo'); row('たちつてと', 'ta chi tsu te to');
row('だぢづでど', 'da ji zu de do'); row('なにぬねの', 'na ni nu ne no'); row('はひふへほ', 'ha hi fu he ho');
row('ばびぶべぼ', 'ba bi bu be bo'); row('ぱぴぷぺぽ', 'pa pi pu pe po'); row('まみむめも', 'ma mi mu me mo');
row('やゆよ', 'ya yu yo'); row('らりるれろ', 'ra ri ru re ro'); row('わをんゔ', 'wa o n vu'); row('ぁぃぅぇぉ', 'a i u e o');
const LONG: Record<string, string> = { a: 'ā', i: 'ī', u: 'ū', e: 'ē', o: 'ō' };
/** Voyelle changée par un petit kana, pour les sons étrangers : ティ, ウェ, ツァ… */
const FOREIGN: Record<string, string> = { u: 'w', to: 't', do: 'd', tsu: 'ts' };
export const SMALL: Record<string, string> = { ゃ: 'a', ゅ: 'u', ょ: 'o' };

/** Écriture d'une phrase telle qu'on la prononce : は et へ en fin de mot se lisent わ et え. */
export const spoken = (kana: string): string =>
  kana.replace(/(?<=[^は\s、。])は(?=[\s、。]|$)/g, 'わ').replace(/(?<=[^\s、。])へ(?=[\s、。]|$)/g, 'え');

/** Hepburn simple, pour l'aide à la lecture et la recherche. */
export function toRomaji(kana: string): string {
  const s = kana.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  let out = '';
  let double = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (c === 'っ') { double = true; continue; }
    if (c === 'ー') { out = out.replace(/[aiueo]$/, (v) => LONG[v]!); continue; }
    if (c === '、' || c === '。') { out += c === '。' ? '.' : ', '; continue; }
    let r = T[c] ?? c;
    const next = s[i + 1] ?? '', small = next !== '' && 'ぁぃぅぇぉゃゅょ'.includes(next), y = small ? SMALL[next] : undefined;
    if (!small) { /* le cas courant : aucun petit kana à fondre dans le son */ }
    else if (y && r.endsWith('i')) { r = /^(sh|ch|j)/.test(r) ? r.slice(0, -1) + y : `${r.slice(0, -1)}y${y}`; i++; }
    else if (c === 'で' && s[i + 1] === 'ゅ') { r = 'dyu'; i++; }
    else if (r in FOREIGN && /[ぁぃぅぇぉ]/.test(s[i + 1] ?? '')) { r = FOREIGN[r]! + T[s[i + 1]!]!; i++; }
    else if (/[ぁぃぇぉ]/.test(s[i + 1] ?? '') && /^(fu|vu|shi|chi|ji|te|de)$/.test(r)) { r = r.replace(/[aiueo]$/, '') + T[s[i + 1]!]!; i++; }
    if (double && /^[a-z]/.test(r)) { r = (r.startsWith('ch') ? 't' : r[0]!) + r; }
    double = false;
    if (s[i - 1] === 'ん' && /^[aiueoy]/.test(r)) r = `'${r}`;
    out += r;
  }
  return out;
}
