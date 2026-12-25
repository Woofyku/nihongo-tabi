import { execFileSync } from 'node:child_process';
import { expect, it } from 'vitest';

it('le dépôt public ne contient ni cours, ni photo, ni sauvegarde', () => {
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' }).split('\n');
  const suspect = files.filter((f) => /\.(jpe?g|heic|webp|pdf)$|\.tabi\.json$|(^|\/)(private|photos)\/|(nihongo-tabi|hiori)-\d{4}|(^|\/)\.env/i.test(f));
  expect(suspect).toEqual(['content/demo.tabi.json']);
});
