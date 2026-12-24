import type { Part } from '../domain/body';
import { CAMERA_DEPTH, ZONES, facing, highlight, meshSteps, project, type Camera, type Mesh, type View } from './shape';

const VERTEX = `attribute vec3 p, n, c; attribute float w; uniform vec4 turn, lens; varying vec3 vn, vc; varying float vw, vx;
vec3 spin(vec3 a) { float x = a.x * turn.x + a.z * turn.y, z = -a.x * turn.y + a.z * turn.x; return vec3(x, a.y * turn.z - z * turn.w, a.y * turn.w + z * turn.z); }
void main() { vec3 q = spin(p - vec3(0, lens.x, 0)); float k = lens.w / (lens.w - q.z) / lens.y; vn = spin(n); vc = c; vw = w; vx = p.x; gl_Position = vec4(q.x * k / lens.z, q.y * k, -q.z * .5, 1); }`;
const FRAGMENT = `precision mediump float; varying vec3 vn, vc; varying float vw, vx; uniform float glow, edge;
void main() { if (vx > edge) discard; vec3 n = normalize(vn); float d = dot(n, normalize(vec3(-.4, .65, .75))) * .5 + .5; float rim = pow(1. - max(n.z, 0.), 3.);
vec3 base = mix(vc, vec3(.91, .36, .27), clamp(vw, 0., 1.) * glow * .9); vec3 lit = base * mix(vec3(.66, .62, .76), vec3(1.05), smoothstep(.1, .95, d)); gl_FragColor = vec4(mix(lit, vec3(.93, .93, 1.), rim * .28), 1); }`;

const FRAMES: Record<View, { y: number; height: number }> = { corps: { y: 1.0, height: 2.24 }, tete: { y: 1.725, height: 0.84 } };
const PITCH = 0.07;

let cached: Promise<Mesh> | null = null;
/** Le maillage n'est calculé qu'une fois, par petites étapes pour garder l'écran fluide. */
const mesh = (): Promise<Mesh> => (cached ??= (async () => {
  const steps = meshSteps();
  for (;;) {
    const s = steps.next();
    if (s.done) return s.value;
    await new Promise((ok) => setTimeout(ok));
  }
})());

export interface Viewer {
  select(part: Part | null): void;
  view(view: View): void;
  turn(): void;
  /** Partie la plus proche d'un point du cadre, en pixels. */
  near(x: number, y: number, view: View): Part | null;
}

