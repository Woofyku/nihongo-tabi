import Phaser from 'phaser';
import { LOOKS, T, drawGate, drawMarker, drawPerson, drawTile, type Facing } from './art';
import { GATES, HEIGHT, MAP, NPCS, START, WIDTH, adjacent, findPath, pathToNpc, walkable, type Tile } from './map';

export interface StationEvents { onMove(at: Tile): void; onNear(slot: number | null): void; onTalk(slot: number): void }
export interface StationState { position: Tile | null; open: number[]; target: number | null; slots: number[] }
export interface Station { set(state: Pick<StationState, 'open' | 'target' | 'slots'>): void; goTo(slot: number): void; lock(on: boolean): void; restart(): void; destroy(): void }

const STEP_MS = 135;
const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
};

class StationScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Image;
  private marker!: Phaser.GameObjects.Image;
  private gates = new Map<number, Phaser.GameObjects.Image>();
  private people = new Map<number, Phaser.GameObjects.Image>();
  private path: Tile[] = [];
  private talkTo: number | null = null;
  private moving = false;
  private locked = false;
  private steps = 0;
  private held = new Set<string>();
  private at: Tile;

  constructor(private state: StationState, private readonly events_: StationEvents) {
    super('station');
    const p = state.position;
    this.at = p && walkable(p, state.open) && findPath(START, p, state.open) ? { ...p } : { ...START };
  }

  create(): void {
    this.texture('ground', WIDTH * T, HEIGHT * T, (c) => MAP.forEach((row, y) => [...row].forEach((ch, x) => {
      c.save(); c.translate(x * T, y * T); drawTile(c, ch, x, y); c.restore();
    })));
    this.add.image(0, 0, 'ground').setOrigin(0);
    for (const [g, t] of Object.entries(GATES)) {
      for (const open of [true, false]) this.texture(`gate${g}${open}`, T, T, (c) => drawGate(c, Number(g), open));
      this.gates.set(Number(g), this.add.image(t.x * T, t.y * T, `gate${g}false`).setOrigin(0).setDepth(t.y * T));
    }
    for (const who of Object.keys(LOOKS)) {
      for (const f of ['down', 'up', 'side'] as Facing[]) {
        for (const s of [0, 1, 2]) this.texture(`${who}-${f}-${s}`, T, 20, (c) => drawPerson(c, LOOKS[who]!, f, s));
      }
    }
    this.texture('marker', 12, 13, drawMarker);
    for (const [n, t] of Object.entries(NPCS)) this.people.set(Number(n), this.person(`n${n}-down-0`, t));
    this.player = this.person('player-up-0', this.at);
    this.marker = this.add.image(0, 0, 'marker').setOrigin(0.5, 1).setDepth(9999);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.tweens.add({ targets: this.marker, scaleY: 0.85, yoyo: true, repeat: -1, duration: 420 });

    const cam = this.cameras.main;
    cam.setBounds(0, 0, WIDTH * T, HEIGHT * T).startFollow(this.player, true, 0.2, 0.2).setBackgroundColor('#26334a');
    const fit = (): void => { cam.setZoom(Math.max(2, Math.ceil(this.scale.width / (WIDTH * T)), Math.round(this.scale.width / 150))); };
    this.scale.on('resize', fit); fit();

    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.locked || p.getDistance() > 24) return;
      const w = cam.getWorldPoint(p.x, p.y);
      this.tap({ x: Math.floor(w.x / T), y: Math.floor(w.y / T) });
    });
    this.apply();
    this.arrived();
  }

  private texture(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): void {
    if (this.textures.exists(key)) return;
    const t = this.textures.createCanvas(key, w, h)!;
    draw(t.getContext()); t.refresh();
  }
  private person(key: string, t: Tile): Phaser.GameObjects.Image {
    return this.add.image(t.x * T, t.y * T - 6, key).setOrigin(0).setDepth(t.y * T + 1);
  }

  private tap(t: Tile): void {
    // La tête d'un personnage dépasse sur la case du dessus : on tolère une case.
    const slot = this.state.slots.find((s) => NPCS[s]!.x === t.x && (NPCS[s]!.y === t.y || NPCS[s]!.y - 1 === t.y));
    if (slot) return this.goTo(slot);
    this.talkTo = null;
    this.path = findPath(this.at, t, this.state.open) ?? [];
  }
  goTo(slot: number): void {
    const path = pathToNpc(this.at, slot, this.state.open);
    if (!path) return;
    this.path = path; this.talkTo = slot;
  }
  lock(on: boolean): void { this.locked = on; this.held.clear(); if (on) { this.path = []; this.talkTo = null; } }
  key(name: string, down: boolean): boolean {
    if (this.locked || !(name in KEYS)) return false;
    if (down) { this.held.add(name); this.path = []; this.talkTo = null; } else this.held.delete(name);
    return true;
  }
  set(s: Pick<StationState, 'open' | 'target' | 'slots'>): void { Object.assign(this.state, s); if (this.player) { this.apply(); this.arrived(); } }
  restart(): void { this.at = { ...START }; this.path = []; this.player?.setPosition(START.x * T, START.y * T - 6).setDepth(START.y * T + 1); this.events_.onMove(this.at); }

  private apply(): void {
    this.gates.forEach((img, g) => img.setTexture(`gate${g}${this.state.open.includes(g)}`));
    this.people.forEach((img, n) => img.setVisible(this.state.slots.includes(n)));
    const t = this.state.target ? NPCS[this.state.target]! : null;
    this.marker.setVisible(!!t);
    if (t) this.marker.setPosition(t.x * T + 8, t.y * T - 7);
  }

  override update(): void {
    if (this.moving) return;
    let next: Tile | undefined;
    if (!this.locked) {
      const dir = [...this.held].at(-1);
      if (dir) {
        const [dx, dy] = KEYS[dir]!;
        this.face(dx, dy, 0);
        const t = { x: this.at.x + dx, y: this.at.y + dy };
        if (walkable(t, this.state.open)) next = t;
      } else next = this.path.shift();
    }
    if (next) return this.step(next);
    if (this.talkTo !== null) {
      const slot = this.talkTo; this.talkTo = null;
      if (adjacent(this.at, NPCS[slot]!)) { this.face(NPCS[slot]!.x - this.at.x, NPCS[slot]!.y - this.at.y, 0); this.events_.onTalk(slot); }
    }
  }
  private face(dx: number, dy: number, step: number): void {
    const f: Facing = dx ? 'side' : dy < 0 ? 'up' : 'down';
    this.player.setTexture(`player-${f}-${step}`).setFlipX(dx > 0);
  }
  private step(to: Tile): void {
    const dx = to.x - this.at.x, dy = to.y - this.at.y;
    this.moving = true; this.steps++;
    this.face(dx, dy, 1 + (this.steps % 2));
    this.player.setDepth(Math.max(to.y, this.at.y) * T + 1);
    this.tweens.add({
      targets: this.player, x: to.x * T, y: to.y * T - 6, duration: STEP_MS,
      onComplete: () => { this.moving = false; this.at = to; this.face(dx, dy, 0); this.player.setDepth(to.y * T + 1); this.arrived(); },
    });
  }
  private arrived(): void {
    this.events_.onMove(this.at);
    this.events_.onNear(this.state.slots.find((s) => adjacent(this.at, NPCS[s]!)) ?? null);
  }
}

export function createStation(parent: HTMLElement, state: StationState, events: StationEvents): Station {
  const scene = new StationScene(state, events);
  const game = new Phaser.Game({
    // Canvas : en WebGL, le décor devenait noir sous le panneau de conversation.
    type: Phaser.CANVAS, parent, scene, pixelArt: true, banner: false, disableContextMenu: true, backgroundColor: '#26334a',
    scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
    audio: { noAudio: true }, input: { keyboard: false },
  });
  const key = (down: boolean) => (e: KeyboardEvent): void => { if (scene.key(e.key, down)) e.preventDefault(); };
  const down = key(true), up = key(false);
  addEventListener('keydown', down); addEventListener('keyup', up);
  return {
    set: (s) => scene.set(s), goTo: (s) => scene.goTo(s), lock: (on) => scene.lock(on), restart: () => scene.restart(),
    destroy: () => { removeEventListener('keydown', down); removeEventListener('keyup', up); game.destroy(true); },
  };
}
