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
});
