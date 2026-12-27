(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);
  const ui = { intro:$('intro'), over:$('gameover'), pause:$('pauseScreen'), hud:$('hud'), distance:$('distance'), coins:$('coins'), resultDistance:$('resultDistance'), resultCoins:$('resultCoins'), best:$('bestScore'), shell:document.querySelector('.game-shell'), tip:$('runTip') };
  const state = { mode:'ready', w:0, h:0, dpr:1, time:0, distance:0, coins:0, best:Number(localStorage.getItem('princeRunBest')||0), speed:17, lane:0, jump:0, slide:0, objects:[], nextSpawn:32, lastTime:0, shake:0, sound:true, audio:null, particles:[], scenery:[], capture:0, world:'Jungle Path' };
  const rand=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function resize(){const r=canvas.getBoundingClientRect();state.dpr=Math.min(devicePixelRatio||1,2);state.w=r.width;state.h=r.height;canvas.width=Math.round(r.width*state.dpr);canvas.height=Math.round(r.height*state.dpr);ctx.setTransform(state.dpr,0,0,state.dpr,0,0);makeScenery();}
  function makeScenery(){state.scenery=[];for(let i=0;i<30;i++){state.scenery.push({side:i%2?1:-1,z:rand(0,75),x:rand(.72,1.52),size:rand(.45,1.2),kind:Math.random()>.5?'palm':'pine',tone:Math.random()});}}
  window.addEventListener('resize',resize); resize();
  function horizon(){return state.h*0.325;}
  function project(z,lane=0,offset=0){const t=clamp(1-z/72,0,1), p=Math.pow(t,1.55), half=state.w*(.035+.405*p), y=horizon()+p*(state.h*.54);return{x:state.w/2+(lane+offset)*half*.59,y,half,p,scale:.17+p*1.12};}
  function poly(points,fill,stroke,line=1){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}}
  function line(x1,y1,x2,y2,color,width=1){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
  function drawSky(){const w=state.w,h=state.h,hy=horizon();const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#163d43');g.addColorStop(.42,'#7d7655');g.addColorStop(.72,'#cb8952');g.addColorStop(1,'#31483a');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    const sx=w*.72,sy=hy*.62,glow=ctx.createRadialGradient(sx,sy,2,sx,sy,h*.24);glow.addColorStop(0,'rgba(255,226,157,.72)');glow.addColorStop(.17,'rgba(250,183,106,.24)');glow.addColorStop(1,'rgba(247,168,102,0)');ctx.fillStyle=glow;ctx.fillRect(sx-h*.25,sy-h*.25,h*.5,h*.5);ctx.beginPath();ctx.arc(sx,sy,h*.031,0,Math.PI*2);ctx.fillStyle='#ffe9b0';ctx.fill();
    // Distant jungle ridges and a weathered jungle shrine
    poly([{x:0,y:hy+5},{x:w*.08,y:hy-48},{x:w*.18,y:hy-20},{x:w*.29,y:hy-83},{x:w*.4,y:hy-22},{x:w*.52,y:hy-55},{x:w*.63,y:hy-13},{x:w*.77,y:hy-75},{x:w*.9,y:hy-30},{x:w,y:hy-62},{x:w,y:hy+15}], '#4b6555');
    poly([{x:w*.41,y:hy+7},{x:w*.43,y:hy-40},{x:w*.46,y:hy-40},{x:w*.46,y:hy-65},{x:w*.54,y:hy-65},{x:w*.54,y:hy-39},{x:w*.57,y:hy-39},{x:w*.59,y:hy+7}], '#344f47');
    poly([{x:w*.395,y:hy-38},{x:w*.5,y:hy-53},{x:w*.605,y:hy-38}], '#2b4741');
    // Atmospheric haze
    const haze=ctx.createLinearGradient(0,hy-4,0,hy+state.h*.27);haze.addColorStop(0,'rgba(248,185,119,.05)');haze.addColorStop(1,'rgba(227,176,118,.27)');ctx.fillStyle=haze;ctx.fillRect(0,hy-4,w,state.h*.28);
  }
  function drawTrees(dt){const w=state.w,hy=horizon();for(const tr of state.scenery){tr.z-=dt*(state.mode==='running'?state.speed*.34:0);if(tr.z<1)tr.z+=74;const p=project(tr.z, tr.side*1.9, tr.side*(tr.x-1));const x=state.w/2+tr.side*(p.half*1.26+(tr.x-.72)*w*.22), y=hy+Math.pow(clamp(1-tr.z/72,0,1),1.55)*state.h*.7;const s=(.18+p.p*.95)*tr.size; if(s<.15)continue;
      ctx.save();ctx.translate(x,y);ctx.scale(s,s);const dark=tr.tone>.5?'#203c35':'#29483b';
      if(tr.kind==='palm'){line(0,0,rand(-4,4),-70,dark,8);for(let a=-2.7;a<.3;a+=.53){ctx.beginPath();ctx.moveTo(0,-62);ctx.quadraticCurveTo(Math.cos(a)*25,-88,Math.cos(a)*56,-68+Math.sin(a)*8);ctx.quadraticCurveTo(Math.cos(a)*26,-69,0,-62);ctx.fillStyle=dark;ctx.fill()}}
      else{ctx.fillStyle='#382f28';ctx.fillRect(-4,-53,8,55);for(let j=0;j<3;j++){poly([{x:0,y:-112+j*22},{x:-29+j*6,y:-58+j*17},{x:29-j*6,y:-58+j*17}],j%2? '#294539':'#203c35')}}
      ctx.restore();}
  }
  function drawTrack(){const w=state.w,h=state.h,hy=horizon(),roadTop=w*.035,roadBottom=w*.44;
    poly([{x:w/2-roadTop,y:hy},{x:w/2+roadTop,y:hy},{x:w/2+roadBottom,y:h+30},{x:w/2-roadBottom,y:h+30}], '#493e32');
    poly([{x:w/2-roadTop,y:hy},{x:w/2-roadTop+5,y:hy},{x:w/2-roadBottom+11,y:h+30},{x:w/2-roadBottom,y:h+30}], '#90744f');poly([{x:w/2+roadTop-5,y:hy},{x:w/2+roadTop,y:hy},{x:w/2+roadBottom,y:h+30},{x:w/2+roadBottom-11,y:h+30}], '#90744f');
    // worn stone slabs and converging lane seams
    for(let i=0;i<13;i++){const z=((i*6.4-state.distance*.92)%72+72)%72;const a=project(z,0),b=project(z,0);const half=a.half;const alpha=.04+a.p*.11;line(w/2-half*.98,a.y,w/2+half*.98,a.y,`rgba(231,194,139,${alpha})`,1+a.p*1.5);}
    for(let k=-1;k<=1;k+=2){const topX=w/2+k*roadTop*.34,bottomX=w/2+k*roadBottom*.34;ctx.setLineDash([10,12]);ctx.lineDashOffset=-(state.distance*8)%22;line(topX,hy,bottomX,h+20,'rgba(215,197,151,.35)',1);ctx.setLineDash([])}
    // trackside torch posts
    for(let i=0;i<7;i++){let z=((i*13-state.distance*.55)%72+72)%72;if(z<3)continue;let p=project(z,0);for(const side of [-1,1]){let x=w/2+side*p.half*1.2,y=p.y,s=.12+p.p*.5;ctx.fillStyle='#46382a';ctx.fillRect(x-3*s,y-37*s,6*s,37*s);ctx.fillStyle='#d88e43';ctx.beginPath();ctx.arc(x,y-39*s,4*s,0,Math.PI*2);ctx.fill();ctx.fillStyle=`rgba(255,175,83,${.08+p.p*.15})`;ctx.beginPath();ctx.arc(x,y-39*s,13*s,0,Math.PI*2);ctx.fill();}}
  }
  function drawGround(){const w=state.w,h=state.h;const g=ctx.createLinearGradient(0,horizon(),0,h);g.addColorStop(0,'#43563f');g.addColorStop(1,'#1d332c');ctx.fillStyle=g;ctx.fillRect(0,horizon(),w,h-horizon());}
  function drawCoin(o){const p=project(o.z,o.lane);const s=p.scale, r=10*s;const bob=Math.sin(state.time*6+o.phase)*2*s;ctx.save();ctx.translate(p.x,p.y-20*s+bob);ctx.scale(.76+Math.abs(Math.sin(state.time*4+o.phase))*.24,1);ctx.beginPath();ctx.ellipse(0,0,r,r*1.25,0,0,Math.PI*2);ctx.fillStyle='#e9aa39';ctx.fill();ctx.lineWidth=Math.max(1,2*s);ctx.strokeStyle='#ffdf7d';ctx.stroke();ctx.beginPath();ctx.ellipse(0,0,r*.55,r*.83,0,0,Math.PI*2);ctx.strokeStyle='rgba(255,242,178,.8)';ctx.lineWidth=Math.max(.7,s);ctx.stroke();ctx.restore();}
  function drawObstacle(o){const p=project(o.z,o.lane),s=p.scale, x=p.x, y=p.y;const laneW=p.half*.34;
    if(o.type==='gap'){const w=laneW*.91;poly([{x:x-w,y:y-2},{x:x+w,y:y-2},{x:x+w*.8,y:y+19*s},{x:x-w*.8,y:y+19*s}], '#121b19','#8e563a',1+s);poly([{x:x-w*.72,y:y+3},{x:x+w*.72,y:y+3},{x:x+w*.62,y:y+15*s},{x:x-w*.62,y:y+15*s}], '#080f10');return;}
    if(o.type==='log'){const w=laneW*.86,hh=14*s;ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(x,y-2*s,w,6*s,0,0,Math.PI*2);ctx.fill();const g=ctx.createLinearGradient(0,y-hh,0,y);g.addColorStop(0,'#a66a3d');g.addColorStop(1,'#5f3c2a');ctx.fillStyle=g;ctx.fillRect(x-w,y-hh,w*2,hh);ctx.fillStyle='#c08a53';ctx.beginPath();ctx.ellipse(x-w,y-hh/2,4*s,hh/2,0,0,Math.PI*2);ctx.fill();line(x-w*.65,y-hh*.4,x+w*.68,y-hh*.4,'rgba(73,42,25,.65)',2*s);return;}
    if(o.type==='arch'){const width=laneW*.9,height=54*s,thick=11*s;ctx.fillStyle='#625344';ctx.fillRect(x-width/2,y-height,thick,height);ctx.fillRect(x+width/2-thick,y-height,thick,height);ctx.fillStyle='#a38359';ctx.fillRect(x-width/2-thick*.4,y-height,width+thick*.8,thick*1.35);ctx.fillStyle='#d8b66f';ctx.fillRect(x-width/2-thick*.4,y-height,width+thick*.8,3*s);return;}
    // Ancient carved stone blocker
    const w=laneW*.52, hh=43*s, d=9*s;poly([{x:x-w,y:y-hh},{x:x+w,y:y-hh},{x:x+w+d,y:y-hh+d},{x:x+w+d,y:y+d},{x:x-w,y:y}], '#927956','#4d4333',1);poly([{x:x+w,y:y-hh},{x:x+w+d,y:y-hh+d},{x:x+w+d,y:y+d},{x:x+w,y:y}], '#554b3a');poly([{x:x-w,y:y-hh},{x:x+w,y:y-hh},{x:x+w+d,y:y-hh+d},{x:x-w+d,y:y-hh+d}], '#c0a16a');ctx.strokeStyle='rgba(51,48,37,.6)';ctx.lineWidth=1*s;ctx.strokeRect(x-w*.55,y-hh*.75,w*1.1,hh*.55);line(x,y-hh*.73,x,y-hh*.23,'rgba(51,48,37,.55)',1*s);
  }
  function drawRunner(){const base=state.h*.865;const jumpY=state.jump>0?Math.sin((1-state.jump/.78)*Math.PI)*state.h*.19:0;const slide=state.slide>0;const laneP=state.lane;const laneWorld=project(0,laneP);const x=laneWorld.x;const y=base-jumpY;const run=Math.sin(state.time*14);const bob=slide?0:Math.abs(run)*3;const scale=clamp(state.w/900,.72,1.12);ctx.save();ctx.translate(x,y+bob);ctx.scale(scale,scale);
    // shadow follows jumps
    ctx.fillStyle=`rgba(5,12,11,${.32-jumpY/state.h*.7})`;ctx.beginPath();ctx.ellipse(0,2+jumpY*.2,23-jumpY*.035,6-jumpY*.012,0,0,Math.PI*2);ctx.fill();
    if(slide){ctx.rotate(-.1);ctx.fillStyle='#aa653e';ctx.beginPath();ctx.ellipse(0,-20,15,22,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d4a66a';ctx.beginPath();ctx.arc(15,-24,10,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#282923';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(-2,-12);ctx.lineTo(-27,-4);ctx.moveTo(2,-12);ctx.lineTo(25,-3);ctx.stroke();ctx.restore();return;}
    const legA=run*12, legB=-run*12;ctx.lineCap='round';ctx.strokeStyle='#2a2924';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(-5,-23);ctx.lineTo(-8+legA,-8);ctx.lineTo(-11+legA,-1);ctx.moveTo(5,-23);ctx.lineTo(8+legB,-9);ctx.lineTo(10+legB,-1);ctx.stroke();ctx.strokeStyle='#bd8857';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-8+legA,-8);ctx.lineTo(-11+legA,-2);ctx.moveTo(8+legB,-9);ctx.lineTo(10+legB,-2);ctx.stroke();
    ctx.fillStyle='#a85736';ctx.beginPath();ctx.moveTo(-11,-59);ctx.lineTo(10,-59);ctx.lineTo(14,-26);ctx.lineTo(-12,-26);ctx.closePath();ctx.fill();ctx.fillStyle='#d4a56c';ctx.fillRect(-11,-57,22,4);ctx.fillStyle='#d7ad72';ctx.beginPath();ctx.arc(0,-69,10,0,Math.PI*2);ctx.fill();ctx.fillStyle='#342a23';ctx.beginPath();ctx.arc(0,-73,11,Math.PI,Math.PI*2);ctx.lineTo(10,-67);ctx.lineTo(-10,-67);ctx.fill();
    // arms with leather bracers
    ctx.strokeStyle='#d2a46e';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-9,-54);ctx.lineTo(-19-run*8,-42);ctx.lineTo(-16-run*8,-34);ctx.moveTo(9,-54);ctx.lineTo(18+run*8,-44);ctx.lineTo(16+run*8,-35);ctx.stroke();ctx.strokeStyle='#3b3029';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-16-run*8,-39);ctx.lineTo(-19-run*8,-35);ctx.moveTo(16+run*8,-41);ctx.lineTo(18+run*8,-37);ctx.stroke();ctx.restore();
  }
  function drawParticles(dt){for(const p of state.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;ctx.globalAlpha=clamp(p.life/.45,0,1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;state.particles=state.particles.filter(p=>p.life>0)}
  function burst(x,y,color='#ffe18c'){for(let i=0;i<12;i++)state.particles.push({x,y,vx:rand(-90,90),vy:rand(-120,30),life:rand(.25,.55),r:rand(1,3),color});}
  function draw(){const w=state.w,h=state.h;if(!w||!h)return;ctx.setTransform(state.dpr,0,0,state.dpr,0,0);if(state.shake>0){ctx.save();ctx.translate(rand(-state.shake,state.shake),rand(-state.shake,state.shake));state.shake*=.86;if(state.shake<.3)state.shake=0}
    drawSky();drawGround();drawTrees(state.frameDt||0);drawTrack();const visible=state.objects.slice().sort((a,b)=>b.z-a.z);for(const o of visible){if(o.z<0||o.z>72)continue;if(o.type==='coin')drawCoin(o);else drawObstacle(o)}drawRunner();drawParticles(state.frameDt||0);if(state.shake)ctx.restore();
  }
  function audioTone(freq=620,duration=.08){if(!state.sound)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!state.audio)state.audio=new AC();if(state.audio.state==='suspended')state.audio.resume();const osc=state.audio.createOscillator(),gain=state.audio.createGain();osc.type='sine';osc.frequency.setValueAtTime(freq,state.audio.currentTime);osc.frequency.exponentialRampToValueAtTime(freq*.68,state.audio.currentTime+duration);gain.gain.setValueAtTime(.055,state.audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,state.audio.currentTime+duration);osc.connect(gain);gain.connect(state.audio.destination);osc.start();osc.stop(state.audio.currentTime+duration)}catch(_){}}
  function addCoins(lane,z,count=5,step=3){for(let i=0;i<count;i++)state.objects.push({type:'coin',lane,z:z+i*step,phase:rand(0,6)})}
  function spawnRow(){const lane=Math.floor(rand(0,3))-1;const types=['block','log','arch','gap'];const type=types[Math.floor(rand(0,types.length))];state.objects.push({type,lane,z:72,hit:false});
    // Coin trail rewards a neighboring clear lane and hints at a safe route.
    const safe=[-1,0,1].filter(n=>n!==lane);const coinLane=safe[Math.floor(Math.random()*safe.length)];addCoins(coinLane,72+rand(8,16),4,3.1);
    if(Math.random()<.42){const other=safe.find(n=>n!==coinLane);if(other!==undefined)addCoins(other,80,3,3.4)}
    state.nextSpawn+=rand(19,25);
  }
  function startRun(){state.mode='running';state.distance=0;state.coins=0;state.speed=17;state.lane=0;state.jump=0;state.slide=0;state.objects=[];state.particles=[];state.nextSpawn=0;state.shake=0;state.capture=0;state.world='Jungle Path';state.lastTime=performance.now();ui.intro.classList.add('hidden');ui.over.classList.add('hidden');ui.pause.classList.add('hidden');ui.hud.classList.add('active');ui.shell.classList.add('running');ui.tip.classList.remove('hidden');setTimeout(()=>ui.tip.classList.add('hidden'),2600);audioTone(440,.12);}
  function endRun(){if(state.mode==='over'||state.mode==='captured')return;if(state.mode==='running'){state.mode='captured';state.capture=0;state.shake=18;audioTone(110,.35);setTimeout(()=>finishRun(),1450)}}
  function finishRun(){state.mode='over';state.best=Math.max(state.best,Math.floor(state.distance));localStorage.setItem('princeRunBest',state.best);ui.resultDistance.textContent=Math.floor(state.distance)+'m';ui.resultCoins.textContent=state.coins+' coins';ui.best.textContent=state.best+'m';ui.over.classList.remove('hidden');ui.hud.classList.remove('active');ui.shell.classList.remove('running');audioTone(130,.25);}
  function pause(){if(state.mode==='running'){state.mode='paused';ui.pause.classList.remove('hidden')}else if(state.mode==='paused'){state.mode='running';state.lastTime=performance.now();ui.pause.classList.add('hidden')}}
  function action(type){if(state.mode!=='running')return;if(type==='left')state.lane=Math.max(-1,state.lane-1);if(type==='right')state.lane=Math.min(1,state.lane+1);if(type==='jump'&&state.jump<=0&&state.slide<=0){state.jump=.78;audioTone(280,.06)}if(type==='slide'&&state.slide<=0&&state.jump<=0){state.slide=.68;audioTone(190,.06)}}
  function update(dt){state.time+=dt;state.frameDt=dt;if(state.mode==='captured'){state.capture=Math.min(1,state.capture+dt/.9);state.shake=Math.max(0,state.shake-dt*8);return;}if(state.mode!=='running')return;state.speed=Math.min(27,17+state.distance*.012);state.distance+=state.speed*dt*.57;
    while(state.distance>=state.nextSpawn)spawnRow();state.jump=Math.max(0,state.jump-dt);state.slide=Math.max(0,state.slide-dt);
    if(state.distance<650)state.world='Jungle Path';else if(state.distance<1450)state.world='Stone Ruins';else if(state.distance<2300)state.world='Demon Bridge';else state.world='Lost Temple';
    for(const o of state.objects){o.z-=state.speed*dt;if(o.type==='coin'&&o.z<3.2&&o.z>-.2&&o.lane===state.lane){o.taken=true;state.coins++;const p=project(o.z,o.lane);burst(p.x,p.y-20*p.scale);audioTone(740+Math.random()*120,.055)}else if(o.type!=='coin'&&!o.hit&&o.z<2&&o.z>-.8&&o.lane===state.lane){o.hit=true;const safe=(o.type==='log'||o.type==='gap')?state.jump>.12:(o.type==='arch'?state.slide>.1:false);if(!safe){endRun();break}else{burst(project(o.z,o.lane).x,state.h*.84,'#f6cb7b')}}}
    state.objects=state.objects.filter(o=>o.z>-5&&!o.taken);ui.distance.innerHTML=Math.floor(state.distance)+' <small>m</small>';ui.coins.textContent=state.coins;
  }
  $('startBtn').addEventListener('click',startRun);$('restartBtn').addEventListener('click',startRun);$('resumeBtn').addEventListener('click',pause);$('soundBtn').addEventListener('click',()=>{state.sound=!state.sound;$('soundBtn').classList.toggle('muted',!state.sound);if(state.sound)audioTone(560,.08)});
  window.addEventListener('keydown',e=>{const key=e.key.toLowerCase();if(['arrowleft','arrowright','arrowup','arrowdown',' '].includes(key))e.preventDefault();if(key==='escape'||key==='p'){pause();return}if(key==='arrowleft'||key==='a')action('left');if(key==='arrowright'||key==='d')action('right');if(key==='arrowup'||key==='w'||key===' ')action('jump');if(key==='arrowdown'||key==='s')action('slide');if((key==='enter'||key===' ')&&state.mode==='ready')startRun();if(key==='enter'&&state.mode==='over')startRun()});
  document.querySelectorAll('.touch-controls button').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();action(b.dataset.action)}));let touchStart=null;
  ui.shell.addEventListener('pointerdown',e=>{touchStart={x:e.clientX,y:e.clientY};});ui.shell.addEventListener('pointerup',e=>{if(!touchStart)return;const dx=e.clientX-touchStart.x,dy=e.clientY-touchStart.y;if(Math.max(Math.abs(dx),Math.abs(dy))>25){if(Math.abs(dx)>Math.abs(dy))action(dx<0?'left':'right');else action(dy<0?'jump':'slide')}touchStart=null});
  let previous=performance.now();function frame(now){const dt=Math.min((now-previous)/1000,.04);previous=now;update(dt);draw();if(window.princeThree)window.princeThree.update(state,dt);requestAnimationFrame(frame)}
  ui.best.textContent=state.best+'m';requestAnimationFrame(frame);
})();
