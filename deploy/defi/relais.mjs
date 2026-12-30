/**
 * Le relais du défi à deux : il donne les mêmes questions aux deux téléphones, note qui répond juste et en combien de temps.
 * Rien n'est écrit sur le disque, et une partie oubliée s'efface. Aucune dépendance : `node relais.mjs` suffit.
 *
 *   POST defi/                    { questions }                    → { code, token }
 *   POST defi/<code>/rejoindre                                     → { token }
 *   GET  defi/<code>/suivre?token=…                                → l'état de la partie, à chaque changement
 *   POST defi/<code>/repondre     { token, index, choice, ms }
 *   POST defi/<code>/encore       { token, questions? }            revanche, quand les deux l'ont demandée
 *   POST defi/<code>/quitter      { token }
 */
import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

const RULES = {
  countdown: 3000, answer: 20_000, reveal: 4500, beat: 15_000,
  /** Une partie sans personne, puis une partie que rien ne fait plus avancer. */
  alone: 10 * 60_000, idle: 15 * 60_000,
  rooms: 100, body: 200_000, questions: 30, misses: 40,
};
const isText = (x, max) => typeof x === 'string' && x.length <= max;
/** Le relais ne lit que les choix et la bonne réponse ; le reste passe tel quel, et le site le vérifie à l'arrivée. */
export const isQuestion = (q) => !!q && typeof q === 'object' && isText(q.answer, 300) && Array.isArray(q.options) && q.options.length > 1 && q.options.length < 7 && q.options.every((o) => isText(o, 300)) && q.options.includes(q.answer);
const isGame = (list) => Array.isArray(list) && list.length > 0 && list.length <= RULES.questions && list.every(isQuestion);
const same = (a, b) => { const [x, y] = [Buffer.from(String(a)), Buffer.from(b)]; return x.length === y.length && timingSafeEqual(x, y); };

class Refusal extends Error { constructor(status, reason) { super(reason); this.status = status; } }

