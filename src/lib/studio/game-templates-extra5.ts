import type { GameTemplate } from './game-templates-extra';

function page(title: string, body: string, script: string, css = ''): string {
  return `<!doctype html>
<html lang="hu"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#070b18;color:#e2e8f0;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;min-height:100vh;gap:8px;padding:10px}h1{font-size:20px;margin:4px;text-align:center}#hud{font-size:14px;color:#94a3b8;text-align:center}canvas{max-width:96vw;height:auto;background:#0f172a;border:2px solid #334155;border-radius:10px}button{padding:10px 14px;font-size:16px;background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:9px;cursor:pointer;touch-action:manipulation}button:active{background:#334155}#msg{min-height:24px;font-size:15px;text-align:center}.row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}${css}
</style></head><body>
<h1>${title}</h1>
${body}
<script>
${script}
<\/script>
</body></html>`;
}

const ECONOMY = page(
  '🏭 Gazdasági szimulátor',
  `<div id="hud"></div><canvas id="c" width="640" height="360"></canvas><div id="msg"></div>
<div class="row"><button onclick="produce()">🏭 Termelés (1)</button><button onclick="sell()">💰 Eladás (2)</button><button onclick="hire()">👷 Bérlés (3)</button><button onclick="upgrade()">⚙️ Fejlesztés (4)</button><button onclick="nextDay()">⏭ Következő nap</button><button onclick="resetGame()">↻ Újra</button></div>`,
  `var money=1000,stock=0,workers=2,level=1,day=1,demand=8,price=20,over=false,particles=[];
function resetGame(){money=1000;stock=0;workers=2;level=1;day=1;demand=8;price=20;over=false;particles=[];msg('Cél: 10 nap alatt 3000 pénz.');hud();draw()}
function msg(t){document.getElementById('msg').textContent=t}
function hud(){document.getElementById('hud').textContent='Pénz: '+money+' · Áru: '+stock+' · Munkás: '+workers+' · Szint: '+level+' · Nap: '+day+'/10 · Kereslet: '+demand+' · Ár: '+price}
function produce(){if(over)return;stock+=workers*level;msg('A gyár termelt: +'+(workers*level)+' áru.');hud();draw()}
function sell(){if(over)return;var n=Math.min(stock,demand);if(n<=0){msg('Nincs eladható áru vagy a kereslet elfogyott.');return}stock-=n;demand-=n;money+=n*price;burst(520,120);msg(n+' árut eladtál '+n*price+' pénzért.');hud();draw()}
function hire(){if(over)return;if(money<200){msg('Bérléshez 200 pénz kell.');return}money-=200;workers++;msg('Új munkás lépett be.');hud();draw()}
function upgrade(){if(over)return;if(money<300){msg('Fejlesztéshez 300 pénz kell.');return}money-=300;level++;msg('A gyár hatékonyabb lett.');hud();draw()}
function nextDay(){if(over)return;money-=workers*10;day++;demand=5+Math.floor(Math.random()*10);price=15+Math.floor(Math.random()*15);if(money<0){over=true;msg('Csőd! A bérköltség miatt negatív lett a pénzed.')}else if(day>10){over=true;msg(money>=3000?'Győzelem! Elérted az 3000 pénzt.':'Vereség! A 10 nap végén kevesebb pénzed maradt, mint 3000.')}else msg('Új nap: bérköltség levonva, friss kereslet.');hud();draw()}
function burst(x,y){for(var i=0;i<18;i++)particles.push({x:x,y:y,vx:(Math.random()-.5)*5,vy:-Math.random()*4-1,life:40})}
function draw(){var c=document.getElementById('c'),x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,c.height);g.addColorStop(0,'#38bdf8');g.addColorStop(1,'#e0f2fe');x.fillStyle=g;x.fillRect(0,0,c.width,c.height);x.fillStyle='#fbbf24';x.beginPath();x.arc(560,60,34,0,7);x.fill();x.fillStyle='#64748b';x.fillRect(70,150,330,150);x.fillStyle='#475569';x.beginPath();x.moveTo(60,150);x.lineTo(235,80);x.lineTo(410,150);x.closePath();x.fill();x.fillStyle='#334155';x.fillRect(320,70,45,90);x.fillStyle='#1e293b';for(var i=0;i<4;i++)x.fillRect(95+i*70,190,45,55);x.fillStyle='#22c55e';x.fillRect(0,300,640,60);for(var w=0;w<workers;w++){x.fillStyle=['#f97316','#a855f7','#22d3ee','#f43f5e'][w%4];x.beginPath();x.arc(450+w*28,280,10,0,7);x.fill();x.fillRect(444+w*28,290,12,25)}for(var i=particles.length-1;i>=0;i--){var p=particles[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.12;p.life--;x.fillStyle='rgba(250,204,21,'+Math.max(0,p.life/40)+')';x.beginPath();x.arc(p.x,p.y,4,0,7);x.fill();if(p.life<=0)particles.splice(i,1)}x.fillStyle='#0f172a';x.font='bold 20px sans-serif';x.fillText('NAP '+day,20,35);if(over){x.fillStyle='rgba(0,0,0,.65)';x.fillRect(0,0,c.width,c.height);x.fillStyle='#fff';x.font='bold 30px sans-serif';x.fillText(money>=3000&&day>10?'GYŐZELEM':'VÉGE',220,180)}}
function loop(){draw();requestAnimationFrame(loop)}
addEventListener('keydown',function(e){if(e.key==='1')produce();if(e.key==='2')sell();if(e.key==='3')hire();if(e.key==='4')upgrade();if(e.key==='Enter')nextDay()});
resetGame();loop();`,
);

