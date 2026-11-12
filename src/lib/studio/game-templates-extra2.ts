/* Kódstúdió — játék-sablonok (3. csomag): fejlett demók
 * 3D FPS (raycasting), pseudo-3D verseny, kétjátékos tankcsata,
 * BroadcastChannel-multiplayer (két fülön) és osztott képernyős verseny.
 * Mind önálló, futtatható HTML — magyar feliratok, rajzolt grafika. */

import type { GameTemplate } from './game-templates-extra';

const HEAD = '<!doctype html>\n<html lang="hu"><head><meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<style>';

const DARK =
  'body{margin:0;background:#0b1020;color:#e2e8f0;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;gap:8px;padding:8px}' +
  'h1{font-size:17px;margin:4px}#hud{font-size:13px;color:#94a3b8}' +
  'button{padding:9px 12px;font-size:15px;background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:8px;cursor:pointer}' +
  'button:active{background:#334155}';

const TAIL = '</body></html>';

/* ————————————————— T1. 3D FPS (RAYCASTING) —————————————————
 * Valódi 3D-s érzet: falraszterizálás (DDA), távolság-árnyalás, sprite-os
 * szörnyek, bobbing fegyver, célkereszt, kis-térkép. Lődd le a 8 szörnyet! */
const FPS3D =
  HEAD + DARK +
  '#c{image-rendering:pixelated;border:2px solid #334155;border-radius:8px;max-width:96vw;height:auto;background:#000}' +
  '.pads{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}' +
  '</style></head><body>\n<h1>🔫 3D lövöldözés</h1>\n' +
  '<div id="hud">Élet: <b id="hp">100</b> · Lelőtt: <b id="sc">0</b>/8</div>\n' +
  '<canvas id="c" width="480" height="300"></canvas>\n' +
  '<div id="st" style="min-height:20px;font-size:14px;color:#f87171"></div>\n' +
  '<div class="pads">' +
  "<button onclick='turn(-1)' ontouchstart='turn(-1)'>◀ fordul</button>" +
  "<button onclick='stepM(1)'>▲ előre</button><button onclick='stepM(-1)'>▼ hátra</button>" +
  "<button onclick='turn(1)' ontouchstart='turn(1)'>fordul ▶</button>" +
  "<button onclick='shoot()' style='background:#7f1d1d;border-color:#b91c1c'>🔫 TŰZ</button></div>\n" +
  '<script>\n' +
  'var C=document.getElementById("c"),x=C.getContext("2d");\n' +
  '// pálya: # fal, 2/3 színváltó fal, E = szörny-induló hely\n' +
  'var M=[' +
  '"################",\n' +
  '"#..............#",\n' +
  '"#..2.2.....3...#",\n' +
  '"#..#......###..#",\n' +
  '"#..#...........#",\n' +
  '"#....##...#....#",\n' +
  '"#..3.#.E..#..2.#",\n' +
  '"#..#.#....#....#",\n' +
  '"#..#..E...#.2..#",\n' +
  '"#..2......#....#",\n' +
  '"#....##.##..E..#",\n' +
  '"#..1........1..#",\n' +
  '"#...E..E...#...#",\n' +
  '"#..###..2..#...#",\n' +
  '"#..............#",\n' +
  '"################"];\n' +
  'var W=16,HH=16,px=2.0,py=2.0,dir=0,hp=100,kills=0,won=false,over=false,mon=[],bob=0,frame=0,muzzle=0,hurt=0;\n' +
  'function spawnMons(){mon=[];for(var j=0;j<HH;j++)for(var i=0;i<W;i++)if(M[j][i]==="E")mon.push({x:i+0.5,y:j+0.5,alive:true,ph:Math.random()*7});}\n' +
  'function reset(){px=2.0;py=2.0;dir=0;hp=100;kills=0;won=false;over=false;spawnMons();document.getElementById("st").textContent="";hud()}\n' +
  'function hud(){document.getElementById("hp").textContent=hp;document.getElementById("sc").textContent=kills}\n' +
  'function cellAt(i,j){return (i<0||j<0||i>=W||j>=HH)?"#":M[j][i]}\n' +
  'function solid(ch){return ch==="#"||ch==="2"||ch==="3"}\n' +
  'function tryMove(nx,ny){if(!solid(cellAt(Math.floor(nx),Math.floor(py))))px=nx;if(!solid(cellAt(Math.floor(px),Math.floor(ny))))py=ny}\n' +
  'function turn(d){dir+=d*0.12}\n' +
  'function stepM(d){var nx=px+Math.cos(dir)*d*0.08,ny=py+Math.sin(dir)*d*0.08;tryMove(nx,ny);bob+=0.25}\n' +
  '// fal-távolság egy sugár mentén (DDA) — lövéshez és rajzoláshoz is\n' +
  'function castRay(a){var d=0,st=0.02,dx=Math.cos(a),dy=Math.sin(a);\n' +
  'for(var k=0;k<400;k++){d+=st;var ch=cellAt(Math.floor(px+dx*d),Math.floor(py+dy*d));if(solid(ch))return {d:d,ch:ch};st+=0.004}return {d:99,ch:"#"}}\n' +
  'function shoot(){if(over||won)return;muzzle=5;\n' +
  'var best=null,bd=1e9;\n' +
  'mon.forEach(function(mo){if(!mo.alive)return;var dx=mo.x-px,dy=mo.y-py,d=Math.hypot(dx,dy);\n' +
  'var da=Math.atan2(dy,dx)-dir;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;\n' +
  'if(Math.abs(da)<0.14&&d<bd){var wall=castRay(dir).d;if(d<wall){bd=d;best=mo}}});\n' +
  'if(best){best.alive=false;kills++;hud();if(kills>=8){won=true;document.getElementById("st").textContent="🎉 Minden szörnyet lelőtted — győzelem!"}}}\n' +
  'function loop(){\n' +
  'frame++;if(muzzle>0)muzzle--;if(hurt>0)hurt--;\n' +
  '// szörnyek: lassan közelítenek, ha közel vannak harapnak\n' +
  'mon.forEach(function(mo){if(!mo.alive)return;mo.ph+=0.03;\n' +
  'var dx=px-mo.x,dy=py-mo.y,d=Math.hypot(dx,dy);\n' +
  'if(d<6&&d>0.55){var sp=0.006,nx=mo.x+dx/d*sp,ny=mo.y+dy/d*sp;if(!solid(cellAt(Math.floor(nx),Math.floor(mo.y))))mo.x=nx;if(!solid(cellAt(Math.floor(mo.x),Math.floor(ny))))mo.y=ny}\n' +
  'if(d<0.7&&frame%40===0){hp-=10;hurt=12;hud();if(hp<=0&&!over){over=true;document.getElementById("st").textContent="💥 A szörnyek legyőztek — vége! Új játék: gomb"}}});\n' +
  '// ég és padló\n' +
  'var sky=x.createLinearGradient(0,0,0,150);sky.addColorStop(0,"#0b1026");sky.addColorStop(1,"#2c3a5c");\n' +
  'x.fillStyle=sky;x.fillRect(0,0,C.width,150);\n' +
  'var fl=x.createLinearGradient(0,150,0,300);fl.addColorStop(0,"#1a2418");fl.addColorStop(1,"#31402c");\n' +
  'x.fillStyle=fl;x.fillRect(0,150,C.width,150);\n' +
  '// falraszterizálás: 120 oszlop\n' +
  'var FOV=Math.PI/3,cols=120,cw=C.width/cols;\n' +
  'for(var c=0;c<cols;c++){\n' +
  'var a=dir-FOV/2+FOV*c/cols;var hit=castRay(a);var d=Math.max(0.15,hit.d);\n' +
  'var h=Math.min(600,240/d);var y0=150-h/2;\n' +
  'var shade=Math.max(0.25,1-d/9);var col;\n' +
  'if(hit.ch==="#")col="rgb("+(150*shade|0)+","+(90*shade|0)+","+(60*shade|0)+")";\n' +
  'else if(hit.ch==="2")col="rgb("+(120*shade|0)+","+(130*shade|0)+","+(140*shade|0)+")";\n' +
  'else col="rgb("+(90*shade|0)+","+(150*shade|0)+","+(100*shade|0)+")";\n' +
  'x.fillStyle=col;x.fillRect(c*cw,y0,cw-1,h);\n' +
  'if((Math.floor(px+Math.cos(a)*d)+Math.floor(py+Math.sin(a)*d))%2===0){x.fillStyle="rgba(0,0,0,0.18)";x.fillRect(c*cw,y0,cw-1,h)}\n' +
  '}\n' +
  '// szörny-sprite-ok: távolról közelre\n' +
  'var spr=mon.filter(function(mo){return mo.alive}).map(function(mo){var dx=mo.x-px,dy=mo.y-py;return {mo:mo,d:Math.hypot(dx,dy),a:Math.atan2(dy,dx)}}).sort(function(u,v){return v.d-u.d});\n' +
  'spr.forEach(function(s){\n' +
  'var da=s.a-dir;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;\n' +
  'if(Math.abs(da)>FOV/2+0.2)return;\n' +
  'var sx=(0.5+da/FOV)*C.width;var sz=Math.min(240,300/s.d);var wob=Math.sin(s.mo.ph*4)*3;\n' +
  'var yb=150+sz/2;\n' +
  "x.fillStyle='rgb(150,40,40)';x.beginPath();x.ellipse(sx,yb-sz*0.32,sz*0.16,sz*0.3,0,0,7);x.fill();\n" +
  "x.fillStyle='rgb(90,25,25)';x.beginPath();x.arc(sx-sz*0.10,yb-sz*0.62,5+sz*0.03,0,Math.PI,true);x.arc(sx+sz*0.10,yb-sz*0.62,5+sz*0.03,0,Math.PI,true);x.fill();\n" +
  "x.fillStyle='#fde047';x.fillRect(sx-sz*0.09,yb-sz*0.55,4,4);x.fillRect(sx+sz*0.05,yb-sz*0.55,4,4);\n" +
  "x.fillStyle='#111';x.fillRect(sx-6,yb-sz*0.42,12,3);\n" +
  '});\n' +
  '// célkereszt\n' +
  "x.strokeStyle='rgba(255,255,255,0.8)';x.lineWidth=2;x.beginPath();x.moveTo(240-8,150);x.lineTo(240-2,150);x.moveTo(240+2,150);x.lineTo(240+8,150);x.moveTo(240,150-8);x.lineTo(240,150-2);x.moveTo(240,150+2);x.lineTo(240,150+8);x.stroke();\n" +
  '// fegyver: bobbing puska + tűz-villanás\n' +
  'var bx=240+Math.sin(bob*2)*7,by=300+Math.abs(Math.cos(bob*2))*6;\n' +
  "x.fillStyle='#1f2937';x.fillRect(bx-9,by-56,10,26);\n" +
  "x.fillStyle='#374151';x.fillRect(bx-7,by-62,14,10);\n" +
  "x.fillStyle='#f5d0a9';x.fillRect(bx-12,by-34,22,16);\n" +
  'if(muzzle>0){x.fillStyle="rgba(253,224,71,"+(muzzle/5)+")";x.beginPath();x.arc(bx-2,by-66,14,0,7);x.fill()}\n' +
  'if(hurt>0){x.fillStyle="rgba(220,38,38,"+(hurt/24)+")";x.fillRect(0,0,C.width,C.height)}\n' +
  '// kis-térkép\n' +
  'for(var j=0;j<HH;j++)for(var i=0;i<W;i++){if(solid(M[j][i])){x.fillStyle="rgba(255,255,255,0.5)";x.fillRect(480-72+i*4.2,8+j*4.2,4,4)}}\n' +
  'mon.forEach(function(mo){if(!mo.alive)return;x.fillStyle="#f87171";x.fillRect(480-72+mo.x*4.2-2,8+mo.y*4.2-2,3,3)});\n' +
  'x.fillStyle="#22d3ee";x.fillRect(480-72+px*4.2-2,8+py*4.2-2,4,4);\n' +
  'requestAnimationFrame(loop)}\n' +
  "addEventListener('keydown',function(e){var k=e.key.toLowerCase();\n" +
  "if(k==='w'||k==='arrowup'){e.preventDefault();stepM(1)}\n" +
  "if(k==='s'||k==='arrowdown'){e.preventDefault();stepM(-1)}\n" +
  "if(k==='a'||k==='arrowleft'){e.preventDefault();turn(-1)}\n" +
  "if(k==='d'||k==='arrowright'){e.preventDefault();turn(1)}\n" +
  "if(k===' '||k==='enter'){e.preventDefault();shoot()}});\n" +
  'reset();requestAnimationFrame(loop);\n' +
  '<\/script>' + TAIL;

