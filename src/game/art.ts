/** Pixel art dessiné par le code : aucune image à télécharger. */
type Ctx = CanvasRenderingContext2D;
export const T = 16;
const C = {
  floor: '#e9e3d3', floorLine: '#dcd4c0', corridor: '#d5dcdf', corridorLine: '#c5ced2', shop: '#f6f7f3', shopLine: '#e2e6e1',
  wall: '#26334a', wallTop: '#33435f', wallTile: '#f4f1e8', green: '#1f8a4c', red: '#d8442f', yellow: '#f2b705', ink: '#1d2433',
  wood: '#b9824f', woodDark: '#8d5f37', steel: '#9aa7b2', steelDark: '#6d7a86', glass: '#a9d3e0', leaf: '#3f9a5b', leafDark: '#2b7343',
};
const r = (c: Ctx, color: string, x: number, y: number, w: number, h: number): void => { c.fillStyle = color; c.fillRect(x, y, w, h); };

function floor(c: Ctx, base: string, line: string): void {
  r(c, base, 0, 0, T, T); r(c, line, 0, 15, T, 1); r(c, line, 15, 0, 1, T);
}
const ground = (c: Ctx, y: number): void => {
  if (y < 6) floor(c, C.shop, C.shopLine); else if (y < 15) floor(c, C.corridor, C.corridorLine); else floor(c, C.floor, C.floorLine);
};

export function drawTile(c: Ctx, ch: string, x: number, y: number): void {
  if ('.@1234'.includes(ch)) return ground(c, y);
  switch (ch) {
    case '#':
      r(c, C.wallTop, 0, 0, T, T); r(c, C.wall, 0, 0, T, 2);
      if (x > 0 && x < 14) { r(c, C.wallTile, 0, 7, T, 9); r(c, C.green, 0, 7, T, 2); r(c, '#ddd6c4', 7, 9, 1, 7); r(c, '#cfc7b3', 0, 15, T, 1); }
      return;
    case 'g': case 't':
      ground(c, y);
      if (ch === 'g') { r(c, C.glass, 0, 2, T, 11); r(c, '#d9f0f5', 3, 3, 2, 8); r(c, '#d9f0f5', 6, 3, 1, 8); r(c, C.steelDark, 0, 1, T, 1); r(c, C.green, 0, 12, T, 2); r(c, C.steelDark, 0, 14, T, 1); }
      else if (x % 2) { r(c, C.steelDark, 3, 3, 10, 12); r(c, C.steel, 3, 1, 10, 11); r(c, C.ink, 5, 3, 6, 3); r(c, C.green, 6, 4, 4, 1); r(c, C.yellow, 5, 8, 6, 1); }
      else { r(c, C.steelDark, 0, 8, T, 3); r(c, C.steel, 0, 7, T, 2); }
      return;
    case 'k': {
      ground(c, y); r(c, C.steelDark, 0, 1, T, 14); r(c, '#fff', 1, 2, 14, 12);
      const goods = [C.red, C.yellow, C.green, '#3b78c4', '#e58fb0', '#f08a3c'];
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 4; i++) r(c, goods[(x * 5 + y * 3 + row * 2 + i) % 6]!, 2 + i * 3, 3 + row * 4, 2, 3);
        r(c, C.steel, 1, 6 + row * 4, 14, 1);
      }
      return;
    }
    case 'h': ground(c, y); r(c, C.woodDark, 0, 5, T, 11); r(c, C.wood, 0, 3, T, 6); r(c, '#d8a873', 0, 3, T, 1); if (x === 7) { r(c, C.ink, 4, 0, 8, 5); r(c, C.glass, 5, 1, 6, 3); } return;
    case 'c': ground(c, y); r(c, C.green, 0, 6, T, 10); r(c, C.wallTile, 0, 3, T, 5); r(c, '#fff', 0, 3, T, 1); r(c, '#176b3a', 0, 14, T, 2); return;
    case 'b': ground(c, y); r(c, C.woodDark, 1, 12, 2, 3); r(c, C.woodDark, 13, 12, 2, 3); r(c, C.wood, 0, 4, T, 3); r(c, C.wood, 0, 8, T, 4); r(c, '#d8a873', 0, 8, T, 1); return;
    case 'p':
      ground(c, y); r(c, C.woodDark, 5, 11, 6, 4); r(c, C.wood, 4, 10, 8, 2);
      r(c, C.leafDark, 3, 4, 10, 6); r(c, C.leaf, 4, 2, 8, 6); r(c, C.leaf, 2, 5, 3, 3); r(c, '#6cc083', 6, 3, 2, 2); r(c, '#6cc083', 10, 5, 1, 2); return;
    case 'm':
      ground(c, y); r(c, C.ink, 1, 0, 14, 16); r(c, C.red, 2, 0, 12, 15); r(c, C.glass, 3, 2, 10, 6);
      [C.green, C.yellow, '#3b78c4', '#fff'].forEach((k, i) => r(c, k, 4 + i * 2, 3, 1, 4)); r(c, C.ink, 4, 11, 8, 2); r(c, C.yellow, 11, 9, 2, 1); return;
    case 'y':
      floor(c, C.floor, C.floorLine); r(c, C.yellow, 0, 3, T, 9);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) r(c, '#d79f00', 2 + i * 5, 5 + j * 4, 2, 2);
      return;
    case '=':
      r(c, '#5d5a57', 0, 0, T, T); r(c, '#746f6a', 2, 2, 2, 1); r(c, '#746f6a', 9, 12, 2, 1); r(c, '#6b4a33', 4, 1, 3, 14); r(c, '#6b4a33', 12, 1, 3, 14);
      r(c, C.steel, 0, y === 24 ? 5 : 9, T, 2); r(c, C.steelDark, 0, y === 24 ? 7 : 11, T, 1); return;
    default: ground(c, y);
  }
}

