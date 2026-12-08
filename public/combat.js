window.RUNNER_ASSETS={"enemy":"/art/packed-v1/enemy.webp","jump":"/art/packed-v1/jump.webp","attack":"/art/packed-v1/attack.webp","platform":"/art/packed-v1/platform.webp","run":"/art/packed-v1/run.webp","coin":"/art/packed-v1/coin.webp"};
// Female-first combat prototype. Sprite sheets are extracted from the supplied videos.
const atlas={run:{count:16,size:180,cols:4,duration:1.33},jump:{count:15,size:180,cols:4,duration:1.25},attack:{count:13,size:180,cols:4,duration:1.04},enemy:{count:20,size:180,cols:4,duration:2},coin:{count:16,size:80,cols:4,duration:2}};
const images={};let ready=false,loadError=false;
const canvas=$('canvas'),ctx=canvas.getContext('2d'), W=450,H=800, LEVEL=1800, FLOOR=587;
let state,raf=0,last=0,running=false,paused=false,audio,keys=new Set();
const touches=new Map(), keyboard=new Set(), heldKeyboardCodes=new Map();
function refreshInput(){keys.clear();for(const k of keyboard)keys.add(k);for(const k of touches.values())if(k==='left'||k==='right')keys.add(k);for(const id of ['left','right','jump','attack','special'])$(id).classList.toggle('held',Array.from(touches.values()).includes(id)||keyboard.has(id));}
function clearInputs(){touches.clear();keyboard.clear();heldKeyboardCodes.clear();refreshInput()}

const assets=window.RUNNER_ASSETS;
// Load gameplay assets only when the player requests a mission; reuse decoded images.
let assetPromise=null,loadTicket=0,loadedCount=0;
const loadTargets={...assets,city:'/art/packed-v1/combat-city.webp'};
function loadGameAssets(onProgress=()=>{}){
 if(ready)return Promise.resolve();
 if(assetPromise)return assetPromise;
 loadError=false;loadedCount=Object.keys(images).length;
 const missing=Object.entries(loadTargets).filter(([name])=>!images[name]);
 assetPromise=Promise.allSettled(missing.map(([name,url])=>new Promise((resolve,reject)=>{
  const im=new Image();im.decoding='async';
  const timer=setTimeout(()=>{im.onload=im.onerror=null;reject(new Error('Asset timed out: '+name))},30000);
  im.onerror=()=>{clearTimeout(timer);reject(new Error('Asset unavailable: '+name))};
  im.onload=async()=>{try{if(im.decode)await im.decode()}catch{}clearTimeout(timer);images[name]=im;loadedCount++;onProgress(loadedCount,Object.keys(loadTargets).length);resolve()};
  im.src=url;
 }))).then(results=>{if(results.some(r=>r.status==='rejected')){loadError=true;throw new Error('Animation loading failed')}ready=true}).finally(()=>{assetPromise=null});
 return assetPromise;
}
function enterWhenReady(n){
 const ticket=++loadTicket;const progress=p('Loading animations…');progress.setAttribute('aria-live','polite');
 const bar=document.createElement('progress');bar.max=Object.keys(loadTargets).length;bar.value=loadedCount;bar.style.width='100%';
 modal('Preparing mission',[progress,bar],()=>{loadTicket++});
 loadGameAssets((count,total)=>{if(ticket===loadTicket){bar.value=count;progress.textContent='Loading animations '+Math.round(count/total*100)+'%'}}).then(()=>{if(ticket===loadTicket)start(n)}).catch(()=>{if(ticket===loadTicket){modal('Could not load mission',[p('Check your connection and try again.'),btn('Retry',()=>start(n),'primary')],()=>{loadTicket++})}});
}

