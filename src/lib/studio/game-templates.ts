/* Kódstúdió — játék- és alkalmazássablonok
 * Minden sablon önálló, azonnal futtatható HTML-fájl (magyar feliratok,
 * sötét téma, billentyűzet + érintésvezérlés). A Projektek nézet sablon-galériájából
 * egy kattintással új projekt készíthető belőlük. */

import type { LangKey } from './types';
import { EXTRA_TEMPLATES } from './game-templates-extra';

export interface GameTemplate {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  kind: 'jatek' | 'app';
  lang: LangKey;
  code: string;
}

const HEAD = '<!doctype html>\n<html lang="hu"><head><meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<style>';

const DARK =
  'body{margin:0;background:#0b1020;color:#e2e8f0;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;gap:8px;padding:8px}' +
  'h1{font-size:17px;margin:4px}#hud{font-size:13px;color:#94a3b8}' +
  'button{padding:9px 12px;font-size:15px;background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:8px;cursor:pointer}' +
  'button:active{background:#334155}';

const TAIL = '</body></html>';

/* ————————————————— 1. KÍGYÓ ————————————————— */
const SNAKE =
  HEAD + DARK +
  '#c{background:#111827;border:2px solid #334155;border-radius:8px;max-width:96vw;height:auto}' +
  '.pad{display:grid;grid-template-columns:repeat(3,58px);gap:6px;justify-content:center}' +
  '#over{font-size:15px;color:#f87171;min-height:20px}' +
  '</style></head><body>\n<h1>🐍 Kígyó</h1>\n' +
  '<div id="hud">Pont: <b id="sc">0</b> · Legjobb: <b id="hi">0</b></div>\n' +
  '<canvas id="c" width="480" height="480"></canvas>\n<div id="over"></div>\n' +
  '<div class="pad"><span></span><button onclick="setDir(0,-1)">▲</button><span></span>' +
  '<button onclick="setDir(-1,0)">◀</button><button onclick="reset()">↻</button><button onclick="setDir(1,0)">▶</button>' +
  '<span></span><button onclick="setDir(0,1)">▼</button><span></span></div>\n' +
  '<script>\n' +
  "var C=document.getElementById('c'),x=C.getContext('2d'),N=24,S=C.width/N;\n" +
  'var snake,dir,food,score,hi=0,dead,tick=0;\n' +
  'function reset(){snake=[{x:12,y:12},{x:11,y:12},{x:10,y:12}];dir={x:1,y:0};score=0;dead=false;place();document.getElementById("over").textContent="";hud();}\n' +
  'function place(){do{food={x:(Math.random()*N)|0,y:(Math.random()*N)|0}}while(snake.some(function(s){return s.x===food.x&&s.y===food.y}))}\n' +
  'function hud(){document.getElementById("sc").textContent=score;if(score>hi){hi=score;document.getElementById("hi").textContent=hi}}\n' +
  'function setDir(a,b){if(dir.x!==-a||dir.y!==-b)dir={x:a,y:b}}\n' +
  'function step(){\n' +
  'var h={x:(snake[0].x+dir.x+N)%N,y:(snake[0].y+dir.y+N)%N};\n' +
  'if(snake.some(function(s){return s.x===h.x&&s.y===h.y})){dead=true;document.getElementById("over").textContent="Vége! Pont: "+score+" — ↻ újrakezdés";return}\n' +
  'snake.unshift(h);\n' +
  'if(h.x===food.x&&h.y===food.y){score++;hud();place()}else{snake.pop()}\n' +
  '}\n' +
  'function draw(){\n' +
  "x.fillStyle='#111827';x.fillRect(0,0,C.width,C.height);\n" +
  "x.fillStyle='rgba(34,197,94,0.05)';for(var gy=0;gy<N;gy++)for(var gx=0;gx<N;gx++)if((gx+gy)%2===0)x.fillRect(gx*S,gy*S,S,S);\n" +
  // alma: piros gömb csillogással + zöld levelecske
  "x.fillStyle='#ef4444';x.beginPath();x.arc(food.x*S+S/2,food.y*S+S/2,S/2-3,0,7);x.fill();\n" +
  "x.fillStyle='#fca5a5';x.beginPath();x.arc(food.x*S+S/2-3,food.y*S+S/2-3,3,0,7);x.fill();\n" +
  "x.fillStyle='#16a34a';x.beginPath();x.ellipse(food.x*S+S/2+3,food.y*S+S/2-S/2+2,4,2.4,0.6,0,7);x.fill();\n" +
  // kígyó: kerek szelvények váltakozó árnyalattal, fej a haladás irányába néz
  "var wig=Math.sin(tick/6)*1.5;\n" +
  "snake.forEach(function(s,i){\n" +
  "var r=i===0?S/2-1.5:S/2-2.5-Math.min(2,i*0.08);\n" +
  "x.fillStyle=i===0?'#4ade80':(i%2?'#22c55e':'#16a34a');\n" +
  "x.beginPath();x.arc(s.x*S+S/2,s.y*S+S/2+(i%2?wig:0),Math.max(3,r),0,7);x.fill();\n" +
  "if(i>0&&i%3===0){x.fillStyle='rgba(74,222,128,0.5)';x.beginPath();x.arc(s.x*S+S/2-2,s.y*S+S/2-2,2,0,7);x.fill()}});\n" +
  "var hd=snake[0],hx=hd.x*S+S/2,hy=hd.y*S+S/2;\n" +
  "var ex=dir.x*4,ey=dir.y*4,px2=dir.y!==0?4.5:2,py2=dir.x!==0?4.5:2;\n" +
  "x.fillStyle='#fff';x.beginPath();x.arc(hx+ex-px2,hy+ey-py2,3,0,7);x.arc(hx+ex+px2,hy+ey+py2,3,0,7);x.fill();\n" +
  "x.fillStyle='#111827';x.beginPath();x.arc(hx+ex*1.3-px2,hy+ey*1.3-py2,1.5,0,7);x.arc(hx+ex*1.3+px2,hy+ey*1.3+py2,1.5,0,7);x.fill();\n" +
  // nyelv villantása
  "if(tick%14<7){x.strokeStyle='#f43f5e';x.lineWidth=1.6;x.beginPath();x.moveTo(hx+dir.x*S/2,hy+dir.y*S/2);x.lineTo(hx+dir.x*(S/2+5),hy+dir.y*(S/2+5));x.stroke()}\n" +
  "if(dead){x.fillStyle='rgba(0,0,0,.55)';x.fillRect(0,0,C.width,C.height)}\n" +
  '}\n' +
  'function loop(){if(!dead&&++tick%4===0)step();draw();requestAnimationFrame(loop)}\n' +
  "addEventListener('keydown',function(e){var k=e.key;\n" +
  "if(k==='ArrowUp'||k==='w')setDir(0,-1);if(k==='ArrowDown'||k==='s')setDir(0,1);\n" +
  "if(k==='ArrowLeft'||k==='a')setDir(-1,0);if(k==='ArrowRight'||k==='d')setDir(1,0);});\n" +
  'reset();requestAnimationFrame(loop);\n' +
  '<\/script>' + TAIL;

/* ————————————————— 2. TETRIS ————————————————— */
const TETRIS =
  HEAD + DARK +
  '#c{background:#0f172a;border:2px solid #334155;border-radius:8px;max-width:96vw;height:auto}' +
  '#over{font-size:15px;color:#f87171;min-height:20px}' +
  '.keys{font-size:11px;color:#64748b;max-width:280px;text-align:center}' +
  '</style></head><body>\n<h1>🧱 Tetris</h1>\n' +
  '<div id="hud">Pont: <b id="sc">0</b> · Sorok: <b id="ln">0</b></div>\n' +
  '<canvas id="c" width="240" height="480"></canvas>\n<div id="over"></div>\n' +
  '<div><button onclick="reset()">↻ Új játék</button></div>\n' +
  "<div class='keys'>← → mozgás · ↑ fordítás · ↓ gyorsítás · Szóköz: ejtés</div>\n" +
  '<script>\n' +
  "var C=document.getElementById('c'),x=C.getContext('2d'),W=10,H=20,S=24;\n" +
  "var COLORS=['','#22d3ee','#facc15','#a855f7','#22c55e','#ef4444','#3b82f6','#f97316'];\n" +
  'var SHAPES=[{m:[[1,1,1,1]],c:1},{m:[[1,1],[1,1]],c:2},{m:[[0,1,0],[1,1,1]],c:3},{m:[[0,1,1],[1,1,0]],c:4},{m:[[1,1,0],[0,1,1]],c:5},{m:[[1,0,0],[1,1,1]],c:6},{m:[[0,0,1],[1,1,1]],c:7}];\n' +
  'var board,cur,cc,px,py,score,lines,over,dropT=0;\n' +
  'function blank(){return Array.from({length:H},function(){return Array(W).fill(0)})}\n' +
  'function rot(m){return m[0].map(function(_,i){return m.map(function(r){return r[i]}).reverse()})}\n' +
  'function hit(p,ox,oy){for(var y=0;y<p.length;y++)for(var xx=0;xx<p[y].length;xx++){if(!p[y][xx])continue;var nx=ox+xx,ny=oy+y;if(nx<0||nx>=W||ny>=H)return true;if(ny>=0&&board[ny][nx])return true}return false}\n' +
  'function spawn(){var s=SHAPES[(Math.random()*7)|0];cur=s.m.map(function(r){return r.slice()});cc=s.c;px=Math.floor((W-cur[0].length)/2);py=-1;if(hit(cur,px,py)){over=true;document.getElementById("over").textContent="Vége! Pont: "+score}}\n' +
  'function merge(){cur.forEach(function(r,y){r.forEach(function(v,xx){if(v&&py+y>=0)board[py+y][px+xx]=cc})})}\n' +
  'function clearLines(){var n=0;for(var y=H-1;y>=0;y--){if(board[y].every(function(v){return v})){board.splice(y,1);board.unshift(Array(W).fill(0));n++;y++}}if(n){lines+=n;score+=[0,100,300,500,800][n];hud()}}\n' +
  'function hud(){document.getElementById("sc").textContent=score;document.getElementById("ln").textContent=lines}\n' +
  'function reset(){board=blank();score=0;lines=0;over=false;document.getElementById("over").textContent="";spawn();hud()}\n' +
  'function move(d){if(!over&&!hit(cur,px+d,py))px+=d}\n' +
  'function drop(){if(over)return;if(!hit(cur,px,py+1)){py++}else{merge();clearLines();spawn()}}\n' +
  'function hard(){if(over)return;while(!hit(cur,px,py+1))py++;drop()}\n' +
  'function rotate(){if(over)return;var r=rot(cur);if(!hit(r,px,py))cur=r}\n' +
  'function draw(){\n' +
  "x.fillStyle='#0f172a';x.fillRect(0,0,C.width,C.height);\n" +
  'for(var y=0;y<H;y++)for(var xx=0;xx<W;xx++){if(board[y][xx]){x.fillStyle=COLORS[board[y][xx]];x.fillRect(xx*S,y*S,S-1,S-1)}}\n' +
  'cur.forEach(function(r,y){r.forEach(function(v,xx){if(v&&py+y>=0){x.fillStyle=COLORS[cc];x.fillRect((px+xx)*S,(py+y)*S,S-1,S-1)}})});\n' +
  'if(over){x.fillStyle="rgba(0,0,0,.6)";x.fillRect(0,0,C.width,C.height)}\n' +
  '}\n' +
  'function loop(t){if(!over&&t-dropT>500){dropT=t;drop()}draw();requestAnimationFrame(loop)}\n' +
  "addEventListener('keydown',function(e){var k=e.key;if(k.indexOf('Arrow')===0||k===' ')e.preventDefault();if(k==='ArrowLeft')move(-1);if(k==='ArrowRight')move(1);if(k==='ArrowDown')drop();if(k==='ArrowUp')rotate();if(k===' ')hard();});\n" +
  'reset();requestAnimationFrame(loop);\n' +
  '<\/script>' + TAIL;

