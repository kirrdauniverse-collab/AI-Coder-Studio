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

export const NUMBER_WAR_3D = page(
  '🔢 Számháború — 3D bújócska',
  `<div id="hud"></div><div id="stage"><canvas id="c" width="640" height="360"></canvas><div id="cross">+</div></div><div id="msg"></div>
<div class="row"><input id="guess" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" placeholder="Sapka száma" aria-label="Sapka száma"><button onclick="submitGuess()">Felkiáltás (Enter)</button><button onclick="resetGame()">↻ Újra</button></div>
<div class="row"><button onclick="movePlayer(1,0)">▲ Előre</button><button onclick="movePlayer(-1,0)">▼ Hátra</button><button onclick="movePlayer(0,-1)">◀ Oldalra</button><button onclick="movePlayer(0,1)">Oldalra ▶</button><button onclick="turnPlayer(-1)">↶ Fordulás</button><button onclick="turnPlayer(1)">Fordulás ↷</button></div>
<div style="font-size:13px;color:#94a3b8;max-width:640px;text-align:center">WASD vagy nyilak: futás. Egérrel vagy ujjal fordulsz. A látott sapka számát gépeld be, Enterrel kiáltsd fel. Nincs lövés és nincs lőszer.</div>`,
  `var C=document.getElementById('c'),gl=null,program=null,cubeMesh=null,quadMesh=null,dummyTexture=null;
var aPosition=0,aUv=0,uViewProj=null,uModel=null,uColor=null,uTexture=null,uTextured=null,glWarning='';
var MAP=[
'################',
'#..............#',
'#..2.2.....3...#',
'#..#......###..#',
'#..#...........#',
'#....##...#....#',
'#..3.#.E..#..2.#',
'#..#.#....#....#',
'#..#..E...#.2..#',
'#..2......#....#',
'#....##.##..E..#',
'#..1........1..#',
'#...E..E...#...#',
'#..###..2..#...#',
'#..............#',
'################'];
var W=16,MH=16,px=1.5,pz=1.5,dir=0,keys={},over=false,won=false,timeLeft=90,identified=0,playerNumber=5,aiTimer=0,lastFrame=0,opponents=[];
var CUBE_VERTS=[
[-.5,-.5,-.5,0,0],[.5,-.5,-.5,1,0],[.5,.5,-.5,1,1],[-.5,.5,-.5,0,1],
[-.5,-.5,.5,0,0],[.5,-.5,.5,1,0],[.5,.5,.5,1,1],[-.5,.5,.5,0,1]];
var CUBE_INDICES=[0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,3,7,6,3,6,2,0,4,7,0,7,3,1,2,6,1,6,5];
var QUAD_VERTS=[[-.5,-.5,0,0,0],[.5,-.5,0,1,0],[.5,.5,0,1,1],[-.5,.5,0,0,1]];
var QUAD_INDICES=[0,1,2,0,2,3];
function msg(t){document.getElementById('msg').textContent=t}
function hud(){document.getElementById('hud').textContent='Felismerve: '+identified+'/'+opponents.length+' · Idő: '+Math.max(0,Math.ceil(timeLeft))+' mp · Saját szám: '+playerNumber+(!over&&aiTimer>0?' · Veszély: '+Math.max(0,Math.ceil(8-aiTimer))+' mp':'')}
function solidAt(x,z){var i=Math.floor(x),j=Math.floor(z);if(i<0||j<0||i>=W||j>=MH)return true;var ch=MAP[j][i];return ch==='#'||ch==='2'||ch==='3'}
function tryMove(nx,nz){if(!solidAt(nx,pz))px=nx;if(!solidAt(px,nz))pz=nz}
function movePlayer(f,s,dt){if(over)return;var len=Math.hypot(f,s);if(!len)return;f/=len;s/=len;var speed=dt===undefined ? .24 : 3.2*dt,dx=(Math.sin(dir)*f+Math.cos(dir)*s)*speed,dz=(Math.cos(dir)*f-Math.sin(dir)*s)*speed;tryMove(px+dx,pz+dz)}
function turnPlayer(d,dt){if(!over)dir+=d*(dt===undefined ? .16 : 2.4*dt)}
function angleDiff(a){while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a}
function lineClear(x1,z1,x2,z2){var dx=x2-x1,dz=z2-z1,d=Math.hypot(dx,dz),steps=Math.ceil(d*8);for(var i=1;i<steps;i++){var t=i/steps;if(solidAt(x1+dx*t,z1+dz*t))return false}return true}
function canSee(o){var dx=o.x-px,dz=o.z-pz,d=Math.hypot(dx,dz);if(d>7)return false;if(d>.8&&Math.abs(angleDiff(Math.atan2(dx,dz)-dir))>.55)return false;return lineClear(px,pz,o.x,o.z)}
function opponentCanSeePlayer(o){return Math.hypot(px-o.x,pz-o.z)<3.5&&lineClear(o.x,o.z,px,pz)}
function updateAI(dt){var seen=false;opponents.forEach(function(o){if(o.alive&&opponentCanSeePlayer(o))seen=true});if(seen){aiTimer+=dt;if(aiTimer>=8&&!over){over=true;msg('Vereség! Az ellenfél hamarabb begépelte a te sapkád számát.')}}else aiTimer=Math.max(0,aiTimer-dt*1.5)}
function submitGuess(){if(over)return;var input=document.getElementById('guess'),n=parseInt(input.value,10);if(!n||n<1||n>9){msg('Írj be egy 1 és 9 közötti számot!');return}var target=null,known=null;opponents.forEach(function(o){if(!o.alive)return;if(o.n===n)known=o;if(o.n===n&&canSee(o)&&!target)target=o});if(!target){timeLeft=Math.max(0,timeLeft-5);msg(known?'A '+n+' számú sapkát nem látod tisztán. −5 mp.':'Rossz szám. −5 mp.');if(timeLeft<=0){over=true;msg('Vereség! Elfogyott az idő.')}}else{target.alive=false;identified++;input.value='';msg('Felkiáltottad a '+n+' számot! A sapka tulajdonosa kiesett.');if(identified>=opponents.length){over=true;won=true;msg('Győzelem! Minden sapka számát felismerted.')}}hud()}
function resetGame(){if(gl)opponents.forEach(function(o){if(o.texture)gl.deleteTexture(o.texture)});px=1.5;pz=1.5;dir=0;keys={};over=false;won=false;timeLeft=90;identified=0;playerNumber=5;aiTimer=0;lastFrame=0;var spots=[];for(var j=0;j<MH;j++)for(var i=0;i<W;i++)if(MAP[j][i]==='E')spots.push({x:i+.5,z:j+.5});var nums=[3,7,2,9],cols=[[.95,.35,.25],[.35,.65,.95],[.75,.45,.95],[.95,.75,.25]];opponents=spots.slice(0,4).map(function(s,i){return{x:s.x,z:s.z,n:nums[i],alive:true,color:cols[i],texture:null}});initGL();if(gl&&program)opponents.forEach(function(o){o.texture=makeNumberTexture(o.n)});document.getElementById('guess').value='';msg(glWarning||'Cél: találd meg a négy elrejtőzött játékost, és gépeld be a sapkájuk számát. Vigyázz, mert ők is látnak!');hud()}
function tickGame(dt){if(over)return;timeLeft-=dt;if(timeLeft<=0){timeLeft=0;over=true;msg('Vereség! Elfogyott az idő.')}updateAI(dt)}
function loop(t){var now=t||Date.now(),dt=lastFrame?Math.min(.05,(now-lastFrame)/1000):0;lastFrame=now;if(!over){var f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0),s=(keys.d?1:0)-(keys.a?1:0);if(f||s)movePlayer(f,s,dt);if(keys.arrowleft)turnPlayer(-1,dt);if(keys.arrowright)turnPlayer(1,dt);tickGame(dt)}draw();hud();requestAnimationFrame(loop)}
addEventListener('keydown',function(e){var k=e.key.toLowerCase(),tag=(e.target&&e.target.tagName||'').toLowerCase();if(k==='enter'){e.preventDefault();submitGuess();return}if(tag==='input'&&(/^[0-9]$/.test(e.key)||e.key==='Backspace'||e.key==='Delete'))return;if(/^[0-9]$/.test(e.key)&&tag!=='input'){e.preventDefault();var inp=document.getElementById('guess');inp.value=(inp.value+e.key).slice(-2);inp.focus();return}if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].indexOf(k)>=0){e.preventDefault();keys[k]=true}});
addEventListener('keyup',function(e){keys[e.key.toLowerCase()]=false});
var drag=false,lastX=0;
C.addEventListener('mousedown',function(e){drag=true;lastX=e.clientX});
addEventListener('mouseup',function(){drag=false});
addEventListener('mousemove',function(e){if(drag){dir+=(e.clientX-lastX)*.006;lastX=e.clientX}});
C.addEventListener('touchstart',function(e){if(e.touches.length){drag=true;lastX=e.touches[0].clientX}e.preventDefault()},{passive:false});
C.addEventListener('touchmove',function(e){if(drag&&e.touches.length){var x=e.touches[0].clientX;dir+=(x-lastX)*.006;lastX=x;e.preventDefault()}},{passive:false});
C.addEventListener('touchend',function(){drag=false});
function mat4Identity(){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])}
function mat4Multiply(a,b){var out=new Float32Array(16);for(var c=0;c<4;c++)for(var r=0;r<4;r++)out[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return out}
function mat4Perspective(fov,aspect,near,far){var f=1/Math.tan(fov/2),nf=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0])}
function mat4LookAt(eye,center,up){var zx=eye[0]-center[0],zy=eye[1]-center[1],zz=eye[2]-center[2],zl=Math.hypot(zx,zy,zz);zx/=zl;zy/=zl;zz/=zl;var xx=up[1]*zz-up[2]*zy,xy=up[2]*zx-up[0]*zz,xz=up[0]*zy-up[1]*zx,xl=Math.hypot(xx,xy,xz);xx/=xl;xy/=xl;xz/=xl;var yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;return new Float32Array([xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*eye[0]+xy*eye[1]+xz*eye[2]),-(yx*eye[0]+yy*eye[1]+yz*eye[2]),-(zx*eye[0]+zy*eye[1]+zz*eye[2]),1])}
function mat4Translation(x,y,z){var m=mat4Identity();m[12]=x;m[13]=y;m[14]=z;return m}
function mat4Scale(x,y,z){var m=mat4Identity();m[0]=x;m[5]=y;m[10]=z;return m}
function mat4RotateY(a){var c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])}
function makeMesh(vertices,indices){var data=new Float32Array(vertices.length*5),p=0;vertices.forEach(function(v){data[p++]=v[0];data[p++]=v[1];data[p++]=v[2];data[p++]=v[3];data[p++]=v[4]});var vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);var ibo=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);return{vbo:vbo,ibo:ibo,count:indices.length}}
function makeDummyTexture(){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));return t}
function makeNumberTexture(n){var nc=document.createElement('canvas');nc.width=128;nc.height=128;var nx=nc.getContext('2d');nx.fillStyle='#172554';nx.fillRect(0,0,128,128);nx.strokeStyle='#fbbf24';nx.lineWidth=8;nx.strokeRect(4,4,120,120);nx.fillStyle='#ffffff';nx.font='bold 82px sans-serif';nx.textAlign='center';nx.textBaseline='middle';nx.fillText(String(n),64,68);var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,nc);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
function initGL(){if(gl)return;gl=C.getContext('webgl',{antialias:true,preserveDrawingBuffer:true})||C.getContext('experimental-webgl');if(!gl){glWarning='A WebGL nem érhető el ebben a böngészőben; a játék logikája fut, de a 3D kép nem rajzolódik.';return}var vs='attribute vec3 aPosition;attribute vec2 aUv;uniform mat4 uViewProj;uniform mat4 uModel;varying vec2 vUv;void main(){gl_Position=uViewProj*uModel*vec4(aPosition,1.0);vUv=aUv;}';var fs='precision mediump float;varying vec2 vUv;uniform vec3 uColor;uniform sampler2D uTexture;uniform float uTextured;void main(){if(uTextured>0.5){gl_FragColor=texture2D(uTexture,vUv);}else{gl_FragColor=vec4(uColor,1.0);}}';function sh(type,source){var s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){glWarning='WebGL shader-hiba: '+gl.getShaderInfoLog(s);return null}return s}var v=sh(gl.VERTEX_SHADER,vs),f=sh(gl.FRAGMENT_SHADER,fs);if(!v||!f)return;program=gl.createProgram();gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS)){glWarning='WebGL program-hiba: '+gl.getProgramInfoLog(program);program=null;return}aPosition=gl.getAttribLocation(program,'aPosition');aUv=gl.getAttribLocation(program,'aUv');uViewProj=gl.getUniformLocation(program,'uViewProj');uModel=gl.getUniformLocation(program,'uModel');uColor=gl.getUniformLocation(program,'uColor');uTexture=gl.getUniformLocation(program,'uTexture');uTextured=gl.getUniformLocation(program,'uTextured');cubeMesh=makeMesh(CUBE_VERTS,CUBE_INDICES);quadMesh=makeMesh(QUAD_VERTS,QUAD_INDICES);dummyTexture=makeDummyTexture();gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(.03,.05,.10,1)}
function drawMesh(mesh,model,color,texture){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.vbo);gl.enableVertexAttribArray(aPosition);gl.vertexAttribPointer(aPosition,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(aUv);gl.vertexAttribPointer(aUv,2,gl.FLOAT,false,20,12);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.ibo);gl.uniformMatrix4fv(uModel,false,model);gl.uniform3fv(uColor,color);gl.uniform1i(uTexture,0);gl.uniform1f(uTextured,texture?1:0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture||dummyTexture);gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0)}
function drawCube(x,y,z,w,h,d,color,angle){var model=mat4Multiply(mat4Translation(x,y,z),mat4Multiply(mat4RotateY(angle||0),mat4Scale(w,h,d)));drawMesh(cubeMesh,model,color,null)}
function drawLabel(o){var a=Math.atan2(px-o.x,pz-o.z),x=o.x+Math.sin(a)*.34,z=o.z+Math.cos(a)*.34,model=mat4Multiply(mat4Translation(x,1.82,z),mat4Multiply(mat4RotateY(a),mat4Scale(.34,.34,1)));drawMesh(quadMesh,model,[1,1,1],o.texture)}
function draw(){if(!gl||!program)return;var proj=mat4Perspective(Math.PI/3,C.width/C.height,.1,100),view=mat4LookAt([px,1.65,pz],[px+Math.sin(dir),1.65,pz+Math.cos(dir)],[0,1,0]);gl.viewport(0,0,C.width,C.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.uniformMatrix4fv(uViewProj,false,mat4Multiply(proj,view));drawCube(W/2,-.1,MH/2,W,.2,MH,[.12,.18,.16],0);drawCube(W/2,3.1,MH/2,W,.2,MH,[.08,.10,.18],0);for(var j=0;j<MH;j++)for(var i=0;i<W;i++){var ch=MAP[j][i];if(ch==='#'||ch==='2'||ch==='3'){var col=ch==='2'?[.35,.45,.55]:ch==='3'?[.25,.50,.35]:[.42,.30,.22];drawCube(i+.5,1.5,j+.5,1,3,1,col,0)}}opponents.forEach(function(o){if(!o.alive)return;drawCube(o.x,.65,o.z,.55,1.1,.45,o.color,0);drawCube(o.x,1.45,o.z,.42,.42,.42,[.95,.75,.58],0);drawCube(o.x,1.82,o.z,.58,.22,.58,o.color,0);drawLabel(o)})}
resetGame();requestAnimationFrame(loop);`,
  '#stage{position:relative;width:640px;max-width:96vw}#c{display:block;width:100%;height:auto}#cross{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:28px;color:#f8fafc;pointer-events:none;text-shadow:0 1px 3px #000}#guess{width:130px;padding:10px;font-size:18px;background:#0f172a;color:#fff;border:1px solid #64748b;border-radius:9px;text-align:center}',
);