const platforms=[{x:0,y:FLOOR,w:LEVEL,h:44},{x:110,y:497,w:176,h:29},{x:305,y:407,w:160,h:30},{x:515,y:497,w:192,h:29},{x:744,y:407,w:170,h:30},{x:970,y:497,w:184,h:29},{x:1200,y:407,w:175,h:30},{x:1470,y:497,w:210,h:29}];
function sound(f){if(!data.sound)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});let o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.045,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.12);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.13)}catch{}}
function sprite(name,time,x,y,w,h,flip=false,still=false){let a=atlas[name],im=images[name];if(!a||!im)return;let f=still?0:Math.min(a.count-1,Math.floor((Math.max(0,time)%a.duration)/a.duration*a.count));ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);ctx.drawImage(im,(f%a.cols)*a.size,Math.floor(f/a.cols)*a.size,a.size,a.size,-w/2,-h,w,h);ctx.restore()}
function newState(){let coins=[];for(let p of platforms.slice(1)){for(let i=0;i<3;i++)coins.push({x:p.x+35+i*46,y:p.y-36,got:false})}for(let x of [90,340,540,790,1010,1240,1480,1740])coins.push({x,y:FLOOR-35,got:false});return {x:60,y:FLOOR,vy:0,facing:1,grounded:true,hp:100,energy:100,attack:0,special:0,hit:false,inv:0,t:0,moveTime:0,camera:0,coins:0,kills:0,items:coins,enemies:[420,740,1110,1570].map((x,i)=>({x,origin:x,y:FLOOR,hp:3,facing:-1,t:i*.3,cd:0,flash:0})),xp:0,fx:[]}}
function start(n=1){if(n!==1){modal('Coming next',[p('Only the female hero’s first mission is available in this build.')]);return}if(data.hero!=='girl'){modal('Female hero gameplay',[p('The male hero’s animation clips have not been supplied yet. Play as the female hero for now.'),btn('Play as female hero',()=>{data.hero='girl';save();hud();start(1)},'primary')]);return}if(!ready){enterWhenReady(n);return}cancelAnimationFrame(raf);$('overlay').hidden=true;$('menu').hidden=true;$('heroSelect').hidden=true;$('results').hidden=true;$('game').hidden=false;dialogClose=null;state=newState();clearInputs();running=true;paused=false;last=0;updateHud();draw(state);raf=requestAnimationFrame(frame);preloadVictory()}
function home(){running=false;paused=false;clearInputs();cancelAnimationFrame(raf);$('game').hidden=true;$('results').hidden=true;$('menu').hidden=false;$('overlay').hidden=true;dialogClose=null;hud()}
function pause(){if(!running||paused)return;paused=true;clearInputs();cancelAnimationFrame(raf);modal('Paused',[btn('Resume',closeModal,'primary'),btn('Main menu',home)],()=>{if(running){paused=false;last=0;raf=requestAnimationFrame(frame)}})}
function jump(){if(!running||paused||!state.grounded)return;state.grounded=false;state.vy=-525;sound(350)}
function attack(special=false){if(!running||paused||state.attack>0)return;if(special&&state.energy<35)return;state.attack=1.04;state.hit=false;state.special=special?1:0;if(special)state.energy-=35;sound(special?210:290)}
function updateHud(){let s=state;$('hpFill').style.width=s.hp+'%';$('energyFill').style.width=s.energy+'%';$('hpFill').parentElement.setAttribute('aria-valuenow',Math.round(s.hp));$('energyFill').parentElement.setAttribute('aria-valuenow',Math.round(s.energy));$('missionCoins').textContent=s.coins;$('missionKills').textContent=s.kills+' / 4';$('missionLabel').textContent=s.kills===4?'Reach the exit →':'Defeat the cyclops';$('missionProgress').textContent=s.kills+' / 4';$('missionText').classList.toggle('completed',s.kills===4);$('combatCoins').textContent=s.coins;$('special').disabled=s.energy<35;$('special').style.setProperty('--charged',Math.min(1,s.energy/35));$('game').style.setProperty('--cam',(50+s.camera/(LEVEL-W)*35)+'%')}
function finish(win){running=false;clearInputs();cancelAnimationFrame(raf);$('game').hidden=true;if(!win){modal('Mission failed',[p('Coins collected: '+state.coins+' · Enemies defeated: '+state.kills),btn('Retry',()=>start(1),'primary'),btn('Main menu',home)],home);return}const s=state;const xp=100+s.kills*25+s.coins*5;data.xp=(Number(data.xp)||0)+xp;data.best=Math.max(data.best||0,s.coins);save();hud();$('rewardCoins').textContent='+'+s.coins;$('rewardXP').textContent='+'+xp;const rating=s.hp>=70?3:s.hp>=35?2:1;$('results').dataset.rating=String(rating);$('stars').setAttribute('aria-label',rating+' of 3 stars');$('victoryCoinTotal').textContent=data.coins;$('victoryHealth').style.width=s.hp+'%';$('victoryHealthMeter').setAttribute('aria-valuenow',Math.round(s.hp));$('results').hidden=false}
function frame(t){if(!running||paused)return;const dt=last?Math.min((t-last)/1000,.05):0;last=t;const s=state;s.t+=dt;s.fx=s.fx.filter(f=>{f.life-=dt;return f.life>0});s.inv=Math.max(0,s.inv-dt);s.energy=Math.min(100,s.energy+dt*8);let dir=(keys.has('right')?1:0)-(keys.has('left')?1:0);if(dir){s.facing=dir;s.moveTime+=dt}if(s.attack>0)s.attack=Math.max(0,s.attack-dt);s.x=Math.max(24,Math.min(LEVEL-24,s.x+dir*(s.attack?100:180)*dt));let prev=s.y;s.vy+=1250*dt;s.y+=s.vy*dt;s.grounded=false;for(let p of platforms){if(s.x+15>p.x&&s.x-15<p.x+p.w&&s.vy>=0&&prev<=p.y&&s.y>=p.y){s.y=p.y;s.vy=0;s.grounded=true;break}}
if(s.y>FLOOR){s.y=FLOOR;s.vy=0;s.grounded=true}
for(let o of s.items){if(!o.got&&Math.abs(o.x-s.x)<34&&o.y>s.y-83&&o.y<s.y+5){o.got=true;s.coins++;data.coins++;save();s.fx.push({x:o.x,y:o.y,life:.65,max:.65,kind:'coin'});sound(840)}}
for(let e of s.enemies){if(e.hp<=0)continue;e.flash=Math.max(0,e.flash-dt);e.cd=Math.max(0,e.cd-dt);let dx=s.x-e.x;let near=Math.abs(dx)<190&&Math.abs(s.y-e.y)<75;e.facing=near?Math.sign(dx)||-1:(e.x>e.origin+55?-1:e.x<e.origin-55?1:e.facing);if(!near||Math.abs(dx)>57)e.x+=e.facing*(near?70:38)*dt;e.t+=dt;if(Math.abs(dx)<65&&Math.abs(s.y-e.y)<55&&e.cd===0){e.cd=1.6;if(!s.inv){s.hp=Math.max(0,s.hp-14);s.inv=1.1;s.fx.push({x:s.x,y:s.y-100,life:.65,max:.65,kind:'hurt'});sound(125)}}}
if(s.attack>0&&s.attack<.82&&!s.hit){s.hit=true;for(let e of s.enemies){let d=(e.x-s.x)*s.facing;if(e.hp>0&&d>-20&&d<(s.special?150:100)&&Math.abs(s.y-e.y)<75){e.hp=Math.max(0,e.hp-(s.special?3:1));e.flash=.22;e.x+=s.facing*12;s.fx.push({x:e.x,y:e.y-57,life:.36,max:.36,kind:'hit',power:s.special});sound(480);if(!e.hp){s.kills++;s.energy=Math.min(100,s.energy+15)}}}}
const targetCam=Math.max(0,Math.min(LEVEL-W,s.x-W*.40));s.camera+=(targetCam-s.camera)*Math.min(1,dt*12);updateHud();draw(s);if(s.hp<=0){finish(false);return}if(s.x>LEVEL-80&&s.kills===4){finish(true);return}raf=requestAnimationFrame(frame)}
function draw(s){
  ctx.clearRect(0,0,W,H);ctx.save();ctx.translate(-s.camera,0);
  for(const p of platforms){
    if(p.x+p.w<s.camera||p.x>s.camera+W)continue;
    const floor=p.y===FLOOR,depth=floor?H-FLOOR:p.h+7;
    if(!floor){ctx.fillStyle='#211d2588';ctx.fillRect(p.x+4,p.y+p.h-2,p.w-2,8)}
    if(floor){
      const g=ctx.createLinearGradient(0,p.y,0,H);g.addColorStop(0,'#695345');g.addColorStop(.55,'#4c4140');g.addColorStop(1,'#302d32');ctx.fillStyle=g;ctx.fillRect(p.x,p.y,p.w,depth);
      ctx.strokeStyle='#322b2b66';ctx.lineWidth=1.5;
      for(let row=0;row<5;row++){let yy=p.y+p.h+row*29;ctx.beginPath();ctx.moveTo(s.camera,yy);ctx.lineTo(s.camera+W,yy);ctx.stroke();for(let xx=Math.floor(s.camera/54)*54+(row%2)*27;xx<s.camera+W+54;xx+=54){ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx,yy+29);ctx.stroke()}}
    }
    const tile=112,first=Math.max(p.x,p.x+Math.floor((s.camera-p.x)/tile)*tile);
    for(let x=first;x<Math.min(p.x+p.w,s.camera+W+tile);x+=tile){let width=Math.min(tile,p.x+p.w-x);ctx.drawImage(images.platform,0,0,images.platform.width*width/tile,images.platform.height,x,p.y,width,p.h)}
    if(!floor){let g=ctx.createLinearGradient(0,p.y+p.h,0,p.y+p.h+7);g.addColorStop(0,'#63462f');g.addColorStop(1,'#352a26');ctx.fillStyle=g;ctx.fillRect(p.x+2,p.y+p.h,p.w-4,6)}
  }
  for(const o of s.items)if(!o.got&&o.x>s.camera-40&&o.x<s.camera+W+40)sprite('coin',s.t+o.x*.01,o.x,o.y+16+Math.sin(s.t*3+o.x)*2,34,34);
  function shadow(x,y,w){ctx.save();ctx.fillStyle='#1b171b65';ctx.beginPath();ctx.ellipse(x,y+1,w,4.2,0,0,Math.PI*2);ctx.fill();ctx.restore()}
  for(const e of s.enemies){if(e.hp<=0||e.x<s.camera-130||e.x>s.camera+W+130)continue;shadow(e.x,e.y,24);ctx.globalAlpha=e.flash&&Math.floor(e.flash*24)%2?.48:1;sprite('enemy',e.t,e.x,e.y+2,132,132,e.facing>0);ctx.globalAlpha=1;ctx.fillStyle='#24212a';ctx.fillRect(e.x-24,e.y-128,48,6);ctx.fillStyle='#f1b78f';ctx.fillRect(e.x-23,e.y-127,46,4);ctx.fillStyle='#df3c31';ctx.fillRect(e.x-23,e.y-127,46*e.hp/3,4)}
  if(s.grounded)shadow(s.x,s.y,21);
  if(s.inv&&Math.floor(s.inv*16)%2)ctx.globalAlpha=.48;
  const anim=s.attack?'attack':!s.grounded?'jump':'run',time=s.attack?1.04-s.attack:!s.grounded?(s.vy+525)/1050*1.25:s.moveTime;
  sprite(anim,time,s.x,s.y+2,136,136,s.facing<0,!s.attack&&s.grounded&&!keys.has('left')&&!keys.has('right'));ctx.globalAlpha=1;
  if(s.attack>.54&&s.attack<.83){const t=(.83-s.attack)/.29;ctx.save();ctx.translate(s.x,s.y-48);ctx.scale(s.facing,1);ctx.globalAlpha=Math.sin(t*Math.PI)*.88;const radius=s.special?75:47;ctx.strokeStyle=s.special?'#ffe28d':'#fff4cd';ctx.lineWidth=s.special?6:4;ctx.beginPath();ctx.arc(22,0,radius,-1.1,1.1);ctx.stroke();ctx.strokeStyle=s.special?'#ffae39':'#b7e7ff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(22,0,radius+5,-1.1,1.1);ctx.stroke();ctx.restore()}
  for(const f of s.fx){const a=f.life/f.max,progress=1-a;ctx.save();ctx.globalAlpha=a;
    if(f.kind==='hit'){ctx.translate(f.x,f.y);ctx.strokeStyle=f.power?'#ffd363':'#fff2bf';ctx.lineWidth=2;for(let j=0;j<8;j++){const angle=j*Math.PI/4;ctx.beginPath();ctx.moveTo(Math.cos(angle)*4,Math.sin(angle)*4);ctx.lineTo(Math.cos(angle)*(12+progress*23),Math.sin(angle)*(12+progress*23));ctx.stroke()}ctx.fillStyle='#fff9e7';ctx.beginPath();ctx.arc(0,0,5*a,0,Math.PI*2);ctx.fill()}
    else{ctx.font='bold 16px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#26202b';const text=f.kind==='coin'?'+1':'−14';ctx.strokeText(text,f.x,f.y-progress*23);ctx.fillStyle=f.kind==='coin'?'#ffe292':'#ff827a';ctx.fillText(text,f.x,f.y-progress*23)}ctx.restore()}
  ctx.fillStyle=s.kills===4?'#7ed877':'#a88c68';ctx.fillRect(LEVEL-48,FLOOR-82,5,82);ctx.fillRect(LEVEL-44,FLOOR-82,35,25);ctx.restore()
}
// Independent finger ownership: movement and actions can run simultaneously.
function pressInput(id,kind){
 if(!running||paused||touches.has(id))return;
 if(kind==='special'&&state.energy<35)return;
 touches.set(id,kind);refreshInput();
 if(kind==='jump')jump();else if(kind==='attack')attack();else if(kind==='special')attack(true);
}
function releaseInput(id){if(touches.delete(id))refreshInput()}
function bindControl(id){
 const el=$(id);
 if(window.PointerEvent){
  el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();pressInput(e.pointerId,id);try{el.setPointerCapture(e.pointerId)}catch{}},{passive:false});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,e=>releaseInput(e.pointerId));
 }else{
  el.addEventListener('touchstart',e=>{e.preventDefault();for(const t of e.changedTouches)pressInput(t.identifier,id)},{passive:false});
  for(const event of ['touchend','touchcancel'])el.addEventListener(event,e=>{e.preventDefault();for(const t of e.changedTouches)releaseInput(t.identifier)},{passive:false});
  el.addEventListener('mousedown',e=>{if(e.button===0){e.preventDefault();pressInput('mouse',id)}});
 }
 el.addEventListener('click',e=>{if(e.detail!==0||e.pointerType)return;if(id==='jump')jump();if(id==='attack')attack();if(id==='special')attack(true)});
}
for(const id of ['left','right','jump','attack','special'])bindControl(id);
window.addEventListener('pointerup',e=>releaseInput(e.pointerId));window.addEventListener('pointercancel',e=>releaseInput(e.pointerId));window.addEventListener('mouseup',()=>releaseInput('mouse'));
const pad=document.querySelector('.dpad');
function slideDirection(id,x){const prev=touches.get(id);if(prev!=='left'&&prev!=='right'&&prev!=='neutral')return;const r=pad.getBoundingClientRect(),delta=(x-r.left)/r.width-.5;const next=delta<-.12?'left':delta>.12?'right':'neutral';if(prev!==next){touches.set(id,next);refreshInput()}}
if(window.PointerEvent){pad.addEventListener('pointermove',e=>slideDirection(e.pointerId,e.clientX))}else{pad.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches)slideDirection(t.identifier,t.clientX)},{passive:false})}
$('pause').onclick=pause;$('play').onclick=()=>start(1);document.querySelectorAll('[data-stage]').forEach(b=>{b.disabled=+b.dataset.stage!==1;b.onclick=()=>start(+b.dataset.stage)});$('retryVictory').onclick=()=>start(1);$('nextVictory').onclick=home;
const moveKeys={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('overlay').hidden){closeModal();return}if(!running||paused)return;if(['ArrowLeft','ArrowRight','ArrowUp',' ','a','d','w','x','z'].includes(e.key))e.preventDefault();if(moveKeys[e.key]){heldKeyboardCodes.set(e.code||e.key,moveKeys[e.key]);keyboard.add(moveKeys[e.key]);refreshInput()}if(!e.repeat){if(e.key==='ArrowUp'||e.key==='w'||e.key===' ')jump();if(e.key==='x')attack();if(e.key==='z')attack(true)}if(e.key==='Escape')pause()});
document.addEventListener('keyup',e=>{if(!moveKeys[e.key])return;heldKeyboardCodes.delete(e.code||e.key);keyboard.clear();for(const k of heldKeyboardCodes.values())keyboard.add(k);refreshInput()});
window.addEventListener('blur',clearInputs);document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInputs();pause()}});
// Compact, readable in-game HUD, without touching menu artwork.
(function(){
 const icon=(path)=>'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="'+path+'"/></svg>';
 const hudRight=document.createElement('div');hudRight.className='gameRight';
 const pill=document.createElement('div');pill.className='coinPill';pill.setAttribute('aria-label','Mission coins');
 const coin=document.createElement('img');coin.src='/art/coin.png';coin.alt='';
 const value=document.createElement('b');value.id='combatCoins';value.textContent='0';pill.append(coin,value);
 const pauseButton=$('pause');pauseButton.innerHTML=icon('M6 4h4v16H6zM14 4h4v16h-4z');hudRight.append(pill,pauseButton);document.querySelector('.combatHud').append(hudRight);
 const mission=$('missionText');mission.textContent='';const label=document.createElement('span');label.id='missionLabel';label.textContent='Defeat the cyclops';const progress=document.createElement('span');progress.className='mission-progress';progress.id='missionProgress';progress.textContent='0 / 4';mission.append(label,progress);
 for(const id of ['hpFill','energyFill']){const el=$(id).parentElement;el.setAttribute('role','progressbar');el.setAttribute('aria-valuemin','0');el.setAttribute('aria-valuemax','100');el.setAttribute('aria-valuenow','100')}
 $('left').innerHTML=icon('M16 3 4 12l12 9z');$('right').innerHTML=icon('m8 3 12 9-12 9z');
 $('jump').innerHTML=icon('M12 2 3 12h5v6c0 2-1 3-2 4 6-1 10-5 10-10h5z');
 $('attack').innerHTML=icon('m20 2 2 2-3 8-9 8-3-3 8-9zM4 14l6 6-2 2-2-2-3 3-2-2 3-3-2-2z');
 $('special').innerHTML=icon('m15 1-12 13h8l-3 9L22 9h-9z');
 const clear=()=>document.querySelectorAll('#game .held').forEach(b=>b.classList.remove('held'));
 window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});$('pause').addEventListener('click',clear);
})();