/* ————————————————— 3. BREAKOUT ————————————————— */
const BREAKOUT =
  HEAD + DARK +
  '#c{background:#0f172a;border:2px solid #334155;border-radius:8px;max-width:96vw;height:auto}' +
  '#over{font-size:15px;color:#fbbf24;min-height:20px}' +
  '</style></head><body>\n<h1>🧨 Breakout</h1>\n' +
  '<div id="hud">Pont: <b id="sc">0</b> · Élet: <b id="lv">3</b></div>\n' +
  '<canvas id="c" width="480" height="360"></canvas>\n<div id="over"></div>\n' +
  '<div><button onclick="reset()">↻ Új játék</button></div>\n' +
  '<script>\n' +
  "var C=document.getElementById('c'),x=C.getContext('2d');\n" +
  'var pad,ball,bricks,score,lives,over,keys={};\n' +
  'function reset(){pad={w:80,h:12,x:C.width/2-40};ball={x:C.width/2,y:C.height-40,vx:3.2,vy:-3.6,r:7};score=0;lives=3;over=false;bricks=[];var rows=5,cols=8,bw=C.width/cols;\n' +
  'for(var r=0;r<rows;r++)for(var cc=0;cc<cols;cc++)bricks.push({x:cc*bw+2,y:r*22+30,w:bw-4,h:16,c:["#ef4444","#f97316","#eab308","#22c55e","#3b82f6"][r],alive:true});\n' +
  'document.getElementById("over").textContent="";hud()}\n' +
  'function hud(){document.getElementById("sc").textContent=score;document.getElementById("lv").textContent=lives}\n' +
  'function loop(){\n' +
  'if(!over){\n' +
  "if(keys.ArrowLeft)pad.x-=6;if(keys.ArrowRight)pad.x+=6;pad.x=Math.max(0,Math.min(C.width-pad.w,pad.x));\n" +
  'ball.x+=ball.vx;ball.y+=ball.vy;\n' +
  'if(ball.x<ball.r||ball.x>C.width-ball.r)ball.vx*=-1;\n' +
  'if(ball.y<ball.r)ball.vy=Math.abs(ball.vy);\n' +
  'if(ball.y>C.height-24-ball.r&&ball.y<C.height-24&&ball.x>pad.x&&ball.x<pad.x+pad.w&&ball.vy>0){ball.vy=-Math.abs(ball.vy);ball.vx+=((ball.x-(pad.x+pad.w/2))/40)}\n' +
  'if(ball.y>C.height){lives--;hud();if(lives<=0){over=true;document.getElementById("over").textContent="Vesztettél! Pont: "+score}else{ball.x=C.width/2;ball.y=C.height-40;ball.vx=3.2;ball.vy=-3.6}}\n' +
  'bricks.forEach(function(b){if(!b.alive)return;if(ball.x>b.x-ball.r&&ball.x<b.x+b.w+ball.r&&ball.y>b.y-ball.r&&ball.y<b.y+b.h+ball.r){b.alive=false;ball.vy*=-1;score+=10;hud();if(bricks.every(function(q){return !q.alive})){over=true;document.getElementById("over").textContent="Nyertél! Minden tégla eltörött 🎉"}}});\n' +
  '}\n' +
  "x.fillStyle='#0f172a';x.fillRect(0,0,C.width,C.height);\n" +
  'bricks.forEach(function(b){if(b.alive){x.fillStyle=b.c;x.fillRect(b.x,b.y,b.w,b.h)}});\n' +
  "x.fillStyle='#22d3ee';x.fillRect(pad.x,C.height-24,pad.w,pad.h);\n" +
  "x.fillStyle='#f8fafc';x.beginPath();x.arc(ball.x,ball.y,ball.r,0,7);x.fill();\n" +
  'requestAnimationFrame(loop)}\n' +
  "addEventListener('keydown',function(e){keys[e.key]=true});addEventListener('keyup',function(e){keys[e.key]=false});\n" +
  "function ptr(e){var r=C.getBoundingClientRect();var cx=(e.touches?e.touches[0].clientX:e.clientX)-r.left;pad.x=Math.max(0,Math.min(C.width-pad.w,cx*C.width/r.width-pad.w/2))}\n" +
  "C.addEventListener('mousemove',ptr);C.addEventListener('touchmove',function(e){e.preventDefault();ptr(e)},{passive:false});\n" +
  'reset();requestAnimationFrame(loop);\n' +
  '<\/script>' + TAIL;

/* ————————————————— 4. AKNAKERESŐ ————————————————— */
const MINES =
  HEAD + DARK +
  '#g{display:grid;grid-template-columns:repeat(9,34px);gap:3px}' +
  '.cell{width:34px;height:34px;font-size:15px;background:#1e293b;border:1px solid #475569;border-radius:5px;color:#e2e8f0;padding:0}' +
  '.cell.open{background:#0f172a;color:#93c5fd}' +
  '.cell.boom{background:#7f1d1d}' +
  '.flag{color:#fbbf24}' +
  '</style></head><body>\n<h1>💣 Aknakereső</h1>\n' +
  '<div id="hud">💣 <b id="mc">10</b> · Nyitva: <b id="oc">0</b>/71</div>\n' +
  '<div id="g"></div><div id="over" style="min-height:20px;font-size:15px"></div>\n' +
  '<div><button onclick="reset()">↻ Új játék</button> <small style="color:#64748b">jobb klikk vagy hosszú nyomás = zászló</small></div>\n' +
  '<script>\n' +
  "var W=9,H=9,M=10,cells,first,lp;\n" +
  'function idx(a,b){return a*W+b}\n' +
  'function neighbors(i){var a=(i/W)|0,b=i%W,out=[];for(var da=-1;da<=1;da++)for(var db=-1;db<=1;db++){if(!da&&!db)continue;var na=a+da,nb=b+db;if(na>=0&&na<H&&nb>=0&&nb<W)out.push(idx(na,nb))}return out}\n' +
  'function reset(){cells=[];first=true;for(var i=0;i<W*H;i++)cells.push({mine:false,open:false,flag:false,n:0});document.getElementById("over").textContent="";hud();render()}\n' +
  'function hud(){document.getElementById("mc").textContent=M-cells.filter(function(c){return c.flag}).length;document.getElementById("oc").textContent=cells.filter(function(c){return c.open}).length}\n' +
  'function lay(safe){var placed=0;while(placed<M){var i=(Math.random()*W*H)|0;if(i===safe||cells[i].mine)continue;cells[i].mine=true;placed++}cells.forEach(function(c,i){c.n=neighbors(i).filter(function(j){return cells[j].mine}).length})}\n' +
  'function open(i){var c=cells[i];if(c.open||c.flag)return;if(first){lay(i);first=false}c.open=true;if(c.mine){c.open=true;lose(i);return}if(c.n===0)neighbors(i).forEach(open);hud();check()}\n' +
  'function lose(hit){cells.forEach(function(c){if(c.mine)c.open=true});cells[hit].boom=true;document.getElementById("over").textContent="💥 Aknára léptél — vége!"}\n' +
  'function check(){var target=W*H-M;if(cells.filter(function(c){return c.open}).length>=target)document.getElementById("over").textContent="🎉 Megvan minden akna nélkül! Nyertél!"}\n' +
  'function render(){var g=document.getElementById("g");g.innerHTML="";cells.forEach(function(c,i){var b=document.createElement("button");b.className="cell"+(c.open?" open":"")+(c.boom?" boom":"");\n' +
  'if(c.open){b.textContent=c.mine?"💣":(c.n||"")}else if(c.flag){b.textContent="🚩";b.classList.add("flag")}\n' +
  "b.onclick=function(){open(i);render()};\n" +
  "b.oncontextmenu=function(e){e.preventDefault();toggleFlag(i);render()};\n" +
  "b.ontouchstart=function(){lp=setTimeout(function(){toggleFlag(i);render()},450)};\n" +
  "b.ontouchend=function(){clearTimeout(lp)};\n" +
  "b.ontouchmove=function(){clearTimeout(lp)};\n" +
  'g.appendChild(b)})}\n' +
  'function toggleFlag(i){var c=cells[i];if(c.open)return;c.flag=!c.flag;hud()}\n' +
  'reset();\n' +
  '<\/script>' + TAIL;

/* ————————————————— 5. 2048 ————————————————— */
const G2048 =
  HEAD + DARK +
  '#g{display:grid;grid-template-columns:repeat(4,72px);gap:8px;background:#1e293b;padding:8px;border-radius:10px}' +
  '.t{width:72px;height:72px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;background:#334155;color:#e2e8f0}' +
  '.pad{display:grid;grid-template-columns:repeat(3,64px);gap:6px;justify-content:center}' +
  '</style></head><body>\n<h1>🔢 2048</h1>\n' +
  '<div id="hud">Pont: <b id="sc">0</b></div>\n<div id="g"></div><div id="over" style="min-height:20px;font-size:15px"></div>\n' +
  '<div class="pad"><span></span><button onclick="move(\'up\')">▲</button><span></span>' +
  '<button onclick="move(\'left\')">◀</button><button onclick="reset()">↻</button><button onclick="move(\'right\')">▶</button>' +
  '<span></span><button onclick="move(\'down\')">▼</button><span></span></div>\n' +
  '<script>\n' +
  'var g,score,over;\n' +
  'function reset(){g=Array.from({length:4},function(){return Array(4).fill(0)});score=0;over=false;document.getElementById("over").textContent="";add();add();render()}\n' +
  'function add(){var free=[];g.forEach(function(r,y){r.forEach(function(v,xx){if(!v)free.push([y,xx])})});if(!free.length)return;var p=free[(Math.random()*free.length)|0];g[p[0]][p[1]]=Math.random()<0.9?2:4}\n' +
  'function slide(row){var a=row.filter(function(v){return v});for(var i=0;i<a.length-1;i++){if(a[i]===a[i+1]){a[i]*=2;score+=a[i];a.splice(i+1,1)}}while(a.length<4)a.push(0);return a}\n' +
  'function transpose(m){return m[0].map(function(_,i){return m.map(function(r){return r[i]})})}\n' +
  'function move(dir){\n' +
  'if(over)return;var before=JSON.stringify(g);\n' +
  'if(dir==="left")g=g.map(slide);\n' +
  'if(dir==="right")g=g.map(function(r){return slide(r.slice().reverse()).reverse()});\n' +
  'if(dir==="up"){g=transpose(g);g=g.map(slide);g=transpose(g)}\n' +
  'if(dir==="down"){g=transpose(g);g=g.map(function(r){return slide(r.slice().reverse()).reverse()});g=transpose(g)}\n' +
  'if(JSON.stringify(g)!==before){add();render();if(dead())over=true,document.getElementById("over").textContent="Nincs több lépés! Pont: "+score}\n' +
  '}\n' +
  'function dead(){\n' +
  'for(var y=0;y<4;y++)for(var xx=0;xx<4;xx++){if(!g[y][xx])return false;if(xx<3&&g[y][xx]===g[y][xx+1])return false;if(y<3&&g[y][xx]===g[y+1][xx])return false}return true}\n' +
  'var COLS={2:"#64748b",4:"#475569",8:"#f59e0b",16:"#f97316",32:"#ef4444",64:"#dc2626",128:"#22c55e",256:"#16a34a",512:"#3b82f6",1024:"#8b5cf6",2048:"#a855f7"};\n' +
  'function render(){document.getElementById("sc").textContent=score;var el=document.getElementById("g");el.innerHTML="";g.forEach(function(r){r.forEach(function(v){var d=document.createElement("div");d.className="t";if(v){d.textContent=v;d.style.background=COLS[v]||"#a855f7"}el.appendChild(d)})})}\n' +
  "addEventListener('keydown',function(e){var m={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down'}[e.key];if(m){e.preventDefault();move(m)}});\n" +
  'reset();\n' +
  '<\/script>' + TAIL;

