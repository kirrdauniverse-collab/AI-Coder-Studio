import { GAME_TEMPLATES } from '../src/lib/studio/game-templates';
import { mkdirSync, writeFileSync } from 'fs';
mkdirSync('/tmp/gamestest', { recursive: true });
const ids = process.argv.slice(2);
const list = ids.length ? GAME_TEMPLATES.filter((t) => ids.includes(t.id)) : GAME_TEMPLATES.filter((t) => t.kind === 'jatek');
for (const g of list) writeFileSync('/tmp/gamestest/' + g.id + '.html', g.code);
console.log('kiírva:', list.length, '→', list.map((g) => g.id).join(', '));