/* ————————————————— T2. VERSENY — PSEUDO-3D AUTÓS v2 —————————————————
 * Outrun-stílusú országút most TÉTTEL: lassabb autó (190 km/h), a kanyarok
 * kihúzzák az utat elhagyó autót, fűben drasztikus lassulás, ellenfelekkel
 * való ütközés is büntet, köridő + legjobb kör mérés — 3 körös futam. */
const VERSENY =
  HEAD + DARK +
  '#c{border:2px solid #334155;border-radius:8px;max-width:96vw;height:auto;background:#0a0f1e}' +
  '.pads{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}' +
  '#warn2{color:#fbbf24;min-height:18px;font-size:13.5px;font-weight:600}' +
  '</style></head><body>\n<h1>🏎️ Országúti verseny</h1>\n' +
  '<div id="hud">Sebesség: <b id="sp">0</b> km/h · Kör: <b id="lp">1</b>/3 · Köridő: <b id="tm">0.0</b> s · Legjobb kör: <b id="bl">–</b> · Előzve: <b id="ov">0</b></div>\n' +
  '<canvas id="c" width="640" height="360"></canvas>\n' +
  '<div id="warn2"></div>\n' +
  '<div id="st" style="min-height:20px;font-size:15px;color:#4ade80"></div>\n' +
  '<div class="pads">' +
  "<button id='gasB' style='min-width:92px'>▲ gáz</button>" +
  "<button id='brkB' style='min-width:92px'>▼ fék</button>" +
  "<button id='lB'>◀</button><button id='rB'>▶</button></div>\n" +
  '<script>\n' +
  'var C=document.getElementById("c"),x=C.getContext("2d");\n' +
  '// verseny v2: lassú autó, kanyar-kiszakítás, off-road büntetés, ütközés, köridők\n' +
  'var MAXS=190,SEGS=2600,segs=[];\n' +
  '(function build(){var cy=0;\n' +
  'for(var i=0;i<SEGS;i++){\n' +
  'var cur=Math.sin(i/38)*2.4*Math.max(0,Math.sin(i/950))+(i>900&&i<1150?3.0:0)+(i>1750&&i<2000?-3.0:0)+(i>2350&&i<2430?2.0:0);\n' +
  'var hill=Math.sin(i/230)*38+Math.sin(i/57)*10;\n' +
  'segs.push({curve:cur,y:cy,light:Math.floor(i/4)%2===0});cy=hill;\n' +
  '}})();\n' +
  'var pos=0,spd=0,steer=0,carX=0,lap=1,laps=3,timer=0,lapStart=0,running=false,over=false,passed=0,frame=0,shake=0,crashT=0,best=0,lapTimes=[],hits=0;\n' +
  'var keys={gas:0,brake:0};\n' +
  'var cars=[];for(var i2=0;i2<11;i2++)cars.push({z:(i2+1)*210+Math.random()*80,off:(Math.random()*1.5-0.75),spd2:95+Math.random()*55,pdz:0,col:["#ef4444","#f59e0b","#a3e635","#38bdf8","#c084fc"][i2%5]});\n' +
  'function bindHold(id,k){var el=document.getElementById(id);\n' +
  'function on(e){e.preventDefault();if(id==="gasB"&&!running&&!over){running=true;document.getElementById("st").textContent=""}keys[k]=1}\n' +
  'function off(){keys[k]=0}\n' +
  'el.addEventListener("pointerdown",on);el.addEventListener("pointerup",off);el.addEventListener("pointerleave",off);el.addEventListener("pointercancel",off)}\n' +
  "bindHold('gasB','gas');bindHold('brkB','brake');\n" +
  "function sh(d){steer=d}document.getElementById('lB').addEventListener('pointerdown',function(){sh(-1)});\n" +
  "document.getElementById('rB').addEventListener('pointerdown',function(){sh(1)});\n" +
  "['lB','rB'].forEach(function(id){['pointerup','pointerleave','pointercancel'].forEach(function(ev){document.getElementById(id).addEventListener(ev,function(){sh(0)})})});\n" +
  'function reset(){pos=0;spd=0;carX=0;lap=1;timer=0;lapStart=0;running=false;over=false;passed=0;shake=0;crashT=0;best=0;lapTimes=[];hits=0;steer=0;keys.gas=0;keys.brake=0;\n' +
  'cars.forEach(function(c,i){c.z=(i+1)*210;c.off=Math.random()*1.5-0.75;c.pdz=0});\n' +
  'document.getElementById("st").textContent="Nyomd a ▲ gázt (vagy ↑-t) az induláshoz!";document.getElementById("warn2").textContent="";hud()}\n' +
  'function hud(){document.getElementById("sp").textContent=Math.round(spd);document.getElementById("lp").textContent=lap;\n' +
  'document.getElementById("tm").textContent=((timer-lapStart)/60).toFixed(1);document.getElementById("bl").textContent=best?best.toFixed(1):"–";document.getElementById("ov").textContent=passed}\n' +
  'function loop(){\n' +
  'frame++;\n' +
  'if(running&&!over){\n' +
  'var c0=segs[Math.floor(pos)%SEGS].curve;\n' +
  'if(keys.gas)spd=Math.min(MAXS,spd+(spd<40?3.0:2.1));else spd=Math.max(0,spd-0.5);\n' +
  'if(keys.brake)spd=Math.max(0,spd-4.6);\n' +
  'if(steer!==0)carX+=steer*0.030*(0.35+0.65*spd/MAXS);\n' +
  'carX+=c0*0.0072*(spd/MAXS);\n' +
  'carX=Math.max(-1.3,Math.min(1.3,carX));\n' +
  'var pcx=320+carX*120,cx0=320-c0*30;\n' +
  'var off=Math.abs(pcx-cx0)>122;\n' +
  'if(off&&spd>85){spd+=(85-spd)*0.10;shake=Math.max(shake,2.5)}\n' +
  'document.getElementById("warn2").textContent=off?"⚠ Az út szélén vagy — a fűben nagyot lassulsz!":(crashT>0?"💥 Ütközés! Előzni csak sávcsere után lehet!":"");\n' +
  'if(crashT>0)crashT--;\n' +
  'pos+=spd*0.02;timer++;\n' +
  'if(pos>=SEGS){pos-=SEGS;var lt=(timer-lapStart)/60;lapTimes.push(lt);if(!best||lt<best)best=lt;lapStart=timer;\n' +
  'if(lap<laps){lap++;document.getElementById("st").textContent="🏁 "+lap+". kör — előző köridő: "+lt.toFixed(1)+" s"}\n' +
  'else{over=true;var total=lapTimes.reduce(function(a,b){return a+b},0);\n' +
  'document.getElementById("st").textContent="🏁 CÉL! Körök: "+lapTimes.map(function(t){return t.toFixed(1)}).join(" + ")+" = "+total.toFixed(1)+" s · Legjobb kör: "+best.toFixed(1)+" s · Ütközés: "+hits}}\n' +
  'cars.forEach(function(c){c.z+=c.spd2*0.02;if(c.z>=SEGS)c.z-=SEGS;\n' +
  'var dz=c.z-pos;if(dz<0)dz+=SEGS;\n' +
  'if(c.pdz<3&&dz>SEGS-3)passed++;\n' +
  'c.pdz=dz;\n' +
  'if(crashT<=0&&dz>1.2&&dz<2.6&&spd>c.spd2*0.9&&Math.abs((carX*120+c0*30)-c.off*90)<62){\n' +
  'spd=Math.max(45,spd*0.35);shake=15;crashT=55;hits++}});\n' +
  'if(shake>0)shake*=0.9;\n' +
  '}\n' +
  'hud();\n' +
  '// ég + dombhorizont\n' +
  'x.save();\n' +
  'if(shake>0.5)x.translate((Math.random()*2-1)*shake,(Math.random()*2-1)*shake);\n' +
  'var sky=x.createLinearGradient(0,0,0,200);sky.addColorStop(0,"#1e3a8a");sky.addColorStop(0.7,"#7c3aed");sky.addColorStop(1,"#f59e0b");\n' +
  'x.fillStyle=sky;x.fillRect(0,0,C.width,220);\n' +
  "x.fillStyle='rgba(255,255,255,0.8)';x.beginPath();x.arc(520,70,26,0,7);x.fill();\n" +
  "x.fillStyle='#14532d';for(var h2=0;h2<7;h2++){x.beginPath();x.moveTo(h2*110-40,220);x.lineTo(h2*110+15,160+((h2*53)%40));x.lineTo(h2*110+70,220);x.fill()}\n" +
  "// út kivetítése: helyes perspektíva (távolról közelre, festő-algoritmus)\n" +
  'var horizon=205,baseY=310,D=120,segLen=55,N=130;\n' +
  'var baseSeg=segs[Math.floor(pos)%SEGS];\n' +
  'var proj=[],cum=0;\n' +
  'for(var n=0;n<N;n++){var sg=segs[(Math.floor(pos)+n)%SEGS];cum+=sg.curve;\n' +
  'var d2=(n+1)*segLen;var p=Math.min(1,D/d2);\n' +
  'var y=horizon+(baseY-horizon)*p-(sg.y-baseSeg.y)*p*0.45;\n' +
  'var w=150*p;\n' +
  'var cx=C.width/2-cum*p*p*30;\n' +
  'proj.push({y:y,w:w,cx:cx,light:sg.light});}\n' +
  "x.fillStyle='#14532d';x.fillRect(0,306,C.width,C.height-306);\n" +
  'for(var n2=N-1;n2>0;n2--){var a2=proj[n2],b2=proj[n2-1];\n' +
  "x.fillStyle=a2.light?'#166534':'#14532d';x.fillRect(0,a2.y-1,C.width,b2.y-a2.y+2);\n" +
  "x.fillStyle=a2.light?'#334155':'#2b3a4c';x.beginPath();x.moveTo(b2.cx-b2.w,b2.y);x.lineTo(a2.cx-a2.w,a2.y);x.lineTo(a2.cx+a2.w,a2.y);x.lineTo(b2.cx+b2.w,b2.y);x.fill();\n" +
  "if(a2.light){var rw=a2.w*0.035;x.fillStyle='#94a3b8';x.fillRect(a2.cx-rw,a2.y,rw*2,b2.y-a2.y+1)}\n" +
  'if(n2%9===0){var ts=42*a2.w/150;\n' +
  'drawTree(a2.cx-a2.w*1.35,a2.y,ts);drawTree(a2.cx+a2.w*1.35,a2.y,ts*0.9)}\n' +
  '}\n' +
  'cars.slice().sort(function(u,v){return v.z-u.z}).forEach(function(c){var dz=c.z-pos;if(dz<0)dz+=SEGS;var zn=Math.round(dz);\n' +
  'if(zn>0&&zn<N){var pr=proj[zn];var csz=40*pr.w/150;\n' +
  'drawCar(pr.cx+c.off*pr.w*0.6,pr.y,csz,c.col,false)}});\n' +
  '// saját autó: kanyarnál dől, fűben felhők/porszemcsék\n' +
  'var pcx2=320+carX*120;\n' +
  "x.fillStyle='rgba(0,0,0,0.45)';x.beginPath();x.ellipse(pcx2,340,64,10,0,0,7);x.fill();\n" +
  'drawCar(pcx2,312,96,"#22d3ee",steer*0.6+carX*0.3);\n' +
  'if(running&&!over&&spd>40&&Math.abs((320+carX*120)-(320-segs[Math.floor(pos)%SEGS].curve*30))>122){\n' +
  "x.fillStyle='#3f6212';for(var du=0;du<3;du++){x.beginPath();x.arc(pcx2+(Math.random()*160-80),346+Math.random()*8,3+Math.random()*4,0,7);x.fill()}}\n" +
  '// sebességmérő\n' +
  "x.fillStyle='rgba(15,23,42,0.85)';x.fillRect(14,10,150,34);\n" +
  "x.fillStyle='#f8fafc';x.font='bold 16px system-ui';x.fillText(Math.round(spd)+' km/h',24,33);\n" +
  "x.fillStyle='#fbbf24';x.fillRect(14,44,150*(spd/MAXS),5);\n" +
  'if(!running&&!over){x.fillStyle="rgba(2,6,23,0.55)";x.fillRect(0,120,C.width,90);\n' +
  'x.fillStyle="#fbbf24";x.font="bold 22px system-ui";x.textAlign="center";x.fillText("Kész a rajthoz!",C.width/2,158);x.font="15px system-ui";x.fillStyle="#e2e8f0";x.fillText("▲ gáz / ↑: indulás · kanyarban vigyázz, az út kihúz!",C.width/2,182);x.textAlign="left"}\n' +
  'x.restore();\n' +
  'requestAnimationFrame(loop)}\n' +
  'function drawTree(tx,ty,ts){\n' +
  "x.fillStyle='#78350f';x.fillRect(tx-ts*0.08,ty-ts,ts*0.16,ts);\n" +
  "x.fillStyle='#15803d';x.beginPath();x.arc(tx,ty-ts*0.95,ts*0.42,0,7);x.fill();\n" +
  "x.fillStyle='#166534';x.beginPath();x.arc(tx+ts*0.12,ty-ts*1.08,ts*0.3,0,7);x.fill();}\n" +
  'function drawCar(cx2,cy2,sz,col,tilt){\n' +
  "x.save();x.translate(cx2,cy2);x.rotate((tilt||0)*0.08);\n" +
  "x.fillStyle='#0f172a';x.fillRect(-sz*0.42,sz*0.10,sz*0.16,sz*0.28);x.fillRect(sz*0.26,sz*0.10,sz*0.16,sz*0.28);\n" +
  "x.fillStyle=col;x.beginPath();x.moveTo(-sz*0.38,-sz*0.1);x.lineTo(-sz*0.30,-sz*0.42);x.lineTo(sz*0.30,-sz*0.42);x.lineTo(sz*0.38,-sz*0.1);x.lineTo(sz*0.30,sz*0.16);x.lineTo(-sz*0.30,sz*0.16);x.closePath();x.fill();\n" +
  "x.fillStyle='rgba(255,255,255,0.55)';x.fillRect(-sz*0.22,-sz*0.38,sz*0.44,sz*0.16);\n" +
  "x.fillStyle='#111827';x.fillRect(-sz*0.20,-sz*0.36,sz*0.40,sz*0.12);\n" +
  "x.fillStyle='#fca5a5';x.fillRect(-sz*0.34,-sz*0.06,sz*0.10,sz*0.06);x.fillRect(sz*0.24,-sz*0.06,sz*0.10,sz*0.06);\n" +
  'x.restore();}\n' +
  "addEventListener('keydown',function(e){var k=e.key;\n" +
  "if(k==='ArrowUp'||k==='w'||k==='W'){e.preventDefault();if(!running&&!over){running=true;document.getElementById('st').textContent=''}keys.gas=1}\n" +
  "if(k==='ArrowDown'||k==='s'||k==='S'){e.preventDefault();keys.brake=1}\n" +
  "if(k==='ArrowLeft'||k==='a'||k==='A'){e.preventDefault();steer=-1}\n" +
  "if(k==='ArrowRight'||k==='d'||k==='D'){e.preventDefault();steer=1}});\n" +
  "addEventListener('keyup',function(e){var k=e.key;\n" +
  "if(k==='ArrowUp'||k==='w'||k==='W')keys.gas=0;\n" +
  "if(k==='ArrowDown'||k==='s'||k==='S')keys.brake=0;\n" +
  "if(k==='ArrowLeft'||k==='a'||k==='A'||k==='ArrowRight'||k==='d'||k==='D')steer=0});\n" +
  "addEventListener('pointerup',function(){keys.gas=0;keys.brake=0;steer=0});\n" +
  "addEventListener('pointercancel',function(){keys.gas=0;keys.brake=0;steer=0});\n" +
  'reset();requestAnimationFrame(loop);\n' +
  '<\/script>' + TAIL;