/* ————————————————— 6. AMŐBA ————————————————— */
const TTT =
  HEAD + DARK +
  '#g{display:grid;grid-template-columns:repeat(3,84px);gap:6px}' +
  '.cell{width:84px;height:84px;font-size:38px;background:#1e293b;border:1px solid #475569;border-radius:10px;color:#e2e8f0}' +
  '.cell.x{color:#4ade80}.cell.o{color:#f87171}' +
  '</style></head><body>\n<h1>❌⭕ Amőba</h1>\n' +
  '<div id="hud">Te (X): <b id="sx">0</b> · Gép (O): <b id="so">0</b> · Döntetlen: <b id="sd">0</b></div>\n' +
  '<div id="g"></div><div id="st" style="min-height:22px;font-size:15px"></div>\n' +
  '<div><button onclick="round()">↻ Új kör</button></div>\n' +
  '<script>\n' +
  'var b,WINS=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]],sx=0,so=0,sd=0,ended;\n' +
  'function round(){b=Array(9).fill("");ended=false;document.getElementById("st").textContent="Te vagy X — kattints!";render()}\n' +
  'function winner(bb){for(var i=0;i<WINS.length;i++){var w=WINS[i];if(bb[w[0]]&&bb[w[0]]===bb[w[1]]&&bb[w[1]]===bb[w[2]])return bb[w[0]]}return bb.every(function(v){return v})?"D":" null"}\n' +
  'function finish(w){ended=true;if(w==="X"){sx++;document.getElementById("st").textContent="🎉 Nyertél!"}else if(w==="O"){so++;document.getElementById("st").textContent="🤖 A gép nyert!"}else{sd++;document.getElementById("st").textContent="🤝 Döntetlen"}document.getElementById("sx").textContent=sx;document.getElementById("so").textContent=so;document.getElementById("sd").textContent=sd}\n' +
  'function ai(){\n' +
  'function tryWin(me){for(var i=0;i<9;i++){if(b[i])continue;b[i]=me;var w=winner(b)===me;b[i]="";if(w)return i}return -1}\n' +
  'var i=tryWin("O");if(i<0)i=tryWin("X");\n' +
  'if(i<0&&!b[4])i=4;\n' +
  'if(i<0){var cs=[0,2,6,8].filter(function(j){return !b[j]});if(cs.length)i=cs[(Math.random()*cs.length)|0]}\n' +
  'if(i<0){var fs=b.map(function(v,j){return v?-1:j}).filter(function(j){return j>=0});i=fs[(Math.random()*fs.length)|0]}\n' +
  'b[i]="O";render();var w=winner(b);if(w!==" null"&&w!=="")finish(w);\n' +
  '}\n' +
  'function play(i){if(ended||b[i])return;b[i]="X";render();var w=winner(b);if(w!==" null"&&w!==""){finish(w);return}setTimeout(ai,350)}\n' +
  'function render(){var g=document.getElementById("g");g.innerHTML="";b.forEach(function(v,i){var d=document.createElement("button");d.className="cell "+(v?v==="X"?"x":"o":"");d.textContent=v;d.onclick=function(){play(i)};g.appendChild(d)})}\n' +
  'round();\n' +
  '<\/script>' + TAIL;

/* ————————————————— 7. MEMÓRIAKÁRTYA ————————————————— */
const MEMORY =
  HEAD + DARK +
  '#g{display:grid;grid-template-columns:repeat(4,72px);gap:8px}' +
  '.card{width:72px;height:72px;font-size:34px;background:#1e293b;border:1px solid #475569;border-radius:10px;transition:transform .15s}' +
  '.card.up{background:#334155;transform:scale(1.05)}' +
  '.card.ok{background:#064e3b;border-color:#22c55e}' +
  '</style></head><body>\n<h1>🃏 Memóriakártya</h1>\n' +
  '<div id="hud">Lépések: <b id="mv">0</b> · Párok: <b id="pk">0</b>/8</div>\n' +
  '<div id="g"></div><div id="st" style="min-height:22px;font-size:15px"></div>\n' +
  '<div><button onclick="reset()">↻ Új játék</button></div>\n' +
  '<script>\n' +
  'var EMO=["🦊","🐼","🦁","🐸","🦉","🐺","🦄","🐙"],cards,open=[],lock,moves,pairs;\n' +
  'function reset(){cards=EMO.concat(EMO).sort(function(){return Math.random()-0.5}).map(function(e){return {e:e,up:false,ok:false}});open=[];lock=false;moves=0;pairs=0;document.getElementById("st").textContent="";hud();render()}\n' +
  'function hud(){document.getElementById("mv").textContent=moves;document.getElementById("pk").textContent=pairs}\n' +
  'function flip(i){\n' +
  'var c=cards[i];if(lock||c.up||c.ok)return;c.up=true;open.push(i);render();\n' +
  'if(open.length===2){moves++;hud();lock=true;\n' +
  'var a=cards[open[0]],b2=cards[open[1]];\n' +
  'if(a.e===b2.e){a.ok=b2.ok=true;pairs++;open=[];lock=false;hud();if(pairs===8)document.getElementById("st").textContent="🎉 Minden pár megvan! Lépések: "+moves;render()}\n' +
  'else{setTimeout(function(){a.up=false;b2.up=false;open=[];lock=false;render()},700)}\n' +
  '}\n' +
  '}\n' +
  'function render(){var g=document.getElementById("g");g.innerHTML="";cards.forEach(function(c,i){var d=document.createElement("button");d.className="card"+(c.up?" up":"")+(c.ok?" ok":"");d.textContent=c.up||c.ok?c.e:"❓";d.onclick=function(){flip(i)};g.appendChild(d)})}\n' +
  'reset();\n' +
  '<\/script>' + TAIL;

/* ————————————————— 8. FLAPPY ————————————————— */
const FLAPPY =
  HEAD + DARK +
  '#c{background:#0c1a2e;border:2px solid #334155;border-radius:8px;max-width:96vw;height:auto}' +
  '#over{font-size:15px;color:#f87171;min-height:20px}' +
  '</style></head><body>\n<h1>🐤 Flappy</h1>\n' +
  '<div id="hud">Pont: <b id="sc">0</b> · Rekord: <b id="hi">0</b></div>\n' +
  '<canvas id="c" width="360" height="520"></canvas>\n<div id="over"></div>\n' +
  '<div><button onclick="reset()">↻ Új játék</button> <small style="color:#64748b">kattints / koppints a repüléshez</small></div>\n' +
  '<script>\n' +
  "var C=document.getElementById('c'),x=C.getContext('2d'),bird,pipes,score,hi=0,over,frame;\n" +
  'function reset(){bird={y:240,vy:0};pipes=[];score=0;over=false;frame=0;document.getElementById("over").textContent="";hud()}\n' +
  'function hud(){document.getElementById("sc").textContent=score;if(score>hi){hi=score;document.getElementById("hi").textContent=hi}}\n' +
  'function flap(){if(over){reset();return}bird.vy=-7.2}\n' +
  'function loop(){\n' +
  'if(!over){frame++;bird.vy+=0.42;bird.y+=bird.vy;\n' +
  'if(frame%95===0)pipes.push({x:C.width,g:70+Math.random()*220,passed:false});\n' +
  'pipes.forEach(function(p){p.x-=2.6});pipes=pipes.filter(function(p){return p.x>-60});\n' +
  'pipes.forEach(function(p){if(!p.passed&&p.x+52<64){p.passed=true;score++;hud()}});\n' +
  'var hitG=bird.y+13>470||bird.y-13<0;\n' +
  'var hitP=pipes.some(function(p){return 80+11>p.x&&80-11<p.x+52&&(bird.y-10<p.g||bird.y+10>p.g+130)});\n' +
  'if(hitG||hitP){over=true;document.getElementById("over").textContent="💥 Vége! Pont: "+score}}\n' +
  "x.fillStyle='#0c1a2e';x.fillRect(0,0,C.width,C.height);\n" +
  "x.fillStyle='#16a34a';pipes.forEach(function(p){x.fillRect(p.x,0,52,p.g);x.fillRect(p.x,p.g+130,52,C.height-p.g-130)});\n" +
  "x.fillStyle='#334155';x.fillRect(0,470,C.width,C.height-470);\n" +
  'drawBird(80,bird.y);\n' +
  'requestAnimationFrame(loop)}\n' +
  // Rajzolt csirke: JOBBRA néz (a csövek felé), csapkodó szárnnyal — emoji helyett, így sosem áll hátrafelé
  'function drawBird(bx,by){\n' +
  "var wing=over?0.15:(bird.vy<0?-0.7:Math.sin(frame/5)*0.35+0.15);\n" +
  "x.fillStyle='#facc15';x.beginPath();x.arc(bx,by,14,0,7);x.fill();\n" +
  "x.fillStyle='#eab308';x.beginPath();x.ellipse(bx-5,by+4+wing*3,9,5,wing,0,7);x.fill();\n" +
  "x.fillStyle='#fff';x.beginPath();x.arc(bx+6,by-5,4.5,0,7);x.fill();\n" +
  "x.fillStyle='#111827';x.beginPath();x.arc(bx+7.5,by-5,2,0,7);x.fill();\n" +
  "x.fillStyle='#f97316';x.beginPath();x.moveTo(bx+11,by-3);x.lineTo(bx+22,by+1);x.lineTo(bx+11,by+5);x.closePath();x.fill();\n" +
  '}\n' +
  "C.addEventListener('mousedown',flap);C.addEventListener('touchstart',function(e){e.preventDefault();flap()},{passive:false});\n" +
  "addEventListener('keydown',function(e){if(e.key===' '){e.preventDefault();flap()}});\n" +
  'reset();requestAnimationFrame(loop);\n' +
  '<\/script>' + TAIL;

/* ————————————————— 9. PLATFORMER —————————————————
 * Rajzolt hős (sapkás karakter animált lábakkal), parallax háttér
 * (felhők, dombok), füves polcok, forgó érmék, célzászló — nem "kocka". */