const FISHING = page(
  '🎣 Horgász a tavon',
  `<div id="hud"></div><canvas id="c" width="640" height="360"></canvas><div id="msg"></div>
<div class="row"><button onclick="cast()">🎣 Dobás (Space)</button><button onclick="hook()">🪝 Húzás (H)</button><button onclick="resetGame()">↻ Újra</button></div>`,
  `var bait=10,caught=0,casting=false,bobberX=320,dir=1,fish=[],over=false,ripples=[];
function resetGame(){bait=10;caught=0;casting=false;bobberX=320;dir=1;over=false;ripples=[];fish=[{x:120,y:150,s:1.2,c:'#f97316'},{x:420,y:210,s:-1.5,c:'#a855f7'},{x:300,y:260,s:1,c:'#22d3ee'}];msg('Cél: 5 hal 10 csali től. Space: dobás, H: húzás.');hud()}
function hud(){document.getElementById('hud').textContent='Csali: '+bait+' · Fogott hal: '+caught+'/5'}
function msg(t){document.getElementById('msg').textContent=t}
function cast(){if(over)return;if(bait<=0){over=true;msg('Vereség! Elfogyott a csali.');return}bait--;casting=true;bobberX=40;dir=1;msg('A úszó mozog — húzd meg, amikor hal közel van!');hud()}
function hook(){if(over)return;if(!casting){msg('Először dobj a vízre!');return}var best=999;fish.forEach(function(f){best=Math.min(best,Math.abs(f.x-bobberX))});if(best<42){caught++;casting=false;ripples.push({x:bobberX,y:250,r:5});msg('Hal akadt horogra!');if(caught>=5){over=true;msg('Győzelem! Öt halat fogtál.')}}else{casting=false;msg('Mellé húztál — a hal elúszott.')}hud()}
function draw(){var c=document.getElementById('c'),x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,c.height);g.addColorStop(0,'#bae6fd');g.addColorStop(.45,'#38bdf8');g.addColorStop(.46,'#0369a1');g.addColorStop(1,'#082f49');x.fillStyle=g;x.fillRect(0,0,c.width,c.height);x.fillStyle='#65a30d';for(var i=0;i<12;i++){x.fillRect(i*58,150+(i%3)*8,5,70)}x.strokeStyle='#78350f';x.lineWidth=5;x.beginPath();x.moveTo(590,330);x.lineTo(520,120);x.lineTo(bobberX,250);x.stroke();x.fillStyle='#ef4444';x.beginPath();x.arc(bobberX,250,9,0,7);x.fill();fish.forEach(function(f){f.x+=f.s;if(f.x<40||f.x>600)f.s*=-1;x.fillStyle=f.c;x.beginPath();x.ellipse(f.x,f.y,24,12,0,0,7);x.fill();x.beginPath();x.moveTo(f.x-22,f.y);x.lineTo(f.x-38,f.y-10);x.lineTo(f.x-38,f.y+10);x.closePath();x.fill();x.fillStyle='#fff';x.beginPath();x.arc(f.x+10,f.y-3,3,0,7);x.fill()});for(var i=ripples.length-1;i>=0;i--){var r=ripples[i];r.r+=2;x.strokeStyle='rgba(255,255,255,'+Math.max(0,1-r.r/60)+')';x.beginPath();x.arc(r.x,r.y,r.r,0,7);x.stroke();if(r.r>60)ripples.splice(i,1)}if(casting){bobberX+=dir*3;if(bobberX>600||bobberX<40)dir*=-1}x.fillStyle='#fff';x.font='bold 20px sans-serif';x.fillText('HALAK: '+caught+'/5',20,35);if(over){x.fillStyle='rgba(0,0,0,.65)';x.fillRect(0,0,c.width,c.height);x.fillStyle='#fff';x.font='bold 30px sans-serif';x.fillText(caught>=5?'GYŐZELEM':'VÉGE',260,180)}}
function loop(){draw();requestAnimationFrame(loop)}
addEventListener('keydown',function(e){if(e.code==='Space'){e.preventDefault();cast()}if(e.key==='h'||e.key==='H')hook()});
resetGame();loop();`,
);

