/* Játéksablonok <script> blokkjainak szintaxis-ellenőrzése (node --check) */
const { execSync } = require('child_process');
const fs = require('fs');
const path = '/home/z/my-project/src/lib/studio/game-templates.ts';
const src = fs.readFileSync(path, 'utf8');

// TS -> futtatható JS: import/típusdefiníció/export lecsupasztása
const js = src
  .replace(/^import[\s\S]*?from '\.\/types';$/m, '')
  .replace(/export interface[\s\S]*?\n\}/m, '')
  .replace(/export const GAME_TEMPLATES[\s\S]*$/, '');

const fn = new Function(js + '; return {SNAKE,TETRIS,BREAKOUT,MINES,G2048,TTT,MEMORY,FLAPPY,PLAT,SHOOTER,PONG,MAZE,SIMON,HANGMAN,QUIZ,IDLE,TODO,CALC,PASSGEN};');
const out = fn();
const names = Object.keys(out);
let fails = 0;
for (const n of names) {
  const html = out[n];
  if (!html || html.indexOf('<script>') < 0) { console.log('HIBA: ' + n + ' — nincs script blokk'); fails++; continue; }
  const script = html.split('<script>')[1].split('<\/script>')[0];
  fs.writeFileSync('/tmp/chk.js', script);
  try {
    execSync('node --check /tmp/chk.js', { stdio: 'pipe' });
    console.log('OK   ' + n + ' (' + Math.round(html.length / 1024) + ' KB)');
  } catch (e) {
    fails++;
    console.log('HIBA ' + n + ':\n' + e.stderr.toString().slice(0, 600));
  }
}
for (const n of names) {
  const html = out[n];
  if (!html.includes('</style>') || !html.includes('</html>') || !html.includes('<!doctype html>')) { console.log('STRUKTÚRA-HIBA: ' + n); fails++; }
}
console.log(fails === 0 ? '\nMINDEN SABLON RENDBEN (' + names.length + ' db)' : '\n' + fails + ' HIBA');