const PLAT =
  HEAD + DARK +
  '#c{background:linear-gradient(#12303f,#0e1a12);border:2px solid #334155;border-radius:8px;max-width:96vw;height:auto}' +
  '.pad{display:flex;gap:8px}' +
  '</style></head><body>\n<h1>🏃 Ugrálós kaland</h1>\n' +
  '<div id="hud">Érmék: <b id="sc">0</b>/5</div>\n' +
  '<canvas id="c" width="640" height="360"></canvas>\n<div id="st" style="min-height:20px;font-size:15px;color:#4ade80"></div>\n' +
  "<div class='pad'><button onclick='key(\"L\",1)' ontouchstart='key(\"L\",1)' ontouchend='key(\"L\",0)'>◀</button>" +
  "<button onclick='key(\"J\",1)'>⤒ ugrás</button><button onclick='key(\"R\",1)' ontouchstart='key(\"R\",1)' ontouchend='key(\"R\",0)'>▶</button></div>\n" +
  '<script>\n' +
  "var C=document.getElementById('c'),x=C.getContext('2d');\n" +
  'var p,vx,vy,coins,got,won,keys={},runT=0,dir=1,dust=[],frame=0,land=0;\n' +
  'var PLATS=[{x:0,y:320,w:640,h:40},{x:90,y:250,w:130,h:14},{x:290,y:210,w:120,h:14},{x:480,y:260,w:130,h:14},{x:380,y:120,w:110,h:14}];\n' +
  'var COINS=[{x:140,y:222},{x:340,y:182},{x:530,y:232},{x:425,y:92},{x:600,y:60}];\n' +
  'function reset(){p={x:20,y:280,w:24,h:32,on:false};vx=0;vy=0;got=0;won=false;runT=0;dir=1;dust=[];frame=0;coins=COINS.map(function(c){return {x:c.x,y:c.y,ok:false}});document.getElementById("st").textContent="";hud()}\n' +
  'function hud(){document.getElementById("sc").textContent=got}\n' +
  'function key(k,v){keys[k]=v}\n' +
  'function puff(cx,cy,n){for(var i=0;i<n;i++)dust.push({x:cx+(Math.random()*14-7),y:cy+(Math.random()*6-3),r:2+Math.random()*3,life:1})}\n' +
  'function loop(){\n' +
  'frame++;\n' +
  'if(!won){\n' +
  'if(keys.L){vx=Math.max(-4,vx-0.6);dir=-1}else if(keys.R){vx=Math.min(4,vx+0.6);dir=1}else vx*=0.8;\n' +
  'var wasOn=p.on,fall=vy;\n' +
  'vy=Math.min(12,vy+0.55);if(keys.J&&p.on){vy=-10.5;p.on=false;puff(p.x+12,p.y+30,4)}\n' +
  'p.x=Math.max(0,Math.min(C.width-p.w,p.x+vx));p.y+=vy;p.on=false;\n' +
  'PLATS.forEach(function(t){if(p.x+p.w>t.x&&p.x<t.x+t.w&&p.y+p.h>t.y&&p.y+p.h<t.y+t.h+Math.max(8,vy)){if(vy>=0){p.y=t.y-p.h;vy=0;p.on=true}}});\n' +
  'if(!wasOn&&p.on&&fall>5){land=8;puff(p.x+12,p.y+30,6)}\n' +
  'if(p.on&&Math.abs(vx)>0.5){runT++;if(runT%14===0)puff(p.x+12-dir*10,p.y+30,2)}\n' +
  'if(land>0)land--;\n' +
  'coins.forEach(function(c){if(!c.ok&&Math.abs(p.x+12-c.x)<20&&Math.abs(p.y+16-c.y)<24){c.ok=true;got++;hud();if(got===5)won=true,document.getElementById("st").textContent="🎉 Minden ér megvan — teljesítve!"}});\n' +
  '}\n' +
  'dust=dust.filter(function(d){d.life-=0.04;d.y-=0.4;return d.life>0});\n' +
  // HÁTTÉR: égszín-gradiens + parallax dombok + felhők
  'var g=x.createLinearGradient(0,0,0,360);g.addColorStop(0,"#123049");g.addColorStop(0.6,"#1d4150");g.addColorStop(1,"#0e1a12");\n' +
  'x.fillStyle=g;x.fillRect(0,0,C.width,C.height);\n' +
  "x.fillStyle='rgba(255,255,255,0.75)';\n" +
  '[[70,58,1],[300,42,0.8],[540,74,1.15]].forEach(function(cl,i){var cx=(cl[0]-frame*0.12*cl[2])%740;if(cx<-60)cx+=740;var cy=cl[1],s=cl[2];\n' +
  'x.beginPath();x.arc(cx,cy,16*s,0,7);x.arc(cx+18*s,cy-8*s,12*s,0,7);x.arc(cx+36*s,cy,14*s,0,7);x.arc(cx+16*s,cy+7*s,14*s,0,7);x.fill()});\n' +
  "x.fillStyle='#16333c';x.beginPath();x.moveTo(0,300);x.lineTo(90,230);x.lineTo(190,300);x.lineTo(320,215);x.lineTo(450,300);x.lineTo(560,245);x.lineTo(640,300);x.lineTo(640,360);x.lineTo(0,360);x.fill();\n" +
  "x.fillStyle='#1b4046';x.beginPath();x.moveTo(0,340);x.lineTo(140,285);x.lineTo(260,340);x.lineTo(420,280);x.lineTo(540,335);x.lineTo(640,300);x.lineTo(640,360);x.lineTo(0,360);x.fill();\n" +
  // POLCOK: föld + fű-csík + fűcsomók
  'PLATS.forEach(function(t,i){\n' +
  "x.fillStyle='#5b4432';x.fillRect(t.x,t.y,t.w,t.h);\n" +
  "x.fillStyle='#3d2f22';for(var gy=t.y+4;gy<t.y+t.h;gy+=6){for(var gx=t.x+((gy*7)%14);gx<t.x+t.w;gx+=14)x.fillRect(gx,gy,7,3)}\n" +
  "x.fillStyle='#3ea552';x.fillRect(t.x,t.y,t.w,5);\n" +
  "x.fillStyle='#59c96e';for(var fx=t.x+4;fx<t.x+t.w-4;fx+=11)x.fillRect(fx,t.y-3,2,3);\n" +
  '});\n' +
  // CÉLZÁSZLÓ a jobb alsó sarokban
  "x.fillStyle='#8a8f98';x.fillRect(618,258,3,34);\n" +
  "x.fillStyle='#ef4444';x.beginPath();x.moveTo(621,258);x.lineTo(621+26+Math.sin(frame/20)*3,264);x.lineTo(621,272);x.closePath();x.fill();\n" +
  // ÉRMÉK: forgó, csillogó
  'coins.forEach(function(c){if(!c.ok){var sc=Math.abs(Math.sin(frame/12+c.x));\n' +
  "x.fillStyle='#fbbf24';x.beginPath();x.ellipse(c.x,c.y+Math.sin(frame/10+c.x)*2,9*Math.max(0.35,sc),9,0,0,7);x.fill();\n" +
  "x.fillStyle='#fde68a';x.beginPath();x.ellipse(c.x-2,c.y-2,3*Math.max(0.3,sc),3,0,0,7);x.fill()}});\n" +
  // PORSzemcsék
  "x.fillStyle='rgba(255,255,255,0.5)';dust.forEach(function(d){x.globalAlpha=d.life;x.beginPath();x.arc(d.x,d.y,d.r,0,7);x.fill()});x.globalAlpha=1;\n" +
  // HŐS: rajzolt karakter — sapka, szemek, test, hintaláb; futásnál lépked, ugrásnál összehúz
  "(function(){var cx=p.x+12,cy=p.y,leg=Math.sin(runT/4.5)*(p.on&&Math.abs(vx)>0.5?5:0),squash=p.on?0:(land>0?3:0),f=dir;\n" +
  'x.save();x.translate(cx,cy+32+squash);x.scale(f,1);x.translate(-12,-32);\n' +
  "x.fillStyle='#2563eb';x.fillRect(6,30-leg,6,6+leg);x.fillRect(12,30+leg,6,6-leg);\n" + // lábak
  "x.fillStyle='#dc2626';x.fillRect(5,16,14,14);x.fillRect(4,20,16,4);\n" + // póló+öv
  "x.fillStyle='#f5d0a9';x.fillRect(8,6,10,10);\n" + // arc
  "x.fillStyle='#ef4444';x.fillRect(6,2,14,5);x.fillRect(2,4,9,4);\n" + // sapka+csőrsapka
  "x.fillStyle='#fff';x.fillRect(10,10,3,3);x.fillRect(15,10,3,3);\n" +
  "x.fillStyle='#111827';x.fillRect(11.5,11,1.6,1.6);x.fillRect(16.5,11,1.6,1.6);\n" +
  "x.fillStyle='#f5d0a9';x.fillRect(19,18+Math.sin(runT/4.5)*3,5,4);\n" + // kar
  'x.restore();})();\n' +
  'requestAnimationFrame(loop)}\n' +
  "addEventListener('keydown',function(e){if(e.key==='ArrowLeft')keys.L=true;if(e.key==='ArrowRight')keys.R=true;if(e.key==='ArrowUp'||e.key===' ')keys.J=true});\n" +
  "addEventListener('keyup',function(e){if(e.key==='ArrowLeft')keys.L=false;if(e.key==='ArrowRight')keys.R=false;if(e.key==='ArrowUp'||e.key===' ')keys.J=false});\n" +
  'reset();requestAnimationFrame(loop);\n' +
  '<\/script>' + TAIL;

/* ————————————————— 10. ASZTEROIDA-LÖVŐ v3 —————————————————
 * A hajó FELFELÉ néz (rajzolt rakéta, orr fent) és NEM lő magától:
 * szóköz, a 🔥 Lő gomb vagy kattintás/érintés indít lövedéket, rövid
 * cooldown-nal. A hulló köveket lődd szét — nagy aszteroida kettéhasad.
 * Vesztés csak akkor van, ha kő találja el a hajót. */
const SHOOTER =
  HEAD + DARK +
  '#c{background:#050510;border:2px solid #334155;border-radius:8px;max-width:96vw;height:auto}' +
  '.pads{display:flex;gap:8px;justify-content:center}' +
  '</style></head><body>\n<h1>☄️ Aszteroida-lövő</h1>\n' +
  '<div id="hud">Pont: <b id="sc">0</b> · Élet: <b id="lv">3</b> · Hullám: <b id="wv">1</b></div>\n' +
  '<canvas id="c" width="480" height="560"></canvas>\n' +
  '<div id="st" style="min-height:20px;font-size:14px;color:#f87171"></div>\n' +
  '<div class="pads"><button id="fireB">🔥 Lő</button> <button onclick="reset()">↻ Új játék</button></div>\n' +
  '<div><small style="color:#64748b">← → vagy húzd az ujjad · szóköz / 🔥 Lő / kattintás: tüzelés</small></div>\n' +
  '<script>\n' +
  "var C=document.getElementById('c'),x=C.getContext('2d');\n" +
  '// urlovo v3: kézi tüzelés — a hajó NEM lő magától, szóközzel / Lő gombbal lősz\n' +
  'var ship,bul,ast,frame,score,lives,wave,over,spawnT,inv,cd;\n' +
  'var keys={L:0,R:0,F:0};\n' +
  'function reset(){ship={x:C.width/2};bul=[];ast=[];score=0;lives=3;wave=1;over=false;frame=0;spawnT=40;inv=0;cd=0;keys={L:0,R:0,F:0};document.getElementById("st").textContent="";hud()}\n' +
  'function hud(){document.getElementById("sc").textContent=score;document.getElementById("lv").textContent=lives;document.getElementById("wv").textContent=wave}\n' +
  // aszteroida: egyenetlen sokszög, 3 méret (nagy→közepes→kicsi)
  'function mkAst(size,ax,ay){var r=size===3?30:size===2?20:12;var pts=[];for(var i=0;i<8;i++)pts.push(0.72+Math.random()*0.5);\n' +
  'return {x:ax!==undefined?ax:20+r+Math.random()*(C.width-40-2*r),y:ay!==undefined?ay:-40,size:size,r:r,pts:pts,rot:Math.random()*7,vr:(Math.random()-0.5)*0.05,vy:0.9+Math.random()*0.7+wave*0.18,vx:(Math.random()-0.5)*0.8}}\n' +
  'function fire(){if(cd<=0){bul.push({x:ship.x,y:472});cd=13}}\n' +
  '(function(){var fb=document.getElementById("fireB");\n' +
  'fb.addEventListener("pointerdown",function(e){e.preventDefault();keys.F=1});\n' +
  '["pointerup","pointerleave","pointercancel"].forEach(function(ev){fb.addEventListener(ev,function(){keys.F=0})})})();\n' +
  'function loop(){\n' +
  'frame++;\n' +
  'if(!over){\n' +
  'if(inv>0)inv--;\n' +
  'if(cd>0)cd--;\n' +
  'if(keys.F)fire();\n' +
  'ship.x+=(keys.R-keys.L)*4;ship.x=Math.max(16,Math.min(C.width-16,ship.x));\n' +
  'spawnT--;\n' +
  'if(spawnT<=0){ast.push(mkAst(Math.random()<0.75?3:2));spawnT=Math.max(28,90-wave*9)}\n' +
  'bul.forEach(function(b){b.y-=8.5});bul=bul.filter(function(b){return b.y>-12});\n' +
  'ast.forEach(function(a){a.y+=a.vy;a.x+=a.vx;a.rot+=a.vr;if(a.x<a.r)a.vx=Math.abs(a.vx);if(a.x>C.width-a.r)a.vx=-Math.abs(a.vx)});\n' +
  // lövedék-találat: nagy → 2 közepes, közepes → 2 kicsi, kicsi → eltűnik
  'for(var ai=ast.length-1;ai>=0;ai--){var a=ast[ai],hit=false;\n' +
  'for(var bi=bul.length-1;bi>=0;bi--){var b=bul[bi];if(Math.abs(b.x-a.x)<a.r+4&&Math.abs(b.y-a.y)<a.r+6){bul.splice(bi,1);hit=true;break}}\n' +
  'if(hit){if(a.size>1){ast.push(mkAst(a.size-1,a.x-a.r*0.6,a.y));ast.push(mkAst(a.size-1,a.x+a.r*0.6,a.y))}score+=a.size*10;ast.splice(ai,1);hud()}}\n' +
  // a lehullott aszteroida nem büntet — csak elúszik; VESZTÉS csak ütközéskor van
  'ast=ast.filter(function(a){return a.y<C.height+70});\n' +
  // hajó-ütközés (rövid sebezhetetlenség után újra)
  'if(inv===0)for(var si=ast.length-1;si>=0;si--){var a2=ast[si];\n' +
  'if(a2.y+a2.r>462&&a2.y<524&&Math.abs(a2.x-ship.x)<a2.r+11){ast.splice(si,1);lives--;inv=80;hud();\n' +
  'if(lives<=0){over=true;document.getElementById("st").textContent="💥 Az aszteroida eltalálta a hajót — vége! Pont: "+score}\n' +
  'break}}\n' +
  'if(!over&&frame%420===0){wave++;hud()}\n' +
  '}\n' +
  "x.fillStyle='#050510';x.fillRect(0,0,C.width,C.height);\n" +
  "x.fillStyle='#8ea2ff';for(var s2=0;s2<24;s2++){x.fillRect((s2*197)%C.width,(s2*131)%C.height,2,2)}\n" +
  'ast.forEach(function(a){x.save();x.translate(a.x,a.y);x.rotate(a.rot);\n' +
  "x.fillStyle='#8a7f70';x.beginPath();\n" +
  'for(var i=0;i<8;i++){var an=i/8*Math.PI*2,rr=a.r*a.pts[i];var px2=Math.cos(an)*rr,py2=Math.sin(an)*rr;if(i)x.lineTo(px2,py2);else x.moveTo(px2,py2)}\n' +
  "x.closePath();x.fill();x.strokeStyle='#57534e';x.stroke();x.restore()});\n" +
  "x.fillStyle='#fbbf24';bul.forEach(function(b){x.fillRect(b.x-2,b.y-9,4,12)});\n" +
  // hajó: FELFELÉ néző rakéta — az orr a lövedékek irányába mutat; sebezhetetlenség alatt villog
  'if(!(inv>0&&(frame>>2)%2===0)){var sx=ship.x;\n' +
  "x.fillStyle='#22d3ee';x.beginPath();x.moveTo(sx,472);x.lineTo(sx-15,514);x.lineTo(sx-15,502);x.lineTo(sx-6,496);x.lineTo(sx+6,496);x.lineTo(sx+15,502);x.lineTo(sx+15,514);x.closePath();x.fill();\n" +
  "x.fillStyle='#0e7490';x.fillRect(sx-4,494,8,12);\n" +
  "x.fillStyle='#f97316';x.beginPath();x.moveTo(sx-5,514);x.lineTo(sx,522+Math.sin(frame/3)*3);x.lineTo(sx+5,514);x.closePath();x.fill();\n" +
  '}\n' +
  'requestAnimationFrame(loop)}\n' +
  "addEventListener('keydown',function(e){if(e.key.indexOf('Arrow')===0||e.key===' ')e.preventDefault();\n" +
  "if(e.key==='ArrowLeft')keys.L=1;if(e.key==='ArrowRight')keys.R=1;\n" +
  "if(e.key===' '||e.key==='f'||e.key==='F')keys.F=1});\n" +
  "addEventListener('keyup',function(e){if(e.key==='ArrowLeft')keys.L=0;if(e.key==='ArrowRight')keys.R=0;\n" +
  "if(e.key===' '||e.key==='f'||e.key==='F')keys.F=0});\n" +
  "C.addEventListener('pointerdown',function(){fire()});\n" +
  "function tptr(e){var r=C.getBoundingClientRect();var cx=(e.touches?e.touches[0].clientX:e.clientX)-r.left;ship.x=Math.max(16,Math.min(C.width-16,cx*C.width/r.width))}\n" +
  "C.addEventListener('mousemove',tptr);C.addEventListener('touchmove',function(e){e.preventDefault();tptr(e)},{passive:false});\n" +
  'reset();requestAnimationFrame(loop);\n' +
  '<\/script>' + TAIL;