export function drawGate(c: Ctx, gate: number, open: boolean): void {
  if (gate === 1) {
    if (open) { r(c, C.red, 0, 5, 2, 6); r(c, C.red, 14, 5, 2, 6); r(c, C.green, 6, 1, 4, 1); } else { r(c, C.red, 0, 5, T, 6); r(c, '#fff', 3, 7, 10, 2); r(c, '#a82f1e', 0, 10, T, 1); }
  } else if (gate === 2) {
    if (open) { r(c, C.woodDark, 0, 0, 2, T); r(c, C.woodDark, 14, 0, 2, T); } else { r(c, C.woodDark, 0, 0, T, T); r(c, C.wood, 1, 1, 6, 14); r(c, C.wood, 9, 1, 6, 14); r(c, C.glass, 2, 3, 4, 5); r(c, C.glass, 10, 3, 4, 5); r(c, C.yellow, 6, 10, 1, 2); r(c, C.yellow, 9, 10, 1, 2); }
  } else if (open) { r(c, C.glass, 0, 2, 2, 12); r(c, C.glass, 14, 2, 2, 12); } else {
    r(c, C.steelDark, 0, 1, T, 14); r(c, C.glass, 1, 2, 6, 11); r(c, C.glass, 9, 2, 6, 11); r(c, '#d9f0f5', 3, 3, 1, 8); r(c, '#d9f0f5', 11, 3, 1, 8); r(c, C.red, 6, 6, 4, 3);
  }
}

export interface Look { hair: string; skin: string; top: string; topDark: string; legs: string; hat?: string; bag?: string }
export const LOOKS: Record<string, Look> = {
  player: { hair: '#4a2f27', skin: '#f3c9a5', top: C.red, topDark: '#a82f1e', legs: '#2f4a7a', bag: C.yellow },
  n1: { hair: '#1f1b22', skin: '#f3c9a5', top: '#22406e', topDark: '#172d50', legs: '#1d2433', hat: '#22406e' },
  n2: { hair: '#6a6f78', skin: '#e8b88f', top: '#6b7280', topDark: '#4b515c', legs: '#363b45', bag: C.woodDark },
  n3: { hair: '#1f1b22', skin: '#dba67c', top: C.green, topDark: '#176b3a', legs: '#1d2433', hat: C.green },
  n4: { hair: '#7a3f22', skin: '#f3c9a5', top: '#3b78c4', topDark: '#fff', legs: '#444b58' },
};
export type Facing = 'down' | 'up' | 'side';

/** Un personnage de 16 × 20 pixels. `step` : 0 à l'arrêt, 1 et 2 en marche. */
export function drawPerson(c: Ctx, k: Look, facing: Facing, step: number): void {
  const y = step ? 1 : 0;
  c.fillStyle = 'rgba(29,36,51,.22)'; c.fillRect(3, 18, 10, 2);
  if (facing === 'side') { r(c, k.legs, step === 1 ? 4 : 6, 14, 3, 5); r(c, k.legs, step === 1 ? 9 : 7, 14, 3, 5); } else {
    r(c, k.legs, 5, 14, 3, step === 1 ? 4 : 5); r(c, k.legs, 8, 14, 3, step === 2 ? 4 : 5);
  }
  r(c, k.top, 4, 9 + y, 8, 6); r(c, k.topDark, 4, 13 + y, 8, 1);
  if (facing !== 'side') { r(c, k.topDark, 3, 10 + y, 1, 4); r(c, k.topDark, 12, 10 + y, 1, 4); r(c, k.skin, 3, 13 + y, 1, 1); r(c, k.skin, 12, 13 + y, 1, 1); } else { r(c, k.topDark, 7, 10 + y, 2, 4); r(c, k.skin, 7, 13 + y, 2, 1); }
  if (k.bag && facing === 'up') { r(c, k.bag, 5, 9 + y, 6, 5); r(c, C.ink, 7, 11 + y, 2, 1); }
  if (k.bag && facing === 'side') r(c, k.bag, 11, 9 + y, 2, 5);
  // tête
  r(c, k.hair, 3, 1 + y, 10, 7); r(c, k.hair, 4, y, 8, 1);
  if (facing === 'down') { r(c, k.skin, 4, 4 + y, 8, 5); r(c, k.hair, 4, 3 + y, 8, 2); r(c, C.ink, 5, 6 + y, 1, 2); r(c, C.ink, 10, 6 + y, 1, 2); r(c, '#e79a84', 4, 8 + y, 1, 1); r(c, '#e79a84', 11, 8 + y, 1, 1); }
  if (facing === 'side') { r(c, k.skin, 3, 4 + y, 6, 5); r(c, k.hair, 3, 2 + y, 8, 2); r(c, C.ink, 4, 6 + y, 1, 2); }
  if (facing === 'up') r(c, k.hair, 4, 7 + y, 8, 2);
  if (k.hat) { r(c, k.hat, 3, y, 10, 3); r(c, C.yellow, 7, 1 + y, 2, 1); r(c, C.ink, facing === 'side' ? 1 : 3, 3 + y, facing === 'side' ? 8 : 10, 1); }
}

export function drawMarker(c: Ctx): void {
  r(c, C.ink, 1, 0, 10, 11); r(c, C.ink, 4, 11, 4, 2); r(c, C.yellow, 2, 1, 8, 9); r(c, C.ink, 5, 2, 2, 4); r(c, C.ink, 5, 7, 2, 2);
}
