import { readFileSync } from 'node:fs';
import type { Pack } from '../src/domain/pack';

export const demoText = readFileSync(new URL('../content/demo.tabi.json', import.meta.url), 'utf8');
export const demoRaw = (): any => JSON.parse(demoText);
export const demoPack = (): Pack => demoRaw() as Pack;