/* ————————————————— 11. PONG ————————————————— */
const PONG =
  HEAD + DARK +
  '#c{background:#0a0f1e;border:2px solid #334155;border-radius:8px;max-width:96vw;height:auto}' +
  '</style></head><body>\n<h1>🏓 Ping-pong</h1>\n' +
  '<div id="hud">Te: <b id="s1">0</b> · Gép: <b id="s2">0</b> (5-ig)</div>\n' +
  '<canvas id="c" width="560" height="360"></canvas>\n<div id="st" style="min-height:20px;font-size:15px"></div>\n' +
  '<div><button onclick="reset()">↻ Új játék</button> <small style="color:#64748b">egér / érintés / W-S</small></div>\n' +
  '<script>\n' +
  "var C=document.getElementById('c'),x=C.getContext('2d');\n" +
  'var p1,p2,ball,s1,s2,over;\n' +
  'function reset(){p1=150;p2=150;s1=0;s2=0;over=false;serve(1);document.getElementById("st").textContent="";hud()}\n' +
  'function hud(){document.getElementById("s1").textContent=s1;document.getElementById("s2").textContent=s2}\n' +
  'function serve(d){ball={x:C.width/2,y:C.height/2,vx:4.6*d,vy:(Math.random()*4-2)}}\n' +
  'function loop(){\n' +
  'if(!over){\n' +
  'ball.x+=ball.vx;ball.y+=ball.vy;\n' +
  'if(ball.y<8||ball.y>C.height-8)ball.vy*=-1;\n' +
  'if(ball.x<26&&ball.y>p1-40&&ball.y<p1+40&&ball.vx<0){ball.vx=Math.abs(ball.vx)+0.3;ball.vy+=(ball.y-p1)/18}\n' +
  'if(ball.x>C.width-26&&ball.y>p2-40&&ball.y<p2+40&&ball.vx>0){ball.vx=-(Math.abs(ball.vx)+0.3);ball.vy+=(ball.y-p2)/18}\n' +
  'p2+=Math.max(-4.2,Math.min(4.2,(ball.y-p2)*0.09));p2=Math.max(40,Math.min(C.height-40,p2));\n' +
  'if(ball.x<0){s2++;hud();if(s2>=5){over=true;document.getElementById("st").textContent="🤖 A gép nyert — ↻ újrakezdés"}else serve(1)}\n' +
  'if(ball.x>C.width){s1++;hud();if(s1>=5){over=true;document.getElementById("st").textContent="🎉 Nyertél! 5 pont — ↻ új meccs"}else serve(-1)}\n' +
  '}\n' +
  "x.fillStyle='#0a0f1e';x.fillRect(0,0,C.width,C.height);\n" +
  "x.strokeStyle='#1e293b';x.setLineDash([6,8]);x.beginPath();x.moveTo(C.width/2,0);x.lineTo(C.width/2,C.height);x.stroke();x.setLineDash([]);\n" +
  "x.fillStyle='#22c55e';x.fillRect(14,p1-40,10,80);\n" +
  "x.fillStyle='#f87171';x.fillRect(C.width-24,p2-40,10,80);\n" +
  "x.fillStyle='#f8fafc';x.beginPath();x.arc(ball.x,ball.y,7,0,7);x.fill();\n" +
  'requestAnimationFrame(loop)}\n' +
  "function ptr(e){var r=C.getBoundingClientRect();var cy=(e.touches?e.touches[0].clientY:e.clientY)-r.top;p1=Math.max(40,Math.min(C.height-40,cy*C.height/r.height))}\n" +
  "C.addEventListener('mousemove',ptr);C.addEventListener('touchmove',function(e){e.preventDefault();ptr(e)},{passive:false});\n" +
  "addEventListener('keydown',function(e){if(e.key==='w'||e.key==='W')p1-=26;if(e.key==='s'||e.key==='S')p1+=26;p1=Math.max(40,Math.min(C.height-40,p1))});\n" +
  'reset();requestAnimationFrame(loop);\n' +
  '<\/script>' + TAIL;

/* ————————————————— 12. PACMAN —————————————————
 * A régi generált labirintus helyett igazi Pacman: pöttyök és 4 pillecukor,
 * 4 különböző viselkedésű szellem (üldözés/szétszóródás/menekülés), élet-
 * veszteség, szintek, alagút, rekordkövetés. Nyilak / WASD / gombok. */
