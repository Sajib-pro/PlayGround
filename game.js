const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,dpr;
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0)}addEventListener('resize',resize);resize();
const scoreEl=document.getElementById('score'),coinEl=document.getElementById('coins'),overlay=document.getElementById('overlay'),titleEl=document.getElementById('title'),subEl=document.getElementById('subtitle'),startBtn=document.getElementById('start'),pauseBtn=document.getElementById('pause');
let state='menu',last=0,dist=0,coins=0,speed=20,targetLane=1,lane=1,jump=0,jumpV=0,slide=0,objects=[],particles=[],clouds=[],time=0;
for(let i=0;i<18;i++)clouds.push({x:Math.random()*1200,y:40+Math.random()*220,s:.6+Math.random()*1.2});
function reset(){dist=0;coins=0;speed=20;targetLane=lane=1;jump=0;jumpV=0;slide=0;objects=[];particles=[];for(let z=650;z<2600;z+=260) spawnRow(z)}
function laneX(l,z){const horizon=W*.5, bottom=W*.5+(l-1)*Math.min(W*.16,160);const t=Math.max(0,1-z/1500);return horizon+(bottom-horizon)*t}
function laneScale(z){return .18+(.82)*(1-Math.max(0,z)/1500)}
function spawnRow(z){let patterns=[['coin','coin','coin'],['block','coin','coin'],['coin','block','coin'],['bar','coin','coin'],['coin','bar','coin'],['block','coin','block'],['coin','coin','coin']];let p=patterns[Math.floor(Math.random()*patterns.length)];p.forEach((type,l)=>{if(type==='coin') objects.push({type,z:l===1?z:z+Math.random()*20,lane:l,collected:false,spin:Math.random()*6});else if(type==='block') objects.push({type,z,lane:l});else objects.push({type,z,lane:l})});}
function start(){reset();state='play';overlay.classList.add('hidden');last=performance.now();requestAnimationFrame(loop)}
startBtn.onclick=start;pauseBtn.onclick=()=>{if(state==='play'){state='pause';titleEl.innerHTML='Paused';subEl.textContent='Catch your breath';startBtn.textContent='Resume';overlay.classList.remove('hidden')}else if(state==='pause'){state='play';overlay.classList.add('hidden');last=performance.now();requestAnimationFrame(loop)}};
function key(e){if(e.key==='ArrowLeft'||e.key==='a') targetLane=Math.max(0,targetLane-1);if(e.key==='ArrowRight'||e.key==='d') targetLane=Math.min(2,targetLane+1);if(e.key==='ArrowUp'||e.key==='w'||e.key===' ') if(state==='play'&&jump===0&&slide===0)jumpV=620;if(e.key==='ArrowDown'||e.key==='s')if(state==='play'&&jump===0)slide=.55;if(e.key==='Enter'&&(state==='menu'||state==='dead'))start();if(e.key==='Escape'&&state==='play')pauseBtn.click()}addEventListener('keydown',key);
let sx=0,sy=0;canvas.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});canvas.addEventListener('touchend',e=>{let dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>Math.abs(dy)&&Math.abs(dx)>25)targetLane=Math.max(0,Math.min(2,targetLane+(dx>0?1:-1)));else if(dy< -25&&jump===0&&slide===0)jumpV=620;else if(dy>25&&jump===0)slide=.55},{passive:true});
document.getElementById('left').onclick=()=>targetLane=Math.max(0,targetLane-1);document.getElementById('right').onclick=()=>targetLane=Math.min(2,targetLane+1);
function roundedRect(x,y,w,h,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function draw(){ctx.clearRect(0,0,W,H);let sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#55bee1');sky.addColorStop(.55,'#c8e8d2');sky.addColorStop(1,'#66a956');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
// clouds
clouds.forEach(c=>{let x=((c.x-time*4*c.s)%1300)-100;ctx.fillStyle='rgba(255,255,210,.72)';ctx.beginPath();ctx.arc(x,c.y,24*c.s,0,7);ctx.arc(x+28*c.s,c.y-10*c.s,31*c.s,0,7);ctx.arc(x+62*c.s,c.y,26*c.s,0,7);ctx.fill()});
// distant hills and trees
ctx.fillStyle='#77ad69';ctx.beginPath();ctx.moveTo(0,H*.55);for(let x=-50;x<W+100;x+=120){ctx.quadraticCurveTo(x+60,H*.32-Math.sin(x)*20,x+120,H*.55)}ctx.lineTo(W,H*.6);ctx.lineTo(0,H*.6);ctx.fill();
for(let i=0;i<18;i++){let x=(i*137-time*8)% (W+260)-130,y=H*.47+(i%3)*18;ctx.fillStyle=i%2?'#367c55':'#428c5c';ctx.fillRect(x-4,y,8,70);ctx.beginPath();ctx.arc(x,y,28,0,7);ctx.fill()}
// road/perspective
let hy=H*.42,bx=W*.5, roadBottom=H*1.12,roadHalfBottom=Math.min(W*.62,H*.66),roadTop=W*.055;ctx.fillStyle='#beaa72';ctx.beginPath();ctx.moveTo(bx-roadTop,hy);ctx.lineTo(bx+roadTop,hy);ctx.lineTo(bx+roadHalfBottom,roadBottom);ctx.lineTo(bx-roadHalfBottom,roadBottom);ctx.closePath();ctx.fill();
// brick pattern
for(let z=-((dist*12)%80);z<1550;z+=80){let y=hy+(roadBottom-hy)*(1-z/1550);if(y<hy||y>roadBottom)continue;let s=.18+(.82)*(1-z/1550);ctx.strokeStyle='rgba(112,83,48,.22)';ctx.lineWidth=2*s+1;ctx.beginPath();ctx.moveTo(bx-roadTop-(roadHalfBottom-roadTop)*(1-s),y);ctx.lineTo(bx+roadTop+(roadHalfBottom-roadTop)*(1-s),y);ctx.stroke()}
for(let l=1;l<3;l++){ctx.strokeStyle='rgba(255,242,178,.25)';ctx.lineWidth=3;ctx.beginPath();let x1=laneX(l-1,1500),x2=laneX(l-1,0);ctx.moveTo(x1,roadBottom);ctx.lineTo(bx+(l-1.5)*roadTop*.15,hy);ctx.stroke()}
// side fantasy rails
ctx.strokeStyle='#416c3c';ctx.lineWidth=18;ctx.beginPath();ctx.moveTo(bx-roadTop,hy);ctx.lineTo(bx-roadHalfBottom,roadBottom);ctx.moveTo(bx+roadTop,hy);ctx.lineTo(bx+roadHalfBottom,roadBottom);ctx.stroke();
// sort objects far to near
let sorted=[...objects].sort((a,b)=>b.z-a.z);for(let o of sorted){let z=o.z;if(z<0||z>1500)continue;let y=hy+(roadBottom-hy)*(1-z/1500);let x=laneX(o.lane,z),s=laneScale(z);if(o.type==='coin'){o.spin+=.08;ctx.save();ctx.translate(x,y-60*s);ctx.scale(.55+Math.abs(Math.sin(o.spin))*45/100,1);ctx.fillStyle='#d88b18';ctx.beginPath();ctx.ellipse(0,0,19*s,23*s,0,0,7);ctx.fill();ctx.fillStyle='#ffdf43';ctx.beginPath();ctx.ellipse(0,0,14*s,18*s,0,0,7);ctx.fill();ctx.restore()}else if(o.type==='block'){ctx.fillStyle='#5d8d45';ctx.fillRect(x-27*s,y-58*s,54*s,58*s);ctx.fillStyle='#7da85b';ctx.fillRect(x-23*s,y-54*s,46*s,14*s);ctx.strokeStyle='#3e6838';ctx.lineWidth=3*s;ctx.strokeRect(x-27*s,y-58*s,54*s,58*s)}else{ctx.save();ctx.translate(x,y);ctx.fillStyle='#9d5a35';ctx.fillRect(-45*s,-95*s,90*s,12*s);ctx.fillStyle='#d2a16a';for(let k=-1;k<=1;k++){ctx.fillRect((k*28)*s,-88*s,8*s,88*s)}ctx.restore()}}
// player
lane+=(targetLane-lane)*.16;let px=laneX(lane,70),py=H*.78-jump;let ps=Math.min(1,W/700+.25);ctx.save();ctx.translate(px,py);if(slide>0){ctx.rotate(-.12);ctx.scale(1,.72)}ctx.scale(ps,ps);
// shadow
ctx.fillStyle='rgba(30,65,54,.25)';ctx.beginPath();ctx.ellipse(0,42,34,9,0,0,7);ctx.fill();
// legs
ctx.strokeStyle='#3d3155';ctx.lineWidth=13;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-9,12);ctx.lineTo(-14,43);ctx.moveTo(9,12);ctx.lineTo(15,43);ctx.stroke();ctx.fillStyle='#26384a';ctx.fillRect(-23,40,20,10);ctx.fillRect(7,40,21,10);
// body
ctx.fillStyle='#2455a1';ctx.beginPath();ctx.moveTo(-24,-10);ctx.lineTo(-18,-48);ctx.lineTo(18,-48);ctx.lineTo(25,-10);ctx.closePath();ctx.fill();ctx.fillStyle='#f1bd75';ctx.fillRect(-20,-8,40,28);
// arms
ctx.strokeStyle='#efb66e';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(-20,-38);ctx.lineTo(-32,2);ctx.moveTo(20,-38);ctx.lineTo(31,2);ctx.stroke();
// head/hair
ctx.fillStyle='#7a4a2e';ctx.beginPath();ctx.arc(0,-61,25,0,7);ctx.fill();ctx.fillStyle='#eebc7d';ctx.beginPath();ctx.arc(0,-57,19,0,7);ctx.fill();ctx.fillStyle='#57351f';ctx.beginPath();ctx.arc(-8,-73,17,Math.PI,0);ctx.lineTo(12,-67);ctx.fill();ctx.restore();
// particles
particles.forEach(p=>{ctx.fillStyle=p.c;ctx.globalAlpha=p.a;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();ctx.globalAlpha=1});
}
function update(dt){time+=dt*speed*.1;if(jump>0||jumpV>0){jump+=jumpV*dt;jumpV-=1400*dt;if(jump<0){jump=0;jumpV=0}}if(slide>0)slide-=dt;
dist+=speed*dt*.055;speed=Math.min(38,20+dist*.012);scoreEl.textContent=Math.floor(dist);coinEl.textContent=coins;
for(let o of objects){o.z-=speed*dt*10; if(!o.collected&&o.z<90&&o.z>20&&o.lane===Math.round(lane)){if(o.type==='coin'){o.collected=true;coins++;for(let i=0;i<8;i++)particles.push({x:laneX(lane,70)+ (Math.random()-0.5)*35,y:H*.78-jump-Math.random()*50,r:3+Math.random()*4,c:'#ffe36a',a:1})}else{let hit=false;if(o.type==='block')hit=jump<35;if(o.type==='bar')hit=slide<=0;if(hit){gameOver();return}}} if(o.z< -100) o.remove=true}
objects=objects.filter(o=>!o.remove&&!o.collected);if(!objects.length||objects[objects.length-1].z<900)spawnRow(objects.length?objects.reduce((m,o)=>Math.max(m,o.z),0)+260:900);
particles=particles.filter(p=>p.a>.02);particles.forEach(p=>{p.y-=1.5;p.a-=.025})}
function gameOver(){state='dead';titleEl.innerHTML='Run<br>Over';subEl.textContent=Math.floor(dist)+' meters · '+coins+' coins';startBtn.textContent='Try Again';overlay.classList.remove('hidden')}
function loop(now){if(state!=='play')return;let dt=Math.min(.033,(now-last)/1000||0);last=now;update(dt);draw();if(state==='play')requestAnimationFrame(loop)}
function menuLoop(){draw();if(state==='menu'||state==='pause'||state==='dead')requestAnimationFrame(menuLoop)}reset();draw();menuLoop();
