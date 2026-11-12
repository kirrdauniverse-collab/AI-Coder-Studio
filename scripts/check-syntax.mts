/* Minden sablon <script> blokkjának gyors szintaxis-ellenőrzése (new Function). */
import { GAME_TEMPLATES } from '../src/lib/studio/game-templates';

let bad = 0;
for (const t of GAME_TEMPLATES) {
  const m = t.code.match(/<script>([\s\S]*)<\/script>/);
  if (!m) continue;
  const js = m[1];
  try {
    new Function(js);
  } catch (e) {
    bad++;
    console.log('❌', t.id, '—', (e as Error).message);
  }
}
console.log(GAME_TEMPLATES.length, 'sablon ellenőrizve,', bad, 'szintaxishibával');
if (bad > 0) process.exit(1);