/* ————————————————— T3. KÉTJÁTÉKOS TANKCSATA —————————————————
 * Egy billentyűzeten: 1. játékos WASD + E lövés, 2. játékos nyilak + L lövés.
 * Pusztítható téglafalak, 3-3 élet, kör-számláló, rajzolt tankok. */
const KETJAT =
  HEAD + DARK +
  '#c{border:2px solid #334155;border-radius:8px;max-width:96vw;height:auto;background:#0c1210}' +
  '.pads{display:flex;gap:14px;flex-wrap:wrap;justify-content:center}' +
  '.pads>div{display:flex;gap:5px}' +
  '</style></head><body>\n<h1>🛡️ Tankcsata — 2 játékos</h1>\n' +
  '<div id="hud"><span style="color:#38bdf8">1. játékos: <b id="h1">3</b> ❤ · Kör: <b id="rd">1</b></span>' +
  ' · <span style="color:#fb7185">2. játékos: <b id="h2">3</b> ❤</span> · Győzelmek <b id="w1">0</b>-<b id="w2">0</b></div>\n' +
  '<canvas id="c" width="640" height="360"></canvas>\n' +
  '<div id="st" style="min-height:20px;font-size:15px;color:#fbbf24"></div>\n' +
  '<div class="pads">' +
  "<div><button onclick='pk(\"u\")'>▲</button><button onclick='pk(\"l\")'>◀</button><button onclick='pk(\"d\")'>▼</button><button onclick='pk(\"r\")'>▶</button><button onclick='pk(\"f\")' style='background:#0c4a6e'>1 lövés</button></div>" +
  "<div><button onclick='pk2(\"u\")'>▲</button><button onclick='pk2(\"l\")'>◀</button><button onclick='pk2(\"d\")'>▼</button><button onclick='pk2(\"r\")'>▶</button><button onclick='pk2(\"f\")' style='background:#7f1d1d'>2 lövés</button></div>" +
  "<button onclick='reset()'>↻ Új kör</button></div>\n" +
  '<script>\n' +
  'var C=document.getElementById("c"),x=C.getContext("2d");\n' +
  '// falak: X acél ( törhetetlen ), B tégla ( pusztítható )\n' +
  'var GRID=20,CELL=32,bstacles=[];\n' +
  'function buildMap(){obstacles=[];\n' +
  'var layout=[[3,2],[4,2],[5,2],[3,3],[9,2],[10,2],[9,3],[14,2],[15,2],[16,2],[3,6],[4,6],[6,6],[7,6],[12,6],[13,6],[15,6],[16,6],[1,9],[2,9],[6,9],[7,9],[12,9],[13,9],[17,9],[18,9],[3,12],[4,12],[5,12],[9,11],[10,11],[9,12],[14,12],[15,12],[16,12],[3,16],[9,15],[10,15],[14,16],[7,17],[12,17]];\n' +
  'layout.forEach(function(p){obstacles.push({x:p[0],y:p[1],hp:p[0]%3===0?99:2})});}\n' +
  'var t1,t2,bul,round=1,wins1=0,wins2=0,frame=0,cd1=0,cd2=0,keys={};\n' +
  'function reset(){buildMap();t1={x:CELL*1.5,y:CELL*8.5,dir:"r",hp:3,alive:true};t2={x:CELL*18.5,y:CELL*8.5,dir:"l",hp:3,alive:true};bul=[];cd1=0;cd2=0;document.getElementById("st").textContent="";hud()}\n' +
  'function hud(){document.getElementById("h1").textContent=t1?Math.max(0,t1.hp):0;document.getElementById("h2").textContent=t2?Math.max(0,t2.hp):0;document.getElementById("rd").textContent=round;document.getElementById("w1").textContent=wins1;document.getElementById("w2").textContent=wins2}\n' +
  'function hitsWall(nx,ny){var i=Math.floor(nx/CELL),j=Math.floor(ny/CELL);\n' +
  'return obstacles.some(function(o){return o.x===i&&o.y===j&&Math.abs(o.x*CELL+CELL/2-nx)<CELL*0.78&&Math.abs(o.y*CELL+CELL/2-ny)<CELL*0.78})}\n' +
  'function moveT(t,dx,dy,nd){t.dir=nd;var nx=t.x+dx*3,ny=t.y+dy*3;\n' +
  'if(nx>14&&nx<C.width-14&&ny>14&&ny<C.height-14&&!hitsWall(nx,ny)){t.x=nx;t.y=ny}}\n' +
  'function fire(t,cdRef){if(cdRef>0)return;t.dir=t.dir;var v={r:[3,0],l:[-3,0],u:[0,-3],d:[0,3]}[t.dir];\n' +
  'bul.push({x:t.x+v[0]*14,y:t.y+v[1]*14,vx:v[0]*2.2,vy:v[1]*2.2,own:t});return 40}\n' +
  'function pk(k){if(k==="u")moveT(t1,0,-1,"u");if(k==="d")moveT(t1,0,1,"d");if(k==="l")moveT(t1,-1,0,"l");if(k==="r")moveT(t1,1,0,"r");if(k==="f"&&cd1<=0)cd1=fire(t1,0)}\n' +
  'function pk2(k){if(k==="u")moveT(t2,0,-1,"u");if(k==="d")moveT(t2,0,1,"d");if(k==="l")moveT(t2,-1,0,"l");if(k==="r")moveT(t2,1,0,"r");if(k==="f"&&cd2<=0)cd2=fire(t2,0)}\n' +
  'function loop(){\n' +
  'frame++;if(cd1>0)cd1--;if(cd2>0)cd2--;\n' +
  'if(keys.w)moveT(t1,0,-1,"u");if(keys.s)moveT(t1,0,1,"d");if(keys.a)moveT(t1,-1,0,"l");if(keys.d)moveT(t1,1,0,"r");\n' +
  'if(keys.ArrowUp)moveT(t2,0,-1,"u");if(keys.ArrowDown)moveT(t2,0,1,"d");if(keys.ArrowLeft)moveT(t2,-1,0,"l");if(keys.ArrowRight)moveT(t2,1,0,"r");\n' +
  '// lövedékek\n' +
  'bul=bul.filter(function(b){b.x+=b.vx;b.y+=b.vy;\n' +
  'if(b.x<0||b.x>C.width||b.y<0||b.y>C.height)return false;\n' +
  'var i=Math.floor(b.x/CELL),j=Math.floor(b.y/CELL),hitO=null;\n' +
  'obstacles.forEach(function(o){if(o.x===i&&o.y===j)hitO=o});\n' +
  'if(hitO){if(hitO.hp<99){hitO.hp--;if(hitO.hp<=0)obstacles=obstacles.filter(function(o){return o!==hitO})}return false}\n' +
  'var t1hit=t1.alive&&Math.abs(b.x-t1.x)<15&&Math.abs(b.y-t1.y)<15&&b.own!==t1;\n' +
  'var t2hit=t2.alive&&Math.abs(b.x-t2.x)<15&&Math.abs(b.y-t2.y)<15&&b.own!==t2;\n' +
  'if(t1hit){t1.hp--;hud()}if(t2hit){t2.hp--;hud()}\n' +
  'if(t1hit||t2hit){\n' +
  'if(t1.hp<=0||t2.hp<=0){\n' +
  'if(t1.hp<=0&&t2.hp<=0)document.getElementById("st").textContent="🤝 Döntetlen!";\n' +
  'else if(t2.hp<=0){wins1++;document.getElementById("st").textContent="🏆 1. játékos megnyerte a kört!"}\n' +
  'else{wins2++;document.getElementById("st").textContent="🏆 2. játékos megnyerte a kört!"}\n' +
  'round++;hud();setTimeout(reset,1400)}\n' +
  'return false}\n' +
  'return true});\n' +
  '// rajzolás\n' +
  "x.fillStyle='#0c1210';x.fillRect(0,0,C.width,C.height);\n" +
  "x.fillStyle='#111b16';for(var j=0;j<C.height/CELL;j++)for(var i=0;i<C.width/CELL;i++)if((i+j)%2===0)x.fillRect(i*CELL,j*CELL,CELL,CELL);\n" +
  'obstacles.forEach(function(o){\n' +
  'if(o.hp>=99){x.fillStyle="#475569";x.fillRect(o.x*CELL,o.y*CELL,CELL-2,CELL-2);\n' +
  'x.fillStyle="#64748b";x.fillRect(o.x*CELL+3,o.y*CELL+3,CELL-8,CELL-8)}\n' +
  'else{x.fillStyle="#9a3412";x.fillRect(o.x*CELL,o.y*CELL,CELL-2,CELL-2);\n' +
  "x.strokeStyle='#7c2d12';x.strokeRect(o.x*CELL+2.5,o.y*CELL+2.5,CELL-7,CELL-7);\n" +
  "x.beginPath();x.moveTo(o.x*CELL+2,o.y*CELL+CELL/2);x.lineTo(o.x*CELL+CELL-4,o.y*CELL+CELL/2);x.stroke()}});\n" +
  'drawTank(t1,"#38bdf8");drawTank(t2,"#fb7185");\n' +
  'bul.forEach(function(b){x.fillStyle="#fde047";x.beginPath();x.arc(b.x,b.y,4.5,0,7);x.fill();\n' +
  'x.fillStyle="rgba(253,224,71,0.35)";x.beginPath();x.arc(b.x-b.vx*2,b.y-b.vy*2,3.4,0,7);x.fill()});\n' +
  'requestAnimationFrame(loop)}\n' +
  'function drawTank(t,col){if(!t||!t.alive)return;\n' +
  'x.save();x.translate(t.x,t.y);\n' +
  'var ang={r:0,l:Math.PI,u:-Math.PI/2,d:Math.PI/2}[t.dir];\n' +
  "x.fillStyle='#1f2937';x.fillRect(-14,-16,28,6);x.fillRect(-14,10,28,6);\n" +
  "x.fillStyle='#334155';for(var tr=-13;tr<14;tr+=5){x.fillRect(tr,-16,3,6);x.fillRect(tr,10,3,6)}\n" +
  'x.fillStyle=col;x.beginPath();x.moveTo(-12,-9);x.lineTo(12,-9);x.lineTo(14,0);x.lineTo(12,9);x.lineTo(-12,9);x.lineTo(-14,0);x.closePath();x.fill();\n' +
  "x.fillStyle='rgba(255,255,255,0.25)';x.fillRect(-8,-7,10,5);\n" +
  'x.rotate(ang);x.fillStyle="#111827";x.fillRect(6,-3,16,6);x.beginPath();x.arc(0,0,7,0,7);x.fill();\n' +
  "x.fillStyle=col;x.beginPath();x.arc(0,0,4,0,7);x.fill();\n" +
  'x.restore();}\n' +
  "addEventListener('keydown',function(e){var k=e.key;\n" +
  "if('wasd'.includes(k.toLowerCase())&&k.length===1){keys[k.toLowerCase()]=true}\n" +
  "if(k.indexOf('Arrow')===0){keys[k]=true;e.preventDefault()}\n" +
  "if(k.toLowerCase()==='e'&&cd1<=0)cd1=fire(t1,0);\n" +
  "if(k.toLowerCase()==='l'&&cd2<=0)cd2=fire(t2,0)});\n" +
  "addEventListener('keyup',function(e){var k=e.key;if('wasd'.includes(k.toLowerCase())&&k.length===1)keys[k.toLowerCase()]=false;if(k.indexOf('Arrow')===0)keys[k]=false});\n" +
  'reset();requestAnimationFrame(loop);\n' +
  '<\/script>' + TAIL;