/* Victory screen: original supplied scene and star artwork; live rewards. */
(function(){
 const results=$('results'),reward=results.querySelector('.reward');
 reward.querySelector('h2').className='visually-hidden';
 const stars=$('stars');stars.textContent='';stars.setAttribute('role','img');
 for(let i=1;i<=3;i++){const shade=document.createElement('span');shade.className='starShade starShade'+i;shade.setAttribute('aria-hidden','true');stars.append(shade)}
 const totals=reward.querySelector('.rewardTotals'),coinTotal=$('rewardCoins'),xpTotal=$('rewardXP');
 totals.replaceChildren();
 const coin=document.createElement('img');coin.src='/art/coin.png';coin.alt='';
 const coinWrap=document.createElement('span');coinWrap.append(coin,coinTotal);
 const xp=document.createElement('span');xp.className='xpMedallion';xp.textContent='XP';const xpWrap=document.createElement('span');xpWrap.append(xp,xpTotal);totals.append(coinWrap,xpWrap);
 const retry=$('retryVictory'),next=$('nextVictory');
 retry.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M36 14a16 16 0 1 0 3 19M36 5v12H24" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 next.setAttribute('aria-label','Continue to main menu');next.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 7Q10 5 10 10v28q0 5 4 3l24-15q4-2 0-5Z" fill="currentColor" stroke="#54270f" stroke-width="2.5" stroke-linejoin="round"/></svg>';
 const top=document.createElement('div');top.className='victoryHud';top.innerHTML='<div class="victoryHero"><img src="/art/female.png" alt="Female guardian"><div id="victoryHealthMeter" class="victoryHealthMeter" role="progressbar" aria-label="Remaining health" aria-valuemin="0" aria-valuemax="100"><img src="/art/heart.png" alt=""><span class="victoryHealthTrack"><i id="victoryHealth"></i></span></div></div><div class="victoryHudRight"><div class="victoryCoinPill"><img src="/art/coin.png" alt=""><b id="victoryCoinTotal">0</b></div><button id="victorySettings" aria-label="Settings"></button></div>';
 results.append(top);
 $('victorySettings').onclick=()=>{const overlay=$('overlay');overlay.classList.add('overVictory');modal('Settings',[btn('Sound: '+(data.sound?'On':'Off'),()=>{data.sound=!data.sound;save();$('victorySettings').click()})],()=>overlay.classList.remove('overVictory'))};
})();

// Prepare the results artwork after gameplay is already interactive.
let victoryPreload;function preloadVictory(){if(victoryPreload)return;victoryPreload=new Image();victoryPreload.decoding='async';victoryPreload.fetchPriority='low';victoryPreload.onerror=()=>{victoryPreload=null};victoryPreload.src='/art/packed-v1/victory-art.webp'}