const MAZE =
  HEAD + DARK +
  '#c{background:#05060f;border:2px solid #334155;border-radius:8px;max-width:96vw;height:auto}' +
  '.pad{display:flex;gap:6px;justify-content:center}' +
  '.pad button{width:56px;font-size:16px}' +
  '</style></head><body>\n<h1>👻 Pacman</h1>\n' +
  '<div id="hud">Pont: <b id="sc">0</b> · Legjobb: <b id="hi">0</b> · Élet: <b id="lv">3</b> · Szint: <b id="sl">1</b></div>\n' +
  '<canvas id="c" width="456" height="504"></canvas>\n<div id="st" style="min-height:20px;font-size:15px;color:#4ade80"></div>\n' +
  '<div><button onclick="resetAll()">↻ Új játék</button> <small style="color:#64748b">nyilak / WASD · p: szünet — egyél meg minden pöttyöt!</small></div>\n' +
  '<div class="pad"><button onclick="setDir(&quot;up&quot;)" aria-label="Fel">▲</button><button onclick="setDir(&quot;left&quot;)" aria-label="Balra">◀</button><button onclick="setDir(&quot;down&quot;)" aria-label="Le">▼</button><button onclick="setDir(&quot;right&quot;)" aria-label="Jobbra">▶</button></div>\n' +
  '<script>\n' +
  "var C=document.getElementById('c'),x=C.getContext('2d');\n" +
  '// pacman — klasszikus szabályok: pöttyök, pillecukor, szellemek, életek, szintek\n' +
  'var CW=19,CH=21,TS=24;\n' +
  "var MAP=['###################','#o.......#.......o#','#.##.###.#.###.##.#','#.................#','#.##.#.#####.#.##.#','#....#...#...#....#','####.###.#.###.####','#......#...#......#','#.####.#####.####.#','T.................T','#.####.## ##.####.#','#....#...#...#....#','####.###.#.###.####','#o.......#.......o#','#.##.###.#.###.##.#','#.................#','#.##.#.#####.#.##.#','#....#...#...#....#','#.##.###.#.###.##.#','#.................#','###################'];\n" +
  "var DIRS={up:[0,-1],left:[-1,0],down:[0,1],right:[1,0]};\n" +
  "var OPP={up:'down',down:'up',left:'right',right:'left'};\n" +
  'var dots,dotsLeft,pac,ghosts,score,lives,level,state,stateT,frame=0,frightT,combo,hi=0,paused=false,started=false;\n' +
  "var modeT=420,modePhase='scatter';\n" +
  "try{hi=+localStorage.getItem('pac-hi')||0}catch(e){}\n" +
  'function hud(){document.getElementById("sc").textContent=score;document.getElementById("lv").textContent=lives;document.getElementById("sl").textContent=level;\n' +
  'if(score>hi){hi=score;try{localStorage.setItem("pac-hi",""+hi)}catch(e){}}\n' +
  'document.getElementById("hi").textContent=hi}\n' +
  'function cell(tx,ty){var r=MAP[ty];if(!r)return "#";tx=(tx+CW)%CW;var c=r[tx];return c==="T"?" ":c}\n' +
  'function open(tx,ty,d){var v=DIRS[d];if(!v)return false;var nx=tx+v[0],ny=ty+v[1];if(ny<0||ny>=CH)return false;return cell(nx,ny)!=="#"}\n' +
  'function mkDots(){dots=[];dotsLeft=0;for(var t=0;t<CH;t++){dots.push([]);for(var i=0;i<CW;i++){var c=cell(i,t);var v=c==="."?1:c==="o"?2:0;dots[t][i]=v;if(v)dotsLeft++}}}\n' +
  'function mkGhost(n,c,tx,ty,d,corner){return {name:n,col:c,tx:tx,ty:ty,off:0,dir:d,pend:null,corner:corner,st:"normal"}}\n' +
  'function respawnAll(){pac={tx:9,ty:15,off:0,dir:"left",pend:null};\n' +
  'ghosts=[mkGhost("Blinky","#ff3b30",5,9,"left",[17,1]),mkGhost("Pinky","#ff9ff3",7,9,"right",[1,1]),mkGhost("Inky","#22d3ee",11,9,"left",[17,19]),mkGhost("Clyde","#ffb852",13,9,"right",[1,19])];\n' +
  'frightT=0;combo=0;paused=false}\n' +
  'function resetAll(){score=0;lives=3;level=1;state="play";stateT=0;started=false;modeT=420;modePhase="scatter";mkDots();respawnAll();document.getElementById("st").textContent="";hud()}\n' +
  'function setDir(d){pac.pend=d;if(state==="play"&&!paused)started=true}\n' +
  // csempénkénti mozgás: középpontnál fordulhat, alagútban átcsúszik a másik oldalra
  'function stepActor(a,spd,onCenter){\n' +
  'var guard=0;\n' +
  'while(spd>0.001&&guard++<12){\n' +
  'if(a.pend&&a.pend!==a.dir&&OPP[a.dir]===a.pend){a.dir=a.pend;a.off=-a.off;a.pend=null}\n' +
  'var d=DIRS[a.dir];if(!d)return;\n' +
  'if(a.off===0){\n' +
  'if(a.pend&&a.pend!==a.dir&&open(a.tx,a.ty,a.pend)){a.dir=a.pend}\n' +
  'a.pend=null;\n' +
  'if(onCenter)onCenter(a);\n' +
  'if(!open(a.tx,a.ty,a.dir))return}\n' +
  'if(a.off<0){var st=Math.min(spd,-a.off);a.off+=st;spd-=st}\n' +
  'else{var st2=Math.min(spd,12-a.off);a.off+=st2;spd-=st2;\n' +
  'if(a.off>=12){var carry=a.off-12;a.tx+=d[0];a.ty+=d[1];if(a.tx<0)a.tx=CW-1;if(a.tx>=CW)a.tx=0;a.off=-12+carry}}}}\n' +
  'function pacCenter(a){\n' +
  'var d=dots[a.ty]&&dots[a.ty][a.tx];\n' +
  'if(d===1){dots[a.ty][a.tx]=0;dotsLeft--;score+=10;hud()}\n' +
  'else if(d===2){dots[a.ty][a.tx]=0;dotsLeft--;score+=50;frightT=480;combo=0;hud();\n' +
  'ghosts.forEach(function(g){if(g.st==="normal"){g.dir=OPP[g.dir];g.off=-g.off}})}\n' +
  'if(dotsLeft<=0&&state==="play"){state="clear";stateT=130;score+=500;hud();document.getElementById("st").textContent="🎉 Szint teljesítve! Jön a "+(level+1)+". pálya…"}}\n' +
  'function bestDir(g,opts,t){var best=opts[0],bd=1e9;\n' +
  'opts.forEach(function(dd){var v=DIRS[dd];var nx=(g.tx+v[0]+CW)%CW,ny=g.ty+v[1];var d2=(nx-t[0])*(nx-t[0])+(ny-t[1])*(ny-t[1]);if(d2<bd){bd=d2;best=dd}});\n' +
  'return best}\n' +
  'function chaseTarget(g){\n' +
  'var pv=DIRS[pac.dir]||[0,0];\n' +
  'if(g.name==="Blinky")return [pac.tx,pac.ty];\n' +
  'if(g.name==="Pinky")return [pac.tx+pv[0]*3,pac.ty+pv[1]*3];\n' +
  'if(g.name==="Inky")return [pac.tx+pv[0]*2,pac.ty+pv[1]*2];\n' +
  'var dx=pac.tx-g.tx,dy=pac.ty-g.ty;\n' +
  'return (dx*dx+dy*dy>49)?[pac.tx,pac.ty]:g.corner}\n' +
  'function ghostCenter(g){\n' +
  'if(g.st==="eye"&&g.tx===9&&g.ty===10){g.st="normal"}\n' +
  "var opts=[];['up','left','down','right'].forEach(function(dd){if(dd!==OPP[g.dir]&&open(g.tx,g.ty,dd))opts.push(dd)});\n" +
  'if(!opts.length)opts.push(OPP[g.dir]);\n' +
  'if(g.st==="eye"){g.dir=bestDir(g,opts,[9,10]);return}\n' +
  'if(frightT>0){g.dir=opts[(Math.random()*opts.length)|0];return}\n' +
  'var tgt=modePhase==="scatter"?g.corner:chaseTarget(g);\n' +
  'g.dir=bestDir(g,opts,tgt)}\n' +
  'function pacPix(){var v=DIRS[pac.dir]||[0,0];return [pac.tx*24+12+v[0]*pac.off,pac.ty*24+12+v[1]*pac.off]}\n' +
  'function ghostPix(g){var v=DIRS[g.dir]||[0,0];return [g.tx*24+12+v[0]*g.off,g.ty*24+12+v[1]*g.off]}\n' +
  'function die(){lives--;hud();\n' +
  'if(lives<=0){state="over";document.getElementById("st").textContent="💥 VÉGE! Pont: "+score+" — nyomd az ↻ Új játékot";\n' +
  'try{localStorage.setItem("pac-hi",""+hi)}catch(e){}}\n' +
  'else{state="dead";stateT=80;document.getElementById("st").textContent="👻 Megcsíptek! Még "+lives+" életed van…"}}\n' +
  'function collisions(){var pp=pacPix();\n' +
  'ghosts.forEach(function(g){if(g.st==="eye")return;var gp=ghostPix(g);\n' +
  'if(Math.abs(pp[0]-gp[0])<13&&Math.abs(pp[1]-gp[1])<13){\n' +
  'if(frightT>0){score+=200<<combo;combo=Math.min(combo+1,3);g.st="eye";hud()}\n' +
  'else if(state==="play"){die()}}})}\n' +
  'function loop(){\n' +
  'frame++;\n' +
  'if(state==="play"&&started&&!paused){\n' +
  'stepActor(pac,2.25,pacCenter);\n' +
  'var gs=Math.min(2.35,1.9+(level-1)*0.08);\n' +
  'ghosts.forEach(function(g){var sp=g.st==="eye"?4.5:(frightT>0?1.05:gs);stepActor(g,sp,ghostCenter)});\n' +
  'if(frightT>0)frightT--;else{modeT--;if(modeT<=0){if(modePhase==="scatter"){modePhase="chase";modeT=1200}else{modePhase="scatter";modeT=420}}}\n' +
  'collisions();\n' +
  '}\n' +
  'if(state==="dead"){stateT--;if(stateT<=0){respawnAll();state="play";document.getElementById("st").textContent=""}}\n' +
  'if(state==="clear"){stateT--;if(stateT<=0){level++;mkDots();respawnAll();state="play";document.getElementById("st").textContent="";hud()}}\n' +
  'draw();\n' +
  'requestAnimationFrame(loop)}\n' +
  'function rr(a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();x.fill()}\n' +
  'function draw(){\n' +
  "x.fillStyle='#05060f';x.fillRect(0,0,C.width,C.height);\n" +
  '// falak + ház + pöttyök\n' +
  'for(var t=0;t<CH;t++)for(var i=0;i<CW;i++){\n' +
  'var c=cell(i,t);\n' +
  'if(c==="#"){x.fillStyle="#1a34c4";rr(i*24+2,t*24+2,20,20,5);x.strokeStyle="#4f6dff";x.lineWidth=1;x.strokeRect(i*24+2.5,t*24+2.5,19,19)}\n' +
  'else if(c===" "){x.fillStyle="#0b1030";x.fillRect(i*24+2,t*24+2,20,20)}\n' +
  'var d=dots[t]&&dots[t][i];\n' +
  'if(d===1){x.fillStyle="#ffd7a8";x.fillRect(i*24+10,t*24+10,4,4)}\n' +
  'else if(d===2&&(frame>>4)%2===0){x.fillStyle="#ffd7a8";x.beginPath();x.arc(i*24+12,t*24+12,6,0,7);x.fill()}}\n' +
  '// pacman\n' +
  '(function(){var pp=pacPix();var v=DIRS[pac.dir]||DIRS.left;\n' +
  'var ang=Math.atan2(v[1],v[0]);\n' +
  'var mo=0.28+0.24*Math.abs(Math.sin(frame/4));\n' +
  "x.fillStyle='#ffe600';x.beginPath();x.moveTo(pp[0],pp[1]);x.arc(pp[0],pp[1],11,ang+mo,ang-mo+Math.PI*2);x.closePath();x.fill()})();\n" +
  '// szellemek\n' +
  'ghosts.forEach(function(g){\n' +
  'var gp=ghostPix(g);\n' +
  'var fright=frightT>0&&g.st==="normal";\n' +
  'var flash=fright&&frightT<150&&(frame>>3)%2===0;\n' +
  'if(g.st!=="eye"){\n' +
  "x.fillStyle=flash?'#e8ecff':(fright?'#2b31ff':g.col);\n" +
  'x.beginPath();x.arc(gp[0],gp[1]-2,10,Math.PI,0);x.lineTo(gp[0]+10,gp[1]+9);\n' +
  'x.lineTo(gp[0]+6.6,gp[1]+5);x.lineTo(gp[0]+3.3,gp[1]+9);x.lineTo(gp[0],gp[1]+5);x.lineTo(gp[0]-3.3,gp[1]+9);x.lineTo(gp[0]-6.6,gp[1]+5);x.lineTo(gp[0]-10,gp[1]+9);\n' +
  'x.closePath();x.fill()}\n' +
  "// szemek: a pillantás a mozgás irányába mutat\n" +
  'var v=DIRS[g.dir]||DIRS.left;\n' +
  '[[3.5,-4],[-3.5,-4]].forEach(function(e2){\n' +
  "x.fillStyle='#fff';x.beginPath();x.arc(gp[0]+e2[0],gp[1]+e2[1],3,0,7);x.fill();\n" +
  "x.fillStyle='#111827';x.beginPath();x.arc(gp[0]+e2[0]+v[0]*1.6,gp[1]+e2[1]+v[1]*1.6,1.6,0,7);x.fill()});\n" +
  'if(fright&&!flash){x.fillStyle="#fff";x.fillRect(gp[0]-4,gp[1]+2,8,1.5);x.fillRect(gp[0]-4,gp[1]+2,1.5,3);x.fillRect(gp[0]-1,gp[1]+2,1.5,3);x.fillRect(gp[0]+2.5,gp[1]+2,1.5,3)}});\n' +
  '// üzenetek\n' +
  'function overlay(big,small){x.fillStyle="rgba(2,6,23,0.72)";x.fillRect(0,200,C.width,104);\n' +
  'x.textAlign="center";x.fillStyle="#fbbf24";x.font="bold 26px system-ui";x.fillText(big,C.width/2,246);\n' +
  'x.fillStyle="#e2e8f0";x.font="15px system-ui";x.fillText(small,C.width/2,276);x.textAlign="left"}\n' +
  'if(!started&&state==="play")overlay("PACMAN","Egyél meg minden pöttyöt! Nyomj egy irányt (▲◀▼▶ vagy WASD)");\n' +
  'if(paused)overlay("SZÜNET","p: folytatás");\n' +
  'if(state==="dead"&&(frame>>3)%2===0)overlay("Sajnos…","");\n' +
  'if(state==="over")overlay("VÉGE!","Pont: "+score+" · Legjobb: "+hi+" — ↻ Új játék gombbal újrakezdheted");\n' +
  'if(state==="clear")overlay("SZINT "+level+" KÉSZ!","Jön a következő pálya…")}\n' +
  "addEventListener('keydown',function(e){var k=e.key;\n" +
  "var m={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',W:'up',s:'down',S:'down',a:'left',A:'left',d:'right',D:'right'}[k];\n" +
  'if(m){e.preventDefault();setDir(m)}\n' +
  "if(k==='p'||k==='P'){if(state==='play'){paused=!paused}}});\n" +
  'resetAll();\n' +
  'requestAnimationFrame(loop);\n' +
  '<\/script>' + TAIL;

/* ————————————————— 13. SIMON ————————————————— */
const SIMON =
  HEAD + DARK +
  '.pads{display:grid;grid-template-columns:repeat(2,110px);gap:10px}' +
  '.pad2{height:110px;border-radius:12px;border:2px solid #0006;opacity:.55;font-size:26px;color:#fff}' +
  '.pad2.lit{opacity:1;box-shadow:0 0 22px #fff5}' +
  '</style></head><body>\n<h1>🎵 Simon mondja</h1>\n' +
  '<div id="hud">Szint: <b id="lv">0</b> · Rekord: <b id="hi">0</b></div>\n' +
  "<div class='pads'>" +
  "<button class='pad2' style='background:#dc2626' onclick='tap(0)'>🔴</button>" +
  "<button class='pad2' style='background:#16a34a' onclick='tap(1)'>🟢</button>" +
  "<button class='pad2' style='background:#2563eb' onclick='tap(2)'>🔵</button>" +
  "<button class='pad2' style='background:#eab308' onclick='tap(3)'>🟡</button></div>\n" +
  '<div id="st" style="min-height:22px;font-size:15px"></div>\n' +
  '<div><button onclick="start()">▶ Indítás</button></div>\n' +
  '<script>\n' +
  'var seq,pos,level,hi=0,playing,locked;\n' +
  'var FREQ=[261.6,329.6,392,523.3];\n' +
  'function tone(i,dur){try{var a=new (window.AudioContext||window.webkitAudioContext)();var o=a.createOscillator(),g=a.createGain();o.type="square";o.frequency.value=FREQ[i];o.connect(g);g.connect(a.destination);g.gain.value=0.08;o.start();setTimeout(function(){o.stop();a.close()},dur||300)}catch(e){}}\n' +
  'function start(){seq=[];level=0;playing=false;locked=false;next()}\n' +
  'function next(){level++;document.getElementById("lv").textContent=level;if(level>hi){hi=level;document.getElementById("hi").textContent=hi}\n' +
  'seq.push((Math.random()*4)|0);pos=0;playing=true;document.getElementById("st").textContent="👀 Nézz és figyelj…";playSeq()}\n' +
  'function playSeq(){\n' +
  'locked=true;var pads=document.querySelectorAll(".pad2");\n' +
  'seq.forEach(function(s,i){setTimeout(function(){pads[s].classList.add("lit");tone(s,280);setTimeout(function(){pads[s].classList.remove("lit")},300)},i*620)});\n' +
  'setTimeout(function(){locked=false;document.getElementById("st").textContent="Te jössz! ("+seq.length+" lépés)"},seq.length*620+200)}\n' +
  'function tap(i){\n' +
  'if(!playing||locked)return;tone(i,220);\n' +
  'if(seq[pos]===i){pos++;if(pos===seq.length){document.getElementById("st").textContent="✅ Jó! Következő szint…";setTimeout(next,700)}}\n' +
  'else{tone(0,600);playing=false;document.getElementById("st").textContent="❌ Hibaszekvencia! Elért szint: "+level}}\n' +
  '<\/script>' + TAIL;