/* ————————————————— T4. MULTIPLAYER (2 FÜLÖN, BROADCASTCHANNEL) —————————————————
 * Hálózati demo szerver nélkül: nyisd meg két fülön — a játékosok látják
 * egymást, közösen gyűjtik az érméket. BroadcastChannel API-val. */
const MULTI =
  HEAD + DARK +
  '#c{border:2px solid #334155;border-radius:8px;max-width:96vw;height:auto;background:#0a1220}' +
  '#peers{font-size:12px;color:#38bdf8}' +
  '.row{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}' +
  '</style></head><body>\n<h1>🌐 Közös gyűjtögetés — multiplayer</h1>\n' +
  '<div id="hud">Közös pont: <b id="sc">0</b>/8 · Érmék a pályán: <b id="cn">8</b></div>\n' +
  '<div id="peers">Kapcsolódás…</div>\n' +
  '<canvas id="c" width="480" height="360"></canvas>\n' +
  '<div id="st" style="min-height:20px;font-size:14px;color:#4ade80"></div>\n' +
  '<div class="row"><strong style="font-size:12px;color:#94a3b8">Nyisd meg ezt az oldalt MÉG EGY fülön — azonnal látjátok egymást!</strong></div>\n' +
  '<script>\n' +
  'var C=document.getElementById("c"),x=C.getContext("2d");\n' +
  'var CW=24,CH=18,CELL2=20;\n' +
  'var walls=[],coins=[],myId=Math.random().toString(36).slice(2,8);\n' +
  'function buildWorld(){walls=[];for(var j=0;j<CH;j++)for(var i=0;i<CW;i++){if(j===0||j===CH-1||i===0||i===CW-1)walls.push({x:i,y:j});\n' +
  'if((i===5&&j<9)||(i===18&&j>8)||(i===11&&j>3&&j<14)||(j===6&&i>7&&i<16)||(j===12&&i>3&&i<13))walls.push({x:i,y:j})}\n' +
  'coins=[];for(var k2=0;k2<8;k2++){var cx2,cy2;do{cx2=1+Math.floor(Math.random()*(CW-2));cy2=1+Math.floor(Math.random()*(CH-2))}while(inWall(cx2,cy2)||(cx2<3&&cy2<3));coins.push({x:cx2,y:cy2,got:false})}}\n' +
  'buildWorld();\n' +
  'function inWall(i,j){return walls.some(function(w2){return w2.x===i&&w2.y===j})}\n' +
  'var me={id:myId,x:2,y:2,col:"#38bdf8",name:"1. fül"},peer={};\n' +
  'var colors=["#fb7185","#a3e635","#c084fc","#fbbf24","#2dd4bf"];\n' +
  'var bc=null,shared=0;\n' +
  'function send(msg){if(bc)try{bc.postMessage(Object.assign({from:myId},msg))}catch(e){}}\n' +
  'function updatePeerLine(){var n=Object.keys(peer).length;\n' +
  'document.getElementById("peers").textContent="Kapcsolódó játékosok: "+(n+1)+" (te + "+n+" társ) — mind láthatja a másikat"}\n' +
  'if(typeof BroadcastChannel==="undefined"){document.getElementById("peers").textContent="Ez a böngésző nem támogatja a BroadcastChannel-t (a multiplayer-hez újabb Chrome/Firefox kell)"}\n' +
  'else{\n' +
  'bc=new BroadcastChannel("ks-multi-demo");\n' +
  'bc.onmessage=function(ev){var m=ev.data;if(!m||m.from===myId)return;\n' +
  'if(m.type==="hello"){if(!peer[m.from])peer[m.from]={x:m.x||20,y:m.y||20,col:colors[Object.keys(peer).length%5],last:Date.now(),name:"társ"};send({type:"hello",x:me.x,y:me.y});send({type:"score",v:shared});updatePeerLine()}\n' +
  'if(m.type==="pos"&&peer[m.from]){peer[m.from].x=m.x;peer[m.from].y=m.y;peer[m.from].last=Date.now()}\n' +
  'if(m.type==="coin"&&coins[m.idx]&&!coins[m.idx].got){coins[m.idx].got=true;shared=m.v;document.getElementById("sc").textContent=shared;refillIfDone()}\n' +
  'if(m.type==="resetall"){shared=0;buildWorld();document.getElementById("sc").textContent=0}\n' +
  'updatePeerLine()};\n' +
  'send({type:"hello",x:me.x,y:me.y});\n' +
  'setInterval(function(){var t=Date.now();Object.keys(peer).forEach(function(k3){if(t-peer[k3].last>4000){delete peer[k3];updatePeerLine()}});send({type:"pos",x:me.x,y:me.y})},900);\n' +
  '}\n' +
  'function refillIfDone(){var left=coins.filter(function(c2){return !c2.got}).length;document.getElementById("cn").textContent=left;\n' +
  'if(left===0){document.getElementById("st").textContent="🎉 KÖZÖSEN minden érmét megvan! Új pálya…";\n' +
  'setTimeout(function(){shared=0;buildWorld();document.getElementById("sc").textContent=0;document.getElementById("st").textContent="";send({type:"resetall"})},1800)}}\n' +
  'var frame=0;\n' +
  'function tryMove(dx,dy){var nx=me.x+dx,ny=me.y+dy;\n' +
  'if(!inWall(nx,ny)&&nx>=0&&ny>=0&&nx<CW&&ny<CH){me.x=nx;me.y=ny;send({type:"pos",x:me.x,y:me.y})}\n' +
  'coins.forEach(function(c2,idx){if(!c2.got&&c2.x===me.x&&c2.y===me.y){c2.got=true;shared++;document.getElementById("sc").textContent=shared;send({type:"coin",idx:idx,v:shared});refillIfDone()}})}\n' +
  'function loop(){\n' +
  'frame++;\n' +
  "x.fillStyle='#0a1220';x.fillRect(0,0,C.width,C.height);\n" +
  "x.fillStyle='#132033';for(var j=0;j<CH;j++)for(var i=0;i<CW;i++)if((i+j)%2===0)x.fillRect(i*CELL2,j*CELL2,CELL2,CELL2);\n" +
  "x.fillStyle='#243b55';walls.forEach(function(w2){x.fillRect(w2.x*CELL2,w2.y*CELL2,CELL2-2,CELL2-2)});\n" +
  'coins.forEach(function(c2){if(!c2.got){var bob2=Math.sin(frame/12+c2.x)*2;\n' +
  'x.fillStyle="#fbbf24";x.beginPath();x.ellipse(c2.x*CELL2+10,c2.y*CELL2+10+bob2,7,7,0,0,7);x.fill();\n' +
  'x.fillStyle="#fde68a";x.beginPath();x.ellipse(c2.x*CELL2+8,c2.y*CELL2+8+bob2,2.4,2.4,0,0,7);x.fill()}});\n' +
  'Object.keys(peer).forEach(function(k3){var pp=peer[k3];drawBlob(pp.x*CELL2+10,pp.y*CELL2+10,pp.col,"társ")});\n' +
  'drawBlob(me.x*CELL2+10,me.y*CELL2+10,me.col,"TE");\n' +
  'requestAnimationFrame(loop)}\n' +
  'function drawBlob(px2,py2,col,label){\n' +
  "x.fillStyle=col;x.beginPath();x.arc(px2,py2,9,0,7);x.fill();\n" +
  "x.fillStyle='rgba(255,255,255,0.8)';x.fillRect(px2-4,py2-3,3,3);x.fillRect(px2+1,py2-3,3,3);\n" +
  "x.fillStyle='#111827';x.fillRect(px2-3,py2-2,1.6,1.6);x.fillRect(px2+2,py2-2,1.6,1.6);\n" +
  "x.fillStyle='#f8fafc';x.font='bold 9px system-ui';x.textAlign='center';x.fillText(label,px2,py2-13);x.textAlign='left';}\n" +
  "addEventListener('keydown',function(e){var k=e.key;\n" +
  "if(k==='ArrowUp'||k==='w'){e.preventDefault();tryMove(0,-1)}\n" +
  "if(k==='ArrowDown'||k==='s'){e.preventDefault();tryMove(0,1)}\n" +
  "if(k==='ArrowLeft'||k==='a'){e.preventDefault();tryMove(-1,0)}\n" +
  "if(k==='ArrowRight'||k==='d'){e.preventDefault();tryMove(1,0)}});\n" +
  'updatePeerLine();requestAnimationFrame(loop);\n' +
  '<\/script>' + TAIL;

