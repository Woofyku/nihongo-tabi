import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { createRelay, type Relay } from '../../deploy/defi/relais.mjs';

const Q = [{ ask: 'a', prompt: 'p', options: ['oui', 'non'], answer: 'oui', explain: '' }, { ask: 'b', prompt: 'p', options: ['un', 'deux'], answer: 'deux', explain: '' }];
interface Side { score: number; here: boolean; answered: boolean; again: boolean; choice?: string; ms?: number; ok?: boolean; gain?: number }
interface View { phase: string; game: number; index: number; total: number; me: Side; them: Side | null; question?: (typeof Q)[number] }
let server: Server, relay: Relay, base = '';
const open: AbortController[] = [];

async function begin(rules: Parameters<typeof createRelay>[0] = {}): Promise<void> {
  relay = createRelay({ countdown: 10, answer: 2000, reveal: 20, alone: 60, ...rules });
  server = createServer((req, res) => { if (!relay.handle(req, res)) { res.writeHead(404); res.end(); } });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/defi/`;
}
afterEach(async () => { open.splice(0).forEach((c) => c.abort()); relay.close(); server.closeAllConnections(); await new Promise((ok) => server.close(ok)); });
async function post(path: string, body: unknown = {}, type = 'application/json'): Promise<{ status: number; data: Record<string, string> }> {
  const r = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': type }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  return { status: r.status, data: await r.json() as Record<string, string> };
}
/** Suit une partie, et attend un état. */
async function follow(code: string, token: string) {
  const c = new AbortController(), seen: View[] = [];
  open.push(c);
  const r = await fetch(`${base}${code}/suivre?token=${token}`, { signal: c.signal });
  expect(r.status).toBe(200); expect(r.headers.get('content-type')).toBe('text/event-stream');
  void (async () => { let text = ''; const d = new TextDecoder(); for await (const part of r.body as unknown as AsyncIterable<Uint8Array>) { text += d.decode(part, { stream: true }); const all = text.split('\n\n'); text = all.pop()!; for (const x of all) if (x.startsWith('data: ')) seen.push(JSON.parse(x.slice(6)) as View); } })().catch(() => undefined);
  const until = async (ok: (v: View) => unknown): Promise<View> => { for (let i = 0; i < 300; i++) { const v = seen.findLast(ok); if (v) return v; await new Promise((w) => setTimeout(w, 5)); } throw new Error(`jamais vu ; dernier : ${JSON.stringify(seen.at(-1))}`); };
  return { seen, until, stop: () => c.abort() };
}
async function pair(rules = {}) {
  await begin(rules);
  const a = (await post('', { questions: Q })).data as { code: string; token: string }, A = await follow(a.code, a.token);
  expect((await A.until((v) => v.phase === 'attente')).them).toBeNull();
  const b = (await post(`${a.code}/rejoindre`)).data as { token: string }, B = await follow(a.code, b.token);
  const say = (token: string, index: number, choice: string, ms: number) => post(`${a.code}/repondre`, { token, index, choice, ms });
  return { a, b, A, B, say };
}

describe('défi à deux', () => {
  it('les deux ont la même question, le plus rapide des bons prend un point de plus, puis la partie finit', async () => {
    const { a, b, A, B, say } = await pair();
    const [x, y] = await Promise.all([A, B].map((s) => s.until((v) => v.phase === 'question' && v.index === 0)));
    expect(x!.question).toEqual(Q[0]); expect(y!.question).toEqual(Q[0]);
    await new Promise((w) => setTimeout(w, 60));
    await say(a.token, 0, 'oui', 50);
    const waiting = await B.until((v) => v.them?.answered);
    expect(waiting.them).not.toHaveProperty('choice'); expect(waiting.them).not.toHaveProperty('ok');
    await say(b.token, 0, 'oui', 20); // répond après, mais a vu la question plus tard : son temps est plus court
    const shown = await A.until((v) => v.phase === 'reponse' && v.index === 0);
    expect([shown.me.gain, shown.them!.gain]).toEqual([1, 2]);
    await A.until((v) => v.phase === 'question' && v.index === 1);
    await say(a.token, 1, 'deux', 10); await say(b.token, 1, 'un', 5);
    const end = await A.until((v) => v.phase === 'fin');
    expect([end.me.score, end.them!.score]).toEqual([3, 2]);
  });
  it('une réponse ne se change pas, une question passée ne compte plus, un choix inventé est refusé', async () => {
    const { a, b, A, say } = await pair();
    await A.until((v) => v.phase === 'question');
    expect((await say(a.token, 0, 'peut-être', 1)).status).toBe(400);
    await say(a.token, 0, 'non', 1); await say(a.token, 0, 'oui', 1); await say(a.token, 1, 'deux', 1); await say(b.token, 0, 'non', 1);
    expect((await A.until((v) => v.phase === 'reponse')).me).toMatchObject({ choice: 'non', ok: false, score: 0 });
  });
  it('un temps impossible n’est pas cru', async () => {
    const { a, b, A, say } = await pair();
    await A.until((v) => v.phase === 'question');
    await say(a.token, 0, 'oui', -9e9); await say(b.token, 0, 'oui', 9e9);
    const { me, them } = await A.until((v) => v.phase === 'reponse');
    expect(me.ms).toBeGreaterThanOrEqual(0); expect(them!.ms).toBeLessThan(2000);
  });
  it('sans réponse, le temps passe et la partie continue', async () => {
    const { A } = await pair({ answer: 30 });
    expect((await A.until((v) => v.phase === 'fin')).me.score).toBe(0);
  });
  it('revanche : quand les deux la demandent, avec de nouvelles questions', async () => {
    const { a, b, A } = await pair({ answer: 20 });
    await A.until((v) => v.phase === 'fin');
    await post(`${a.code}/encore`, { token: a.token, questions: [Q[1]] });
    expect((await A.until((v) => v.phase === 'fin' && v.me.again)).them!.again).toBe(false);
    await post(`${a.code}/encore`, { token: b.token });
    expect(await A.until((v) => v.game === 2 && v.phase === 'question')).toMatchObject({ total: 1, question: Q[1], me: { score: 0 } });
  });
  it('un téléphone qui se reconnecte retrouve la partie, et l’autre sait qu’il était parti', async () => {
    const { b, a, A, B } = await pair();
    await A.until((v) => v.phase === 'question' && v.them?.here);
    B.stop();
    await A.until((v) => v.them?.here === false);
    const again = await follow(a.code, b.token);
    expect((await again.until((v) => v.phase === 'question')).question).toEqual(Q[0]);
  });
  it('partir prévient l’autre ; une partie sans personne s’efface', async () => {
    const { a, b, A } = await pair();
    await post(`${a.code}/quitter`, { token: b.token });
    await A.until((v) => v.phase === 'parti');
    A.stop();
    await expect.poll(() => relay.size(), { timeout: 1500 }).toBe(0);
  });
});

describe('défi : ce qui est refusé', () => {
  it('un troisième joueur, un jeton faux, un code inconnu', async () => {
    const { a } = await pair();
    expect((await post(`${a.code}/rejoindre`)).status).toBe(409);
    expect((await post(`${a.code}/repondre`, { token: 'x', index: 0, choice: 'oui' })).status).toBe(403);
    expect((await fetch(`${base}${a.code}/suivre?token=x`)).status).toBe(403);
    expect((await post(`${a.code === '1234' ? '1235' : '1234'}/rejoindre`)).status).toBe(404);
    expect((await post(`${a.code}/constructor`, { token: a.token })).status).toBe(404);
  });
  it('des questions mal faites, trop longues, ou un autre format', async () => {
    await begin({ body: 2000 });
    for (const questions of [undefined, [], 'x', [{}], [{ ...Q[0], answer: 'autre' }], [{ ...Q[0], options: [1, 2] }], Array(31).fill(Q[0])]) expect([400, 413]).toContain((await post('', { questions })).status);
    expect((await post('', '{')).status).toBe(400); expect((await post('', { questions: Q }, 'text/plain')).status).toBe(415);
    const big = await post('', { questions: [{ ...Q[0], ask: 'a'.repeat(5000) }] }).catch(() => ({ status: 413 }));
    expect(big.status).toBe(413); expect(relay.size()).toBe(0);
    expect((await fetch(base)).status).toBe(405);
  });
  it('chercher un code au hasard, ou remplir le serveur', async () => {
    await begin({ misses: 3, rooms: 2 });
    for (let i = 0; i < 2; i++) expect((await post('', { questions: Q })).status).toBe(200);
    expect((await post('', { questions: Q })).status).toBe(503);
    const tries: number[] = []; for (let i = 0; i < 5; i++) tries.push((await post('0000/rejoindre')).status);
    expect(tries).toEqual([404, 404, 404, 429, 429]);
  });
});