const GRAPHIC_ADVENTURE = page(
  '🗺️ Grafikus kaland',
  `<div id="hud"></div><canvas id="c" width="640" height="360"></canvas><div id="msg"></div><div id="inv"></div><div class="row" id="actions"></div><div class="row"><button onclick="resetGame()">↻ Újra</button></div>`,
  `var room=0,hasKey=false,hasLamp=false,doorOpen=false,timeLeft=90,over=false;
function resetGame(){room=0;hasKey=false;hasLamp=false;doorOpen=false;timeLeft=90;over=false;msg('Cél: kulcs, lámpa, pince. 90 másodperc.');renderAll()}
function msg(t){document.getElementById('msg').textContent=t}
function roomName(){return ['Kert','Ház','Pince'][room]}
function getActions(){if(room===0)return[{t:'🔍 Kulcs keresése',f:function(){if(!hasKey){hasKey=true;msg('Megtaláltad a kulcsot!')}else msg('A kulcs már nálad van.')}},{t:'🚪 Ház ajtaja',f:function(){if(hasKey){doorOpen=true;room=1;msg('A kulcs kinyitotta az ajtót.')}else msg('Zárva van — keress kulcsot.')}},{t:'🌳 Fa megvizsgálása',f:function(){msg('A fa mögött madarak repülnek el.')}}];if(room===1)return[{t:'💡 Lámpa felvétele',f:function(){hasLamp=true;msg('Felvetted a lámpát.')}},{t:'⬇ Pincébe megy',f:function(){if(hasLamp){room=2;msg('Lejutottál a pincébe.')}else msg('Odakint sötét van — kell egy lámpa.')}},{t:'↩ Vissza a kertbe',f:function(){room=0}}];return[{t:'🕯 Lámpa használata',f:function(){if(hasLamp){over=true;msg('Győzelem! A lámpa fényében megtaláltad a kincset.')}else msg('Nincs lámpád.')}},{t:'↩ Vissza a házba',f:function(){room=1}}]}
function renderAll(){document.getElementById('hud').textContent='Helyszín: '+roomName()+' · Idő: '+timeLeft+' mp';var inv=(hasKey?'kulcs ':'')+(hasLamp?'lámpa':'');document.getElementById('inv').textContent='Tárgyak: '+(inv||'nincs');var a=getActions(),el=document.getElementById('actions');el.innerHTML='';a.forEach(function(o,i){var b=document.createElement('button');b.textContent=(i+1)+'. '+o.t;b.onclick=function(){doAction(i)};el.appendChild(b)});draw()}
function doAction(i){if(over)return;var a=getActions()[i];if(a){a.f();if(timeLeft<=0)over=true;renderAll()}}
function draw(){var c=document.getElementById('c'),x=c.getContext('2d');if(room===0){var g=x.createLinearGradient(0,0,0,360);g.addColorStop(0,'#7dd3fc');g.addColorStop(1,'#22c55e');x.fillStyle=g;x.fillRect(0,0,640,360);x.fillStyle='#166534';x.beginPath();x.arc(120,170,70,0,7);x.fill();x.fillStyle='#78350f';x.fillRect(110,170,20,100);x.fillStyle='#92400e';x.fillRect(400,130,180,170);x.fillStyle=doorOpen?'#22c55e':'#451a03';x.fillRect(460,190,60,110)}else if(room===1){x.fillStyle='#78350f';x.fillRect(0,0,640,360);x.fillStyle='#a16207';for(var i=0;i<5;i++)x.fillRect(i*140,0,8,360);x.fillStyle=hasLamp?'#fde68a':'#334155';x.beginPath();x.arc(520,90,35,0,7);x.fill()}else{x.fillStyle='#0f172a';x.fillRect(0,0,640,360);x.fillStyle='#f59e0b';x.beginPath();x.arc(520,90,25+Math.sin(Date.now()/200)*4,0,7);x.fill();x.fillStyle='#713f12';x.fillRect(220,220,200,100);x.fillStyle='#fbbf24';x.fillText('KINCS',300,275)}x.fillStyle='#fff';x.font='bold 22px sans-serif';x.fillText(roomName(),20,35);if(over){x.fillStyle='rgba(0,0,0,.65)';x.fillRect(0,0,640,360);x.fillStyle='#fff';x.font='bold 30px sans-serif';x.fillText(timeLeft<=0?'IDŐ LEJÁRT':'GYŐZELEM',220,180)}}
function loop(){draw();requestAnimationFrame(loop)}
setInterval(function(){if(over)return;timeLeft--;if(timeLeft<=0){over=true;msg('Az idő lejárt.')}renderAll()},1000);
addEventListener('keydown',function(e){var n=parseInt(e.key,10);if(n>=1&&n<=3)doAction(n-1)});
resetGame();loop();`,
);

