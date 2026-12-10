import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $ = id => document.getElementById(id);
const canvas = $('game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bd4d1);
scene.fog = new THREE.Fog(0x9bd4d1, 18, 48);
const camera = new THREE.PerspectiveCamera(48, innerWidth/innerHeight, .1, 100);
camera.position.set(0, 17, 19);
camera.lookAt(0,0,0);
const renderer = new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
scene.add(new THREE.HemisphereLight(0xdffaff,0x4a654f,2.0));
const sun = new THREE.DirectionalLight(0xfff2d5,2.4); sun.position.set(-7,14,8); sun.castShadow=true; scene.add(sun);

const mat=(color,roughness=.8)=>new THREE.MeshStandardMaterial({color,roughness});
const groundMat=mat(0x4d986f), sandMat=mat(0xd8c18b), trunkMat=mat(0x75513b), leafMat=mat(0x287c61);
const ground=new THREE.Mesh(new THREE.CircleGeometry(17,64),groundMat); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
const beach=new THREE.Mesh(new THREE.RingGeometry(15.8,17.3,64),sandMat); beach.rotation.x=-Math.PI/2; beach.position.y=.015; scene.add(beach);
for(let i=0;i<24;i++){const a=i/24*Math.PI*2,r=18+Math.random()*2;const t=new THREE.Mesh(new THREE.CylinderGeometry(.18,.28,1.8,7),trunkMat);t.position.set(Math.cos(a)*r,.8,Math.sin(a)*r);t.castShadow=true;scene.add(t);const crown=new THREE.Mesh(new THREE.SphereGeometry(1.1,8,7),leafMat);crown.position.set(t.position.x,2,t.position.z);crown.scale.set(1.1,.8,1.1);crown.castShadow=true;scene.add(crown);}
const water=new THREE.Mesh(new THREE.CircleGeometry(60,64),mat(0x4aa7b5));water.rotation.x=-Math.PI/2;water.position.y=-.35;scene.add(water);

const state={running:false,paused:false,score:0,best:Number(localStorage.getItem('islandBest')||0),level:1,hp:100,maxHp:100,coins:Number(localStorage.getItem('islandCoins')||0),upgrades:JSON.parse(localStorage.getItem('islandUpgrades')||'{"damage":0,"health":0,"speed":0,"rate":0}'),classType:'rogue',enemies:[],projectiles:[],kills:0,spawned:0,goal:0,lastShot:0,weapon:'orb',custom:{body:'male',shirt:'#27b6a5',hair:'#34251f',style:'short'}};
$('best').textContent=state.best;
let player, playerParts={}, move={x:0,z:0}, joyActive=false, joyId=null, lastTime=0, audioCtx=null, soundOn=true;

function makePlayer(){
  if(player)scene.remove(player);
  player=new THREE.Group();scene.add(player);
  const classColors={rogue:0x31d9d0,mage:0xff633d,knight:0x75caff,engineer:0xffbd4a,ranger:0x8be45b,assassin:0xb77aff};
  const accent=classColors[state.classType]||0x75f5df;
  const skin=mat(0xd9a77d), shirt=mat(state.custom.shirt), pants=mat(0x273d5a), hair=mat(state.custom.hair), dark=mat(0x182331), glow=new THREE.MeshStandardMaterial({color:accent,emissive:accent,emissiveIntensity:1.35});
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.75,4,8),shirt);body.position.y=1.05;body.castShadow=true;player.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.34,16,12),skin);head.position.y=1.85;head.castShadow=true;player.add(head);
  const hairCap=new THREE.Mesh(new THREE.SphereGeometry(.355,14,8,0,Math.PI*2,0,Math.PI*.55),hair);hairCap.position.y=1.98;player.add(hairCap);
  if(state.custom.style==='long'){const back=new THREE.Mesh(new THREE.BoxGeometry(.22,.65,.22),hair);back.position.set(0,1.62,-.25);player.add(back);}
  if(state.custom.style==='spiky'){for(let i=0;i<4;i++){const spike=new THREE.Mesh(new THREE.ConeGeometry(.12,.35,6),hair);spike.position.set((i-1.5)*.13,2.25,.02);player.add(spike);}}
  if(state.custom.style==='curly'){for(let i=0;i<6;i++){const curl=new THREE.Mesh(new THREE.SphereGeometry(.14,8,8),hair);curl.position.set(Math.cos(i)*.28,2.04,Math.sin(i)*.28);player.add(curl);}}
  playerParts.legs=[];playerParts.arms=[];
  for(const x of [-.16,.16]){const pivot=new THREE.Group();pivot.position.set(x,.72,0);const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.55,3,6),pants);leg.position.y=-.32;pivot.add(leg);player.add(pivot);playerParts.legs.push(pivot);}
  for(const x of [-.48,.48]){const pivot=new THREE.Group();pivot.position.set(x,1.38,0);const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.55,3,6),shirt);arm.position.y=-.25;arm.rotation.z=x<0?.25:-.25;pivot.add(arm);player.add(pivot);playerParts.arms.push(pivot);}
  const aura=new THREE.Mesh(new THREE.TorusGeometry(.62,.035,8,40),glow);aura.rotation.x=Math.PI/2;aura.position.y=.06;player.add(aura);playerParts.aura=aura;
  const orb=new THREE.Mesh(new THREE.IcosahedronGeometry(.2,1),glow);orb.position.set(.62,1.35,.05);player.add(orb);
  player.position.set(0,0,0);
}
makePlayer();

