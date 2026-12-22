"use strict";
/* ---------- 存档与数据 ---------- */
const $=id=>document.getElementById(id), KEY='archipelago-save';
const ITEM={wood:'木头',stone:'石头',fiber:'纤维',berry:'浆果',hide:'兽皮',ore:'铁矿',crystal:'晶石',arrow:'箭',potion:'药水'};
const RECIPES=[
  {id:'raft',n:'木筏',d:'下海必备。在岸边按 R 随时唤来',c:{wood:12,fiber:6}},
  {id:'axe',n:'石斧',d:'采集效率翻倍',c:{wood:4,stone:3}},
  {id:'potion',n:'药水',d:'按 Q 饮用，回复生命',c:{berry:4},many:1},
  {id:'bow',n:'猎弓',d:'按 F 射箭，自动瞄准前方敌人',c:{wood:6,fiber:4,hide:1}},
  {id:'arrow',n:'箭 ×12',d:'弓的弹药',c:{wood:2,stone:2},many:12},
  {id:'camp',n:'营火',d:'在脚下搭一处营火，可休息和传送，最多 6 处',c:{wood:6,stone:4},many:1},
  {id:'sword1',n:'铁剑',d:'攻击 10 → 18',c:{ore:5,wood:3}},
  {id:'sword2',n:'晶钢剑',d:'攻击 18 → 28，需要铁剑',c:{ore:8,crystal:5},need:'sword1'},
  {id:'armor1',n:'皮甲',d:'受到的伤害减少 20%',c:{hide:5,fiber:4}},
  {id:'armor2',n:'鳞铁甲',d:'受到的伤害减少 40%，需要皮甲',c:{ore:8,hide:5},need:'armor1'},
  {id:'cloak',n:'御寒斗篷',d:'不再受高山严寒伤害',c:{hide:5,fiber:6}}
];
const FOE={
  crab:{n:'赤钳蟹',hp:30,dmg:8,v:3.2,see:11,reach:1.8,wt:.55,r:.6},slime:{n:'苔团',hp:26,dmg:7,v:2.8,see:12,reach:3,wt:.5,r:.6,lunge:8},
  boar:{n:'莽猪',hp:48,dmg:14,v:4.2,see:14,reach:7,wt:.75,r:.7,lunge:17,drop:['hide',2]},scorp:{n:'沙蝎',hp:62,dmg:15,v:4.4,see:14,reach:2.3,wt:.55,r:.7,drop:['fiber',1]},
  wolf:{n:'霜狼',hp:58,dmg:13,v:6.4,see:18,reach:5,wt:.5,r:.6,lunge:14,drop:['hide',2]},wisp:{n:'焰灵',hp:46,dmg:12,v:3.5,see:23,reach:15,wt:.9,r:.6,shoot:1,drop:['crystal',1]},
  guard:{n:'石卫',hp:85,dmg:18,v:2.7,see:13,reach:2.6,wt:.85,r:.7,slam:3,drop:['ore',2]},shade:{n:'夜影',hp:48,dmg:12,v:5,see:45,reach:1.9,wt:.5,r:.5,drop:['crystal',1]}
};
const BOSS={
  forest:{t:'ent',n:'老树王 枯须',hp:900,dmg:18,v:3,r:1.6,s:1.35,moves:['slam','roots','roots','shock'],core:'苍林之心',col:[.4,1,.6],gift:'滑翔伞：在空中再按一次空格展开',have:'glider',adds:'slime'},
  desert:{t:'colossus',n:'砂岩巨像',hp:1250,dmg:22,v:3.4,r:1.9,s:1.25,moves:['slam','boulder','shock','shock'],core:'风蚀之心',col:[1,.75,.35],gift:'疾风靴：可以二段跳',have:'boots',adds:'scorp'},
  snow:{t:'frost',n:'霜脊巨兽',hp:1300,dmg:22,v:5,r:1.9,s:1.2,moves:['charge','nova','charge','slam'],core:'霜脊之心',col:[.5,.88,1],gift:'霜刃：第三段攻击释放寒气，伤害并冻缓周围敌人',have:'frost',adds:'wolf'},
  volcano:{t:'dragon',n:'烬龙',hp:3200,dmg:28,v:5,r:2.3,s:1.35,moves:['volley','rain','charge','shock','nova','slam'],col:[1,.45,.2],adds:'wisp'}
};
const fresh=()=>({v:1,inv:{wood:0,stone:0,fiber:0,berry:0,hide:0,ore:0,crystal:0,arrow:0,potion:2},have:{},met:{},cores:[],totems:[],bells:false,stars:[],bonus:0,chests:[],fires:[0],camps:[],fire:0,side:{},wolves:0,time:8.2,pos:null,raft:null,seen:{},reveal:'',track:'yue',kills:0,play:0,won:false,shopStar:0});
let S=fresh(),mode='load',T0=0,cam={yaw:PI,pitch:.32,d:8,x:0,y:9,z:0},p,foes=[],boss=null,zones=[],rings=[],shots=[],bits=[],floats=[],fallers=[],shake=0,stop=0,arcs=[],raftV=0,scale=1,quality='high';
const load=()=>{try{const s=JSON.parse(localStorage.getItem(KEY));return s&&s.v===1?{...fresh(),...s}:null}catch{return null}};
function saveGame(){if(mode==='load'||mode==='title'||mode==='dead')return;if(!boss)S.pos=[p.x,p.y,p.z,p.a];try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}}
const shards=()=>S.stars.length+S.bonus, ups=()=>floor(shards()/3), maxHp=()=>100+ups()*12, maxSt=()=>100+ups()*10;
const tier=()=>S.have.sword2?2:S.have.sword1?1:0, atkDmg=()=>[10,18,28][tier()];
const allFires=()=>[...POI.fires.map((f,i)=>({...f,i,lit:S.fires.includes(i)})),...S.camps.map((c,i)=>({x:c[0],z:c[1],y:ground(c[0],c[1]),name:'自建营火 '+(i+1),i:100+i,lit:true}))];
let FI=[];
const inv=(k,n)=>{S.inv[k]+=n;if(n>0)toast(`${ITEM[k]} +${n}`,k);if(panel==='bag')renderBag()};
const canPay=c=>Object.entries(c).every(([k,n])=>S.inv[k]>=n), pay=c=>{for(const k in c)S.inv[k]-=c[k]};

