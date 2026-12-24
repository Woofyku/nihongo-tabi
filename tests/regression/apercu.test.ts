import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'vite';
import { expect, it } from 'vitest';

it('version d’essai : un seul script, sans appel de préchargement laissé par Vite (l’écran du corps ne s’ouvrait pas)', async () => {
  const outDir = mkdtempSync(join(tmpdir(), 'apercu-'));
  try {
    await build({ configFile: 'vite.apercu.config.ts', logLevel: 'error', build: { outDir } });
    const page = readFileSync(join(outDir, 'index.html'), 'utf8');
    expect(page.match(/<script/g)).toHaveLength(1);
    expect(page).not.toContain('__VITE_PRELOAD__');
    expect(page).toContain('webgl');
  } finally { rmSync(outDir, { recursive: true, force: true }); }
}, 30_000);