export function createRelay(rules = {}) {
  const R = { ...RULES, ...rules };
  const rooms = new Map();
  let misses = [];

  const player = () => ({ token: randomBytes(18).toString('base64url'), score: 0, reply: null, again: false, streams: new Set() });
  function drop(room) {
    clearTimeout(room.timer); clearTimeout(room.watch); rooms.delete(room.code);
    for (const p of room.players) for (const s of p.streams) s.end();
  }
  /** Plus personne à l'écoute, ou plus rien qui bouge : la partie s'efface. */
  function watch(room) {
    clearTimeout(room.watch);
    room.watch = setTimeout(() => drop(room), room.players.some((p) => p.streams.size) ? R.idle : R.alone);
    room.watch.unref?.();
  }

  /** Ce que voit un joueur : jamais le choix de l'autre avant la correction. */
  function view(room, me) {
    const them = room.players.find((p) => p !== me), open = room.phase === 'question', shown = room.phase === 'reponse' || room.phase === 'fin';
    const side = (p, mine) => p && { score: p.score, here: p.streams.size > 0, answered: !!p.reply, again: p.again, ...((shown || mine) && p.reply ? { choice: p.reply.choice, ms: p.reply.ms, ...(shown ? { ok: p.reply.ok, gain: p.reply.gain } : {}) } : {}) };
    return { phase: room.phase, game: room.game, index: room.index, total: room.questions.length, left: Math.max(0, room.until - Date.now()), limit: R.answer, me: side(me, true), them: side(them, false) ?? null,
      ...(open || room.phase === 'reponse' ? { question: room.questions[room.index] } : {}) };
  }
  function tell(room) {
    for (const p of room.players) if (p.streams.size) { const text = `data: ${JSON.stringify(view(room, p))}\n\n`; for (const s of p.streams) s.write(text); }
    watch(room);
  }
  function enter(room, phase, wait, next) {
    clearTimeout(room.timer);
    room.phase = phase; room.until = Date.now() + wait;
    if (next) room.timer = setTimeout(next, wait);
    tell(room);
  }
  function ask(room, index) {
    if (index >= room.questions.length) { enter(room, 'fin', 0); return; }
    room.index = index; room.asked = Date.now();
    for (const p of room.players) p.reply = null;
    enter(room, 'question', R.answer, () => settle(room));
  }
  /** Un point par bonne réponse, et un de plus pour la première des deux. */
  function settle(room) {
    const right = room.players.filter((p) => p.reply?.ok), best = Math.min(...right.map((p) => p.reply.ms));
    for (const p of room.players) if (p.reply) { p.reply.gain = p.reply.ok ? (p.reply.ms === best ? 2 : 1) : 0; p.score += p.reply.gain; }
    enter(room, 'reponse', R.reveal, () => ask(room, room.index + 1));
  }
  function begin(room) {
    for (const p of room.players) { p.score = 0; p.reply = null; p.again = false; }
    room.index = 0; room.game += 1;
    enter(room, 'pret', R.countdown, () => ask(room, 0));
  }

  const actions = {
    rejoindre(room) {
      if (room.players.length > 1) throw new Refusal(409, 'complet');
      const p = player();
      room.players.push(p); tell(room); // la partie commence quand les deux écoutent (`follow`)
      return { token: p.token };
    },
    repondre(room, me, { index, choice, ms }) {
      if (room.phase !== 'question' || index !== room.index || me.reply) return {};
      const q = room.questions[index];
      if (!q.options.includes(choice)) throw new Refusal(400, 'choix');
      // Le temps compté est celui du téléphone, pour qu'une connexion lente ne coûte rien. On ne le croit qu'à trois secondes près.
      const real = Date.now() - room.asked, said = Number.isFinite(ms) ? Math.round(ms) : real;
      me.reply = { choice, ok: choice === q.answer, ms: Math.min(real, Math.max(said, real - 3000, 0)), gain: 0 };
      if (room.players.every((p) => p.reply)) settle(room); else tell(room);
      return {};
    },
    encore(room, me, { questions }) {
      if (room.phase !== 'fin') return {};
      if (questions !== undefined) { if (!isGame(questions)) throw new Refusal(400, 'questions'); room.next = questions; }
      me.again = true;
      if (room.players.length > 1 && room.players.every((p) => p.again) && room.next) { room.questions = room.next; room.next = null; begin(room); } else tell(room);
      return {};
    },
    quitter(room, me) {
      room.players = room.players.filter((p) => p !== me);
      for (const s of me.streams) s.end();
      clearTimeout(room.timer);
      if (!room.players.length) drop(room); else { room.players[0].again = false; enter(room, 'parti', 0); }
      return {};
    },
  };

  function create({ questions }) {
    if (!isGame(questions)) throw new Refusal(400, 'questions');
    if (rooms.size >= R.rooms) throw new Refusal(503, 'plein');
    let code;
    do code = String(randomInt(1000, 10_000)); while (rooms.has(code));
    const me = player(), room = { code, players: [me], questions, next: null, phase: 'attente', game: 0, index: 0, asked: 0, until: 0, timer: undefined, watch: undefined };
    rooms.set(code, room); watch(room);
    return { code, token: me.token };
  }
  /** Quatre chiffres se devinent : au-delà de quelques essais par minute, plus personne ne peut chercher. */
  function find(code, looking) {
    const now = Date.now(), room = rooms.get(code);
    misses = misses.filter((t) => now - t < 60_000);
    if (looking && misses.length >= R.misses) throw new Refusal(429, 'attends');
    if (!room) { misses.push(now); throw new Refusal(404, 'inconnu'); }
    return room;
  }
  const who = (room, token) => { const p = room.players.find((x) => same(token, x.token)); if (!p) throw new Refusal(403, 'joueur'); return p; };

  function follow(room, me, req, res) {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no', 'X-Content-Type-Options': 'nosniff' });
    me.streams.add(res);
    const beat = setInterval(() => res.write(': \n\n'), R.beat);
    res.on('close', () => { clearInterval(beat); if (me.streams.delete(res) && rooms.get(room.code) === room && !me.streams.size) tell(room); });
    if (room.phase === 'attente' && room.players.length > 1 && room.players.every((p) => p.streams.size)) begin(room); else tell(room);
  }
  async function body(req) {
    if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) throw new Refusal(415, 'format');
    let size = 0; const parts = [];
    for await (const part of req) { size += part.length; if (size > R.body) throw new Refusal(413, 'taille'); parts.push(part); }
    try { const value = JSON.parse(Buffer.concat(parts).toString('utf8')); if (value && typeof value === 'object') return value; } catch { /* refusé dessous */ }
    throw new Refusal(400, 'format');
  }

  /** Répond aux adresses `…/defi/…`, et rend `false` pour toutes les autres. */
  function handle(req, res) {
    const url = new URL(req.url, 'http://relais'), m = /\/defi\/(?:(\d{4})\/([a-z]+))?$/.exec(url.pathname);
    if (!m) return false;
    const [, code, action] = m;
    const answer = (status, value) => { if (res.headersSent) return; res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(JSON.stringify(value)); };
    (async () => {
      if (req.method === 'GET' && action === 'suivre') { const room = find(code); follow(room, who(room, url.searchParams.get('token')), req, res); return; }
      if (req.method !== 'POST') throw new Refusal(405, 'methode');
      const data = await body(req);
      if (!code) { answer(200, create(data)); return; }
      if (!Object.hasOwn(actions, action)) throw new Refusal(404, 'inconnu');
      const room = find(code, action === 'rejoindre');
      answer(200, actions[action](room, action === 'rejoindre' ? null : who(room, data.token), data));
    })().catch((e) => { if (!(e instanceof Refusal)) console.error(e); answer(e instanceof Refusal ? e.status : 500, { error: e instanceof Refusal ? e.message : 'panne' }); if (e?.status === 413) req.destroy(); });
    return true;
  }
  return { handle, size: () => rooms.size, close: () => { for (const r of [...rooms.values()]) drop(r); } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const relay = createRelay(), port = Number(process.env.PORT ?? 8091), host = process.env.HOST ?? '127.0.0.1';
  const server = createServer((req, res) => { if (!relay.handle(req, res)) { res.writeHead(404); res.end(); } });
  server.listen(port, host, () => console.log(`Relais du défi : http://${host}:${port}/defi/`));
  for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => { relay.close(); server.close(() => process.exit(0)); });
}