const TEXT_ADVENTURE = page(
  '📖 Szöveges kaland',
  `<div id="hud"></div><div id="story" style="max-width:640px;background:#0f172a;border:1px solid #334155;border-radius:12px;padding:18px;line-height:1.6;white-space:pre-line"></div><div id="msg"></div><div class="row" id="choices"></div><div class="row"><button onclick="resetGame()">↻ Újra</button></div>`,
  `var health=3,hasMap=false,hasAmulet=false,over=false,scene='start';
function resetGame(){health=3;hasMap=false;hasAmulet=false;over=false;scene='start';msg('Cél: amulett + kijárat. 3 élet.');render()}
function msg(t){document.getElementById('msg').textContent=t}
function render(){document.getElementById('hud').textContent='Élet: '+health+' · Térkép: '+(hasMap?'van':'nincs')+' · Amulett: '+(hasAmulet?'van':'nincs');var s=scenes[scene];document.getElementById('story').textContent=s.text;var el=document.getElementById('choices');el.innerHTML='';s.options.forEach(function(o,i){var b=document.createElement('button');b.textContent=(i+1)+'. '+o.t;b.onclick=function(){choose(i)};el.appendChild(b)})}
function choose(i){if(over)return;var o=scenes[scene].options[i];if(!o)return;o.run();if(health<=0){over=true;msg('Vereség! Elfogyott az életed.')}render()}
var scenes={
start:{text:'A kastély kapujában állsz. A levegőben régi varázslat szaga van.',options:[{t:'Belépés a könyvtárba',run:function(){scene='library'}},{t:'Leszállás a pincébe',run:function(){health--;scene='cellar';msg('A lépcsőn csúsztál — életet vesztettél.')}},{t:'Kijárat keresése',run:function(){if(hasAmulet){over=true;msg('Győzelem! Az amulett fényében elhagytad a kastélyt.')}else msg('A kijárat bezáródott — amulett kell.')}}]},
library:{text:'Polcok között keresed a választ. Egy régi térkép a fiókban fekszik.',options:[{t:'Térkép elvétele',run:function(){hasMap=true;msg('Megtaláltad a térképet.')}},{t:'Vissza a kapuhoz',run:function(){scene='start'}}]},
cellar:{text:'A pince sötét. Valami csillog a sarokban.',options:[{t:'Amulett felvétele',run:function(){hasAmulet=true;health--;msg('Megvan az amulett, de egy csapda sebzett.')}},{t:'Vissza a kapuhoz',run:function(){scene='start'}}]}
};
addEventListener('keydown',function(e){var n=parseInt(e.key,10);if(n>=1&&n<=4)choose(n-1)});
resetGame();`,
  '#story{min-height:150px}',
);