/* ---------- 声音 ---------- */
let AC,mas,nb,seaGain,muted=false,noteT=2;try{muted=localStorage.getItem(KEY+'-mute')==='1'}catch{}
function audio(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();mas=AC.createGain();mas.gain.value=muted?0:.5;mas.connect(AC.destination);nb=AC.createBuffer(1,AC.sampleRate*3,AC.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=AC.createBufferSource(),f=AC.createBiquadFilter(),l=AC.createOscillator(),lg=AC.createGain();seaGain=AC.createGain();s.buffer=nb;s.loop=true;f.type='lowpass';f.frequency.value=480;l.frequency.value=.12;lg.gain.value=170;l.connect(lg).connect(f.frequency);seaGain.gain.value=.05;s.connect(f).connect(seaGain).connect(mas);s.start();l.start()}catch{AC=null}}
function tone(f,to,d,ty='sine',v=.2,dl=0){if(!AC||muted)return;const t=AC.currentTime+dl,o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(max(20,to),t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(mas);o.start(t);o.stop(t+d+.05)}
function hiss(d,v,fr,ty='lowpass'){if(!AC||muted)return;const t=AC.currentTime,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=nb;f.type=ty;f.frequency.setValueAtTime(fr,t);f.frequency.exponentialRampToValueAtTime(max(60,fr*.2),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f).connect(g).connect(mas);s.start(t,Math.random());s.stop(t+d)}
const sfx={swing(){hiss(.16,.16,2600,'bandpass')},hit(){tone(190,70,.12,'square',.13);hiss(.1,.25,1800)},chop(){tone(240,110,.09,'triangle',.25);hiss(.08,.2,1200)},hurt(){tone(170,60,.25,'sawtooth',.2)},pick(){tone(660,880,.12,'triangle',.13)},step(){hiss(.06,.035,900)},jump(){tone(240,430,.13,'sine',.09)},splash(){hiss(.35,.22,1400)},
  good(){[523,659,784,1047].forEach((f,i)=>tone(f,f,.35,'triangle',.13,i*.09))},bad(){tone(220,140,.35,'square',.09)},boom(){tone(90,32,.6,'sine',.4);hiss(.5,.4,600)},bell(r){const f=[262,330,392,523][3-r];tone(f,f,1.6,'sine',.25);tone(f*2.76,f*2.76,.7,'sine',.07)},shot(){hiss(.12,.2,3200,'bandpass');tone(500,200,.08,'triangle',.1)},roar(){tone(85,38,1.2,'sawtooth',.3);hiss(1,.25,500)},ui(){tone(700,760,.05,'triangle',.07)}};
function music(dt){if((noteT-=dt)>0)return;const night=isNight();noteT=boss?.32:pick([.6,.9,.9,1.8]);const n=pick(boss?[110,110,131,147,165]:night?[165,196,220,262,294]:[262,294,330,392,440,523,587]);tone(n,n,boss?.4:2,boss?'triangle':'sine',boss?.08:.04);if(!boss&&Math.random()<.3)tone(n/2,n/2,2.6,'sine',.05)}

/* ---------- 界面小件 ---------- */
let panel=null,touch=matchMedia('(pointer:coarse)').matches;
function toast(s){const box=$('toasts'),old=[...box.children].find(c=>c.dataset.k===s.replace(/\d+$/,''));if(old&&/\+\d+$/.test(s)){old.dataset.n=+old.dataset.n+ +s.match(/\d+$/)[0];old.textContent=old.dataset.k+old.dataset.n;clearTimeout(old.tm);old.tm=setTimeout(()=>old.remove(),2600);return}
  const d=document.createElement('div');d.textContent=s;d.dataset.k=s.replace(/\d+$/,'');d.dataset.n=(s.match(/\d+$/)||[0])[0];box.append(d);while(box.children.length>5)box.firstChild.remove();d.tm=setTimeout(()=>d.remove(),2800)}
let banT=0;function banner(a,b=''){$('ban').innerHTML='';const h=document.createElement('b'),q=document.createElement('span');h.textContent=a;q.textContent=b;$('ban').append(h,q);$('ban').style.opacity=1;banT=3.6}
const float=(x,y,z,s,c='#fff',big)=>floats.push({x,y,z,s,c,t:.9,big,dx:rnd(-.4,.4)});
function burst(x,y,z,n,c,v=4,sz=.12,g=9){for(let i=0;i<n&&bits.length<420;i++){const a=rnd(TAU),q=rnd(.3,1)*v;bits.push({x,y,z,vx:sin(a)*q,vy:rnd(.2,1)*v,vz:cos(a)*q,c,s:sz*rnd(.6,1.4),t:rnd(.4,.9),g})}}
let after=null;
function say(who,lines,cb){mode='talk';unlock();after=cb;let i=0;const nx=()=>{if(i<lines.length){$('tkName').textContent=who;$('tkText').textContent=lines[i++];sfx.ui()}else{$('talk').hidden=true;mode='play';const c=after;after=null;relock();c&&c()}};$('talk').hidden=false;$('talk').next=nx;nx()}

/* ---------- 主角 ---------- */
function newHero(){p={x:0,y:5,z:0,vx:0,vy:0,vz:0,a:PI,hp:maxHp(),st:maxSt(),on:true,state:'walk',moving:0,phase:0,atk:null,combo:0,comboT:0,roll:0,inv:0,hitT:0,shot:0,shotCd:0,tier:tier(),dj:false,stLock:0,riding:false,drinkCd:0,tick:0,lavaT:0,coldT:0,airT:0,fallV:0}}
const keys={},joy={x:0,y:0,id:null};let wantAtk=false,wantJump=false,wantRoll=false,wantShot=false;
function inputDir(){let x=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x,y=(keys.KeyW?1:0)-(keys.KeyS?1:0)-joy.y;const l=hypot(x,y);if(l<.12)return null;const k=min(1,l)/l;x*=k;y*=k;const s=sin(cam.yaw),c=cos(cam.yaw);return{x:s*y-c*x,z:c*y+s*x,l:min(1,l)}}
function hurt(d,sx,sz,force){
  if(mode!=='play'||(!force&&(p.inv>0||p.roll>.1)))return false;d=round(d*(S.have.armor2?.6:S.have.armor1?.8:1));p.hp-=d;p.hitT=.25;p.inv=force?.0:.7;shake=max(shake,force?.1:.45);sfx.hurt();float(p.x,p.y+2.1,p.z,'-'+d,'#ff8a70');
  if(sx!==undefined){const a=atan2(p.x-sx,p.z-sz);p.kx=sin(a)*7;p.kz=cos(a)*7}$('vig').style.opacity=.75;if(p.hp<=0)die();return true;
}
function die(){p.hp=0;mode='dead';unlock();$('dead').hidden=false;endBoss(false);sfx.roar()}
function respawn(){$('dead').hidden=true;const f=FI.find(f=>f.i===S.fire)||FI[0];place(f.x+1.8,f.z+1.8);p.hp=maxHp();p.st=maxSt();foes=[];for(const s of POI.spawns)s.f=null;mode='play';relock();saveGame()}
function place(x,z){Object.assign(p,{x,z,y:max(ground(x,z),-1),vx:0,vy:0,vz:0,kx:0,kz:0,on:true,riding:false,roll:0,atk:null,state:'walk',hp:p.hp,fallV:0});cam.x=0}
const useSt=n=>{p.st=max(0,p.st-n);p.stLock=.7;if(p.st<=0)p.stLock=1.3};
function heroStep(dt){
  p.tier=tier();for(const k of['inv','hitT','roll','shot','shotCd','drinkCd','stLock','comboT'])p[k]=max(0,p[k]-dt);
  if(p.stLock<=0&&p.state!=='swim'&&p.state!=='climb'&&p.state!=='glide')p.st=min(maxSt(),p.st+30*dt);
  const d=inputDir();
  if(p.riding){raftStep(d,dt);p.phase+=dt;wantAtk=wantJump=wantRoll=false;return}
  const dr=POI.drafts.find(q=>hypot(q.x-p.x,q.z-p.z)<q.r+.8&&p.y<q.top);const g0=ground(p.x,p.z),swim=g0<-1.05&&p.y<=-.95;
  // 动作
  if(wantRoll&&p.on&&p.roll<=0&&p.st>5&&!swim){p.roll=.45;p.ra=d?atan2(d.x,d.z):p.a;p.a=p.ra;p.atk=null;useSt(16);sfx.jump()}
  if(wantJump){
    if(swim&&p.st>5){p.vy=6.5;p.y=-.9;p.on=false;p.state='air';useSt(8)}
    else if(p.on){p.vy=9.6;p.on=false;p.airT=0;p.dj=false;sfx.jump();if(p.state==='climb'){const a=p.a+PI;p.kx=sin(a)*4;p.kz=cos(a)*4}}
    else if(p.state==='glide')p.state='air';
    else if(S.have.boots&&!p.dj){p.dj=true;p.vy=9.8;p.fallV=0;sfx.jump();burst(p.x,p.y,p.z,10,[1,1,1],3,.12,2)}
    else if(S.have.glider&&p.st>3){p.state='glide';p.fallV=0;hiss(.3,.12,1200)}
  }
  if(wantAtk&&!swim&&p.roll<=0&&p.state!=='glide'&&(!p.atk||p.atk.t>.29)&&p.state!=='climb'){
    const n=p.comboT>0?p.combo:0;p.atk={n,t:0,hit:false};p.combo=(n+1)%3;p.comboT=.75;sfx.swing();
    const t=foes.filter(f=>!f.dead).map(f=>[hypot(f.x-p.x,f.z-p.z)-f.d.r*(f.d.s||1),f]).filter(q=>q[0]<4.5).sort((a,b)=>a[0]-b[0])[0];
    if(t)p.a=atan2(t[1].x-p.x,t[1].z-p.z);else if(d)p.a=atan2(d.x,d.z);else{const o=nodeNear();if(o)p.a=atan2(o.x-p.x,o.z-p.z)}
  }
  if(wantShot&&p.shotCd<=0&&!swim)shoot();
  wantAtk=wantJump=wantRoll=wantShot=false;
  if(p.atk){p.atk.t+=dt;if(!p.atk.hit&&p.atk.t>.1){p.atk.hit=true;strike(p.atk.n)}if(p.atk.t>.36)p.atk=null}
  // 速度
  p.sprint=!!(d&&(keys.ShiftLeft||keys.ShiftRight||(touch&&hypot(joy.x,joy.y)>.97))&&p.st>0&&p.stLock<1.2&&!p.atk);
  let sp=swim?(p.st>0?4.6:2.6):p.state==='glide'?(dr?(d?6:.6):13):p.sprint?10.8:6.8;if(p.atk)sp*=.3;if(p.shot>0)sp*=.5;
  let tx=d?d.x*sp:0,tz=d?d.z*sp:0;if(p.state==='glide'){const a=p.a;tx=sin(a)*sp;tz=cos(a)*sp}
  if(p.roll>0){tx=sin(p.ra)*14;tz=cos(p.ra)*14}
  const k=1-Math.exp(-(p.on?14:p.state==='glide'?3:5)*dt);p.vx+=(tx-p.vx)*k;p.vz+=(tz-p.vz)*k;
  if(d&&p.roll<=0&&!p.atk){const w=atan2(d.x,d.z),q=angd(w,p.a),r=p.state==='glide'?(dr?5:2.6):13;p.a+=clamp(q,-r*dt,r*dt);p.bank=lerp(p.bank||0,clamp(-q,-.5,.5),.08)}
  p.kx=(p.kx||0)*Math.exp(-6*dt);p.kz=(p.kz||0)*Math.exp(-6*dt);
  let mx=(p.vx+p.kx)*dt,mz=(p.vz+p.kz)*dt;const ml=hypot(mx,mz);
  p.moving=lerp(p.moving,d&&p.roll<=0?min(1,hypot(p.vx,p.vz)/6):0,.25);
  if(swim){
    p.state='swim';p.on=false;p.vy=0;p.y+=(-1.12+sin(T0*2)*.06-p.y)*min(1,dt*8);p.phase+=dt*4;
    if(d){useSt(6.5*dt);if(Math.random()<dt*8)burst(p.x,0,p.z,2,[.9,1,1],1.5,.09)}else p.st=max(0,p.st-1.2*dt);
    if(p.st<=0&&(p.tick+=dt)>1){p.tick=0;hurt(9,undefined,0,true)}
    p.x+=mx;p.z+=mz;if(ground(p.x,p.z)>-1.05){p.on=true;p.state='walk';p.y=max(p.y,ground(p.x,p.z))}
  }else if(p.on){
    const g1=ground(p.x+mx,p.z+mz),rise=ml>1e-5?(g1-p.y)/ml:0;p.state='walk';
    if(rise>1.15&&p.roll<=0){
      if(p.st>0&&d){p.state='climb';useSt(8.5*dt);const f=min(1,3.6*dt/(ml*sqrt(1+rise*rise)));mx*=f;mz*=f;p.phase+=dt*7;p.moving=1;p.atk=null}else mx=mz=0;
    }
    p.x+=mx;p.z+=mz;const g=ground(p.x,p.z);
    if(p.st<=0){const sx=ground(p.x+.6,p.z)-ground(p.x-.6,p.z),sz=ground(p.x,p.z+.6)-ground(p.x,p.z-.6),sl=hypot(sx,sz)/1.2;if(sl>1.15){p.x-=sx/1.2/sl*7*dt;p.z-=sz/1.2/sl*7*dt}}
    if(p.y-g>.35+ml*1.6){p.on=false;p.vy=0;p.state='air';p.airT=0;p.dj=false}else p.y=ground(p.x,p.z);
    if(p.state==='walk'){const o=p.phase;p.phase+=ml*1.35;if(d&&floor(o/PI)!==floor(p.phase/PI)){sfx.step();if(p.sprint)burst(p.x,p.y+.05,p.z,2,[.9,.85,.7],1,.1,1)}}
    if(p.sprint)useSt(11*dt);
    if(g<-1.05&&p.y<-1){p.state='swim';sfx.splash()}
  }else{
    p.airT+=dt;
    if(p.state==='glide'){p.vy=dr?min(11,p.vy+36*dt):max(-2.3,p.vy-20*dt);if(!dr)useSt(4.5*dt);if(p.st<=0)p.state='air'}
    else{p.state='air';p.vy-=24*dt}
    p.vy=max(p.vy,-45);p.fallV=min(p.fallV,p.vy);p.x+=mx;p.z+=mz;p.y+=p.vy*dt;const g=ground(p.x,p.z);
    if(g<-1.05&&p.y<-1){p.state='swim';p.y=-1.1;p.fallV=0;sfx.splash();burst(p.x,0,p.z,16,[.9,1,1],5,.14)}
    else if(p.y<=g&&(p.vy<=0||g-p.y>.6)){p.y=g;p.on=true;p.state='walk';burst(p.x,g+.05,p.z,4,[.85,.8,.7],1.6,.1,2);if(p.fallV<-23)hurt((-p.fallV-23)*4.2,undefined,0,true);p.fallV=0;p.vy=0}
  }
  for(const s of near9(p.x,p.z)){if(s.dead||NODE[s.t]?.hand||p.y>s.top)continue;const dx=p.x-s.x,dz=p.z-s.z,q=hypot(dx,dz),r=s.r+.38;if(q<r&&q>.001){p.x=s.x+dx/q*r;p.z=s.z+dz/q*r;if(p.on)p.y=ground(p.x,p.z)}}
  p.x=clamp(p.x,-HALF+12,HALF-12);p.z=clamp(p.z,-HALF+12,HALF-12);
  // 环境伤害
  if(isLava(p.x,p.z)&&p.y<30.6&&(p.lavaT-=dt)<=0){p.lavaT=.7;hurt(18,undefined,0,true);p.vy=10;p.on=false;p.state='air';p.fallV=0;burst(p.x,30.7,p.z,14,[1,.5,.15],5)}
  const cold=biome()==='snow'&&p.y>24&&!S.have.cloak&&!FI.some(f=>f.lit&&hypot(f.x-p.x,f.z-p.z)<9);$('cold').style.opacity=cold?.8:0;
  if(cold&&(p.coldT+=dt)>1.6){p.coldT=0;hurt(5,undefined,0,true);if(!S.seen.cold){S.seen.cold=1;toast('太冷了！需要御寒斗篷，或靠近营火')}}
}
const biome=()=>isleAt(p.x,p.z)?.b;
function raftStep(d,dt){
  const r=S.raft,sp=(keys.ShiftLeft&&p.st>0&&d)?(useSt(7*dt),23):16;let tv=0;
  if(d){const a=atan2(d.x,d.z),q=angd(a,r.a);r.a+=clamp(q,-1.7*dt,1.7*dt);tv=sp*d.l*max(.15,cos(q))}
  raftV+=(tv-raftV)*(1-Math.exp(-1.3*dt));const nx=r.x+sin(r.a)*raftV*dt,nz=r.z+cos(r.a)*raftV*dt;
  if(max(ground(nx,nz),ground(nx+sin(r.a)*1.6,nz+cos(r.a)*1.6))>-.55||abs(nx)>HALF-15||abs(nz)>HALF-15){if(raftV>5)sfx.chop();raftV*=-.25}else{r.x=nx;r.z=nz}
  if(raftV>5&&Math.random()<dt*24){const s=Math.random()<.5?-1:1;burst(r.x+cos(r.a)*s*1.1-sin(r.a),0,r.z-sin(r.a)*s*1.1-cos(r.a),1,[.92,1,1],1.8,.13)}
  p.x=r.x-sin(r.a)*.7;p.z=r.z-cos(r.a)*.7;p.y=.42+sin(T0*1.6)*.08;p.a=r.a;p.state='ride';p.on=true;p.moving=0;
}
function board(){if(p.riding){p.riding=false;const r=S.raft;for(let d=1.5;d<11;d+=1)for(let i=0;i<12;i++){const a=r.a+(i%2?-1:1)*ceil(i/2)*TAU/12,x=r.x+sin(a)*d,z=r.z+cos(a)*d;if(ground(x,z)>-.5){p.x=x;p.z=z;p.y=ground(x,z);p.state='walk';return}}p.x=r.x+cos(r.a)*2;p.z=r.z-sin(r.a)*2;p.y=-1.1;p.on=false;p.state='swim'}else{p.riding=true;raftV=0;sfx.chop()}}
function callRaft(){if(!S.have.raft)return toast('还没有木筏，按 Tab 打开背包制作');if(p.riding)return;for(let d=3;d<34;d+=2)for(let i=0;i<14;i++){const a=p.a+i/14*TAU,x=p.x+sin(a)*d,z=p.z+cos(a)*d;if(ground(x,z)<-1.5&&ground(x+2,z)<-1&&ground(x-2,z)<-1&&ground(x,z+2)<-1&&ground(x,z-2)<-1){S.raft={x,z,a:atan2(x-p.x,z-p.z)};raftV=0;sfx.splash();burst(x,0,z,18,[.9,1,1],4,.15);toast('木筏漂到了岸边');return}}toast('附近没有够深的水')}

/* ---------- 战斗与采集 ---------- */
function nodeNear(){let b=null,bd=9;for(const n of near9(p.x,p.z)){if(n.dead||!NODE[n.t]||NODE[n.t].hand)continue;const d=hypot(n.x-p.x,n.z-p.z)-n.r;if(d<2&&d<bd){bd=d;b=n}}return b}
function strike(n){
  arcs.push({t:.16,a:p.a,n,x:p.x,y:p.y+1.05,z:p.z});const D=atkDmg()*(n===2?1.6:1);let hit=false;
  for(const f of[...foes]){if(f.dead)continue;const r=f.d.r*(f.d.s||1),d=hypot(f.x-p.x,f.z-p.z);if(d<2.7+r&&abs(f.y-p.y)<3&&(d<r+.8||abs(angd(atan2(f.x-p.x,f.z-p.z),p.a))<1.35)){hitFoe(f,D*rnd(.9,1.1),n===2);hit=true}}
  if(n===2&&S.have.frost){rings.push({x:p.x,z:p.z,r:.5,v:18,max:5.5,mine:1,c:[.55,.9,1]});for(const f of[...foes])if(!f.dead&&hypot(f.x-p.x,f.z-p.z)<5.5+f.d.r){hitFoe(f,D*.6);f.slow=2.5}}
  if(hit)return;
  for(const b of POI.bells)if(hypot(b.x-p.x,b.z-p.z)<3.2&&abs(angd(atan2(b.x-p.x,b.z-p.z),p.a))<1.5)return ring(b);
  const o=nodeNear();if(o&&abs(angd(atan2(o.x-p.x,o.z-p.z),p.a))<1.4)hitNode(o,D*(S.have.axe?1.4:.75)+4);
}
function hitNode(n,d){
  const N=NODE[n.t];n.hp-=d;sfx.chop();stop=.03;const c=N.tree?[.65,.45,.3]:n.t==='crystal'?[.6,.95,1]:[.65,.63,.6];burst(lerp(p.x,n.x,.7),p.y+1,lerp(p.z,n.z,.7),6,c,3.2,.11);n.sh=.25;
  if(n.hp<=0){take(n);if(N.tree)fallers.push({t:n.t,x:n.x,y:n.y,z:n.z,ry:n.ry,s:n.s,k:0,a:p.a});else burst(n.x,n.y+.6,n.z,16,c,4.5,.2)}
}
function take(n){const N=NODE[n.t];n.dead=1;n.back=T0+240;setInst(n.b,n.i,inst(n));inv(N.g[0],N.g[1]*(S.have.axe&&!N.hand?2:1));sfx.pick();if(n.t==='rock'&&Math.random()<.25)inv('ore',1)}
const inst=n=>[...nodeMat(n),1,1,1,0];
function hitFoe(f,d,heavy){
  if(f.dead)return;d=round(d);f.hp-=d;f.flash=.12;stop=heavy?.07:.035;sfx.hit();float(f.x,f.y+(f.boss?4:2),f.z,''+d,heavy?'#ffe14d':'#fff',heavy);burst(f.x,f.y+(f.boss?2:.9),f.z,heavy?10:6,[1,.95,.8],4,.1);
  if(!f.boss){const a=atan2(f.x-p.x,f.z-p.z),k=heavy?9:5;f.kx=sin(a)*k;f.kz=cos(a)*k;if(f.st!=='strike'&&(heavy||f.t0!=='guard')){f.st='stag';f.t=heavy?.5:.28}}
  if(f.hp<=0)killFoe(f);
}
function killFoe(f){
  f.dead=true;S.kills++;burst(f.x,f.y+1,f.z,f.boss?70:18,f.boss?BOSS[f.boss].col:[1,.9,.75],f.boss?10:5,f.boss?.35:.18,5);sfx.boom();
  if(f.spawn){f.spawn.f=null;f.spawn.until=T0+200}
  if(f.boss)return endBoss(true);
  if(f.d.drop)inv(...f.d.drop);if(Math.random()<.18)inv('berry',2);
  if(f.t0==='wolf'){S.wolves++;}
}
function shoot(){
  if(!S.have.bow)return toast('还没有弓');if(S.inv.arrow<1)return toast('箭用完了，按 Tab 制作');
  S.inv.arrow--;p.shot=.3;p.shotCd=.55;p.atk=null;sfx.shot();let b=null,bs=9;
  for(const f of foes){if(f.dead)continue;const d=hypot(f.x-p.x,f.z-p.z);if(d>45)continue;const q=abs(angd(atan2(f.x-p.x,f.z-p.z),cam.yaw));if(q<.6&&q+d*.012<bs){bs=q+d*.012;b=f}}
  let a=cam.yaw,vy=1.5;const y=p.y+1.35;if(b){const d=hypot(b.x-p.x,b.z-p.z),t=d/42;a=atan2(b.x+(b.vx||0)*t-p.x,b.z+(b.vz||0)*t-p.z);vy=(b.y+(b.boss?2:.8)-y)/max(t,.05)+3*t}
  p.a=a;shots.push({x:p.x,y,z:p.z,vx:sin(a)*42,vy,vz:cos(a)*42,g:6,mine:1,t:1.6,dmg:atkDmg()*1.15+4,m:'arrow'});
}
function drink(){if(p.drinkCd>0||mode!=='play')return;if(S.inv.potion<1)return toast('没有药水了，用 4 颗浆果可以做一瓶');if(p.hp>=maxHp())return toast('生命已满');S.inv.potion--;p.drinkCd=1;const h=S.side.he===2?90:50;p.hp=min(maxHp(),p.hp+h);float(p.x,p.y+2.2,p.z,'+'+h,'#8ff0a4');tone(400,800,.3,'sine',.15);burst(p.x,p.y+1,p.z,10,[.6,1,.65],2,.12,-2)}
function spawnFoe(t,x,z,sp){const d=FOE[t],f={t0:t,d,x,z,y:ground(x,z),hp:d.hp,max:d.hp,a:rnd(TAU),ph:rnd(9),st:'idle',t:rnd(1,3),wt:d.wt,mv:0,kx:0,kz:0,flash:0,slow:0,hx:x,hz:z,spawn:sp,b:isleAt(x,z)?.b||'home',pop:.1,wa:rnd(TAU)};if(sp)sp.f=f;foes.push(f);return f}
let spT=0,nightT=8;const isNight=()=>S.time>20.5||S.time<5;
function spawnStep(dt){
  if((spT-=dt)<0){spT=.4;for(const s of POI.spawns)if(!s.f&&s.until<T0){const d=hypot(s.x-p.x,s.z-p.z);if(d>16&&d<80)spawnFoe(s.t,s.x,s.z,s)}
    foes=foes.filter(f=>{if(f.boss)return true;const far=hypot(f.x-p.x,f.z-p.z)>115||(f.t0==='shade'&&!isNight());if(far&&f.spawn)f.spawn.f=null;return!far});
    for(const n of nodes)if(n.dead&&n.back<T0&&hypot(n.x-p.x,n.z-p.z)>25){n.dead=0;n.hp=n.max;setInst(n.b,n.i,inst(n))}}
  if(isNight()&&!boss&&!p.riding&&(nightT-=dt)<0){nightT=rnd(9,15);if(p.y>1&&foes.filter(f=>f.t0==='shade').length<3&&!FI.some(f=>f.lit&&hypot(f.x-p.x,f.z-p.z)<26)){const a=rnd(TAU),x=p.x+sin(a)*18,z=p.z+cos(a)*18;if(ground(x,z)>1){const f=spawnFoe('shade',x,z);f.st='chase';burst(x,f.y+1,z,14,[.4,.2,.6],3,.2,1)}}}
}
function moveFoe(f,vx,vz,dt){const nx=f.x+vx*dt,nz=f.z+vz*dt,g=ground(nx,nz),l=hypot(vx,vz)*dt;if(g<-.2||(l>1e-4&&(g-f.y)/l>1.7)||(!f.boss&&FI.some(q=>q.lit&&f.t0==='shade'&&hypot(q.x-nx,q.z-nz)<10)))return false;f.x=nx;f.z=nz;f.vx=vx;f.vz=vz;return true}
function foeStep(f,dt){
  if(f.pop<1)f.pop=min(1,f.pop+dt*4);f.flash-=dt;f.t-=0;if(f.slow>0){f.slow-=dt;dt*=.45}
  moveFoe(f,f.kx,f.kz,dt);const kd=Math.exp(-7*dt);f.kx*=kd;f.kz*=kd;
  const dx=p.x-f.x,dz=p.z-f.z,d=hypot(dx,dz),a=atan2(dx,dz),D=f.d,seen=d<D.see&&abs(p.y-f.y)<7&&!p.riding&&mode==='play';let v=0;f.vx=f.vz=0;
  if(f.boss)bossStep(f,dt,d,a);
  else switch(f.st){
    case'idle':f.t-=dt;if(seen){f.st='chase';if(!S.seen[f.t0]){S.seen[f.t0]=1;toast('遭遇：'+D.n)}break}if(f.t<0){f.t=rnd(2,5);f.wa=hypot(f.x-f.hx,f.z-f.hz)>9?atan2(f.hx-f.x,f.hz-f.z):rnd(TAU);f.go=Math.random()<.6}
      if(f.go){f.a+=clamp(angd(f.wa,f.a),-3*dt,3*dt);if(!moveFoe(f,sin(f.a)*D.v*.35,cos(f.a)*D.v*.35,dt))f.go=false;v=.45}break;
    case'chase':if(!seen&&d>D.see*1.7||p.riding||(p.state==='swim'&&d>4)){f.st='idle';f.t=1;break}f.a+=clamp(angd(a,f.a),-6*dt,6*dt);
      if(d<D.reach&&abs(p.y-f.y)<3+(D.shoot?9:0)){f.st='wind';f.t=0;break}moveFoe(f,sin(f.a)*D.v,cos(f.a)*D.v,dt);v=1;break;
    case'wind':f.t+=dt;if(f.t<f.wt*.75)f.a+=clamp(angd(a,f.a),-5*dt,5*dt);if(f.t>=f.wt){f.st='strike';f.t=.38;f.did=false;if(D.shoot){fire(f,a,13,D.dmg);f.did=true}else if(D.slam){zones.push({x:f.x+sin(f.a)*1.3,z:f.z+cos(f.a)*1.3,r:D.slam,t:0,d:.12,dmg:D.dmg,c:[1,.5,.3]});f.did=true}else sfx.swing()}break;
    case'strike':f.t-=dt;if(D.lunge)moveFoe(f,sin(f.a)*D.lunge,cos(f.a)*D.lunge,dt);if(!f.did&&d<(D.lunge?1.35:D.reach+.35)&&abs(p.y-f.y)<1.9&&(D.lunge||abs(angd(a,f.a))<1)){if(hurt(D.dmg,f.x,f.z))f.did=true}if(f.t<=0){f.st='rest';f.t=D.lunge?.9:.65}v=1.4;break;
    default:f.t-=dt;if(f.t<=0){f.st='chase';f.t=0}
  }
  if(!f.boss&&(f.st==='chase'||f.st==='idle'))for(const o of foes)if(o!==f&&!o.dead){const qx=f.x-o.x,qz=f.z-o.z,q=hypot(qx,qz),r=o.d.r*(o.d.s||1)+D.r;if(q<r&&q>.01){f.x+=qx/q*dt*3;f.z+=qz/q*dt*3}}
  f.mv=lerp(f.mv,min(1,v),.15);f.ph+=dt*(5+D.v*.9)*(v?1:.25)*(f.boss?.55:1);f.y=ground(f.x,f.z)+(f.hop||0);
}
function fire(f,a,sp,dmg,o={}){const y=f.y+(f.boss?2.6:1.3),d=hypot(p.x-f.x,p.z-f.z),t=d/sp;shots.push({x:f.x+sin(a)*f.d.r,y,z:f.z+cos(a)*f.d.r,vx:sin(a)*sp,vz:cos(a)*sp,vy:o.flat?-(y-f.y-1)/1.2:(p.y+.9-y)/max(.2,t),g:0,t:3,dmg,m:'orb',s:.32,c:[1,.5,.18],...o});sfx.shot()}

/* ---------- Boss ---------- */
function startBoss(k){
  const B=BOSS[k],s=SHR[k],f={t0:B.t,d:{r:B.r,v:B.v,s:B.s,n:B.n,dmg:B.dmg},boss:k,x:s.x,z:s.z,y:s.h,a:atan2(p.x-s.x,p.z-s.z),hp:B.hp*(1+S.cores.length*(k==='volcano'?0:.18)),ph:0,st:'intro',t:1.6,wt:1,mv:0,kx:0,kz:0,flash:0,slow:0,b:k,pop:.05,mi:0,q:0};
  f.max=f.hp;foes.push(f);boss=f;banner(B.n,'当心地面上的警示圈，空格可以跳过冲击波');sfx.roar();shake=1;burst(s.x,s.h+1,s.z,50,B.col,9,.3,4);
}
function endBoss(win){
  if(!boss)return;const k=boss.boss,B=BOSS[k],s=SHR[k];foes=foes.filter(f=>f!==boss&&!f.add);boss=null;zones=[];shots=shots.filter(q=>q.mine);rings=[];if(!win)return;
  shake=1.2;sfx.good();p.hp=maxHp();
  if(k==='volcano'){S.won=true;saveGame();setTimeout(()=>{if(mode!=='play')return;mode='end';unlock();$('endTxt').textContent=`烬龙沉睡，群岛的火重新安静下来。你用了 ${floor(S.play/60)} 分钟，击败 ${S.kills} 个敌人，找到 ${S.stars.length}/${POI.stars.length} 枚星屑和 ${S.chests.length}/${POI.chests.length} 个宝箱。岛还在，风也还在，你可以继续逛。`;$('end').hidden=false},2600);return}
  S.cores.push(k);S.have[B.have]=1;banner('获得 '+B.core,B.gift);toast(B.gift);saveGame();
}
function bossStep(f,dt,d,a){
  const B=BOSS[f.boss],s=SHR[f.boss],rage=f.hp<f.max*.5;f.hop=0;
  if(hypot(p.x-s.x,p.z-s.z)>62){toast(B.n+' 回到了沉睡中');return endBoss(false)}
  if(rage&&!f.raged){f.raged=1;sfx.roar();shake=.8;toast(B.n+' 被激怒了');for(let i=0;i<2;i++){const q=rnd(TAU),x=spawnFoe(B.adds,s.x+sin(q)*14,s.z+cos(q)*14);x.add=1;x.st='chase'}}
  const go=(n,t)=>{f.st=n;f.t=0;f.wt=t};
  if(f.st==='intro'||f.st==='rest'){f.t-=dt;if(f.t<=0)f.st='chase',f.q=0;return}
  if(f.st==='chase'){
    f.a+=clamp(angd(a,f.a),-2.8*dt,2.8*dt);f.q+=dt;f.mv=1;const nx=f.x+sin(f.a)*B.v*dt,nz=f.z+cos(f.a)*B.v*dt;if(d>B.r+1.6&&hypot(nx-s.x,nz-s.z)<24){f.x=nx;f.z=nz;f.vx=sin(f.a)*B.v;f.vz=cos(f.a)*B.v}
    if(f.q>(rage?.45:.9)){let m=B.moves[f.mi++%B.moves.length];if(d<4.5&&Math.random()<.4)m='slam';f.m=m;go('wind',{slam:.85,roots:.7,shock:.9,charge:.95,nova:.9,volley:.7,rain:.7,boulder:.8}[m]*(rage?.8:1));
      if(m==='slam')zones.push(f.z0={x:f.x+sin(a)*min(d,4.5),z:f.z+cos(a)*min(d,4.5),r:5.2,t:0,d:f.wt+.12,dmg:B.dmg,c:B.col,big:1})}
    return}
  if(f.st==='wind'){f.t+=dt;if(f.m!=='slam'&&f.t<f.wt*.8)f.a+=clamp(angd(a,f.a),-3*dt,3*dt);if(f.m==='shock')f.hop=sin(clamp(f.t/f.wt,0,1)*PI)*2.6;
    if(f.t<f.wt)return;f.st='strike';f.t=.5;f.did=false;
    switch(f.m){
      case'roots':for(let i=0;i<(rage?7:5);i++)zones.push({x:p.x+p.vx*.3*i+rnd(-2,2)*i*.6,z:p.z+p.vz*.3*i+rnd(-2,2)*i*.6,r:2.3,t:-i*.22,d:.75,dmg:B.dmg*.8,c:[.6,.9,.3],spike:1});break;
      case'shock':for(let i=0;i<(rage?2:1);i++)rings.push({x:f.x,z:f.z,r:1-i*8,v:13,max:27,dmg:B.dmg*.8,c:B.col});sfx.boom();shake=.7;burst(f.x,f.y+.2,f.z,26,[.85,.8,.7],7,.25);break;
      case'charge':f.t=.85;sfx.roar();break;
      case'nova':for(let i=0;i<(rage?18:13);i++)fire(f,f.a+i/(rage?18:13)*TAU,10,B.dmg*.6,{flat:1,c:B.col,s:.38});break;
      case'volley':for(let i=-2;i<=2;i++)fire(f,a+i*.17,15,B.dmg*.7,{s:.45});break;
      case'rain':for(let i=0;i<(rage?12:8);i++)zones.push({x:p.x+rnd(-8,8),z:p.z+rnd(-8,8),r:2.4,t:-i*.13,d:1,dmg:B.dmg*.7,c:[1,.45,.15],rain:1});break;
      case'boulder':{const t=max(.7,d/17),y=f.y+4;for(let i=0;i<(rage?3:1);i++){const q=a+(i?(i===1?.3:-.3):0);shots.push({x:f.x,y,z:f.z,vx:sin(q)*d/t,vz:cos(q)*d/t,vy:(p.y+.5-y)/t+9*t,g:18,t:4,dmg:B.dmg,m:'boulder',s:.95,boom:3.2})}sfx.swing();break}
    }return}
  if(f.st==='strike'){f.t-=dt;
    if(f.m==='charge'){const nx=f.x+sin(f.a)*22*dt,nz=f.z+cos(f.a)*22*dt;f.mv=1;f.ph+=dt*8;if(hypot(nx-s.x,nz-s.z)<23.5){f.x=nx;f.z=nz}else f.t=min(f.t,0);if(Math.random()<.5)burst(f.x,f.y+.2,f.z,2,[.95,.95,1],3,.25);if(!f.did&&d<B.r*B.s+.9&&p.y<f.y+3)f.did=hurt(B.dmg,f.x,f.z)}
    if(f.t<=0){f.st='rest';f.t=rage?.6:1}}
}
/* ---------- 弹道、警示圈、冲击波 ---------- */
function fxStep(dt){
  for(const z of zones){z.t+=dt;if(z.t>=z.d){z.dead=1;const y=ground(z.x,z.z);burst(z.x,y+.2,z.z,z.big?26:10,z.c,z.big?7:5,.2);if(z.big){shake=max(shake,.6);sfx.boom()}else sfx.chop();if(hypot(p.x-z.x,p.z-z.z)<z.r+.2&&p.y<y+2.2&&!p.riding)hurt(z.dmg,z.x,z.z)}}zones=zones.filter(z=>!z.dead);
  for(const r of rings){r.r+=r.v*dt;if(!r.mine&&!r.hit&&r.r>0&&abs(hypot(p.x-r.x,p.z-r.z)-r.r)<.7&&p.y<ground(p.x,p.z)+.75)r.hit=hurt(r.dmg,r.x,r.z)}rings=rings.filter(r=>r.r<r.max);
  for(const s of shots){s.t-=dt;s.vy-=s.g*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;const g=max(ground(s.x,s.z),0);
    if(s.mine){for(const f of foes)if(!f.dead&&hypot(f.x-s.x,f.z-s.z)<f.d.r*(f.d.s||1)+.35&&s.y>f.y-.3&&s.y<f.y+(f.boss?6:2.3)){hitFoe(f,s.dmg);s.t=0;break}}
    else if(hypot(p.x-s.x,p.z-s.z)<s.s+.45&&s.y>p.y-.3&&s.y<p.y+2){if(hurt(s.dmg,s.x-s.vx,s.z-s.vz))s.t=0}
    if(s.y<g){s.t=0;burst(s.x,g+.1,s.z,s.boom?22:4,s.c||[.8,.7,.6],s.boom?7:2.5,s.boom?.25:.1);if(s.boom){sfx.boom();shake=max(shake,.4);if(hypot(p.x-s.x,p.z-s.z)<s.boom&&p.y<g+2)hurt(s.dmg,s.x,s.z)}}}shots=shots.filter(s=>s.t>0);
  for(const b of bits){b.t-=dt;b.vy-=b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt}bits=bits.filter(b=>b.t>0);
  for(const f of floats){f.t-=dt;f.y+=1.5*dt}floats=floats.filter(f=>f.t>0);
  for(const f of fallers)f.k+=dt*1.25;fallers=fallers.filter(f=>{if(f.k>=1.15){burst(f.x+sin(f.a)*2.5,f.y+.6,f.z+cos(f.a)*2.5,12,[.45,.7,.35],3.5,.2);return false}return true});
  for(const a of arcs)a.t-=dt;arcs=arcs.filter(a=>a.t>0);shake=max(0,shake-dt*1.8);
  // 环境微粒
  const b=biome();if(b==='snow'&&p.y>4)for(let i=0;i<2;i++)bits.length<380&&bits.push({x:p.x+rnd(-16,16),y:p.y+rnd(6,12),z:p.z+rnd(-16,16),vx:1.4,vy:-2.4,vz:.6,c:[1,1,1],s:.07,t:4,g:0});
  if(b==='volcano'&&Math.random()<.35)bits.push({x:p.x+rnd(-18,18),y:p.y+rnd(0,4),z:p.z+rnd(-18,18),vx:.6,vy:1.6,vz:.3,c:[1,.5,.15],s:.07,t:2.5,g:0});
  if(b==='forest'&&isNight()&&Math.random()<.2)bits.push({x:p.x+rnd(-14,14),y:p.y+rnd(.5,3),z:p.z+rnd(-14,14),vx:rnd(-.4,.4),vy:.15,vz:rnd(-.4,.4),c:[.8,1,.4],s:.07,t:3,g:0});
  for(const q of POI.drafts)if(hypot(q.x-p.x,q.z-p.z)<170)for(let i=0;i<2;i++)if(Math.random()<.5&&bits.length<400){const a=rnd(TAU),r=rnd(1,q.r);bits.push({x:q.x+sin(a)*r,y:q.y+rnd(0,(q.top-q.y)*.7),z:q.z+cos(a)*r,vx:cos(a)*3,vy:12,vz:-sin(a)*3,c:[.95,1,1],s:.13,t:.9,g:0})}
}

/* ---------- 世界互动 ---------- */
function ring(b){
  sfx.bell(b.rank);b.sw=1;burst(b.x,b.y+b.h,b.z,10,[1,.85,.5],3,.12,1);if(S.bells||boss)return;
  ring.seq=ring.seq||[];if(b.rank===ring.seq.length){ring.seq.push(b.rank);toast(`钟声相和（${ring.seq.length}/4）`);if(ring.seq.length===4){S.bells=true;sfx.good();banner('封印解开','到祭坛前唤醒沉睡的守护者');saveGame()}}
  else{ring.seq=[];sfx.bad();toast('钟声乱了，沙地里钻出了东西');for(let i=0;i<2;i++){const a=rnd(TAU);const f=spawnFoe('scorp',b.x+sin(a)*6,b.z+cos(a)*6);f.st='chase'}}
}
function lightTotem(i){S.totems.push(i);sfx.good();const t=POI.totems[i];burst(t.x,t.y+2.6,t.z,24,[.5,1,.7],5,.16,2);toast(`古灯已点亮（${S.totems.length}/3）`);for(let k=0;k<3;k++){const a=k*TAU/3,f=spawnFoe(k?'slime':'guard',t.x+sin(a)*7,t.z+cos(a)*7);f.st='chase'}if(S.totems.length===3)banner('三灯齐明','林中祭坛的封印解开了');saveGame()}
const ready=k=>k==='forest'?S.totems.length===3:k==='desert'?S.bells:k==='snow'?true:S.cores.length===3;
function altar(k){
  if(S.cores.includes(k)||(k==='volcano'&&S.won&&!S.rematch))return say('祭坛',[k==='volcano'?'火山安睡着。你可以再次唤醒烬龙。':'岛心已被取走，祭坛安静下来。'],k==='volcano'?()=>startBoss(k):null);
  if(!ready(k))return say('碑文',k==='forest'?['“三盏古灯沉睡在林中。灯亮，王醒。”','古灯会发出淡淡的绿色光柱，点灯时小心埋伏。']:k==='desert'?['“四钟环立，高矮不一。”','“让声音从最矮的钟升起，一路攀到最高。”（用武器敲钟）']:['“林、风、霜，三心归位，火之主方肯睁眼。”',`你已带来 ${S.cores.length} 枚岛心，还差 ${3-S.cores.length} 枚。`]);
  startBoss(k);
}
const NPC={
  yue(){if(!S.met.yue)return say('阿岳',['醒啦？昨夜风暴把你的船拍碎在沙滩上，你命真大。','这片群岛有五座大岛。林、风、霜三座岛上各有一位守护者，守着一枚岛心。','火山这些天一直在喘气。听老人说，把三枚岛心带到火口，就能让底下那位重新睡去。','先去哪儿随你，海又没有门。只是得有条船：木头 12、纤维 6，扎只木筏就够了。纤维去割水边的芦苇。','按 Tab 打开背包做东西，按 M 看地图。这两瓶药水你拿着。'],()=>{S.met.yue=1;inv('potion',2);S.track='raft';saveGame()});
    say('阿岳',[S.won?'火山安静了，我今晚能睡个好觉。谢谢你。':pick(['海上累了就按 R，木筏会自己漂过来。我也不知道为什么。','黄色的星屑大多在高处。每三枚能让你更结实一点。','入夜后有黑影游荡，营火边最安全。','看见打着旋的风柱没有？有滑翔伞的话，它能把你送上天。','陡坡也能爬，只要体力撑得住。'])])},
  he(){if(!S.side.he)return say('青禾',['嘘，别踩那片苔。我在配一种浓药，还缺 10 颗浆果。','帮我采来，方子就分你一份。'],()=>{S.side.he=1;S.track='he'});
    if(S.side.he===1){if(S.inv.berry>=10)return say('青禾',['够了够了！看好：先碾，再滤，最后加一点海盐。','以后你的药水效果会好得多。这枚星屑也给你。'],()=>{S.inv.berry-=10;S.side.he=2;S.bonus++;sfx.good();banner('学会浓缩药方','药水回复 50 → 90，星屑 +1');saveGame()});return say('青禾',[`还差 ${10-S.inv.berry} 颗浆果。红果子的矮灌木就是。`])}
    say('青禾',['林子深处的三盏古灯，是给老树王守夜的。点亮它们，它就会醒。'])},
  luo(){openShop()},
  bai(){if(!S.side.bai)return say('老柏',['山上的狼越来越凶，猎户都不敢出门了。','你要是能放倒 5 头霜狼，我这件斗篷就归你。没它可上不了山顶。'],()=>{S.side.bai=1;S.wolves=0;S.track='bai'});
    if(S.side.bai===1){if(S.wolves>=5)return say('老柏',['我在这儿都听见狼嚎少了。说到做到，斗篷拿去。'],()=>{S.side.bai=2;S.have.cloak=1;S.bonus++;sfx.good();banner('获得御寒斗篷','高山严寒不再伤你，星屑 +1');saveGame()});return say('老柏',[`还差 ${5-S.wolves} 头。它们扑过来之前会先压低身子，那时翻滚躲开。`])}
    say('老柏',['沿盘山道走能到山顶，半山腰有处旧营火。山顶那头巨兽冲起来停不住，绕着它打。'])}
};
function rest(f){
  if(!f.lit){S.fires.push(f.i);sfx.good();banner('点燃 '+f.name,'可在地图上传送到这里')}else toast('休息了一会儿，生命回满');
  S.fire=f.i;p.hp=maxHp();p.st=maxSt();if(isNight()){S.time=6.5;banner('天亮了',f.name)}FI=allFires();burst(f.x,f.y+.8,f.z,16,[1,.6,.2],3,.12,-1);saveGame();
}
let act=null;
function findAct(){
  let b=null,bd=99;const t=(x,z,r,label,fn,pri=0)=>{const d=hypot(x-p.x,z-p.z);if(d<r&&d-pri<bd){bd=d-pri;b={label,fn}}};
  if(p.riding)return{label:'下船',fn:board};
  for(const n of POI.npcs)t(n.x,n.z,3,'和'+n.name+'交谈',NPC[n.id],2);
  for(const f of FI)t(f.x,f.z,2.8,f.lit?'休息':'点燃营火',()=>rest(f));
  POI.chests.forEach((c,i)=>{if(!S.chests.includes(i))t(c.x,c.z,2.4,'打开宝箱',()=>openChest(i),1)});
  if(!boss){POI.totems.forEach((c,i)=>{if(!S.totems.includes(i))t(c.x,c.z,2.8,'点亮古灯',()=>lightTotem(i),1)});
    for(const k in SHR){const c=SHR[k];if(!S.cores.includes(k))t(c.x,c.z,3.6,ready(k)?(k==='volcano'?'献上岛心，唤醒烬龙':'唤醒守护者'):'阅读碑文',()=>altar(k))}}
  if(S.raft)t(S.raft.x,S.raft.z,5,'登上木筏',board);
  for(const n of near9(p.x,p.z))if(!n.dead&&NODE[n.t]?.hand)t(n.x,n.z,2.2,NODE[n.t].hand,()=>{take(n);burst(n.x,n.y+.5,n.z,6,[.6,.8,.4],2,.1)});
  return b;
}
function openChest(i){S.chests.push(i);const c=POI.chests[i];sfx.good();burst(c.x,c.y+.8,c.z,20,[1,.88,.35],4,.13,3);const b=c.I.b,L=[['potion',2],['arrow',12],[b==='home'?'hide':'ore',b==='home'?3:4],[b==='forest'||b==='home'?'fiber':'crystal',b==='forest'||b==='home'?5:2]];const k=i%4;inv(...L[k]);inv(...L[(k+1)%4]);saveGame()}
function starStep(){POI.stars.forEach((s,i)=>{if(!S.stars.includes(i)&&hypot(s.x-p.x,s.z-p.z)<1.8&&abs(s.y+1.2-p.y-.8)<2.4){S.stars.push(i);const u=shards()%3===0;sfx.good();burst(s.x,s.y+1.3,s.z,24,[1,.9,.35],5,.14,3);if(u){p.hp=maxHp();banner('你变强了','生命上限 +12，体力上限 +10')}else toast(`星屑 ${shards()%3}/3，集满 3 枚提升上限`);saveGame()}})}
let curI=null,revT=0;
function exploreStep(dt){
  const I=isleAt(p.x,p.z);if(I!==curI){curI=I;if(I&&ground(p.x,p.z)>0){if(!S.seen['I'+I.id]){S.seen['I'+I.id]=1;banner(I.name,I.sub||'地图上没有名字的小地方')}}else curI=null}
  if((revT-=dt)<0){revT=.5;const R=20,s=S.reveal.padEnd(R*R,'0').split('');let ch=false;for(let j=0;j<R;j++)for(let i=0;i<R;i++)if(s[j*R+i]==='0'&&hypot((i+.5)*64-HALF-p.x,(j+.5)*64-HALF-p.z)<105){s[j*R+i]='1';ch=true}if(ch){S.reveal=s.join('');fogImg=null}}
}
/* 目标日志：全部并行，没有先后 */
function goals(){
  const g=[],n=(id,t,s,o)=>g.push({id,t,s,x:o?.x,z:o?.z}),c=S.cores;
  if(!S.met.yue)n('yue','和营火旁的阿岳聊聊','靠近后按 E',POI.npcs[0]);
  if(!S.have.raft)n('raft','造一只木筏',`木头 ${min(12,S.inv.wood)}/12，纤维 ${min(6,S.inv.fiber)}/6${canPay(RECIPES[0].c)?'，材料够了，按 Tab 制作':''}`);
  if(!c.includes('forest')){const u=POI.totems.map((t,i)=>[t,i]).filter(q=>!S.totems.includes(q[1])).sort((a,b)=>hypot(a[0].x-p.x,a[0].z-p.z)-hypot(b[0].x-p.x,b[0].z-p.z))[0];n('forest','苍林之心',u?`点亮林中古灯 ${S.totems.length}/3`:'到祭坛唤醒老树王',u?u[0]:SHR.forest)}
  if(!c.includes('desert'))n('desert','风蚀之心',S.bells?'到祭坛唤醒砂岩巨像':'解开四座石钟的次序',SHR.desert);
  if(!c.includes('snow'))n('snow','霜脊之心','登上雪山之巅'+(S.have.cloak?'':'，最好先弄到御寒斗篷'),SHR.snow);
  if(!S.won)n('volcano','让火山安睡',c.length<3?`集齐岛心 ${c.length}/3`:'到火山口的祭坛献上岛心',SHR.volcano);
  if(S.side.he===1)n('he','青禾的药方',`浆果 ${min(10,S.inv.berry)}/10`,POI.npcs[1]);if(S.side.bai===1)n('bai','老柏的委托',`击败霜狼 ${min(5,S.wolves)}/5`,POI.npcs[3]);
  if(S.stars.length<POI.stars.length)n('stars','寻找星屑',`${S.stars.length}/${POI.stars.length}，多在高处发光`);
  if(S.chests.length<POI.chests.length)n('chests','寻找宝箱',`${S.chests.length}/${POI.chests.length}`);
  return g;
}
const tracked=()=>{const g=goals();let t=g.find(q=>q.id===S.track);if(!t&&g[0]){t=g[0];S.track=t.id}return t};
function cycle(){const g=goals();if(!g.length)return;S.track=g[(g.findIndex(q=>q.id===S.track)+1)%g.length].id;sfx.ui()}

/* ---------- 面板 ---------- */
let locked=false,lockFail=false;
function relock(){if(!touch&&!lockFail&&mode==='play'){try{const r=canvas.requestPointerLock();r&&r.catch&&r.catch(()=>{})}catch{lockFail=true}}}
function unlock(){for(const k in keys)keys[k]=false;joy.x=joy.y=0;if(document.pointerLockElement)document.exitPointerLock()}
function open(n){if(mode!=='play'&&mode!=='panel')return;if(panel)$(panel).hidden=true;panel=n;mode='panel';unlock();$(n).hidden=false;sfx.ui();if(n==='bag')renderBag();if(n==='map')renderMap();if(n==='pause')$('bMute').textContent='声音：'+(muted?'关':'开')}
function close(){if(!panel)return;$(panel).hidden=true;panel=null;mode='play';sfx.ui();relock()}
const toggle=n=>panel===n?close():open(n);
function renderBag(){
  $('items').innerHTML=Object.keys(ITEM).map(k=>`<li><span>${ITEM[k]}</span><b>${S.inv[k]}</b></li>`).join('');
  $('gear').textContent=[['木剑','铁剑','晶钢剑'][tier()]+`（攻击 ${atkDmg()}）`,S.have.armor2?'鳞铁甲':S.have.armor1?'皮甲':'布衣',S.have.cloak&&'御寒斗篷',S.have.axe&&'石斧',S.have.bow&&'猎弓',S.have.glider&&'滑翔伞',S.have.boots&&'疾风靴',S.have.frost&&'霜刃'].filter(Boolean).join('，')+`。星屑 ${shards()}，生命上限 ${maxHp()}，体力上限 ${maxSt()}。`;
  $('recipes').innerHTML=RECIPES.map((r,i)=>{const own=!r.many&&S.have[r.id],lock=r.need&&!S.have[r.need],full=r.id==='camp'&&S.camps.length>=6;return`<button id="rc-${r.id}" data-i="${i}" ${own||lock||full||!canPay(r.c)?'disabled':''} class="${own?'own':''}"><b>${r.n}</b><span>${r.d}</span><em>${own?'已拥有':Object.entries(r.c).map(([k,n])=>`<i class="${S.inv[k]>=n?'':'no'}">${ITEM[k]} ${S.inv[k]}/${n}</i>`).join('')}</em></button>`}).join('');
}
function craft(i){const r=RECIPES[i];if(!canPay(r.c)||(!r.many&&S.have[r.id]))return;
  if(r.id==='camp'){if(p.riding||ground(p.x,p.z)<1||slopeAt(p.x,p.z)>.8||FLATS.slice(0,4).some(f=>hypot(f.x-p.x,f.z-p.z)<f.r))return toast('这里没法搭营火');pay(r.c);S.camps.push([p.x+sin(p.a)*2,p.z+cos(p.a)*2]);FI=allFires();S.fire=99+S.camps.length;toast('营火搭好了')}
  else{pay(r.c);if(r.many)S.inv[r.id]+=r.many;else S.have[r.id]=1;if(r.id==='raft')toast('到岸边按 R 唤来木筏');toast('做好了：'+r.n)}
  sfx.good();renderBag();saveGame()}
const SHOP=[{n:'箭 ×15',c:{ore:2},f(){inv('arrow',15)}},{n:'药水 ×2',c:{crystal:1},f(){inv('potion',2)}},{n:'兽皮 ×3',c:{ore:3},f(){inv('hide',3)}},{n:'晶石 ×2',c:{hide:4},f(){inv('crystal',2)}},{n:'星屑',c:{crystal:6},max:3,f(){S.shopStar++;S.bonus++;if(shards()%3===0)banner('你变强了','生命上限 +12，体力上限 +10')}}];
function openShop(){open('shop');renderShop()}
function renderShop(){$('goods').innerHTML=SHOP.map((g,i)=>`<button id="sh-${i}" data-i="${i}" ${!canPay(g.c)||(g.max&&S.shopStar>=g.max)?'disabled':''}><b>${g.n}</b><em>${g.max?`<i>剩 ${g.max-S.shopStar} 件</i>`:''}${Object.entries(g.c).map(([k,n])=>`<i class="${S.inv[k]>=n?'':'no'}">${ITEM[k]} ${S.inv[k]}/${n}</i>`).join('')}</em></button>`).join('')}
/* 地图 */
let fogImg=null;
function mapBase(){if(fogImg)return fogImg;const c=document.createElement('canvas');c.width=c.height=640;const x=c.getContext('2d');x.drawImage(mapImg,0,0,640,640);const f=document.createElement('canvas');f.width=f.height=20;const y=f.getContext('2d'),d=y.createImageData(20,20);for(let i=0;i<400;i++){d.data.set([14,52,66,S.reveal[i]==='1'?0:248],i*4)}y.putImageData(d,0,0);x.imageSmoothingEnabled=true;x.drawImage(f,0,0,640,640);return fogImg=c}
const rev=(x,z)=>S.reveal[clamp(floor((z+HALF)/64),0,19)*20+clamp(floor((x+HALF)/64),0,19)]==='1';
function icons(x,sx,sz,k,big){ // sx/sz: 世界到画布
  const dot=(o,c,r,sh)=>{const a=sx(o.x),b=sz(o.z);x.fillStyle=c;x.strokeStyle='#0b2c38';x.lineWidth=k;x.beginPath();if(sh==='d'){x.moveTo(a,b-r);x.lineTo(a+r,b);x.lineTo(a,b+r);x.lineTo(a-r,b);x.closePath()}else if(sh==='s')x.rect(a-r*.8,b-r*.8,r*1.6,r*1.6);else x.arc(a,b,r,0,TAU);x.stroke();x.fill()};
  POI.chests.forEach((c,i)=>{if(!S.chests.includes(i)&&rev(c.x,c.z)&&hypot(c.x-p.x,c.z-p.z)<(big?1e9:60)&&(S.seen['c'+i]||hypot(c.x-p.x,c.z-p.z)<45)){S.seen['c'+i]=1;dot(c,'#e2a25a',4*k,'s')}});
  POI.stars.forEach((c,i)=>{if(!S.stars.includes(i)&&(S.seen['s'+i]||hypot(c.x-p.x,c.z-p.z)<70)){S.seen['s'+i]=1;dot(c,'#ffe14d',4*k,'d')}});
  for(const f of FI)if(f.lit)dot(f,'#ff6b4a',5*k);for(const n of POI.npcs)if(rev(n.x,n.z))dot(n,'#fff',3.5*k);if(S.raft)dot(S.raft,'#b98a58',4*k,'s');
  const t=tracked();if(t&&t.x!==undefined){dot(t,'#7df0ff',7*k,'d')}
  const a=sx(p.x),b=sz(p.z);x.save();x.translate(a,b);x.rotate(PI-p.a);x.fillStyle='#fff';x.strokeStyle='#0b2c38';x.lineWidth=2*k;x.beginPath();x.moveTo(0,-8*k);x.lineTo(5.5*k,6*k);x.lineTo(0,3*k);x.lineTo(-5.5*k,6*k);x.closePath();x.stroke();x.fill();x.restore();
}
function renderMap(){const c=$('mapC'),x=c.getContext('2d'),s=c.width/(HALF*2),q=v=>(v+HALF)*s;x.drawImage(mapBase(),0,0,c.width,c.width);x.textAlign='center';x.font='600 38px "PingFang SC","Microsoft YaHei",sans-serif';for(const I of ISLES)if(S.seen['I'+I.id]){x.lineWidth=5;x.strokeStyle='#0b2c38';x.fillStyle='#fff';x.strokeText(I.name,q(I.x),q(I.z)-I.r*s*.35);x.fillText(I.name,q(I.x),q(I.z)-I.r*s*.35)}icons(x,q,q,2.6,true);
  $('goalList').innerHTML=goals().map(g=>`<button id="gl-${g.id}" data-g="${g.id}" class="${g.id===S.track?'on':''}"><b>${g.t}</b><span>${g.s}</span></button>`).join('')||'<p>群岛的事都办完了。</p>'}
function mapClick(e){const r=$('mapC').getBoundingClientRect(),x=(e.clientX-r.left)/r.width*HALF*2-HALF,z=(e.clientY-r.top)/r.height*HALF*2-HALF,f=FI.filter(f=>f.lit).map(f=>[hypot(f.x-x,f.z-z),f]).sort((a,b)=>a[0]-b[0])[0];if(!f||f[0]>42)return;
  if(boss||foes.some(q=>q.st!=='idle'&&!q.dead&&hypot(q.x-p.x,q.z-p.z)<22))return toast('附近有敌人，不能传送');place(f[1].x+1.9,f[1].z+1.9);foes=foes.filter(q=>{if(q.spawn)q.spawn.f=null;return false});sfx.good();close();banner(f[1].name)}
const mini=$('mini'),mx2=mini.getContext('2d');
function drawMini(){const R=mini.width/2,s=R/95,x=mx2;x.save();x.clearRect(0,0,R*2,R*2);x.beginPath();x.arc(R,R,R-2,0,TAU);x.clip();x.fillStyle='#1c6480';x.fillRect(0,0,R*2,R*2);const k=s*HALF*2/N;x.imageSmoothingEnabled=true;x.drawImage(mapImg,R-(p.x+HALF)*s,R-(p.z+HALF)*s,N*k,N*k);icons(x,v=>R+(v-p.x)*s,v=>R+(v-p.z)*s,1.7,false);
  x.fillStyle='#ff4a4a';for(const f of foes)if(!f.dead&&f.st!=='idle'){x.beginPath();x.arc(R+(f.x-p.x)*s,R+(f.z-p.z)*s,5,0,TAU);x.fill()}
  const t=tracked();if(t&&t.x!==undefined){const d=hypot(t.x-p.x,t.z-p.z);if(d>90){const a=atan2(t.x-p.x,t.z-p.z);x.fillStyle='#7df0ff';x.beginPath();x.arc(R+sin(a)*(R-14),R+cos(a)*(R-14),8,0,TAU);x.fill()}}x.restore();x.strokeStyle='#fff';x.lineWidth=4;x.beginPath();x.arc(R,R,R-3,0,TAU);x.stroke()}

/* ---------- 渲染 ---------- */
const ov=$('ov'),ox=ov.getContext('2d');let VW,VH,DP,VP;
function resize(){DP=min(devicePixelRatio||1,quality==='low'?1:1.6)*scale;VW=innerWidth;VH=innerHeight;canvas.width=max(1,VW*DP);canvas.height=max(1,VH*DP);const d=min(2,devicePixelRatio||1);ov.width=VW*d;ov.height=VH*d;ox.setTransform(d,0,0,d,0,0)}
const L3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const SKYS={day:{s:[.8,.73,.56],a:[.5,.58,.68],g:[.36,.35,.33],f:[.72,.88,.95],t:[.2,.53,.88]},dusk:{s:[.95,.5,.28],a:[.44,.4,.52],g:[.3,.25,.28],f:[.98,.68,.52],t:[.33,.36,.66]},night:{s:[.2,.28,.42],a:[.24,.31,.48],g:[.13,.16,.26],f:[.1,.18,.31],t:[.02,.06,.16]}};
function sky(){const a=(S.time-6)/24*TAU,e=sin(a),dir=[cos(a)*.8,e,.42],l=hypot(...dir),sd=dir.map(v=>v/l),dw=ss(.04,.36,e),nw=ss(-.02,-.26,e),o={};for(const k of'sagft')o[k]=L3(L3(SKYS.dusk[k],SKYS.day[k],dw),SKYS.night[k],nw);
  const up=e>-.06;o.sd=sd;o.L=up?sd:sd.map(v=>-v);if(o.L[1]<.22){const q=[o.L[0],.22,o.L[2]],m=hypot(...q);o.L=q.map(v=>v/m)}const k=up?ss(-.06,.08,e):ss(-.06,-.16,e);o.s=o.s.map(v=>v*k);o.n=nw;
  const v=clamp(1-(hypot(cam.x-VOLC.x,cam.z-VOLC.z)-VOLC.r)/90,0,1)*.45;o.f=L3(o.f,[.62*(1-nw*.6),.36*(1-nw*.6),.3*(1-nw*.4)],v);const w=clamp(1-(hypot(cam.x-SNOW.x,cam.z-SNOW.z)-SNOW.r)/90,0,1);o.near=lerp(170,90,max(w,v));o.far=lerp(680,480,max(w,v));return o}
let gx=1e9,gz=1e9,grassB=null;
function grassStep(){
  if(hypot(cam.tx-gx,cam.tz-gz)<5&&grassB)return;gx=cam.tx;gz=cam.tz;const st=quality==='low'?2:1.2,R=quality==='low'?30:42,D=[];const i0=floor((gx-R)/st),i1=ceil((gx+R)/st),j0=floor((gz-R)/st),j1=ceil((gz+R)/st);
  for(let i=i0;i<i1;i++)for(let j=j0;j<j1;j++){const r=h2(i,j),r2=h2(i+999,j),x=(i+r)*st,z=(j+r2)*st;if(hypot(x-gx,z-gz)>R)continue;const h=ground(x,z);if(h<2.9)continue;const I=isleAt(x,z);if(!I||I.b==='volcano'||(I.b==='snow'&&h>14)||(I.b==='desert'&&r<.75))continue;if(slopeAt(x,z)>.75||pathAt(x,z)[0]>.45)continue;const n=vn(x*.08,z*.08);if(n<.25)continue;
    const c=I.b==='forest'?[.3,.58,.28]:I.b==='desert'?[.85,.7,.36]:I.b==='snow'?[.62,.74,.62]:[.5+n*.18,.76,.3],k=.85+r2*.35;D.push(...xf(x,h-.03,z,0,r*9,0,.55+r*.6),c[0]*k,c[1]*k,c[2]*k,0)}
  if(!grassB)grassB=batch(M.grass.g,D.length?D:new Float32Array(16));else{gl.bindBuffer(gl.ARRAY_BUFFER,grassB.ib);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(D),gl.DYNAMIC_DRAW)}grassB.n=D.length/16;
}
function camera(dt){
  const ty=(p.riding?1.6:p.state==='swim'?1.4:1.55),D=(p.riding?13:p.state==='glide'?12:boss?12:8)*(VW<VH?1.15:1);cam.d+=(D-cam.d)*min(1,dt*3);if(!cam.x&&!cam.z){cam.tx=p.x;cam.ty=p.y+ty;cam.tz=p.z}
  const k=1-Math.exp(-14*dt);cam.tx=lerp(cam.tx??p.x,p.x,k);cam.tz=lerp(cam.tz??p.z,p.z,k);cam.ty=lerp(cam.ty??p.y,p.y+ty,1-Math.exp(-9*dt));
  const cp=cos(cam.pitch);let d=cam.d,x,y,z;for(let i=0;i<9;i++){x=cam.tx-sin(cam.yaw)*cp*d;z=cam.tz-cos(cam.yaw)*cp*d;y=cam.ty+sin(cam.pitch)*d;if(y>max(ground(x,z),0)+.4)break;d*=.85}
  y=max(y,max(ground(x,z),0)+.45);cam.x=x;cam.y=y;cam.z=z;let f=[cam.tx-x,cam.ty+.35-y,cam.tz-z];const l=hypot(...f);cam.f=f.map(v=>v/l);
}
function emitWorld(t){
  const C=[cam.x,cam.z],vis=(o,r=260)=>hypot(o.x-C[0],o.z-C[1])<r;
  if(mode!=='title')drawHero(p,t);for(const f of foes)if(!f.dead)drawFoe(f,t);
  if(S.raft&&S.have.raft){const r=S.raft,m=xf(r.x,sin(T0*1.6)*.08-.02,r.z,sin(T0*1.3)*.03-raftV*.003,r.a,sin(T0*1.1)*.04);emit(M.raft,m);emit(M.sail,mul(m,xf(0,0,.5,0,0,0,1,1,1+raftV*.05)))}
  for(const f of FI)if(vis(f)){emit(M.fire,xf(f.x,f.y,f.z));if(f.lit){const k=1+sin(t*9+f.x)*.12;emit(M.flame,xf(f.x,f.y+.12,f.z,0,t*2,0,1,k,1));emit(M.flame,xf(f.x+.12,f.y+.1,f.z-.1,.1,-t*3,0,.6,.7*k,.6));if(Math.random()<.08&&vis(f,60))bits.push({x:f.x,y:f.y+1,z:f.z,vx:rnd(-.3,.3),vy:2,vz:rnd(-.3,.3),c:[1,.6,.2],s:.06,t:1,g:-.5})}}
  for(const n of POI.npcs)if(vis(n)){const d=hypot(p.x-n.x,p.z-n.z),a=d<7?atan2(p.x-n.x,p.z-n.z):n.a;n.ra=(n.ra??a)+angd(a,n.ra??a)*.08;const m=xf(n.x,n.y+abs(sin(t*1.6+n.x))*.03,n.z,0,n.ra),c=hex(n.col);emit(M.npc,m,...c);emit(M[{yue:'hat',he:'bun',luo:'hood',bai:'beard'}[n.id]],m);if(n.id==='bai')emit(M.hood,m,.5,.42,.36)}
  POI.totems.forEach((o,i)=>{if(vis(o,400)){emit(M.totem,xf(o.x,o.y,o.z,0,i));if(S.totems.includes(i))emit(M.lamp,xf(o.x,o.y+sin(t*2)*.06,o.z))}});
  for(const b of POI.bells)if(vis(b,350)){b.sw=max(0,(b.sw||0)-.012);emit(M.pillar,xf(b.x,b.y-.3,b.z,0,0,0,.72,b.h,.72),.78,.55,.38);emit(M.bell,xf(b.x,b.y+b.h,b.z,sin(t*14)*.25*b.sw))}
  for(const o of POI.pillars)if(vis(o,420)){const c={forest:[.55,.64,.55],desert:[.88,.62,.42],snow:[.72,.82,.92],volcano:[.32,.28,.33]}[o.k];emit(M.pillar,xf(o.x,o.y-.3,o.z,0,o.ry,0,.9,o.h,.9),...c)}
  for(const k in SHR){const o=SHR[k];if(vis(o,420)){if(boss?.boss!==k)emit(M.altar,xf(o.x,o.h-.05,o.z));const c=BOSS[k].col;if(!S.cores.includes(k)&&k!=='volcano'&&boss?.boss!==k)emit(M.core,xf(o.x,o.h+1.9+sin(t*1.5)*.12,o.z,0,t),c[0]*1.3,c[1]*1.3,c[2]*1.3,.25)}}
  POI.chests.forEach((c,i)=>{if(vis(c,170)){const o=S.chests.includes(i),m=xf(c.x,c.y-.05,c.z,0,c.a);emit(M.chest,m);emit(M.lid,mul(m,xf(0,.55,-.31,o?-1.7:0)))}});
  POI.stars.forEach((s,i)=>{if(!S.stars.includes(i)&&vis(s,420))emit(M.star,xf(s.x,s.y+1.4+sin(t*2+i)*.15,s.z,0,t*1.5,0,1.15))});
  if(vis(CAMP)){emit(M.tent,xf(CAMP.x-6,CAMP.h-.05,CAMP.z-3,0,.9));emit(M.crate,xf(CAMP.x+6.5,CAMP.h,CAMP.z+2.5,0,.4));emit(M.crate,xf(CAMP.x+6.9,CAMP.h,CAMP.z+3.7,0,1.1,0,.8));emit(M.wreck,xf(WRECK[0],ground(...WRECK)+.1,WRECK[1],.08,2.2,.12))}
  if(vis(VOLC,520))emit(M.lava,xf(VOLC.x,30.3,VOLC.z));
  for(const s of shots){const a=atan2(s.vx,s.vz);if(s.m==='arrow')emit(M.arrow,xf(s.x,s.y,s.z,-atan2(s.vy,hypot(s.vx,s.vz)),a,0,1.3));else if(s.m==='boulder')emit(M.boulder,xf(s.x,s.y,s.z,t*6,a,0,s.s));else emit(M.orb,xf(s.x,s.y,s.z,0,0,0,s.s),...s.c.map(v=>v*1.1))}
  for(const f of fallers){const k=min(1,f.k)**2.4*1.5;emit(M.fall[f.t],mul(xf(f.x,f.y,f.z,0,f.a),mul(xf(0,0,0,k),xf(0,0,0,0,f.ry-f.a,0,f.s*(f.k>1?1-(f.k-1)*5:1)))))}
  // 半透明特效
  for(const z of zones)if(z.t>0){const y=ground(z.x,z.z)+.14,k=clamp(z.t/z.d,0,1);emit(M.rim,xf(z.x,y+.02,z.z,0,0,0,z.r),1,.35,.2,.95);emit(M.disc,xf(z.x,y,z.z,0,0,0,z.r*k,1,z.r*k),1,.3,.15,.42);if(z.rain&&k>.3)emit(M.bit,xf(z.x,y+(1-k)*26,z.z,t*5,0,0,.55),1,.55,.15,1)}
  for(const r of rings)if(r.r>0){const a=1-r.r/r.max;emit(M.wall,xf(r.x,ground(r.x,r.z)+.05,r.z,0,0,0,r.r,.85,r.r),...r.c,.35+a*.5)}
  for(const a of arcs)emit(M.arc,xf(a.x,a.y,a.z,a.n===2?1.2:a.n?.25:-.2,a.a+(a.n===1?.3:-.3),0,1),1,1,.88,a.t/.16*.75);
  for(const b of bits)emit(M.bit,xf(b.x,b.y,b.z,b.t*5,b.t*3,0,b.s*min(1,b.t*4)),...b.c,.95);
  const beam=(o,c,y,al,r=.9)=>emit(M.wall,xf(o.x,y,o.z,0,0,0,r,90,r),...c,al*clamp((hypot(o.x-cam.x,o.z-cam.z)-5)/22,0,1));
  for(const k in SHR)if(!S.cores.includes(k)&&boss?.boss!==k&&!(k==='volcano'&&S.won))beam(SHR[k],BOSS[k].col,SHR[k].h,ready(k)?.32:.12,1.1);
  if(!S.cores.includes('forest'))POI.totems.forEach((o,i)=>{if(!S.totems.includes(i))beam(o,[.5,1,.7],o.y,.17,.45)});
  POI.stars.forEach((s,i)=>{if(!S.stars.includes(i)&&vis(s,130))beam(s,[1,.9,.4],s.y,.14,.25)});
}
function render(dt){
  const k=sky(),t=T0;for(const m of dyn)m.c=0;for(const m of fxs)m.c=0;emitWorld(t);upload(dyn);upload(fxs);grassStep();
  const sh=shake*shake*.35,e=[cam.x+rnd(-sh,sh),cam.y+rnd(-sh,sh),cam.z+rnd(-sh,sh)],V=look(e,cam.f,[0,1,0]),fov=VW<VH?1.15:.98,as=VW/VH;VP=mul4(persp(fov,as,.15,1500),V);
  const R=58,tx=cam.tx+cam.f[0]*26,tz=cam.tz+cam.f[2]*26,L=k.L,lv=look([0,0,0],L.map(v=>-v),[0,1,.01]),g=R*2/SHN,cy=cam.ty;let a=lv.right[0]*tx+lv.right[1]*cy+lv.right[2]*tz,b=lv.up[0]*tx+lv.up[1]*cy+lv.up[2]*tz;const c0=-(L[0]*tx+L[1]*cy+L[2]*tz);
  const da=round(a/g)*g-a,db=round(b/g)*g-b,ce=[tx+lv.right[0]*da+lv.up[0]*db+L[0]*120,cy+lv.right[1]*da+lv.up[1]*db+L[1]*120,tz+lv.right[2]*da+lv.up[2]*db+L[2]*120],LVP=mul4(ortho(R,1,280),look(ce,L.map(v=>-v),[0,1,.01]));
  const pls=planes(VP),inV=(x,y,z,r)=>pls.every(q=>q[0]*x+q[1]*y+q[2]*z+q[3]>-r);
  const idn=()=>{gl.vertexAttrib4f(3,1,0,0,0);gl.vertexAttrib4f(4,0,1,0,0);gl.vertexAttrib4f(5,0,0,1,0);gl.vertexAttrib4f(6,1,1,1,0)};
  // 阴影
  gl.bindFramebuffer(gl.FRAMEBUFFER,shFB);gl.viewport(0,0,SHN,SHN);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,3);PD.use({uVP:LVP,uTime:t,uSway:0});
  if(quality!=='low'||1){idn();for(const c of chunks)if(hypot(c.x-tx,c.z-tz)<R+c.r+20){gl.bindVertexArray(c.v);gl.drawArrays(gl.TRIANGLES,0,c.n)}for(const q of batches)if(!q.small&&hypot(q.I.x-tx,q.I.z-tz)<q.I.r+R+20){PD.use({uSway:q.sway});gl.bindVertexArray(q.v);gl.drawArraysInstanced(gl.TRIANGLES,0,q.g.n,q.n)}PD.use({uSway:0});drawDyn(dyn)}
  gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(...k.f,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  let pl=[0,-99,0,1],bd=60;for(const f of FI)if(f.lit){const d=hypot(f.x-cam.tx,f.z-cam.tz);if(d<bd){bd=d;pl=[f.x,f.y+1.2,f.z,13]}}if(hypot(cam.tx-VOLC.x,cam.tz-VOLC.z)<60)pl=[VOLC.x,30,VOLC.z,48];
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shTex);const U={uVP:VP,uLVP:LVP,uSh:0,uSun:L,uSunC:k.s,uAmb:k.a,uGnd:k.g,uFog:k.f,uFogR:[k.near,k.far],uCam:e,uTime:t,uSway:0,uUnlit:0,uPL:pl};PM.use(U);idn();
  for(const c of chunks)if(hypot(c.x-e[0],c.z-e[2])<k.far+c.r&&inV(c.x,c.y,c.z,c.r)){gl.bindVertexArray(c.v);gl.drawArrays(gl.TRIANGLES,0,c.n)}
  for(const q of batches){if(hypot(q.I.x-e[0],q.I.z-e[2])>q.I.r+(q.small?110:420)||!inV(q.I.x,20,q.I.z,q.I.r+30))continue;PM.use({uSway:q.sway});gl.bindVertexArray(q.v);gl.drawArraysInstanced(gl.TRIANGLES,0,q.g.n,q.n)}
  if(grassB.n){PM.use({uSway:.16});gl.disable(gl.CULL_FACE);gl.bindVertexArray(grassB.v);gl.drawArraysInstanced(gl.TRIANGLES,0,grassB.g.n,grassB.n);gl.enable(gl.CULL_FACE)}
  PM.use({uSway:0});drawDyn(dyn);
  // 天空
  gl.depthFunc(gl.LEQUAL);const th=Math.tan(fov/2);PS.use({uR:V.right.map(v=>v*th*as),uU:V.up.map(v=>v*th),uF:cam.f,uSunD:k.sd,uTop:k.t,uFog:k.f,uSunC:[max(k.s[0],.3),k.s[1],k.s[2]],uTime:t,uNight:k.n});gl.bindVertexArray(emptyVAO);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS);
  // 海
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.bindTexture(gl.TEXTURE_2D,hTex);gl.disable(gl.CULL_FACE);PW.use({uVP:VP,uCam:e,uSun:L,uSunC:k.s,uFog:k.f,uTop:k.t,uAmb:k.a,uFogR:[k.near,k.far],uTime:t,uHalf:HALF,uH:0});gl.drawArrays(gl.TRIANGLES,0,6);
  gl.bindTexture(gl.TEXTURE_2D,shTex);gl.depthMask(false);PM.use({...U,uUnlit:1});drawDyn(fxs);gl.depthMask(true);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE);gl.bindVertexArray(null);
}
function planes(m){const r=i=>[m[i],m[4+i],m[8+i],m[12+i]],w=r(3),o=[];for(let i=0;i<3;i++)for(const s of[1,-1]){const a=r(i),q=w.map((v,j)=>v+s*a[j]),l=hypot(q[0],q[1],q[2]);o.push(q.map(v=>v/l))}return o}
function proj(x,y,z){const m=VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<.1)return null;return[((m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5)*VW,(.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5)*VH,w]}
function overlay(){
  ox.clearRect(0,0,VW,VH);if(mode==='title')return;ox.textAlign='center';ox.lineJoin='round';
  for(const f of foes){if(f.dead||f.boss||f.hp>=f.max&&f.st==='idle')continue;const q=proj(f.x,f.y+2.3,f.z);if(!q||q[2]>30)continue;const w=46;ox.fillStyle='#0b2c38cc';ox.fillRect(q[0]-w/2-1,q[1]-1,w+2,7);ox.fillStyle=f.st==='wind'?'#ffd34e':'#ff6b4a';ox.fillRect(q[0]-w/2,q[1],w*max(0,f.hp/f.max),5)}
  for(const f of floats){const q=proj(f.x,f.y,f.z);if(!q)continue;ox.globalAlpha=min(1,f.t*2.5);ox.font=`800 ${f.big?27:20}px "PingFang SC","Microsoft YaHei",sans-serif`;ox.lineWidth=4;ox.strokeStyle='#0b2c38';ox.strokeText(f.s,q[0]+f.dx*30,q[1]);ox.fillStyle=f.c;ox.fillText(f.s,q[0]+f.dx*30,q[1])}ox.globalAlpha=1;
  const t=tracked();if(t&&t.x!==undefined&&!boss){const d=hypot(t.x-p.x,t.z-p.z);if(d>7){const gy=max(0,ground(t.x,t.z)),q=proj(t.x,gy+3.6,t.z);if(q){const x=clamp(q[0],26,VW-26),y=clamp(q[1],110,VH-150);ox.fillStyle='#7df0ff';ox.strokeStyle='#0b2c38';ox.lineWidth=3;ox.beginPath();ox.moveTo(x,y-9);ox.lineTo(x+8,y);ox.lineTo(x,y+9);ox.lineTo(x-8,y);ox.closePath();ox.stroke();ox.fill();ox.font='600 13px "PingFang SC","Microsoft YaHei",sans-serif';ox.lineWidth=4;const s=round(d)+' 米';ox.strokeText(s,x,y+25);ox.fillStyle='#fff';ox.fillText(s,x,y+25)}}}
}
let hudT=0;
function hud(dt){
  const sx=(id,v)=>$(id).style.transform=`scaleX(${clamp(v,0,1)})`,tx=(id,v)=>{const e=$(id);if(e.textContent!==v)e.textContent=v};
  sx('hpB',p.hp/maxHp());sx('stB',p.st/maxSt());$('hpW').style.width=min(300,maxHp()*1.6)+'px';$('stW').style.width=min(270,maxSt()*1.4)+'px';$('stW').classList.toggle('low',p.st<=0||p.stLock>1);
  $('bossUi').hidden=!boss;if(boss){tx('bossN',boss.d.n);sx('bossB',boss.hp/boss.max)}
  if((banT-=dt)<0)$('ban').style.opacity=0;$('vig').style.opacity=max(p.hp<maxHp()*.28?.45:0,($('vig').style.opacity||0)-dt*1.6);
  if((hudT-=dt)<0){hudT=.1;drawMini();act=mode==='play'&&!boss?findAct():null;$('prompt').hidden=!act;if(act)tx('prLab',act.label);tx('nPot',''+S.inv.potion);tx('nArr',''+S.inv.arrow);$('slArr').hidden=!S.have.bow;$('tBow').hidden=!S.have.bow;$('tRaft').hidden=!S.have.raft;$('slRaft').hidden=!S.have.raft;const t=tracked();tx('gT',t?t.t:'');tx('gS',t?t.s:'');const h=floor(S.time);tx('clock',`${h}:${String(floor((S.time-h)*6)*10).padStart(2,'0')}`)}
}
/* ---------- 主循环 ---------- */
let last=0,saveT=0,fps=60,slowT=0;
function update(dt){
  T0+=dt;S.play+=dt;S.time=(S.time+dt/34)%24;
  heroStep(dt);if(mode!=='play')return;spawnStep(dt);for(const f of[...foes])if(!f.dead)foeStep(f,dt);foes=foes.filter(f=>!f.dead);fxStep(dt);starStep();exploreStep(dt);music(dt);
  if(seaGain&&floor(T0*2)!==floor((T0-dt)*2))seaGain.gain.setTargetAtTime(.03+.1*clamp(1-max(0,ground(p.x,p.z))/14,0,1),AC.currentTime,.5);
  if((saveT-=dt)<0){saveT=15;saveGame()}
}
function frame(now){
  const raw=min(.1,(now-last)/1000||0);last=now;let dt=min(.034,raw);
  if(mode==='title'){T0+=dt;S.time=17.2+sin(T0*.05)*.6;const a=T0*.05+2.6;cam.tx=HOME.x;cam.tz=HOME.z;cam.ty=16;cam.x=sin(a)*330;cam.z=HOME.z+cos(a)*330;cam.y=105;const f=[cam.tx-cam.x,cam.ty-cam.y+18,cam.tz-cam.z],l=hypot(...f);cam.f=f.map(v=>v/l)}
  else{if(keys.ArrowLeft)cam.yaw+=2*dt;if(keys.ArrowRight)cam.yaw-=2*dt;if(keys.ArrowUp)cam.pitch=max(-.5,cam.pitch-1.2*dt);if(keys.ArrowDown)cam.pitch=min(1.3,cam.pitch+1.2*dt);
    if(mode==='play'){if(stop>0)stop-=dt;else for(let n=raw>.04?2:1,q=min(.066,raw)/n;n--;)if(mode==='play')update(q)}camera(dt);hud(dt)}
  render(dt);overlay();
  fps=lerp(fps,1/max(raw,.001),.04);if(mode==='play'&&fps<38&&(slowT+=raw)>4&&scale>.55){slowT=0;scale*=.82;resize()}else if(fps>=38)slowT=0;
  requestAnimationFrame(frame);
}