/* ————————————————— T5. OSZTOTT KÉPERNYŐ — LABIRINTUS-VERSENY v2 —————————————————
 * Egy vászon, KÉT nézet: bal = 1. játékos (WASD), jobb = 2. játékos (nyilak).
 * v2: a gombok most KÉPERNYŐN is látszanak minden nézetben (billentyű-kapacokkal),
 * így nem lehet összetéveszteni: bal oldalt WASD, jobb oldalt nyilak irányítanak.
 * Mindkét nézet a teljes generált labirintust mutatja, kiemelve a saját
 * játékost — ki előbb éri el az arany zászlót, 3-ból 2 körre? */
const OSZTOK =
  HEAD + DARK +
  '#c{border:2px solid #334155;border-radius:8px;max-width:96vw;height:auto;background:#0b0f1c}' +
  '</style></head><body>\n<h1>🖥️ Osztott képernyő — labirintus-verseny</h1>\n' +
  '<div id="hud">Kör: <b id="rd">1</b> · Állás: <span style="color:#38bdf8"><b id="w1">0</b></span> — <span style="color:#fb7185"><b id="w2">0</b></span> · <span id="cd" style="color:#fbbf24"></span></div>\n' +
  '<canvas id="c" width="720" height="400"></canvas>\n' +
  '<div id="st" style="min-height:20px;font-size:15px;color:#4ade80"></div>\n' +
  "<div><small style='color:#64748b'>1. játékos: <b>WASD</b> (bal nézet) · 2. játékos: <b>nyilak</b> (jobb nézet) — ki előbb éri el az arany zászlót?</small> <button onclick='reset()'>↻ Új kör</button></div>\n" +
  '<script>\n' +
  '/* osztott képernyő v2 — a gombok képernyőn is látszanak (wasdCaps/arrowCaps) */\n' +
  'var C=document.getElementById("c"),x=C.getContext("2d");\n' +
  'var MW=21,MH=23,CS=17,maze,p1,p2,goal,round=1,w1=0,w2=0,cd=0,started=false,winner=null;\n' +
  'function genMaze(){var m=[];for(var j=0;j<MH;j++){m.push([]);for(var i=0;i<MW;i++)m[j].push(1)}\n' +
  'function carve(cxx,cyy){var dirs=[[2,0],[-2,0],[0,2],[0,-2]].sort(function(){return Math.random()-0.5});\n' +
  'm[cyy][cxx]=0;\n' +
  'dirs.forEach(function(d){var nx2=cxx+d[0],ny2=cyy+d[1];\n' +
  'if(nx2>0&&ny2>0&&nx2<MW-1&&ny2<MH-1&&m[ny2][nx2]===1){m[cyy+d[1]/2][cxx+d[0]/2]=0;carve(nx2,ny2)}})}\n' +
  'carve(1,1);carve(MW-2,MH-2);\n' +
  'return m}\n' +
  'function reset(){maze=genMaze();p1={x:1,y:1};p2={x:MW-2,y:MH-2};goal={x:MW>>1,y:MH>>1};\n' +
  'maze[goal.y][goal.x]=0;winner=null;cd=3;started=false;\n' +
  'var tick=setInterval(function(){cd--;if(cd<=0){started=true;clearInterval(tick);document.getElementById("cd").textContent=""}else document.getElementById("cd").textContent="Indulás: "+cd+"…"},700);\n' +
  'document.getElementById("cd").textContent="Indulás: 3…";hud()}\n' +
  'function hud(){document.getElementById("rd").textContent=round;document.getElementById("w1").textContent=w1;document.getElementById("w2").textContent=w2}\n' +
  'function stepP(p,dx,dy){if(!started||winner)return;var nx2=p.x+dx,ny2=p.y+dy;\n' +
  'if(maze[ny2]&&maze[ny2][nx2]===0){p.x=nx2;p.y=ny2;\n' +
  'if(p.x===goal.x&&p.y===goal.y){winner=p===p1?1:2;\n' +
  'if(winner===1){w1++}else{w2++}hud();\n' +
  'document.getElementById("st").textContent="🏆 "+(winner===1?"1. játékos (kék)":"2. játékos (rózsaszín)")+" elérte a zászlót!";\n' +
  'round++;setTimeout(function(){if(w1>=2||w2>=2){document.getElementById("st").textContent="🎉 MECCS VÉGE — "+(w1>=2?"1.":"2.")+" játékos nyert "+Math.max(w1,w2)+":"+Math.min(w1,w2)+" ellen!";w1=0;w2=0;round=1;hud()}reset()},1500)}}}\n' +
  'function loop(){\n' +
  "x.fillStyle='#0b0f1c';x.fillRect(0,0,C.width,C.height);\n" +
  'drawView(0,p1,"#38bdf8","1. JÁTÉKOS");\n' +
  'drawView(370,p2,"#fb7185","2. JÁTÉKOS");\n' +
  "x.fillStyle='#1e293b';x.fillRect(356,0,8,C.height);\n" +
  "x.fillStyle='#475569';x.fillRect(358,0,4,C.height);\n" +
  'requestAnimationFrame(loop)}\n' +
  'function drawView(ox,p,col,label){\n' +
  'for(var j=0;j<MH;j++)for(var i=0;i<MW;i++){\n' +
  'if(maze[j][i]===1){x.fillStyle="#1e293b";x.fillRect(ox+i*CS,j*CS,CS-1,CS-1);\n' +
  'x.fillStyle="#2d3f5a";x.fillRect(ox+i*CS,j*CS,CS-1,3)}\n' +
  'else{x.fillStyle="#0f172e";x.fillRect(ox+i*CS,j*CS,CS-1,CS-1)}}\n' +
  '// célzászló: arany, lobogó\n' +
  'var fw=Math.sin(Date.now()/150)*2;\n' +
  "x.fillStyle='#eab308';x.fillRect(ox+goal.x*CS+6,goal.y*CS+2,3,CS-4);\n" +
  "x.fillStyle='#fbbf24';x.beginPath();x.moveTo(ox+goal.x*CS+9,goal.y*CS+3);x.lineTo(ox+goal.x*CS+14+fw,goal.y*CS+7);x.lineTo(ox+goal.x*CS+9,goal.y*CS+11);x.fill();\n" +
  '// másik játékos halványan, saját kiemelve\n' +
  'var other=p===p1?p2:p1;\n' +
  'x.globalAlpha=0.35;drawPlayer(ox,other,p===p1?"#fb7185":"#38bdf8");x.globalAlpha=1;\n' +
  'drawPlayer(ox,p,col);\n' +
  "x.fillStyle='rgba(2,6,23,0.75)';x.fillRect(ox+4,4,120,20);\n" +
  "x.fillStyle=col;x.font='bold 11px system-ui';x.fillText(label,ox+10,18);\n" +
  'if(p===p1)wasdCaps(ox);else arrowCaps(ox);\n' +
  'if(!started){x.fillStyle="rgba(2,6,23,0.6)";x.fillRect(ox,0,MW*CS,MH*CS);\n' +
  'x.fillStyle="#fbbf24";x.font="bold 26px system-ui";x.textAlign="center";x.fillText(cd>0?""+cd:"RAJ!",ox+MW*CS/2,MH*CS/2);x.textAlign="left"}}\n' +
  '// billentyű-kapacok a nézet aljára: mindig látszik, ki melyik gombokkal irányít\n' +
  'function cap(ox,cx2,cy,w2,txt,hcol){\n' +
  "x.fillStyle='rgba(2,6,23,0.8)';x.fillRect(ox+cx2,cy,w2,17);\n" +
  "x.strokeStyle='#475569';x.lineWidth=1;x.strokeRect(ox+cx2+0.5,cy+0.5,w2-1,16);\n" +
  "x.fillStyle=hcol;x.font='bold 11px system-ui';x.textAlign='center';x.fillText(txt,ox+cx2+w2/2,cy+12);x.textAlign='left'}\n" +
  'function wasdCaps(ox){var y=MH*CS-24,x2=4;\n' +
  "cap(ox,x2,y,22,'W','#38bdf8');cap(ox,x2+24,y,22,'A','#38bdf8');cap(ox,x2+48,y,22,'S','#38bdf8');cap(ox,x2+72,y,22,'D','#38bdf8');\n" +
  "x.fillStyle='#94a3b8';x.font='11px system-ui';x.fillText('1. játékos gombjai',ox+x2+100,y+13)}\n" +
  'function arrowCaps(ox){var y=MH*CS-24,x2=4;\n' +
  "cap(ox,x2,y,22,'←','#fb7185');cap(ox,x2+24,y,22,'↑','#fb7185');cap(ox,x2+48,y,22,'↓','#fb7185');cap(ox,x2+72,y,22,'→','#fb7185');\n" +
  "x.fillStyle='#94a3b8';x.font='11px system-ui';x.fillText('2. játékos gombjai',ox+x2+100,y+13)}\n" +
  'function drawPlayer(ox,p,col){\n' +
  "x.fillStyle=col;x.beginPath();x.arc(ox+p.x*CS+CS/2,p.y*CS+CS/2,6,0,7);x.fill();\n" +
  "x.fillStyle='rgba(255,255,255,0.85)';x.fillRect(ox+p.x*CS+CS/2-3,p.y*CS+CS/2-3,2.4,2.4);x.fillRect(ox+p.x*CS+CS/2+1,p.y*CS+CS/2-3,2.4,2.4);\n" +
  "x.strokeStyle=col;x.lineWidth=1.5;x.beginPath();x.arc(ox+p.x*CS+CS/2,p.y*CS+CS/2,9+Math.sin(Date.now()/200)*1.6,0,7);x.stroke();}\n" +
  "addEventListener('keydown',function(e){var k=e.key.toLowerCase();\n" +
  "if(k==='w')stepP(p1,0,-1);if(k==='s')stepP(p1,0,1);if(k==='a')stepP(p1,-1,0);if(k==='d')stepP(p1,1,0);\n" +
  "if(k==='arrowup'){e.preventDefault();stepP(p2,0,-1)}if(k==='arrowdown'){e.preventDefault();stepP(p2,0,1)}\n" +
  "if(k==='arrowleft'){e.preventDefault();stepP(p2,-1,0)}if(k==='arrowright'){e.preventDefault();stepP(p2,1,0)}});\n" +
  'reset();requestAnimationFrame(loop);\n' +
  '<\/script>' + TAIL;