const PUZZLE = page(
  '🧩 Csúsztató puzzle',
  `<div id="hud"></div><div id="msg"></div><div id="grid" style="display:grid;grid-template-columns:repeat(4,74px);gap:6px"></div><div class="row"><button onclick="resetGame()">↻ Keverés és újra</button></div><div style="font-size:13px;color:#94a3b8">Nyilakkal vagy érintéssel mozgathatod a csempéket.</div>`,
  `var tiles=[],moves=0,over=false;
function resetGame(){tiles=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,0];var empty=15;for(var k=0;k<200;k++){var r=Math.floor(empty/4),c=empty%4,opts=[];if(r>0)opts.push(empty-4);if(r<3)opts.push(empty+4);if(c>0)opts.push(empty-1);if(c<3)opts.push(empty+1);var pick=opts[Math.floor(Math.random()*opts.length)];var tmp=tiles[empty];tiles[empty]=tiles[pick];tiles[pick]=tmp;empty=pick}moves=0;over=false;msg('Cél: rendezd sorba 1–15-ig 250 lépésen belül!');render()}
function msg(t){document.getElementById('msg').textContent=t}
function render(){document.getElementById('hud').textContent='Lépések: '+moves;var el=document.getElementById('grid');el.innerHTML='';tiles.forEach(function(v,i){var b=document.createElement('button');b.style.width='74px';b.style.height='74px';b.style.fontSize='26px';b.style.fontWeight='700';b.style.background=v?'linear-gradient(135deg,#6366f1,#0ea5e9)':'#0f172a';b.style.borderColor=v?'#a5b4fc':'#334155';b.textContent=v||'';b.disabled=over;b.onclick=function(){slide(i)};el.appendChild(b)})}
function slide(i){if(over)return;var e=tiles.indexOf(0),r1=Math.floor(i/4),c1=i%4,r2=Math.floor(e/4),c2=e%4;if(Math.abs(r1-r2)+Math.abs(c1-c2)!==1)return;var tmp=tiles[i];tiles[i]=tiles[e];tiles[e]=tmp;moves++;if(tiles.every(function(v,i){return v===(i+1)%16})){over=true;msg('Győzelem! '+moves+' lépésben kész.')}else if(moves>=250){over=true;msg('Vereség! Elfogyott a 250 lépés.')}else msg('');render()}
addEventListener('keydown',function(e){var e0=tiles.indexOf(0),r=Math.floor(e0/4),c=e0%4;if(e.key==='ArrowUp'&&r<3)slide((r+1)*4+c);if(e.key==='ArrowDown'&&r>0)slide((r-1)*4+c);if(e.key==='ArrowLeft'&&c<3)slide(r*4+c+1);if(e.key==='ArrowRight'&&c>0)slide(r*4+c-1)});
resetGame();`,
  '#grid button{transition:transform .08s}#grid button:active{transform:scale(.94)}',
);

const HIDE_SEEK = page(
  '🙈 Bújócska a kastélyban',
  `<div id="hud"></div><canvas id="c" width="640" height="360"></canvas><div id="msg"></div><div class="row"><button onclick="hide(0)">1. Kert</button><button onclick="hide(1)">2. Ház</button><button onclick="hide(2)">3. Pince</button><button onclick="hide(3)">4. Padlás</button><button onclick="resetGame()">↻ Újra</button></div>`,
  `var lives=3,round=1,playerRoom=0,seekerRoom=1,over=false;
function resetGame(){lives=3;round=1;playerRoom=0;seekerRoom=1;over=false;msg('Cél: 5 kör túlélése. Ne menj a kereső szobájába!');hud()}
function hud(){document.getElementById('hud').textContent='Élet: '+lives+' · Kör: '+Math.min(round,5)+'/5'}
function msg(t){document.getElementById('msg').textContent=t}
function hide(room){if(over)return;playerRoom=room;if(Math.random()>=.45)seekerRoom=Math.floor(Math.random()*4);if(seekerRoom===playerRoom){lives--;msg('Megtaláltak! A kereső ugyanabban a szobában volt.')}else msg('Biztonságban vagy. A kereső most: '+['kert','ház','pince','padlás'][seekerRoom]+'.');if(lives<=0){over=true;msg('Vereség! Háromszor megtaláltak.')}else{round++;if(round>5){over=true;msg('Győzelem! Öt kört túléltél.')}}hud()}
function draw(){var c=document.getElementById('c'),x=c.getContext('2d'),names=['Kert','Ház','Pince','Padlás'],colors=['#166534','#92400e','#1e293b','#4c1d95'];for(var i=0;i<4;i++){var rx=(i%2)*320,ry=Math.floor(i/2)*180;x.fillStyle=colors[i];x.fillRect(rx+4,ry+4,312,172);x.strokeStyle='#e2e8f0';x.lineWidth=3;x.strokeRect(rx+4,ry+4,312,172);x.fillStyle='#fff';x.font='bold 22px sans-serif';x.fillText(names[i],rx+20,ry+35);if(i===playerRoom){x.fillStyle='#22d3ee';x.beginPath();x.arc(rx+160,ry+100,18,0,7);x.fill();x.fillText('TE',rx+145,ry+105)}if(i===seekerRoom){x.fillStyle='#f43f5e';x.beginPath();x.arc(rx+230,ry+100,18,0,7);x.fill();x.fillText('KERESŐ',rx+185,ry+105)}}x.fillStyle='#fff';x.font='bold 20px sans-serif';x.fillText('KÖR '+Math.min(round,5)+'/5',20,350);if(over){x.fillStyle='rgba(0,0,0,.65)';x.fillRect(0,0,640,360);x.fillStyle='#fff';x.font='bold 30px sans-serif';x.fillText(lives<=0?'VERESÉG':'GYŐZELEM',250,180)}}
function loop(){draw();requestAnimationFrame(loop)}
addEventListener('keydown',function(e){var n=parseInt(e.key,10);if(n>=1&&n<=4)hide(n-1)});
resetGame();loop();`,
);

