import { readFileSync } from 'node:fs';
import { gameTotp } from '../game-session.mjs';
try {
  process.stdout.write(gameTotp(readFileSync(0,'utf8').trim()));
} catch {
  process.exitCode=1;
}