export const GAME_TEMPLATES_3: GameTemplate[] = [
  { id: 'fps3d', name: '3D lövöldözés', emoji: '🔫', desc: 'Valódi 3D-s FPS: falraszterizáló motor, távolodó szörny-sprite-ok, bobbing fegyver, kis-térkép — lődd le mind a 8 szörnyet!', kind: 'jatek', lang: 'html', code: FPS3D },
  { id: 'verseny', name: 'Országúti verseny', emoji: '🏎️', desc: 'Pseudo-3D versenyszimulátor: kanyarok, amelyek kihúzzák az utat elhagyó autót, fűben lassulás, ellenfelek előzése ütközés-veszéllyel, köridők, 3 körös futam.', kind: 'jatek', lang: 'html', code: VERSENY },
  { id: 'ketjatekos', name: 'Tankcsata (2 játékos)', emoji: '🛡️', desc: 'Egy billentyűzeten, egymás ellen: 1. játékos WASD+E, 2. játékos nyilak+L. Pusztítható téglafalak, 3 élet, körök.', kind: 'jatek', lang: 'html', code: KETJAT },
  { id: 'multi', name: 'Multiplayer (2 fülön)', emoji: '🌐', desc: 'Igazi hálózati demo: nyisd meg két fülön — BroadcastChannel köti össze, látjátok egymást, közösen gyűjtitek az érméket.', kind: 'jatek', lang: 'html', code: MULTI },
  { id: 'osztokep', name: 'Osztott képernyő', emoji: '🖥️', desc: 'Egy vászon, két nézet: bal játékos WASD-val, jobb játékos nyilakkal (a gombok a képernyőn is látszanak) — labirintus-verseny az arany zászlóig, 2 nyert kör a meccs.', kind: 'jatek', lang: 'html', code: OSZTOK },
];