const NUMBER_WAR = page(
  '🔢 Számháború — 2D célbalövő',
  `<div id="hud"></div><canvas id="c" width="640" height="360"></canvas><div id="msg"></div><div class="row"><button onclick="reload()">🔄 Újratölt (R)</button><button onclick="resetGame()">↻ Újra</button></div><div style="font-size:13px;color:#94a3b8">Egérrel/ujjal célzol és lősz. A számok célpontként jelennek meg — nincs vér vagy erőszakos tartalom.</div>`,
  `var health=100,ammo=12,kills=0,score=0,over=false,targets=[],particles=[],cross={x:320,y:180},lastSpawn=0,recoil=0;
function resetGame(){health=100;ammo=12;kills=0;score=0;over=false;targets=[];particles=[];cross={x:320,y:180};lastSpawn=0;recoil=0;msg('Cél: 20 célpont. R: újratöltés.');hud()}
function hud(){document.getElementById('hud').textContent='Élet: '+health+' · Lőszer: '+ammo+' · Találat: '+kills+'/20 · Pont: '+score}
function msg(t){document.getElementById('msg').textContent=t}
function reload(){if(over)return;ammo=12;msg('Fegyver újratöltve.');hud()}
function spawn(){if(targets.length>=5)return;targets.push({x:60+Math.random()*520,y:-30,r:24+Math.random()*14,v:.5+Math.random()*1.1,n:1+Math.floor(Math.random()*9)})}
function shootAt(px,py){if(over)return;if(ammo<=0){msg('Nincs lőszer — Rrel tölts újra!');return}ammo--;recoil=8;var hit=null;targets.forEach(function(t){if(Math.hypot(t.x-px,t.y-py)<t.r+12)hit=t});if(hit){hit.dead=true;kills++;score+=hit.n*10;for(var i=0;i<16;i++)particles.push({x:hit.x,y:hit.y,vx:(Math.random()-.5)*6,vy:(Math.random()-.5)*6,life:30,c:hit.n})}else msg('Mellé lőttél.');targets=targets.filter(function(t){return!t.dead});if(kills>=20){over=true;msg('Győzelem! Húsz célpontot semmisítettél meg.')}hud()}
function pointer(e){var c=document.getElementById('c'),r=c.getBoundingClientRect(),p=e.touches?e.touches[0]:e;cross.x=(p.clientX-r.left)*c.width/r.width;cross.y=(p.clientY-r.top)*c.height/r.height}
function draw(){var c=document.getElementById('c'),x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,360);g.addColorStop(0,'#111827');g.addColorStop(1,'#334155');x.fillStyle=g;x.fillRect(0,0,640,360);x.strokeStyle='#475569';x.lineWidth=1;for(var i=0;i<12;i++){x.beginPath();x.moveTo(320,180);x.lineTo(i*70-100,360);x.stroke()}for(var i=0;i<8;i++){x.beginPath();x.moveTo(0,200+i*22);x.lineTo(640,200+i*22);x.stroke()}targets.forEach(function(t){t.y+=t.v;x.fillStyle='rgba(248,113,113,.85)';x.beginPath();x.arc(t.x,t.y,t.r,0,7);x.fill();x.fillStyle='#fff';x.font='bold 22px sans-serif';x.fillText(t.n,t.x-7,t.y+8);if(t.y>350){t.dead=true;health-=20}});targets=targets.filter(function(t){return!t.dead});for(var i=particles.length-1;i>=0;i--){var p=particles[i];p.x+=p.vx;p.y+=p.vy;p.life--;x.fillStyle=p.c?'#fbbf24':'#fff';x.fillRect(p.x,p.y,4,4);if(p.life<=0)particles.splice(i,1)}recoil*=.85;x.strokeStyle='#a3e635';x.lineWidth=2;x.beginPath();x.arc(cross.x,cross.y,14+recoil,0,7);x.stroke();x.beginPath();x.moveTo(cross.x-22,cross.y);x.lineTo(cross.x+22,cross.y);x.moveTo(cross.x,cross.y-22);x.lineTo(cross.x,cross.y+22);x.stroke();if(health<=0){over=true;msg('Vereség! Elfogyott az életed.')}if(over){x.fillStyle='rgba(0,0,0,.65)';x.fillRect(0,0,640,360);x.fillStyle='#fff';x.font='bold 30px sans-serif';x.fillText(health<=0?'VERESÉG':'GYŐZELEM',250,180)}}
function loop(t){if(!over&&t-lastSpawn>900){spawn();lastSpawn=t}draw();requestAnimationFrame(loop)}
var c=document.getElementById('c');c.addEventListener('mousemove',pointer);c.addEventListener('touchstart',function(e){e.preventDefault();pointer(e);shootAt(cross.x,cross.y)},{passive:false});c.addEventListener('click',function(e){pointer(e);shootAt(cross.x,cross.y)});
addEventListener('keydown',function(e){if(e.key==='r'||e.key==='R')reload();if(e.code==='Space'){e.preventDefault();shootAt(cross.x,cross.y)}});
resetGame();requestAnimationFrame(loop);`,
);

