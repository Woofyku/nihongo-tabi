import type { Mesh, V3 } from './fields';
import { CAMERA_DEPTH, type Camera } from './shape';

const VERTEX = `attribute vec3 p, n, c; attribute float w; uniform vec4 turn, lens; uniform vec3 shift; varying vec3 vn, vc; varying float vw, vx;
vec3 spin(vec3 a) { float x = a.x * turn.x + a.z * turn.y, z = -a.x * turn.y + a.z * turn.x; return vec3(x, a.y * turn.z - z * turn.w, a.y * turn.w + z * turn.z); }
void main() { vec3 q = spin(p + shift - vec3(0, lens.x, 0)); float k = lens.w / (lens.w - q.z) / lens.y; vn = spin(n); vc = c; vw = w; vx = p.x; gl_Position = vec4(q.x * k / lens.z, q.y * k, -q.z * .5, 1); }`;
const FRAGMENT = `precision mediump float; varying vec3 vn, vc; varying float vw, vx; uniform float glow, edge, show;
void main() { if (vx > edge) discard; vec3 n = normalize(vn); float d = dot(n, normalize(vec3(-.4, .65, .75))) * .5 + .5; float rim = pow(1. - max(n.z, 0.), 3.);
vec3 base = mix(vc, vec3(.91, .36, .27), clamp(vw, 0., 1.) * glow * .9); vec3 lit = base * mix(vec3(.66, .62, .76), vec3(1.05), smoothstep(.1, .95, d)); gl_FragColor = vec4(mix(lit, vec3(.93, .93, 1.), rim * .28) * show, show); }`;
const PITCH = 0.07;

/** Un maillage posé sur la scène : le personnage, ou un vêtement qui arrive et repart. */
export interface Layer { mesh: Mesh; weights: Float32Array; shift: V3; show: number; goal: { shift: V3; show: number } }
export interface Stage {
  now: { yaw: number; y: number; height: number; glow: number }; goal: { yaw: number; y: number; height: number; glow: number }; calm: boolean;
  /** De près, l'avant-bras levé passerait devant le visage : on ne dessine rien au-delà. */
  edge: number;
  camera(): Camera; draw(): void; reach(yaw: number): void;
  /** L'image d'un maillage seul, centré dans un carré de `size` pixels, vu sous l'angle `yaw` ; `room` : la marge autour. `null` si l'écran a été quitté entre-temps. */
  photo(mesh: Mesh, size: number, yaw: number, room: number): HTMLCanvasElement | null;
  add(mesh: Mesh, from?: V3): Layer; drop(layer: Layer): void; weigh(layer: Layer, weights: Float32Array): void;
}