function sound(freq=440,duration=.08,type='sine'){
  if(!soundOn)return;
  try{audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.07,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+duration);}catch(e){}
}
function toast(msg){$('toast').textContent=msg;$('toast').style.opacity=1;setTimeout(()=>$('toast').style.opacity=0,1300);}
function updateHud(){$('coins').textContent=state.coins;$('level').textContent=state.level;$('score').textContent=state.score;$('best').textContent=state.best;$('remaining').textContent=Math.max(0,state.goal-state.kills);$('health-bar').style.width=state.hp+'%';}
function makeEnemy(){
  const types=[
    {type:'walker',color:0x8b6bd8,hp:1,speed:1.0,reward:5,scale:1},
    {type:'runner',color:0xff765c,hp:1,speed:1.85,reward:7,scale:.82},
    {type:'brute',color:0x8b9ab5,hp:4,speed:.62,reward:16,scale:1.45},
    {type:'spitter',color:0x72cf69,hp:2,speed:.82,reward:12,scale:1.05},
    {type:'wraith',color:0x56d9ff,hp:2,speed:1.28,reward:14,scale:.94}
  ];
  const pool=state.level<3?types.slice(0,2):types;
  const cfg=pool[Math.floor(Math.random()*pool.length)];
  const g=new THREE.Group(),skin=mat(cfg.color),dark=mat(0x30234d),eyes=mat(cfg.type==='wraith'?0x7cf4ff:0xffd66e);
  const torso=new THREE.Mesh(new THREE.SphereGeometry(.48,14,12),skin);torso.position.y=.9;torso.scale.set(1.05,1.15,.8);torso.castShadow=true;g.add(torso);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.3,14,12),dark);head.position.y=1.5;head.castShadow=true;g.add(head);
  for(const x of [-.12,.12]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.075,8,8),eyes);eye.position.set(x,1.55,.25);g.add(eye);}
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.5,.07,6,14),mat(cfg.color));ring.rotation.x=Math.PI/2;ring.position.y=.3;g.add(ring);
  if(cfg.type==='brute'){const hornMat=mat(0xe2d5bd);for(const x of [-.22,.22]){const h=new THREE.Mesh(new THREE.ConeGeometry(.12,.4,6),hornMat);h.position.set(x,1.83,0);h.rotation.z=x;g.add(h);}}
  if(cfg.type==='wraith'){const halo=new THREE.Mesh(new THREE.TorusGeometry(.42,.045,6,18),eyes);halo.position.y=1.95;g.add(halo);}
  const a=Math.random()*Math.PI*2,r=10+Math.random()*4;g.position.set(Math.cos(a)*r,0,Math.sin(a)*r);g.scale.setScalar(cfg.scale);
  g.userData={type:cfg.type,hp:cfg.hp+Math.floor(state.level/9),speed:cfg.speed+Math.min(state.level*.018,.7),hit:0,reward:cfg.reward};scene.add(g);state.enemies.push(g);
}
function spawnWave(){state.goal=5+state.level*2;state.kills=0;state.spawned=0;state.enemies.forEach(e=>scene.remove(e));state.enemies=[];state.projectiles.forEach(p=>scene.remove(p));state.projectiles=[];toast('เริ่มด่าน '+state.level);updateHud();}
function shoot(){
  if(!state.running||state.paused)return;
  const now=performance.now();const fireDelay=Math.max(150,360-state.upgrades.rate*28);if(now-state.lastShot<fireDelay)return;state.lastShot=now;
  const target=state.enemies.sort((a,b)=>a.position.distanceTo(player.position)-b.position.distanceTo(player.position))[0];
  if(!target){sound(260,.05);return;}
  const colors={orb:0x72f4e0,boomerang:0xffd166,staff:0x91a8ff};
  const p=new THREE.Mesh(state.weapon==='boomerang'?new THREE.TorusGeometry(.22,.07,6,12):new THREE.IcosahedronGeometry(.2,1),new THREE.MeshStandardMaterial({color:colors[state.weapon],emissive:colors[state.weapon],emissiveIntensity:1.5}));
  p.position.copy(player.position).add(new THREE.Vector3(0,1.25,0));scene.add(p);
  const dir=target.position.clone().add(new THREE.Vector3(0,.8,0)).sub(p.position).normalize();
  p.userData={dir,target,life:2.5,damage:(state.weapon==='staff'?2:1)+state.upgrades.damage+(state.classType==='mage'?1:0)};state.projectiles.push(p);sound(state.weapon==='staff'?720:520,.09,'triangle');
}
function killEnemy(e){scene.remove(e);state.enemies=state.enemies.filter(x=>x!==e);state.kills++;const reward=(e.userData.reward||5)+Math.floor(state.level/2);state.coins+=reward;localStorage.setItem('islandCoins',state.coins);state.score+=10*state.level;state.best=Math.max(state.best,state.score);localStorage.setItem('islandBest',state.best);updateHud();sound(180,.12,'square');if(state.kills>=state.goal){if(state.level>=50){finish(true);return;}state.level++;state.hp=Math.min(state.maxHp,state.hp+15);spawnWave();}}
function finish(win){state.running=false;$('controls').classList.add('hidden');$('hud').classList.add('hidden');$('result-title').textContent=win?'ชนะครบ 50 ด่าน!':'จบเกม';$('result-text').textContent=`คะแนน ${state.score.toLocaleString()} • สถิติสูงสุด ${state.best.toLocaleString()}`;$('result').classList.remove('hidden');sound(win?880:180,.3);}
function startGame(){state.score=0;state.level=1;state.maxHp=100+state.upgrades.health*15;state.hp=state.maxHp;state.classType=$('class-type').value;state.weapon=$('weapon').value;state.running=true;state.paused=false;makePlayer();spawnWave();$('menu').classList.add('hidden');$('custom').classList.add('hidden');$('result').classList.add('hidden');$('hud').classList.remove('hidden');$('controls').classList.remove('hidden');updateHud();sound(660,.12);}
function togglePause(){if(!state.running)return;state.paused=!state.paused;toast(state.paused?'พักเกม':'เล่นต่อ');}
function update(dt){
 if(!state.running||state.paused)return;
 const classSpeed=state.classType==='assassin'?1.18:state.classType==='knight'?.9:1;const moveSpeed=(5.3+state.upgrades.speed*.35)*classSpeed;player.position.x+=move.x*dt*moveSpeed;player.position.z+=move.z*dt*moveSpeed;player.position.x=THREE.MathUtils.clamp(player.position.x,-14,14);player.position.z=THREE.MathUtils.clamp(player.position.z,-14,14);
 player.rotation.y=Math.atan2(move.x,move.z);
 const moving=Math.hypot(move.x,move.z)>.08;const gait=performance.now()*.012;
 if(playerParts.legs){playerParts.legs[0].rotation.x=moving?Math.sin(gait)*.72:Math.sin(gait*.35)*.035;playerParts.legs[1].rotation.x=moving?-Math.sin(gait)*.72:Math.sin(gait*.35)*.035;playerParts.arms[0].rotation.x=moving?-Math.sin(gait)*.55:Math.sin(gait*.35)*.04;playerParts.arms[1].rotation.x=moving?Math.sin(gait)*.55:Math.sin(gait*.35)*.04;playerParts.aura.rotation.z+=dt*.65;player.position.y=moving?Math.abs(Math.sin(gait*2))*.07:Math.sin(gait*.5)*.025;}
 if(state.spawned<state.goal&&state.enemies.length<Math.min(5+Math.floor(state.level/4),13)){makeEnemy();state.spawned++;}
 for(const e of [...state.enemies]){const d=player.position.clone().sub(e.position);const dist=d.length();if(dist>1.25){d.normalize();e.position.addScaledVector(d,e.userData.speed*dt);e.rotation.y=Math.atan2(d.x,d.z);}else if(e.userData.hit<=0){state.hp-=Math.max(2,Math.min(8,2+state.level*.12-(state.classType==='knight'?2:0)));e.userData.hit=.9;updateHud();if(state.hp<=0){finish(false);return;}}e.userData.hit-=dt;
 e.rotation.z=Math.sin(performance.now()*.004+e.id)*.035;
 e.position.y=Math.sin(performance.now()*.006+e.id)*.045;
 if(e.userData.type==='spitter'&&dist<5&&dist>2.5&&Math.random()<.012){state.hp-=2;updateHud();toast('โดนพลังพิษ!');}}
 for(const p of [...state.projectiles]){p.position.addScaledVector(p.userData.dir,dt*13);p.rotation.x+=dt*7;p.userData.life-=dt;const t=p.userData.target;if(t&&state.enemies.includes(t)&&p.position.distanceTo(t.position.clone().add(new THREE.Vector3(0,.8,0)))<.75){t.userData.hp-=p.userData.damage;scene.remove(p);state.projectiles=state.projectiles.filter(x=>x!==p);if(t.userData.hp<=0)killEnemy(t);}else if(p.userData.life<=0){scene.remove(p);state.projectiles=state.projectiles.filter(x=>x!==p);}}
 camera.position.x+=(player.position.x-camera.position.x)*dt*2;camera.position.z+=(player.position.z+19-camera.position.z)*dt*2;camera.lookAt(player.position.x,0,player.position.z);
}
function animate(t){requestAnimationFrame(animate);const dt=Math.min((t-lastTime)/1000||0,.04);lastTime=t;update(dt);renderer.render(scene,camera);}
requestAnimationFrame(animate);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
$('play-btn').onclick=startGame;$('retry-btn').onclick=startGame;$('home-btn').onclick=()=>{$('result').classList.add('hidden');$('menu').classList.remove('hidden');};
$('custom-btn').onclick=()=>{$('menu').classList.add('hidden');$('custom').classList.remove('hidden');};
$('back-menu').onclick=()=>{$('custom').classList.add('hidden');$('menu').classList.remove('hidden');};
$('save-custom').onclick=()=>{state.custom={body:$('body-type').value,shirt:$('shirt-color').value,hair:$('hair-color').value,style:$('hair-style').value};$('preview').style.setProperty('--shirt',state.custom.shirt);$('preview').style.setProperty('--hair',state.custom.hair);makePlayer();toast('บันทึกตัวละครแล้ว');};
$('attack').addEventListener('pointerdown',e=>{e.preventDefault();shoot();});
$('pause').addEventListener('pointerdown',e=>{e.preventDefault();togglePause();});
const joy=$('joystick'),stick=$('stick');
function joyMove(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=34,len=Math.hypot(dx,dy);if(len>max){dx=dx/len*max;dy=dy/len*max;}stick.style.transform=`translate(${dx}px,${dy}px)`;move.x=dx/max;move.z=dy/max;}
joy.addEventListener('pointerdown',e=>{joyActive=true;joyId=e.pointerId;joy.setPointerCapture(joyId);joyMove(e);});
joy.addEventListener('pointermove',e=>{if(joyActive&&e.pointerId===joyId)joyMove(e);});
function joyEnd(){joyActive=false;move={x:0,z:0};stick.style.transform='translate(0,0)';}
joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);
document.addEventListener('contextmenu',e=>e.preventDefault());