/** Affiche le personnage. `onFrame` reçoit la caméra à chaque image, pour placer les repères. Renvoie `null` sans WebGL. */
export async function createViewer(canvas: HTMLCanvasElement, onFrame: (c: Camera) => void, onTap: (x: number, y: number) => void): Promise<Viewer | null> {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
  if (!gl) return null;
  const m = await mesh();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const now = { yaw: 0.35, y: FRAMES.corps.y, height: FRAMES.corps.height, glow: 0 };
  const goal = { yaw: 0, y: FRAMES.corps.y, height: FRAMES.corps.height, glow: 0 };
  if (calm) now.yaw = 0;
  let weights = new Float32Array(m.position.length / 3);
  /** De près, l'avant-bras levé passerait devant le visage : on ne le dessine pas. */
  let edge = 9;
  let slots: { turn: WebGLUniformLocation | null; lens: WebGLUniformLocation | null; glow: WebGLUniformLocation | null; edge: WebGLUniformLocation | null; weight: WebGLBuffer | null };
  let pending = 0;

  function setup(): void {
    const program = gl!.createProgram();
    for (const [type, source] of [[gl!.VERTEX_SHADER, VERTEX], [gl!.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const s = gl!.createShader(type)!;
      gl!.shaderSource(s, source); gl!.compileShader(s); gl!.attachShader(program, s);
    }
    gl!.linkProgram(program); gl!.useProgram(program);
    const feed = (name: string, data: Float32Array, size: number): WebGLBuffer | null => {
      const buffer = gl!.createBuffer(), at = gl!.getAttribLocation(program, name);
      gl!.bindBuffer(gl!.ARRAY_BUFFER, buffer); gl!.bufferData(gl!.ARRAY_BUFFER, data, gl!.STATIC_DRAW);
      gl!.enableVertexAttribArray(at); gl!.vertexAttribPointer(at, size, gl!.FLOAT, false, 0, 0);
      return buffer;
    };
    feed('p', m.position, 3); feed('n', m.normal, 3); feed('c', m.color, 3);
    const weight = feed('w', weights, 1);
    gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, gl!.createBuffer()); gl!.bufferData(gl!.ELEMENT_ARRAY_BUFFER, m.index, gl!.STATIC_DRAW);
    gl!.enable(gl!.DEPTH_TEST); gl!.enable(gl!.CULL_FACE); gl!.clearColor(0, 0, 0, 0);
    slots = { turn: gl!.getUniformLocation(program, 'turn'), lens: gl!.getUniformLocation(program, 'lens'), glow: gl!.getUniformLocation(program, 'glow'), edge: gl!.getUniformLocation(program, 'edge'), weight };
  }
  const camera = (): Camera => ({ yaw: now.yaw, pitch: PITCH, y: now.y, height: now.height, aspect: canvas.clientWidth / Math.max(1, canvas.clientHeight) });

  function frame(): void {
    pending = 0;
    if (!canvas.isConnected || gl!.isContextLost()) return;
    let moving = false;
    for (const k of ['yaw', 'y', 'height', 'glow'] as const) {
      const gap = goal[k] - now[k];
      if (calm || Math.abs(gap) < 0.002) now[k] = goal[k]; else { now[k] += gap * 0.16; moving = true; }
    }
    const ratio = Math.min(2, devicePixelRatio), w = Math.round(canvas.clientWidth * ratio), hgt = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== w || canvas.height !== hgt) { canvas.width = w; canvas.height = hgt; }
    const c = camera();
    gl!.viewport(0, 0, w, hgt); gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    gl!.uniform4f(slots.turn, Math.cos(c.yaw), Math.sin(c.yaw), Math.cos(c.pitch), Math.sin(c.pitch));
    gl!.uniform4f(slots.lens, c.y, c.height / 2, c.aspect, CAMERA_DEPTH); gl!.uniform1f(slots.glow, now.glow); gl!.uniform1f(slots.edge, edge);
    gl!.drawElements(gl!.TRIANGLES, m.index.length, gl!.UNSIGNED_SHORT, 0);
    onFrame(c);
    if (moving) draw();
  }
  const draw = (): void => { pending ||= requestAnimationFrame(frame); };

  setup();
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { setup(); draw(); });
  new ResizeObserver(draw).observe(canvas);
  // Chrome limite le nombre de scènes ouvertes : on libère celle-ci en quittant l'écran.
  addEventListener('hashchange', () => gl.getExtension('WEBGL_lose_context')?.loseContext(), { once: true });

  let last = 0, travel = 0, held = false;
  canvas.addEventListener('pointerdown', (e) => { held = true; last = e.clientX; travel = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!held) return; const dx = e.clientX - last; last = e.clientX; travel += Math.abs(dx); goal.yaw = now.yaw += dx * 0.011; draw(); });
  canvas.addEventListener('pointerup', (e) => { held = false; if (travel < 6) { const r = canvas.getBoundingClientRect(); onTap(e.clientX - r.left, e.clientY - r.top); } });
  canvas.addEventListener('pointercancel', () => { held = false; });
  draw();

  /** Rejoint un angle par le chemin le plus court. */
  const reach = (yaw: number): void => { goal.yaw = now.yaw + Math.atan2(Math.sin(yaw - now.yaw), Math.cos(yaw - now.yaw)); };
  return {
    select(part) {
      if (part) {
        weights = new Float32Array(highlight(m, part));
        gl.bindBuffer(gl.ARRAY_BUFFER, slots.weight); gl.bufferData(gl.ARRAY_BUFFER, weights, gl.STATIC_DRAW);
        const n = ZONES[part].normal;
        now.glow = calm ? 1 : 0.2;
        // Une partie cachée, comme le dos, fait tourner le personnage.
        if (facing({ ...camera(), yaw: goal.yaw }, n) < 0.2) reach(Math.atan2(-n[0], n[2]));
      }
      goal.glow = part ? 1 : 0; draw();
    },
    view(v) { goal.y = FRAMES[v].y; goal.height = FRAMES[v].height; edge = v === 'tete' ? 0.34 : 9; reach(0); draw(); },
    turn() { goal.yaw += Math.PI; draw(); },
    near(x, y, v) {
      const c = camera();
      let best: Part | null = null, far = 44;
      for (const [part, z] of Object.entries(ZONES) as [Part, (typeof ZONES)[Part]][]) {
        if (z.view !== v || facing(c, z.normal) < 0) continue;
        const [px, py] = project(c, z.anchor);
        const d = Math.hypot(((px + 1) / 2) * canvas.clientWidth - x, ((1 - py) / 2) * canvas.clientHeight - y);
        if (d < far) { far = d; best = part; }
      }
      return best;
    },
  };
}
export { ZONES, facing, project };
export type { Camera, View };