/** La scène WebGL commune au corps et aux habits : caméra animée, rotation au doigt, plusieurs maillages. `null` sans WebGL. */
export function createStage(canvas: HTMLCanvasElement, frameOf: { y: number; height: number; width?: number }, onFrame?: (c: Camera) => void, onTap?: (x: number, y: number) => void): Stage | null {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
  if (!gl) return null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  type Slot = Record<'p' | 'n' | 'c' | 'w' | 'index', WebGLBuffer | null>;
  const layers = new Map<Layer, Slot>();
  let at: Record<'p' | 'n' | 'c' | 'w', number>, u: Record<'turn' | 'lens' | 'glow' | 'edge' | 'shift' | 'show', WebGLUniformLocation | null>;
  /** Sur un cadre étroit, on recule jusqu'à voir toute la largeur demandée. */
  const { y, height, width = 0 } = frameOf;
  let pending = 0;

  function setup(): void {
    const program = gl!.createProgram();
    for (const [type, source] of [[gl!.VERTEX_SHADER, VERTEX], [gl!.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const s = gl!.createShader(type)!;
      gl!.shaderSource(s, source); gl!.compileShader(s); gl!.attachShader(program, s);
    }
    gl!.linkProgram(program); gl!.useProgram(program);
    const a = (name: string): number => { const i = gl!.getAttribLocation(program, name); gl!.enableVertexAttribArray(i); return i; }, v = (name: string): WebGLUniformLocation | null => gl!.getUniformLocation(program, name);
    at = { p: a('p'), n: a('n'), c: a('c'), w: a('w') }; u = { turn: v('turn'), lens: v('lens'), glow: v('glow'), edge: v('edge'), shift: v('shift'), show: v('show') };
    gl!.enable(gl!.DEPTH_TEST); gl!.enable(gl!.CULL_FACE); gl!.enable(gl!.BLEND); gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA); gl!.clearColor(0, 0, 0, 0);
    for (const layer of layers.keys()) layers.set(layer, upload(layer));
  }
  function upload({ mesh, weights }: Layer): Slot {
    const fill = (kind: number, data: Float32Array | Uint16Array): WebGLBuffer | null => { const b = gl!.createBuffer(); gl!.bindBuffer(kind, b); gl!.bufferData(kind, data as Float32Array<ArrayBuffer>, gl!.STATIC_DRAW); return b; };
    const A = gl!.ARRAY_BUFFER;
    return { p: fill(A, mesh.position), n: fill(A, mesh.normal), c: fill(A, mesh.color), w: fill(A, weights), index: fill(gl!.ELEMENT_ARRAY_BUFFER, mesh.index) };
  }

  const stage: Stage = {
    now: { yaw: calm ? 0 : 0.35, y, height, glow: 0 }, goal: { yaw: 0, y, height, glow: 0 }, calm, edge: 9,
    camera() { const aspect = Math.max(0.1, canvas.clientWidth / Math.max(1, canvas.clientHeight)); return { yaw: stage.now.yaw, pitch: PITCH, y: stage.now.y, height: Math.max(stage.now.height, width / aspect), aspect }; },
    draw: () => { pending ||= requestAnimationFrame(frame); },
    /** Rejoint un angle par le chemin le plus court. */
    reach: (yaw) => { const { now, goal } = stage; goal.yaw = now.yaw + Math.atan2(Math.sin(yaw - now.yaw), Math.cos(yaw - now.yaw)); },
    add(mesh, from) {
      const layer: Layer = { mesh, weights: new Float32Array(mesh.position.length / 3), shift: from && !calm ? [...from] : [0, 0, 0], show: from && !calm ? 0 : 1, goal: { shift: [0, 0, 0], show: 1 } };
      layers.set(layer, upload(layer)); stage.draw(); return layer;
    },
    drop(layer) { const slot = layers.get(layer); layers.delete(layer); if (slot) free(slot); stage.draw(); },
    photo(mesh, size, yaw, room) {
      if (!canvas.clientWidth || !canvas.clientHeight || gl.isContextLost()) return null;
      const lo: V3 = [9, 9, 9], hi: V3 = [-9, -9, -9];
      for (let i = 0; i < mesh.position.length; i++) { const a = i % 3, v = mesh.position[i]!; lo[a] = Math.min(lo[a]!, v); hi[a] = Math.max(hi[a]!, v); }
      const middle = (a: number): number => (lo[a]! + hi[a]!) / 2, [w, h, d] = hi.map((v, a) => v - lo[a]!) as V3, shift: V3 = [-middle(0), 0, -middle(2)];
      const layer: Layer = { mesh, weights: new Float32Array(mesh.position.length / 3), shift, show: 1, goal: { shift, show: 1 } }, slot = upload(layer);
      fit();
      // On dessine dans un coin de la scène, on recopie, puis la scène se redessine aussitôt : rien ne se voit.
      const side = Math.min(size, canvas.width, canvas.height), shot = document.createElement('canvas'); shot.width = shot.height = side;
      paint({ yaw, pitch: PITCH * 2, y: middle(1), height: Math.max(h, w * Math.cos(yaw) + d * Math.abs(Math.sin(yaw))) * room, aspect: 1 }, side, side, [[layer, slot]], 0, 9);
      shot.getContext('2d')!.drawImage(canvas, 0, canvas.height - side, side, side, 0, 0, side, side);
      free(slot); frame(); return shot;
    },
    weigh(layer, weights) { layer.weights = weights; gl.bindBuffer(gl.ARRAY_BUFFER, layers.get(layer)!.w); gl.bufferData(gl.ARRAY_BUFFER, weights as Float32Array<ArrayBuffer>, gl.STATIC_DRAW); },
  };

  const free = (slot: Slot): void => Object.values(slot).forEach((b) => gl.deleteBuffer(b));
  function fit(): void {
    const ratio = Math.min(2, devicePixelRatio), w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  function paint(c: Camera, w: number, h: number, list: [Layer, Slot][], glow: number, edge: number): void {
    gl!.viewport(0, 0, w, h); gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    gl!.uniform4f(u.turn, Math.cos(c.yaw), Math.sin(c.yaw), Math.cos(c.pitch), Math.sin(c.pitch));
    gl!.uniform4f(u.lens, c.y, c.height / 2, c.aspect, CAMERA_DEPTH); gl!.uniform1f(u.glow, glow); gl!.uniform1f(u.edge, edge);
    // Ce qui est transparent se dessine en dernier, par-dessus le reste.
    for (const [l, slot] of list.sort(([a], [b]) => b.show - a.show)) {
      for (const [k, size] of [['p', 3], ['n', 3], ['c', 3], ['w', 1]] as const) { gl!.bindBuffer(gl!.ARRAY_BUFFER, slot[k]); gl!.vertexAttribPointer(at[k], size, gl!.FLOAT, false, 0, 0); }
      gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, slot.index); gl!.uniform3f(u.shift, ...l.shift); gl!.uniform1f(u.show, l.show);
      gl!.drawElements(gl!.TRIANGLES, l.mesh.index.length, gl!.UNSIGNED_SHORT, 0);
    }
  }
  function frame(): void {
    pending = 0;
    if (!canvas.isConnected || gl!.isContextLost()) return;
    const { now, goal } = stage;
    let moving = false;
    const near = (from: number, to: number, pace: number): number => { const gap = to - from; if (calm || Math.abs(gap) < 0.002) return to; moving = true; return from + gap * pace; };
    for (const k of ['yaw', 'y', 'height', 'glow'] as const) now[k] = near(now[k], goal[k], 0.16);
    for (const l of [...layers.keys()]) {
      l.shift = l.shift.map((v, i) => near(v, l.goal.shift[i]!, 0.14)) as V3; l.show = near(l.show, l.goal.show, 0.14);
      if (l.show === 0 && l.goal.show === 0) stage.drop(l);
    }
    fit();
    const c = stage.camera();
    paint(c, canvas.width, canvas.height, [...layers], now.glow, stage.edge);
    onFrame?.(c);
    if (moving) stage.draw();
  }

  setup();
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { setup(); stage.draw(); });
  new ResizeObserver(stage.draw).observe(canvas);
  // Chrome limite le nombre de scènes ouvertes : on libère celle-ci en quittant l'écran.
  addEventListener('hashchange', () => gl.getExtension('WEBGL_lose_context')?.loseContext(), { once: true });

  let last = 0, travel = 0, held = false;
  canvas.addEventListener('pointerdown', (e) => { held = true; last = e.clientX; travel = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!held) return; const dx = e.clientX - last; last = e.clientX; travel += Math.abs(dx); stage.goal.yaw = stage.now.yaw += dx * 0.011; stage.draw(); });
  canvas.addEventListener('pointerup', (e) => { held = false; if (travel < 6) { const r = canvas.getBoundingClientRect(); onTap?.(e.clientX - r.left, e.clientY - r.top); } });
  canvas.addEventListener('pointercancel', () => { held = false; });
  return stage;
}