/* ————————————————— 14. AKASZTÓFA ————————————————— */
const HANGMAN =
  HEAD + DARK +
  '#c{background:#0f172a;border:2px solid #334155;border-radius:8px}' +
  '.kb{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;max-width:420px}' +
  '.kb button{width:34px;padding:8px 0;font-size:14px}' +
  '.kb button:disabled{opacity:.35}' +
  '#word{font-size:26px;letter-spacing:5px;font-family:monospace}' +
  '</style></head><body>\n<h1>🎯 Akasztófa</h1>\n' +
  '<canvas id="c" width="220" height="200"></canvas>\n' +
  '<div id="word"></div><div id="st" style="min-height:22px;font-size:14px"></div>\n' +
  "<div class='kb' id='kb'></div>\n" +
  '<div><button onclick="reset()">↻ Új szó</button></div>\n' +
  '<script>\n' +
  "var WORDS=['programozás','billentyűzet','számítógép','könyvtár','kerékpár','naplemente','villamos','olimpia','matematika','színház','kirándulás','csillagászat','zene','fagylalt','kutyagumi','repülőtér','hóember','szülinap','fényképész','társasjáték'];\n" +
  "var ROWS=['qwertyuiopőú','asdfghjkléáű','yxcvbnmöüó'];\n" +
  'var word,guessed,lives,won,lost;\n' +
  'function reset(){word=WORDS[(Math.random()*WORDS.length)|0];guessed={};lives=6;won=false;lost=false;document.getElementById("st").textContent="";render()}\n' +
  'function render(){\n' +
  'var disp=word.split("").map(function(ch){return ch===" "?" ":((guessed[ch]||lost)?ch:"_")}).join("");\n' +
  'document.getElementById("word").textContent=disp;\n' +
  'document.getElementById("st").textContent=won?"🎉 Eltaláltad! A szó: "+word:lost?"💀 Vége! A szó: "+word:"Életek: "+"❤️".repeat(lives)+"🖤".repeat(6-lives);\n' +
  'var kb=document.getElementById("kb");kb.innerHTML="";ROWS.forEach(function(row){row.split("").forEach(function(ch){var b=document.createElement("button");b.textContent=ch;if(guessed[ch]||won||lost)b.disabled=true;b.onclick=function(){guess(ch)};kb.appendChild(b)})});\n' +
  'draw()}\n' +
  'function guess(ch){\n' +
  'if(won||lost||guessed[ch])return;guessed[ch]=true;\n' +
  'if(word.indexOf(ch)<0){lives--;if(lives<=0){lost=true}}\n' +
  'if(!lost&&word.split("").every(function(c){return c===" "||guessed[c]}))won=true;\n' +
  'render()}\n' +
  'function draw(){var x=document.getElementById("c").getContext("2d");x.clearRect(0,0,220,200);\n' +
  "x.strokeStyle='#94a3b8';x.lineWidth=3;\n" +
  'x.beginPath();x.moveTo(20,190);x.lineTo(100,190);x.moveTo(60,190);x.lineTo(60,20);x.lineTo(140,20);x.lineTo(140,35);x.stroke();\n' +
  'var st=6-lives;\n' +
  'if(st>=1){x.beginPath();x.arc(140,52,16,0,7);x.stroke()}\n' +
  'if(st>=2){x.beginPath();x.moveTo(140,68);x.lineTo(140,120);x.stroke()}\n' +
  'if(st>=3){x.beginPath();x.moveTo(140,80);x.lineTo(118,100);x.stroke()}\n' +
  'if(st>=4){x.beginPath();x.moveTo(140,80);x.lineTo(162,100);x.stroke()}\n' +
  'if(st>=5){x.beginPath();x.moveTo(140,120);x.lineTo(122,155);x.stroke()}\n' +
  'if(st>=6){x.beginPath();x.moveTo(140,120);x.lineTo(158,155);x.stroke()}}\n' +
  'reset();\n' +
  '<\/script>' + TAIL;

/* ————————————————— 15. KVÍZ ————————————————— */
const QUIZ =
  HEAD + DARK +
  '.opt{display:block;width:100%;max-width:420px;margin:6px 0;padding:12px;text-align:left;font-size:15px}' +
  '.opt.ok{background:#064e3b;border-color:#22c55e}.opt.bad{background:#7f1d1d;border-color:#ef4444}' +
  '</style></head><body>\n<h1>❓ Kvíz</h1>\n' +
  '<div id="hud">Kérdés: <b id="qn">1</b>/8 · Pont: <b id="sc">0</b></div>\n' +
  '<div id="q" style="font-size:17px;font-weight:600;max-width:440px;text-align:center;min-height:48px"></div>\n' +
  '<div id="opts" style="width:100%;max-width:420px"></div>\n' +
  '<div id="st" style="min-height:22px;font-size:14px"></div>\n' +
  '<div><button onclick="reset()" id="nx" style="display:none">↻ Új játék</button></div>\n' +
  '<script>\n' +
  "var QS=[{q:'Melyik bolygót nevezik vörös bolygónak?',o:['Mars','Vénusz','Jupiter','Merkúr'],c:0},{q:'Hány nyelve van hivatalosan Svájcnak?',o:['2','3','4','5'],c:2},{q:'Ki írta a Harry Potter könyveket?',o:['Tolkien','Rowling','Martin','King'],c:1},{q:'Melyik a legnagyobb óceán?',o:['Atlanti','Indiai','Csendes-óceán','Sarki'],c:2},{q:'Mikor lett Magyarország NATO-tag?',o:['1999','1989','2004','1991'],c:0},{q:'Hány perc egy focimeccs alapidő?',o:['80','90','100','120'],c:1},{q:'Mi a Föld legnagyobb emlőse?',o:['Afrikai elefánt','Kék bálna','Cachalot','Zsiráf'],c:1},{q:'Melyik elem vegyjele a Fe?',o:['Fluor','Vas','Foszfor','Francium'],c:1}];\n" +
  'var idx,score,answered;\n' +
  'function reset(){idx=0;score=0;answered=false;document.getElementById("nx").style.display="none";document.getElementById("st").textContent="";show()}\n' +
  'function hud(){document.getElementById("qn").textContent=idx+1;document.getElementById("sc").textContent=score}\n' +
  'function show(){\n' +
  'hud();answered=false;var cur=QS[idx];document.getElementById("q").textContent=cur.q;\n' +
  'var order=cur.o.map(function(o,i){return [o,i]}).sort(function(){return Math.random()-0.5});\n' +
  'var box=document.getElementById("opts");box.innerHTML="";\n' +
  'order.forEach(function(pair){var b=document.createElement("button");b.className="opt";b.textContent=pair[0];\n' +
  'b.onclick=function(){\n' +
  'if(answered)return;answered=true;\n' +
  'var good=pair[1]===cur.c;\n' +
  'if(good){b.classList.add("ok");score++}else{b.classList.add("bad");\n' +
  'Array.prototype.forEach.call(box.children,function(ch,i2){if(!ch.classList.contains("bad")){}});\n' +
  '}\n' +
  'if(!good){box.querySelectorAll(".opt").forEach(function(bb){if(bb.textContent===cur.o[cur.c])bb.classList.add("ok")})}\n' +
  'hud();document.getElementById("st").textContent=good?"✅ Helyes!":"❌ A helyes válasz: "+cur.o[cur.c];\n' +
  'setTimeout(function(){idx++;if(idx>=QS.length){document.getElementById("q").textContent="Kész! Eredmény: "+score+"/"+QS.length;document.getElementById("opts").innerHTML="";document.getElementById("st").textContent=score>=6?"Kiemelkedő! 🏆":"Próbáld újra! 💪";document.getElementById("nx").style.display=""}else show()},1100);\n' +
  '};\n' +
  'box.appendChild(b)})}\n' +
  'reset();\n' +
  '<\/script>' + TAIL;

/* ————————————————— 16. KATTINTÓS (IDLE) ————————————————— */
const IDLE =
  HEAD + DARK +
  '#big{font-size:56px;padding:20px 40px;border-radius:20px}' +
  '.shop{display:flex;flex-direction:column;gap:8px;width:280px}' +
  '.shop button{display:flex;justify-content:space-between}' +
  '</style></head><body>\n<h1>💰 Kattintós birodalom</h1>\n' +
  '<div id="hud">Egyenleg: <b id="co">0</b> arany · másodpercenként: <b id="ps">0</b></div>\n' +
  "<button id='big' onclick='click1()'>🪙</button>\n" +
  "<div class='shop'>" +
  "<button onclick='buy(0)'><span>👆 Erősebb kattintás (Lv.<span id='l0'>0</span>)</span><span id='c0'>30</span></button>" +
  "<button onclick='buy(1)'><span>🤖 Segéd (Lv.<span id='l1'>0</span>)</span><span id='c1'>15</span></button>" +
  "<button onclick='buy(2)'><span>🏭 Műhely (Lv.<span id='l2'>0</span>)</span><span id='c2'>500</span></button>" +
  "<button onclick='buy(3)'><span>🏦 Bank (Lv.<span id='l3'>0</span>)</span><span id='c3'>3000</span></button></div>\n" +
  '<div style="color:#64748b;font-size:12px">A passzív gyűjtés akkor is folyik, amíg az oldal nyitva van.</div>\n' +
  '<script>\n' +
  'var coins=0,lvl=[0,0,0,0],COST=[30,15,500,3000],GROW=[1.5,1.35,1.5,1.6];\n' +
  'function perClick(){return 1+lvl[0]}\n' +
  'function perSec(){return lvl[1]+lvl[2]*10+lvl[3]*80}\n' +
  'function fmt(n){return Math.floor(n).toLocaleString("hu-HU")}\n' +
  'function hud(){document.getElementById("co").textContent=fmt(coins);document.getElementById("ps").textContent=fmt(perSec());\n' +
  'for(var i=0;i<4;i++){document.getElementById("l"+i).textContent=lvl[i];document.getElementById("c"+i).textContent=fmt(COST[i]*Math.pow(GROW[i],lvl[i]))+ " 🪙"}}\n' +
  'function click1(){coins+=perClick();hud()}\n' +
  'function buy(i){var cost=COST[i]*Math.pow(GROW[i],lvl[i]);if(coins<cost)return;coins-=cost;lvl[i]++;hud()}\n' +
  'setInterval(function(){coins+=perSec();hud()},1000);\n' +
  'hud();\n' +
  '<\/script>' + TAIL;

/* ————————————————— 17. TEENDŐLISTA ————————————————— */
const TODO =
  HEAD + DARK +
  '#app{width:100%;max-width:420px}' +
  '#app input{flex:1;padding:10px;background:#1e293b;border:1px solid #475569;border-radius:8px;color:#e2e8f0}' +
  '.item{display:flex;align-items:center;gap:8px;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:8px 10px;margin:6px 0}' +
  '.item.done span{text-decoration:line-through;color:#64748b}' +
  '.item span{flex:1}' +
  '.row{display:flex;gap:8px}' +
  '</style></head><body>\n<h1>📝 Teendőlista</h1>\n' +
  "<div id='app'><div class='row'><input id='inp' placeholder='Új teendő… (Enter)'><button onclick='add()'>+ Hozzáad</button></div>\n" +
  '<div id="list"></div><div id="st" style="color:#64748b;font-size:13px;text-align:center"></div></div>\n' +
  '<script>\n' +
  'var items=[];\n' +
  'function add(){var inp=document.getElementById("inp");var t=inp.value.trim();if(!t)return;items.push({t:t,d:false});inp.value="";render()}\n' +
  'function toggle(i){items[i].d=!items[i].d;render()}\n' +
  'function del(i){items.splice(i,1);render()}\n' +
  'function render(){var l=document.getElementById("list");l.innerHTML="";\n' +
  'items.forEach(function(it,i){var d=document.createElement("div");d.className="item"+(it.d?" done":"");\n' +
  'var cb=document.createElement("input");cb.type="checkbox";cb.checked=it.d;cb.onchange=function(){toggle(i)};\n' +
  'var s=document.createElement("span");s.textContent=it.t;\n' +
  'var b=document.createElement("button");b.textContent="✕";b.onclick=function(){del(i)};\n' +
  'd.appendChild(cb);d.appendChild(s);d.appendChild(b);l.appendChild(d)});\n' +
  'document.getElementById("st").textContent=items.filter(function(i){return i.d}).length+"/"+items.length+" kész"}\n' +
  'document.getElementById("inp").addEventListener("keydown",function(e){if(e.key==="Enter")add()});\n' +
  'render();\n' +
  '<\/script>' + TAIL;