export const GAME_TEMPLATES_6: GameTemplate[] = [
  { id: 'gazdasag', name: 'Gazdasági szimulátor', emoji: '🏭', desc: '10 napos gyárszimulátor: termelés, eladás, bérlés és fejlesztés. Cél 3000 pénz; csőd vagy rossz mérleg vereség. Billentyűzet és gombok.', kind: 'jatek', lang: 'html', code: ECONOMY },
  { id: 'horgasz', name: 'Horgász a tavon', emoji: '🎣', desc: 'Cél: 5 halat fogni 10 csaliból rajzolt tavon. Space dobás, H húzás, mobilon gombok.', kind: 'jatek', lang: 'html', code: FISHING },
  { id: 'grafikus-kaland', name: 'Grafikus kaland', emoji: '🗺️', desc: 'Cél: kincs megtalálása kert–ház–pince kalandban kulccsal és lámpával 90 másodperc alatt. Rajzolt helyszínek és mobilos gombok.', kind: 'jatek', lang: 'html', code: GRAPHIC_ADVENTURE },
  { id: 'szoveges-kaland', name: 'Szöveges kaland', emoji: '📖', desc: 'Cél: amulett és kijárat a kastélyban térképpel és életekkel. Billentyűzet 1–4 és érintéses válaszgombok.', kind: 'jatek', lang: 'html', code: TEXT_ADVENTURE },
  { id: 'puzzle', name: 'Csúsztató puzzle', emoji: '🧩', desc: 'Cél: 4×4-es kirakós rendezése 250 lépésen belül biztosan megoldható keveréssel. Nyilak vagy érintés.', kind: 'jatek', lang: 'html', code: PUZZLE },
  { id: 'bujocska', name: 'Bújócska a kastélyban', emoji: '🙈', desc: 'Cél: öt kört túlélni három élettel négy szobás bújócskában. A kereső szobájának megfigyelése a stratégia.', kind: 'jatek', lang: 'html', code: HIDE_SEEK },
  { id: 'szamharc-2d', name: 'Számháború — 2D célbalövő', emoji: '🔢', desc: 'Cél: 20 számcélpont semmisítése 2D célbalövőben kereszttel, lőszerrel és visszarúgással. Egér, érintés és billentyűzet.', kind: 'jatek', lang: 'html', code: NUMBER_WAR },
];
