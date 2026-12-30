import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (f: string): string => readFileSync(f, 'utf8');

describe('kit pour un serveur', () => {
  it('les modèles n’ont ni vraie clé, ni vraie adresse', () => {
    for (const f of ['deploy/Caddyfile', 'deploy/nginx.conf']) {
      const text = read(f);
      expect(text).toContain('CHANGE-MOI'); expect(text).toContain('hiori.exemple.fr');
      for (const [, key] of text.replaceAll('{$HIORI_CLE:CHANGE-MOI}', 'CHANGE-MOI').matchAll(/(?:acces|cle)=([\w-]+)/g)) expect(key, f).toMatch(/^(CHANGE-MOI)$/);
    }
  });
  it('le conteneur ne démarre pas sans clé, ni sans adresse d’écoute : Docker ouvrirait le port à tout Internet', () => {
    const text = read('deploy/docker/compose.yaml');
    expect(text).toMatch(/HIORI_CLE: \$\{HIORI_CLE:\?/); expect(text.match(/ports:\n(.*)/)![1]).toMatch(/\$\{HIORI_ECOUTE:\?[^}]*\}:80"$/);
  });
  it('le cookie d’accès ne se lit pas depuis une page et ne circule qu’en HTTPS', () => {
    for (const f of ['deploy/Caddyfile', 'deploy/nginx.conf']) for (const [line] of read(f).matchAll(/acces=[^\n]*Max-Age[^\n]*/g)) expect(line, f).toMatch(/Secure; HttpOnly; SameSite=Lax/);
  });
  it('le site construit avec les vraies leçons sort dans /private, que git ignore', () => {
    expect(read('vite.config.ts')).toContain("PACK ? 'private/serveur/site' : 'dist'");
    expect(execFileSync('git', ['check-ignore', 'private/serveur/site/index.html', 'private/hiori-serveur.tar.gz'], { encoding: 'utf8' }).trim().split('\n')).toHaveLength(2);
  });
  it('le relais du défi n’est joignable qu’avec la clé, et n’ouvre aucun port', () => {
    const caddy = read('deploy/Caddyfile'), inside = caddy.slice(caddy.indexOf('handle @ami'), caddy.indexOf('# Les autres voient'));
    expect(inside).toContain('reverse_proxy'); expect(caddy.match(/reverse_proxy/g)).toHaveLength(1);
    expect(read('deploy/nginx.conf')).toMatch(/location \/defi\/ \{\n\t\tif \(\$hiori_ami = 0\) \{ return 401; \}/);
    const relay = read('deploy/docker/compose.yaml').split(/^ {2}defi:$/m)[1]!;
    expect(relay).not.toContain('ports:'); for (const x of ['user: node', 'read_only: true', 'cap_drop: [ALL]', 'no-new-privileges:true']) expect(relay).toContain(x);
    expect(read('deploy/defi/relais.mjs')).toContain("process.env.HOST ?? '127.0.0.1'");
  });
  it('le relais ne dépend de rien et n’écrit rien', () => {
    const imports = [...read('deploy/defi/relais.mjs').matchAll(/from '([^']+)'/g)].map((m) => m[1]);
    expect(imports.every((x) => x!.startsWith('node:'))).toBe(true); expect(imports).not.toContain('node:fs'); expect(imports).not.toContain('node:child_process');
  });
});