/* ————————————————— 18. KALKULÁTOR ————————————————— */
const CALC =
  HEAD + DARK +
  '#disp{width:280px;padding:14px;font-size:26px;text-align:right;background:#0f172a;border:1px solid #475569;border-radius:10px;font-family:monospace;min-height:32px}' +
  '.g{display:grid;grid-template-columns:repeat(4,68px);gap:6px}' +
  '.g button{height:52px;font-size:19px}' +
  '.op{background:#334155!important}.eq{background:#16a34a!important;color:#04291a!important}' +
  '</style></head><body>\n<h1>🧮 Kalkulátor</h1>\n' +
  '<div id="disp">0</div>\n' +
  "<div class='g'>" +
  "<button onclick='clearAll()'>C</button><button onclick='neg()'>±</button><button onclick='pct()'>%</button><button class='op' onclick='op(\"÷\")'>÷</button>" +
  "<button onclick='digit(7)'>7</button><button onclick='digit(8)'>8</button><button onclick='digit(9)'>9</button><button class='op' onclick='op(\"×\")'>×</button>" +
  "<button onclick='digit(4)'>4</button><button onclick='digit(5)'>5</button><button onclick='digit(6)'>6</button><button class='op' onclick='op(\"−\")'>−</button>" +
  "<button onclick='digit(1)'>1</button><button onclick='digit(2)'>2</button><button onclick='digit(3)'>3</button><button class='op' onclick='op(\"+\")'>+</button>" +
  "<button onclick='digit(0)'>0</button><button onclick='dot()'>,</button><button onclick='back()'>⌫</button><button class='eq' onclick='eq()'>=</button></div>\n" +
  '<script>\n' +
  'var cur="0",prev=null,oper=null,fresh=true;\n' +
  'function disp(){document.getElementById("disp").textContent=String(cur).replace(".",",")}\n' +
  'function digit(d){if(fresh){cur=String(d);fresh=false}else{if(cur.replace("-","").replace(".","").length>=12)return;cur=cur==="0"?String(d):cur+d}disp()}\n' +
  'function dot(){if(fresh){cur="0.";fresh=false;return}if(cur.indexOf(".")<0)cur+=".";disp()}\n' +
  'function clearAll(){cur="0";prev=null;oper=null;fresh=true;disp()}\n' +
  'function back(){if(!fresh){cur=cur.slice(0,-1)||"0";disp()}}\n' +
  'function neg(){cur=String(-parseFloat(cur));disp()}\n' +
  'function pct(){cur=String(parseFloat(cur)/100);disp()}\n' +
  'function calc(){if(oper===null||prev===null)return;var a=prev,b=parseFloat(cur),r=0;\n' +
  'if(oper==="+")r=a+b;if(oper==="−")r=a-b;if(oper==="×")r=a*b;\n' +
  'if(oper==="÷"){if(b===0){cur="Hiba!";prev=null;oper=null;fresh=true;disp();return}r=a/b}\n' +
  'cur=String(Math.round(r*1e10)/1e10)}\n' +
  'function setOp(o){calc();prev=parseFloat(cur);oper=o;fresh=true;disp()}\n' +
  'function op(o){setOp(o)}\n' +
  'function eq(){calc();oper=null;prev=null;fresh=true;disp()}\n' +
  "addEventListener('keydown',function(e){if(e.key>='0'&&e.key<='9')digit(+e.key);if(e.key==='+')op('+');if(e.key==='-')op('−');if(e.key==='*')op('×');if(e.key==='/')op('÷');if(e.key==='Enter')eq();if(e.key==='Escape')clearAll();if(e.key==='Backspace')back()});\n" +
  'disp();\n' +
  '<\/script>' + TAIL;

/* ————————————————— 19. JELSZÓ-GENERÁTOR ————————————————— */
const PASSGEN =
  HEAD + DARK +
  '.box{width:100%;max-width:400px;display:flex;flex-direction:column;gap:10px}' +
  '#out{padding:14px;font-family:monospace;font-size:18px;background:#0f172a;border:1px solid #475569;border-radius:10px;word-break:break-all;text-align:center;min-height:24px}' +
  'label{display:flex;gap:8px;align-items:center;font-size:14px}' +
  '.row{display:flex;gap:10px;align-items:center}' +
  '</style></head><body>\n<h1>🔐 Jelszó-generátor</h1>\n' +
  "<div class='box'>" +
  '<div id="out">—</div>\n' +
  "<div class='row'><label>Hossz: <input id='len' type='range' min='8' max='32' value='16' oninput=\"document.getElementById('lenv').textContent=this.value\"></label><b id='lenv'>16</b></div>\n" +
  "<label><input id='c1' type='checkbox' checked> kisbetűk (a-z)</label>\n" +
  "<label><input id='c2' type='checkbox' checked> nagybetűk (A-Z)</label>\n" +
  "<label><input id='c3' type='checkbox' checked> számok (0-9)</label>\n" +
  "<label><input id='c4' type='checkbox' checked> jelek (!%+ stb.)</label>\n" +
  "<div class='row'><button onclick='gen()'>🔄 Generálás</button><button onclick='copy()'>📋 Másolás</button></div>\n" +
  '<div id="st" style="color:#64748b;font-size:12px"></div></div>\n' +
  '<script>\n' +
  'function sets(){var s="";\n' +
  'if(document.getElementById("c1").checked)s+="abcdefghijkmnopqrstuvwxyz";\n' +
  'if(document.getElementById("c2").checked)s+="ABCDEFGHJKLMNPQRSTUVWXYZ";\n' +
  'if(document.getElementById("c3").checked)s+="23456789";\n' +
  'if(document.getElementById("c4").checked)s+="!@#$%^&*()-_=+[]{}<>?";\n' +
  'return s}\n' +
  'function gen(){var s=sets();if(!s){document.getElementById("out").textContent="Válassz legalább egy karakterkészletet!";return}\n' +
  'var len=+document.getElementById("len").value,out="";\n' +
  'var arr=new Uint32Array(len);(window.crypto||window.msCrypto).getRandomValues(arr);\n' +
  'for(var i=0;i<len;i++)out+=s[arr[i]%s.length];\n' +
  'document.getElementById("out").textContent=out;document.getElementById("st").textContent="Jelszó előállítva ("+len+" karakter, biztonságos véletlen)"}\n' +
  'function copy(){var t=document.getElementById("out").textContent;\n' +
  'if(navigator.clipboard){navigator.clipboard.writeText(t).then(function(){document.getElementById("st").textContent="📋 Vágólapra másolva"},function(){document.getElementById("st").textContent="A másolás nem engedélyezett — jelöld ki kézzel"})}\n' +
  'else{document.getElementById("st").textContent="Jelöld ki kézzel a jelszót"}}\n' +
  'gen();\n' +
  '<\/script>' + TAIL;

/* ————————————————— Sablon-gyűjtemény ————————————————— */

export const GAME_TEMPLATES: GameTemplate[] = [
  { id: 'kigyo', name: 'Kígyó', emoji: '🐍', desc: 'Klasszikus kígyó: ételek gyűjtése, növekvő farok, rekordkövetés. Nyilak vagy képernyős gombok.', kind: 'jatek', lang: 'html', code: SNAKE },
  { id: 'tetris', name: 'Tetris', emoji: '🧱', desc: 'Illeszd a hulló alakzatokat: sorok törlése, pontozás, gyorsulás. Nyilak + szóköz.', kind: 'jatek', lang: 'html', code: TETRIS },
  { id: 'breakout', name: 'Breakout', emoji: '🧨', desc: 'Téglatörő: üsd fel a labdát, törj minden téglát. Egér vagy érintés mozgatja az ütőt.', kind: 'jatek', lang: 'html', code: BREAKOUT },
  { id: 'aknakereso', name: 'Aknakereső', emoji: '💣', desc: '9×9-es mező, 10 akna, számozott mezők és zászlózás (jobb klikk / hosszú nyomás).', kind: 'jatek', lang: 'html', code: MINES },
  { id: '2048', name: '2048', emoji: '🔢', desc: 'Csúsztatós számegyesítő: azonos számok összeadódnak, cél a 2048-as kocka.', kind: 'jatek', lang: 'html', code: G2048 },
  { id: 'amoba', name: 'Amőba', emoji: '⭕', desc: '3×3-as tic-tac-toe ügyes gépi ellenféllel, eredmény-számlálóval.', kind: 'jatek', lang: 'html', code: TTT },
  { id: 'memoria', name: 'Memóriakártya', emoji: '🃏', desc: 'Párokat kereső kártyajáték: fordíts fel két lapot, találj minden párt a legkevesebb lépésből.', kind: 'jatek', lang: 'html', code: MEMORY },
  { id: 'flappy', name: 'Flappy', emoji: '🐤', desc: 'Repülj át a csövek között: koppanásra emelkedik a rajzolt csirke (szárnnyal), ütközésnél vége.', kind: 'jatek', lang: 'html', code: FLAPPY },
  { id: 'platformer', name: 'Ugrálós kaland', emoji: '🏃', desc: 'Mini platformer: futás, ugrálás, érmegyűjtés lebegő polcokon.', kind: 'jatek', lang: 'html', code: PLAT },
  { id: 'urlovo', name: 'Aszteroida-lövő', emoji: '☄️', desc: 'Aszteroida-lövő: a felfelé néző hajót szóközzel (vagy a 🔥 Lő gombbal) löveted, a nagy kövek szétrobbannak kicsikre — ütközésnél vesztesz életet.', kind: 'jatek', lang: 'html', code: SHOOTER },
  { id: 'pong', name: 'Ping-pong', emoji: '🏓', desc: 'Pong gép ellen: ütőmozgás egérrel/érintéssel, 5 pontig tart a meccs.', kind: 'jatek', lang: 'html', code: PONG },
  { id: 'pacman', name: 'Pacman', emoji: '👻', desc: 'Klasszikus Pacman: pöttyök és pillecukrok, 4 különböző szellem, életek, szintek, alagút — nyilakkal vagy WASD-val.', kind: 'jatek', lang: 'html', code: MAZE },
  { id: 'simon', name: 'Simon mondja', emoji: '🎵', desc: 'Szín- és hangszekvencia memorizálása, egyre hosszabb sorokkal.', kind: 'jatek', lang: 'html', code: SIMON },
  { id: 'akasztofa', name: 'Akasztófa', emoji: '🎯', desc: 'Magyar szavakkal, teljes ékezetes billentyűzettel és rajzolt akasztófával.', kind: 'jatek', lang: 'html', code: HANGMAN },
  { id: 'kviz', name: 'Kvíz', emoji: '❓', desc: '8 tudáspróba-kérdés kevert válaszsorrenddel, pontozással — kérdések könnyen cserélhetők.', kind: 'jatek', lang: 'html', code: QUIZ },
  { id: 'kattintos', name: 'Kattintós birodalom', emoji: '💰', desc: 'Idle játék: kattintgass, fejlessz segédeket és gyárakat, nő a passzív jövedelem.', kind: 'jatek', lang: 'html', code: IDLE },
  { id: 'teendok', name: 'Teendőlista', emoji: '📝', desc: 'Alkalmazás-sablon: feladatok hozzáadása, kipipálása, törlése, kész-számláló.', kind: 'app', lang: 'html', code: TODO },
  { id: 'kalkulator', name: 'Kalkulátor', emoji: '🧮', desc: 'Alkalmazás-sablon: négy alapművelet, billentyűzettel is vezérelhető kijelzővel.', kind: 'app', lang: 'html', code: CALC },
  { id: 'jelszo', name: 'Jelszó-generátor', emoji: '🔐', desc: 'Alkalmazás-sablon: biztonságos véletlen jelszavak hossz- és karakterkészlet-választással.', kind: 'app', lang: 'html', code: PASSGEN },
  ...EXTRA_TEMPLATES,
];