// Persistent character progression and upgrade shop
function refreshUpgradeUI(){
 const labels={damage:'damage',health:'health',speed:'speed',rate:'rate'};
 for(const k of Object.keys(labels)){
  const level=state.upgrades[k]||0,cost=({damage:30,health:25,speed:25,rate:35}[k])+level*20;
  const levelEl=$(k+'-level'),costEl=$(k+'-cost');
  if(levelEl)levelEl.textContent=level;
  if(costEl)costEl.textContent='ราคา '+cost+' 🪙';
 }
 updateHud();
}
$('upgrade-btn').addEventListener('pointerdown',e=>{e.preventDefault();if(!state.running)return;state.paused=true;refreshUpgradeUI();$('upgrade-panel').classList.remove('hidden');});
$('close-upgrades').onclick=()=>{$('upgrade-panel').classList.add('hidden');state.paused=false;};
document.querySelectorAll('.upgrade-item').forEach(btn=>btn.onclick=()=>{
 const key=btn.dataset.upgrade,level=state.upgrades[key]||0,cost=({damage:30,health:25,speed:25,rate:35}[key])+level*20;
 if(state.coins<cost){toast('เหรียญไม่พอ!');return;}
 state.coins-=cost;state.upgrades[key]=level+1;
 localStorage.setItem('islandCoins',state.coins);localStorage.setItem('islandUpgrades',JSON.stringify(state.upgrades));
 if(key==='health'){state.maxHp+=15;state.hp=Math.min(state.maxHp,state.hp+15);}
 refreshUpgradeUI();toast('อัปเกรดสำเร็จ!');
});