/* ---------- 输入 ---------- */
let WRECK=[0,0];
addEventListener('resize',resize);
canvas.addEventListener('mousedown',e=>{audio();if(mode!=='play'||touch)return;if(!locked){relock();drag=true;if(!lockFail&&document.hasFocus()&&e.button===0&&!lockTried){lockTried=true;return}}if(e.button===0)wantAtk=true;if(e.button===2)wantRoll=true});
let drag=false,lockTried=false;addEventListener('mouseup',()=>drag=false);canvas.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{if(mode!=='play'||touch||!(locked||drag))return;look2(e.movementX*.0026,e.movementY*.0022)});
canvas.addEventListener('wheel',e=>{cam.pitch=clamp(cam.pitch+e.deltaY*.0004,-.5,1.3)},{passive:true});
function look2(x,y){cam.yaw-=x;cam.pitch=clamp(cam.pitch+y,-.5,1.3)}
document.addEventListener('pointerlockchange',()=>{const l=!!document.pointerLockElement;if(locked&&!l&&mode==='play')open('pause');locked=l});document.addEventListener('pointerlockerror',()=>{lockFail=true});
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey)return;const k=e.code;if(mode==='title'||mode==='load')return;
  if(['Tab','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)&&!(mode==='panel'&&k!=='Tab'))e.preventDefault();
  if(e.repeat&&k!=='KeyJ')return;
  if(mode==='talk'){if(k==='KeyE'||k==='Space'||k==='Enter')$('talk').next();return}
  if(k==='Tab'||k==='KeyB'||k==='KeyI')return toggle('bag');if(k==='KeyM')return toggle('map');if(k==='Escape'||k==='KeyP')return panel?close():open('pause');
  if(mode!=='play')return;keys[k]=true;
  if(k==='Space')wantJump=true;if(k==='KeyJ')wantAtk=true;if(k==='KeyK'||k==='KeyC')wantRoll=true;if(k==='KeyF')wantShot=true;if(k==='KeyE')interact();if(k==='KeyQ')drink();if(k==='KeyR')callRaft();if(k==='KeyT')cycle();
});
addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',()=>{for(const k in keys)keys[k]=false});document.addEventListener('visibilitychange',()=>{if(document.hidden){saveGame();if(mode==='play')open('pause')}});
function interact(){const a=act||(!boss&&findAct());if(a&&mode==='play'){act=null;a.fn()}}
/* 触屏 */
let lookId=null,lx=0,ly=0;
canvas.addEventListener('touchstart',e=>{audio();if(!touch){touch=true;document.body.classList.add('touch')}for(const t of e.changedTouches){if(t.clientX<VW*.45&&joy.id===null){joy.id=t.identifier;joy.sx=t.clientX;joy.sy=t.clientY;$('stick').style.cssText=`display:block;left:${t.clientX-60}px;top:${t.clientY-60}px`}else if(lookId===null){lookId=t.identifier;lx=t.clientX;ly=t.clientY}}e.preventDefault()},{passive:false});
canvas.addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(t.identifier===joy.id){let x=(t.clientX-joy.sx)/52,y=(t.clientY-joy.sy)/52;const l=max(1,hypot(x,y));joy.x=x/l;joy.y=y/l;$('knob').style.transform=`translate(${joy.x*40}px,${joy.y*40}px)`}else if(t.identifier===lookId){look2((t.clientX-lx)*.0065,(t.clientY-ly)*.005);lx=t.clientX;ly=t.clientY}}e.preventDefault()},{passive:false});
for(const n of['touchend','touchcancel'])canvas.addEventListener(n,e=>{for(const t of e.changedTouches){if(t.identifier===joy.id){joy.id=null;joy.x=joy.y=0;$('stick').style.display='none';$('knob').style.transform=''}if(t.identifier===lookId)lookId=null}});
const tap=(id,f)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();audio();if(mode==='play')f()});
tap('tAtk',()=>wantAtk=true);tap('tJump',()=>wantJump=true);tap('tRoll',()=>wantRoll=true);tap('tBow',()=>wantShot=true);tap('tRaft',callRaft);
const on=(id,f)=>$(id).addEventListener('click',()=>{audio();f()});
on('prompt',interact);on('talk',()=>$('talk').next());on('slPot',drink);on('slBag',()=>toggle('bag'));on('slMap',()=>toggle('map'));on('slMenu',()=>open('pause'));on('goal',cycle);
document.querySelectorAll('.x').forEach(b=>b.addEventListener('click',close));
$('recipes').addEventListener('click',e=>{const b=e.target.closest('button');if(b)craft(+b.dataset.i)});$('goods').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const g=SHOP[b.dataset.i];if(canPay(g.c)){pay(g.c);g.f();sfx.pick();renderShop();saveGame()}});
$('mapC').addEventListener('click',mapClick);$('goalList').addEventListener('click',e=>{const b=e.target.closest('button');if(b){S.track=b.dataset.g;sfx.ui();renderMap()}});
on('bMute',()=>{muted=!muted;if(mas)mas.gain.value=muted?0:.5;try{localStorage.setItem(KEY+'-mute',muted?'1':'0')}catch{}$('bMute').textContent='声音：'+(muted?'关':'开')});
on('bQual',()=>{quality=quality==='high'?'low':'high';scale=1;gx=1e9;resize();$('bQual').textContent='画质：'+(quality==='high'?'高':'低')});
on('bResume',close);on('bResp',respawn);on('bGo',()=>{$('end').hidden=true;mode='play';relock()});on('bTitle',()=>{mode='play';saveGame();location.reload()});
let sure=false;on('bNew',()=>{if(load()&&!sure){sure=true;$('bNew').textContent='旧存档会清空，再点一次确认';return}begin(null)});on('bCont',()=>begin(load()));
function begin(s){
  S=s||fresh();newHero();FI=allFires();fogImg=null;const a=.12,b=shore(HOME,a,.9);
  if(S.pos){place(S.pos[0],S.pos[2]);p.a=S.pos[3];if(ground(p.x,p.z)<-1.05){p.state='swim';p.on=false;p.y=-1.1}}else{place(b[0]-1,b[1]-2);p.a=PI}
  cam.yaw=p.a;cam.x=cam.z=0;$('title').hidden=true;$('hud').hidden=false;mode='play';if(!s)banner('归潮岛','WASD 移动，鼠标转动视角');if(touch&&!s)banner('归潮岛','左侧拖动移动，右侧拖动转视角');relock();
}
function boot(){
  try{if(!gl)throw Error('no webgl2');initGL();buildWorld();buildModels()}catch(err){console.error(err);$('loadTxt').textContent='这台设备的浏览器不支持 WebGL 2，换新版 Chrome 或 Edge 试试。';return}
  const w=shore(HOME,.12,.6);WRECK=[w[0]+6,w[1]];newHero();cam.tx=0;cam.tz=0;FI=allFires();resize();document.body.classList.toggle('touch',touch);
  $('loadTxt').hidden=true;$('menuBtns').hidden=false;$('bCont').hidden=!load();if(load())$('bCont').classList.add('main'),$('bNew').classList.remove('main');mode='title';requestAnimationFrame(frame);
}
setTimeout(boot,30);
