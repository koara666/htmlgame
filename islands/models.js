"use strict";
/* ---------- 动态模型 ---------- */
let M={};
const upN=a=>{for(let i=0;i<a.length;i+=9){a[i+3]=0;a[i+4]=1;a[i+5]=0;const k=.72+a[i+1]*.75;a[i+6]*=k;a[i+7]*=k;a[i+8]*=k}return a};
function buildModels(){
  const skin=hex(0xf2b98d),coat=hex(0x1f8a8c),coat2=hex(0x17696e),red=hex(0xff6b4a),dark=hex(0x2b2f3a),lea=hex(0x8a5a34),hair=hex(0x5a3426),st=hex(0xc9d4dc),wood=hex(0x9a6b40),W=hex(0xffffff);
  M={
    torso:mesh(cyl(coat,0,0,0,.24,.33,.62,8),cyl(red,0,.55,0,.2,.27,.13,8),box(lea,0,.1,0,.6,.09,.46),box(lea,0,.33,-.3,.42,.44,.24),box(wood,0,.6,-.3,.5,.13,.15),box(hex(0xffd34e),0,.1,.24,.12,.12,.03)),
    head:mesh(ball(skin,0,.2,0,.24,.25,.24),ball(hair,0,.29,-.05,.265,.21,.26),box(dark,-.09,.21,.22,.05,.08,.04),box(dark,.09,.21,.22,.05,.08,.04),box(hex(0xe89a78),0,.14,.24,.06,.05,.05),cyl(red,0,.33,0,.21,.29,.07,9),cyl(red,0,.39,0,.13,.21,.16,8)),
    arm:mesh(cyl(coat2,0,-.3,0,.1,.09,.32,6),cyl(skin,0,-.5,0,.075,.065,.22,6),ball(skin,0,-.54,0,.085,.085,.085,0)),
    leg:mesh(cyl(dark,0,-.36,0,.12,.1,.4,6),cyl(lea,0,-.66,0,.11,.12,.32,6),box(lea,0,-.62,.07,.19,.1,.32)),
    scarf:mesh(box(red,0,0,-.17,.17,.05,.36)),
    sword:[[wood,hex(0xb98a58)],[st,hex(0xdfe8ee)],[hex(0x4fb8dc),E(0x9deaff)]].map(([a,b],i)=>mesh(cyl(lea,0,0,-.12,.03,.03,.24,5,PI/2),box(i?hex(0xffd34e):wood,0,0,.14,.3,.06,.06),box(a,0,0,.62,.09+i*.015,.035,.92),box(b,0,0,.62,.035,.05,.9),cyl(b,0,0,1.07,0,.06,.2,4,PI/2))),
    bow:mesh(cyl(wood,0,0,0,.02,.035,.6,5,.35),cyl(wood,0,0,0,.02,.035,.6,5,PI-.35),box(W,0,0,.2,.012,1.12,.012)),
    glider:mesh(...tri(red,0,.25,.75,-1.9,-.1,-.45,0,.3,-.55),...tri(red,0,.25,.75,0,.3,-.55,1.9,-.1,-.45),...tri(hex(0xffe2a3),0,.27,.2,-.9,.09,-.5,0,.32,-.56),...tri(hex(0xffe2a3),0,.27,.2,0,.32,-.56,.9,.09,-.5),box(wood,0,.24,0,.05,.05,1.3),box(wood,0,-.05,-.4,3.6,.05,.05)),
    raft:mesh(...[-1,-.5,0,.5,1].map((x,i)=>cyl(hex(i%2?0xa87848:0x94683c),x,.05,-1.7+(i%2)*.1,.25,.27,3.4,7,PI/2)),box(lea,0,.3,1,2.5,.09,.18),box(lea,0,.3,-1,2.5,.09,.18),cyl(wood,0,.2,.5,.06,.09,3.6,6),box(wood,0,3.35,.5,2.3,.08,.08)),
    sail:mesh(...tri(hex(0xfff3da),-1.05,3.3,0,1.05,3.3,0,-.9,1.1,.35),...tri(hex(0xfff3da),1.05,3.3,0,.9,1.1,.35,-.9,1.1,.35),...tri(red,-.35,2.75,.12,.35,2.75,.12,0,1.75,.28)),
    wreck:mesh(...[-1.4,-.7,0,.7,1.4,2.1].map((z,i)=>box(hex(0x7a5236),1.15,.7,z,.14,1.7+sin(i)*.4,.16,0,0,-.5)),...[-1.4,0,1.4].map(z=>box(hex(0x7a5236),-1.15,.5,z,.14,1.2,.16,0,0,.5)),box(hex(0x8f643f),1.1,.35,.3,.1,.5,4.3,0,0,-.4),box(hex(0x8f643f),0,.05,.3,1.5,.12,4.6),cyl(wood,-.2,.1,.6,.07,.12,2.6,6,0,0,.5)),
    tent:mesh(...tri(hex(0xffe2a3),-1.6,0,-1.6,0,2.2,-1.5,-1.6,0,1.6),...tri(hex(0xffe2a3),0,2.2,-1.5,0,2.2,1.5,-1.6,0,1.6),...tri(red,1.6,0,-1.6,1.6,0,1.6,0,2.2,-1.5),...tri(red,0,2.2,-1.5,1.6,0,1.6,0,2.2,1.5),...tri(hex(0xe8c07a),-1.6,0,-1.6,1.6,0,-1.6,0,2.2,-1.5)),
    crate:mesh(box(hex(0xb58350),0,.4,0,.8,.8,.8),box(hex(0x8a5a34),0,.4,0,.86,.12,.86),box(hex(0x8a5a34),0,.76,0,.86,.1,.86)),
    fire:mesh(...[0,1,2,3,4,5,6].map(i=>rock(hex(0x8f8b84),sin(i*.9)*.72,.1,cos(i*.9)*.72,.22,.18,.2,i)),...[0,1,2].map(i=>cyl(wood,sin(i*2.1)*.45,.08,cos(i*2.1)*.45,.07,.09,1,6,1.15,i*2.1+PI))),
    flame:mesh(cyl(E(0xff8a2a),0,0,0,0,.34,1.1,6),cyl(E(0xffd34e),.05,.02,.12,0,.2,.75,5)),
    npc:mesh(cyl(W,0,0,0,.24,.42,1.05,8),ball(skin,0,1.3,0,.25),box(dark,-.09,1.32,.22,.05,.08,.05),box(dark,.09,1.32,.22,.05,.08,.05),cyl(W,-.32,.45,.08,.08,.09,.5,6,-.35),cyl(W,.32,.45,.08,.08,.09,.5,6,-.35)),
    hat:mesh(cyl(hex(0xe0b96a),0,1.42,0,.0,.5,.34,10)),beard:mesh(ball(W,0,1.14,.15,.17,.2,.12)),bun:mesh(ball(hair,0,1.42,-.05,.27,.22,.27),ball(hair,0,1.66,-.12,.13)),hood:mesh(ball(hex(0xefe6d8),0,1.38,-.07,.31,.3,.29)),
    totem:mesh(cyl(hex(0x7d8a80),0,0,0,.5,.7,.5,6),cyl(hex(0x92a094),0,.5,0,.36,.42,1.5,6),cyl(hex(0x7d8a80),0,2,0,.62,.4,.35,6),box(hex(0x4c8c46),.2,.55,.35,.4,.14,.3)),
    lamp:mesh(ball(E(0x7dffb0),0,2.75,0,.34,.42,.34)),
    bell:mesh(cyl(hex(0xd98f55),0,0,0,.55,.68,1,8),cyl(hex(0xffe2a3),0,.86,0,.62,.62,.08,8)),
    chest:mesh(box(hex(0xa36a3c),0,.28,0,.95,.55,.62),box(hex(0xffd34e),-.35,.28,0,.1,.58,.66),box(hex(0xffd34e),.35,.28,0,.1,.58,.66)),lid:mesh(box(hex(0xb97c48),0,.1,.31,.99,.22,.66),box(hex(0xffd34e),0,.08,.65,.18,.22,.06)),
    star:mesh(...[0,1,2,3,4].flatMap(i=>{const a=i/5*TAU;return[cyl(E(0xffe14d),0,0,0,0,.2,.55,4,0,0,a)]}),ball(E(0xfff3a8),0,0,0,.2,.2,.2,0)),
    core:mesh(ball(W,0,0,0,.42,.62,.42,0)),
    pillar:mesh(cyl(W,0,0,0,.72,.85,1,7),cyl(W,0,.94,0,.92,.92,.07,7)),
    altar:mesh(cyl(hex(0x8d8f98),0,0,0,2.1,2.5,.35,10),cyl(hex(0xa7a9b2),0,.35,0,.6,.8,.8,8)),
    /* 怪物 */
    crab:mesh(ball(hex(0xf0633f),0,.45,0,.62,.36,.5),ball(hex(0xffa06a),0,.36,.1,.52,.26,.45),...[-1,1].flatMap(s=>[cyl(hex(0xf0633f),s*.2,.7,.3,.03,.04,.25,5),ball(dark,s*.2,.98,.3,.08,.09,.08,0),...[0,1,2].map(i=>cyl(hex(0xc94a2c),s*.45,.4,-.25+i*.22,.03,.06,.62,5,0,0,s*-2.1))])),
    claw:mesh(cyl(hex(0xc94a2c),0,0,0,.06,.08,.4,5,1.3),ball(hex(0xf0633f),0,.15,.5,.2,.17,.27)),
    slime:mesh(ball(hex(0x5fcf7a),0,.45,0,.6,.5,.6,2),ball(hex(0xa6f0b0),.2,.7,.2,.16,.1,.14),box(dark,-.16,.5,.55,.09,.16,.08),box(dark,.16,.5,.55,.09,.16,.08),cyl(hex(0x3f9150),0,.9,0,0,.12,.3,5)),
    boar:mesh(ball(hex(0x8a5b45),0,.78,-.1,.46,.46,.75),ball(hex(0x9c6b52),0,.75,.6,.33,.33,.38),cyl(hex(0xd99a8a),0,.66,.88,.13,.15,.16,7,PI/2),box(hex(0x4a2f28),0,1.22,-.05,.12,.2,.9),...[-1,1].flatMap(s=>[cyl(W,s*.2,.58,.86,0,.06,.32,5,.3),cyl(hex(0x6b4436),s*.22,1,.52,0,.1,.24,4),box(dark,s*.2,.88,.86,.07,.08,.06)])),
    wolf:mesh(ball(hex(0xa9bccb),0,.9,-.1,.33,.36,.75),ball(hex(0xdfeaf2),0,1,.35,.38,.4,.38),ball(hex(0xa9bccb),0,1.25,.72,.25,.24,.28),box(hex(0xdfeaf2),0,1.17,1.02,.19,.17,.36),box(dark,0,1.24,1.2,.1,.08,.06),cyl(hex(0xdfeaf2),0,.95,-.75,.06,.16,.7,5,-2),...[-1,1].flatMap(s=>[cyl(hex(0x8197a8),s*.15,1.42,.66,0,.1,.26,4),box(E(0x6fd8ff),s*.13,1.3,.95,.07,.06,.05)])),
    scorp:mesh(ball(hex(0xb5552f),0,.45,0,.45,.28,.7),...[0,1,2,3,4].map(i=>ball(hex(i%2?0xd97a3e:0xb5552f),0,.5+[.15,.55,1,1.35,1.5][i],-.7-[.05,.2,.15,-.1,-.45][i],.18,.18,.18,0)),cyl(hex(0x5a1f2a),0,1.98,-.1,0,.13,.42,5,2.2),box(E(0xffe14d),-.12,.62,.6,.07,.07,.05),box(E(0xffe14d),.12,.62,.6,.07,.07,.05),...[-1,1].flatMap(s=>[0,1,2].map(i=>cyl(hex(0x8f3f22),s*.3,.45,-.3+i*.3,.03,.06,.7,5,0,0,s*-2)))),
    wisp:mesh(ball(E(0xff8a2a),0,1.3,0,.36),ball(E(0xffe14d),0,1.3,.12,.27,.27,.27,0),cyl(E(0xff5a2a),0,1.5,0,0,.3,.75,6),box(dark,-.13,1.36,.34,.08,.15,.08),box(dark,.13,1.36,.34,.08,.15,.08)),
    shard:mesh(rock(hex(0x4d454d),0,0,0,.17,.2,.17,2)),
    fleg:mesh(cyl(W,0,-.55,0,.11,.08,.58,6)),
    guard:mesh(rock(W,0,.5,0,.55,.62,.42,3),rock(W,0,1.15,.05,.27,.28,.27,6),box(E(0x7df0ff),0,1.18,.29,.3,.06,.05),box(E(0x7df0ff),0,.6,.4,.14,.14,.06)),
    glimb:mesh(rock(W,0,-.25,0,.19,.36,.2,2),rock(W,0,-.68,.03,.23,.27,.25,5)),
    shade:mesh(cyl(hex(0x241b3a),0,0,0,.12,.45,1.4,7),ball(hex(0x30254d),0,1.45,0,.27,.32,.27),box(E(0xff5ad0),-.1,1.48,.23,.1,.05,.06),box(E(0xff5ad0),.1,1.48,.23,.1,.05,.06)),
    entB:mesh(cyl(hex(0x6b4a30),0,0,0,1.1,.9,2.2,8),ball(hex(0x3f9150),0,3.1,-.1,1.7,1,1.5),ball(hex(0x2f7a46),1.2,2.6,-.3,1,.8,1),ball(hex(0x55a758),-1.1,2.7,-.2,1.1,.8,1),box(E(0xffe14d),-.38,1.55,.93,.32,.2,.12,0,0,-.2),box(E(0xffe14d),.38,1.55,.93,.32,.2,.12,0,0,.2),box(hex(0x2e1d14),0,.95,.95,.8,.22,.12),cyl(hex(0x6b4a30),.6,2,0,.05,.2,2.2,5,0,0,-.6),cyl(hex(0x6b4a30),-.6,2,0,.05,.2,2.2,5,0,0,.6)),
    entL:mesh(cyl(hex(0x7a5638),0,-1.7,0,.32,.48,1.8,7),ball(hex(0x4c9159),0,-.2,0,.5,.4,.5)),
    colB:mesh(rock(hex(0xc77747),0,1.1,0,1.5,1.3,1.05,3),rock(hex(0xe09a5c),0,2.55,.2,.62,.6,.6,6),box(E(0x7df0ff),0,2.6,.82,.7,.13,.1),box(E(0x7df0ff),0,1.2,1.1,.4,.5,.1),rock(hex(0xe09a5c),1.4,1.9,0,.65,.55,.6,2),rock(hex(0xe09a5c),-1.4,1.9,0,.65,.55,.6,4)),
    colL:mesh(rock(hex(0xc77747),0,-.6,0,.46,.85,.5,2),rock(hex(0xe09a5c),0,-1.6,.05,.62,.55,.65,5)),
    frB:mesh(ball(hex(0xd8e8f2),0,1.75,-.2,1,1,1.7),ball(hex(0xf3f8fc),0,2.1,1.1,.95,.95,.9),ball(hex(0xc3d6e4),0,2.1,1.9,.55,.5,.5),box(dark,0,2.25,2.35,.24,.18,.12),...[-1,1].flatMap(s=>[box(E(0x4fd0ff),s*.32,2.45,2.12,.18,.13,.1),cyl(E(0xbdf3ff),s*.5,2.8,1,.0,.2,1.4,5,-.2,0,s*-.7),cyl(W,s*.25,1.75,2.2,0,.08,.4,5,PI)]),...[0,1,2,3].map(i=>cyl(E(i%2?0x8be6f2:0xbdf3ff),0,2.6-i*.1,.2-i*.55,0,.25,1.1-i*.12,5,-.5))),
    frL:mesh(cyl(hex(0xc3d6e4),0,-1.2,0,.42,.3,1.3,7),ball(hex(0xf3f8fc),0,-1.2,.1,.38,.22,.45)),
    drB:mesh(ball(hex(0x53252f),0,2,-.3,1.15,1.05,2),ball(E(0xff7a2a),0,1.75,.1,.85,.85,1.5),cyl(hex(0x53252f),0,2.3,1.2,.42,.7,2,8,.7),ball(hex(0x6b2f38),0,4.05,2.75,.55,.5,.75),box(hex(0x6b2f38),0,3.9,3.5,.6,.4,.9),box(E(0xffb03a),0,3.68,3.45,.45,.1,.85),cyl(hex(0x53252f),0,2,-1.8,.08,.65,3.6,7,-1.75),...[0,1,2,3,4].map(i=>cyl(hex(0x2b1a22),0,2.85-i*.16,.6-i*.65,0,.2,.8,4,-.4)),...[-1,1].flatMap(s=>[box(E(0xffe14d),s*.42,4.2,3.15,.12,.15,.26),cyl(hex(0x2b1a22),s*.3,4.4,2.5,0,.14,1.1,5,-1)])),
    wing:mesh(...tri(hex(0x8f3a35),0,0,.6,3.9,1.1,.3,2.9,.1,-1.7),...tri(hex(0xa8483c),0,0,.6,2.9,.1,-1.7,0,-.1,-1.2),cyl(hex(0x2b1a22),0,0,.6,.05,.13,4,5,0,0,-1.29)),
    drL:mesh(cyl(hex(0x53252f),0,-1.3,0,.42,.3,1.5,7),box(hex(0x2b1a22),0,-1.38,.25,.6,.24,.8)),
    arrow:mesh(cyl(wood,0,0,-.4,.02,.02,.8,4,PI/2),cyl(st,0,0,.4,0,.06,.18,4,PI/2),box(red,0,0,-.34,.14,.02,.14)),
    orb:mesh(ball(E(0xffffff),0,0,0,1,1,1,1)),boulder:mesh(rock(hex(0xc77747),0,0,0,1,1,1,2)),
    grass:mesh(upN(tri([1,1,1],-.05,0,0,.05,0,0,.03,.62,.12)),upN(tri([.9,.95,.9],.1,0,.09,.16,0,.02,.3,.5,.12)),upN(tri([.95,1,.92],-.1,0,-.02,-.16,0,.06,-.27,.55,-.08))),
    lava:mesh(cyl(E(0xff6a1f),0,0,0,41,41,.1,40)),
    fall:{}
  };
  for(const t in NODE)if(NODE[t].tree){const m={g:G[t],data:new Float32Array(16),c:0,ib:gl.createBuffer()};m.v=vao(m.g,m.ib);dyn.push(m);M.fall[t]=m}
  M.disc=fxMesh(cyl([1,1,1],0,0,0,1,1,.02,36));M.rim=fxMesh(Array.from({length:36},(_,i)=>{const a=i/36*TAU,b=(i+1)/36*TAU,q=.93;return[...tris([sin(a)*q,0,cos(a)*q,sin(a),0,cos(a),sin(b),0,cos(b),sin(a)*q,0,cos(a)*q,sin(b),0,cos(b),sin(b)*q,0,cos(b)*q],[1,1,1])]}).flat());
  M.wall=fxMesh(Array.from({length:32},(_,i)=>{const a=i/32*TAU,b=(i+1)/32*TAU,A=[sin(a),0,cos(a)],B=[sin(b),0,cos(b)],A1=[A[0],1,A[2]],B1=[B[0],1,B[2]];return[...tri([1,1,1],...A,...B,...B1),...tri([1,1,1],...A,...B1,...A1)]}).flat());M.bit=fxMesh(ball([1,1,1],0,0,0,1,1,1,0));
  M.arc=fxMesh(Array.from({length:9},(_,i)=>{const a=-1.15+i*.256,b=a+.256,k=i/9,w=.9*(k+.1);return tri([1,1,1],sin(a)*(2.7-w),0,cos(a)*(2.7-w),sin(a)*2.7,0,cos(a)*2.7,sin(b)*2.7,0,cos(b)*2.7)}).flat());
}
/* ---------- 绘制各类角色 ---------- */
function drawHero(p,t){
  const mv=p.moving,ph=p.phase,sw=sin(ph),e=p.hitT>0?.6:0;let lean=0,y=0,roll=0,aL=-sw*.8*mv,aR=sw*.8*mv,lL=sw*.85*mv,lR=-sw*.85*mv,aLz=.15,aRz=-.15,yaw=0;
  if(p.riding){lL=lR=0;aL=aR=-.5}
  else if(p.state==='swim'){lean=1.15;y=.25;aL=-2.6+sin(t*5)*.7;aR=-2.6-sin(t*5)*.7;lL=sin(t*7)*.5;lR=-lL}
  else if(p.state==='glide'){lean=.45;aL=aR=-2.9;lL=.35+sin(t*3)*.1;lR=.2-sin(t*3)*.1}
  else if(p.state==='climb'){lean=-.12;aL=-2.4+sw*.6;aR=-2.4-sw*.6;lL=-.5-sw*.6;lR=-.5+sw*.6}
  else if(!p.on){lL=-.6;lR=.4;aL=-1;aR=.6;aLz=.7;aRz=-.7}
  else{y=abs(sw)*.07*mv;lean=.12*mv*(p.sprint?2:1);if(!mv){aL=sin(t*2)*.05;aR=-aL}}
  if(p.roll>0){roll=(1-p.roll/.45)*TAU;y-=.25;lL=lR=-1.4;aL=aR=-1.2}
  if(p.atk){const k=clamp(p.atk.t/.3,0,1),q=1-(1-k)**3;if(p.atk.n===2){aR=-3+q*3.6;yaw=.25-q*.3}else{const s=p.atk.n?-1:1;aR=-1.45;yaw=s*(.95-q*1.9);aRz=s*(-.9+q*1.8)}}
  if(p.shot>0){aL=-1.55;aR=-1.3;aRz=.5}
  const R=mul(xf(p.x,p.y+.8+y,p.z,0,p.a,0),mul(xf(0,0,0,lean+roll),xf(0,-.05,0,0,yaw)));
  if(p.inv>0&&p.hitT<=0&&floor(t*18)%2&&p.roll<=0)return;
  emit(M.torso,R,1,1,1,e);emit(M.head,mul(R,xf(0,.66,0,p.state==='swim'?-.9:-lean*.5,-yaw*.6)),1,1,1,e);
  emit(M.arm,mul(R,xf(-.33,.5,0,aL,0,-aLz)),1,1,1,e);const AR=mul(R,xf(.33,.5,0,aR,0,-aRz));emit(M.arm,AR,1,1,1,e);
  emit(M.leg,mul(R,xf(-.14,.02,0,lL)),1,1,1,e);emit(M.leg,mul(R,xf(.14,.02,0,lR)),1,1,1,e);
  let S=mul(R,xf(.08,.58,-.2,-.35+mv*.55,sin(t*3)*.25));for(let i=0;i<3;i++){emit(M.scarf,S);S=mul(S,xf(0,0,-.32,-.25+mv*.2+sin(t*7-i)*.18,sin(t*5-i*1.2)*.22))}
  if(p.shot>0)emit(M.bow,mul(R,xf(-.33,.5,0,aL,0,-aLz)).length?mul(mul(R,xf(-.33,.5,0,aL,0,-aLz)),xf(0,-.55,0,1.5)):R);
  else if(p.state==='glide')emit(M.glider,mul(xf(p.x,p.y+2.15,p.z,0,p.a,0),xf(0,0,0,.08,0,p.bank||0)));
  else if(p.state==='swim'||p.state==='climb'||p.riding)emit(M.sword[p.tier],mul(R,xf(.1,.75,-.46,PI/2+.5,.6)));
  else emit(M.sword[p.tier],mul(AR,xf(0,-.54,.05,p.atk?1.35:.45)));
}
const TINT={guardforest:[.62,.72,.6],guarddesert:[.95,.68,.46],guardsnow:[.72,.84,.95],guardvolcano:[.42,.36,.42],guardhome:[.65,.68,.66]};
function drawFoe(f,t){
  const e=f.flash>0?(f.boss?.28:.75):0,s=f.d.s||1,w=sin(f.ph),mv=f.mv,wu=f.st==='wind'?clamp(f.t/f.wt,0,1):0,b=mul(xf(f.x,f.y,f.z,0,f.a,0,s*(f.pop??1)),f.st==='wind'?xf(0,0,wu*-.25,-wu*.12):f.st==='strike'?xf(0,0,.2,.16):xf());
  const q=(m,x,y,z,rx,ry,rz,k=1)=>emit(m,mul(b,xf(x,y,z,rx,ry,rz,k)),1,1,1,e);
  const quad=(leg,lx,ly,lz,a,k,c=[1,1,1])=>{for(const[x,z,p]of[[-lx,lz,0],[lx,lz,PI],[-lx,-lz,PI],[lx,-lz,0]])emit(leg,mul(b,xf(x,ly,z,sin(f.ph+p)*a*mv,0,0,k)),...c,e)};
  switch(f.t0){
    case'crab':q(M.crab,0,abs(w)*.05*mv,0,0,0,w*.08*mv);for(const x of[-1,1])q(M.claw,x*.5,.42,.35,-wu*1.2,x*-.35,0);break;
    case'slime':{const h=abs(sin(f.ph*.6))*mv,k=1+wu*.25;emit(M.slime,mul(b,xf(0,h*.5,0,0,0,0,k*(1.06-h*.12),(1+h*.2)/k,k*(1.06-h*.12))),1,1,1,e);break}
    case'boar':quad(M.fleg,.24,.6,.4,.8,1,[.45,.3,.24]);q(M.boar,0,abs(w)*.06*mv,0,wu*.2);break;
    case'wolf':quad(M.fleg,.2,.75,.42,.95,1.25,[.62,.72,.8]);q(M.wolf,0,abs(w)*.09*mv,0,wu*.15);break;
    case'scorp':q(M.scorp,0,0,0,0,w*.08*mv);for(const x of[-1,1])emit(M.claw,mul(b,xf(x*.4,.35,.5,-wu,x*-.3)),.75,.6,.6,e);break;
    case'wisp':q(M.wisp,0,sin(t*2.5+f.ph)*.18,0,0,0,0,1+wu*.35);for(let i=0;i<4;i++){const a=t*2+i*TAU/4;q(M.shard,sin(a)*.75,1.2+sin(a*2)*.2,cos(a)*.75,a)}break;
    case'guard':{const c=TINT['guard'+f.b]||[.7,.7,.7];emit(M.guard,mul(b,xf(0,1+abs(w)*.06*mv,0)),...c,e);const a=f.st==='wind'?-2.8*wu:f.st==='strike'?.5:0;for(const x of[-1,1]){emit(M.glimb,mul(b,xf(x*.68,1.85,0,a||x*w*.6*mv,0,x*.12)),...c,e);emit(M.glimb,mul(b,xf(x*.28,.95,0,-x*w*.6*mv)),...c,e)}break}
    case'shade':q(M.shade,0,.12+sin(t*3+f.ph)*.08,0,mv*.2+wu*.3);break;
    case'ent':case'colossus':{const[B,L,y,x0,ly,hx]=f.t0==='ent'?[M.entB,M.entL,1.6,1.3,3.2,.6]:[M.colB,M.colL,1.9,1.75,3.8,.75];q(B,0,y+abs(w)*.1*mv,0);const a=f.st==='wind'?-2.7*wu:f.st==='strike'?.6:0;for(const x of[-1,1]){q(L,x*x0,ly,.1,a||x*w*.5*mv,0,x*.18);q(L,x*hx,1.9,0,-x*w*.5*mv)}break}
    case'frost':quad(M.frL,.62,1.35,.95,.7,1);q(M.frB,0,abs(w)*.12*mv,0,-wu*.15);break;
    case'dragon':{quad(M.drL,.85,1.45,1,.55,1);q(M.drB,0,abs(w)*.1*mv,0,-wu*.18);const fl=sin(t*(f.st==='wind'?9:2.4))*.35;q(M.wing,.7,2.7,.2,0,0,.35+fl);emit(M.wing,mul(b,mul(xf(-.7,2.7,.2,0,PI,-.35-fl),xf(0,0,-.2))),1,1,1,e);break}
  }
}
