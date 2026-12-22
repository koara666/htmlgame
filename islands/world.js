"use strict";
/* ---------- 噪声与地形 ---------- */
const HALF=640,CELL=4,N=HALF*2/CELL;
const h2=(x,z)=>{let n=Math.imul(x,374761393)+Math.imul(z,668265263);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
function vn(x,z){const i=floor(x),j=floor(z);let f=x-i,g=z-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return lerp(lerp(h2(i,j),h2(i+1,j),f),lerp(h2(i,j+1),h2(i+1,j+1),f),g)}
function fbm(x,z,o=4){let a=.5,s=0,t=0;while(o--){s+=vn(x,z)*a;t+=a;a*=.5;x=x*2.03+17.1;z=z*2.03+9.7}return s/t}
function rng(s){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const ISLES=[
  {id:'home',name:'归潮岛',sub:'风从这里开始',x:0,z:150,r:150,b:'home'},
  {id:'forest',name:'苍林岛',sub:'古木参天，雾里有灯',x:-405,z:60,r:160,b:'forest'},
  {id:'desert',name:'风蚀岛',sub:'层层台地，风柱冲天',x:405,z:110,r:158,b:'desert'},
  {id:'snow',name:'霜脊岛',sub:'山高雪深，没有斗篷别上山',x:-255,z:-355,r:172,b:'snow'},
  {id:'volcano',name:'烬火岛',sub:'火山口里有东西在呼吸',x:270,z:-350,r:178,b:'volcano'},
  {id:'i1',name:'折剑礁',x:5,z:-120,r:50,b:'home'},{id:'i2',name:'鸥栖屿',x:-190,z:350,r:44,b:'home'},{id:'i3',name:'贝壳沙洲',x:215,z:370,r:46,b:'desert'},
  {id:'i4',name:'冷石屿',x:0,z:-500,r:44,b:'snow'},{id:'i5',name:'黑沙屿',x:530,z:-150,r:42,b:'volcano'},{id:'i6',name:'孤松屿',x:-540,z:-170,r:44,b:'forest'}
];
const [HOME,FOREST,DESERT,SNOW,VOLC]=ISLES;
const FLATS=[], PATHS=[];
const SHR={forest:{x:FOREST.x-20,z:FOREST.z-25,h:12},desert:{x:DESERT.x+25,z:DESERT.z-20,h:17},snow:{x:SNOW.x,z:SNOW.z,h:88},volcano:{x:VOLC.x,z:VOLC.z,h:32}};
const CAMP={x:0,z:252,h:4.2};
FLATS.push({...SHR.forest,r:25},{...SHR.desert,r:26},{...SHR.snow,r:24},{...SHR.volcano,r:27},{...CAMP,r:13});
{const p=[];for(let i=0;i<=44;i++){const t=i/44,a=.35+t*TAU*1.15,r=lerp(SNOW.r*.76,14,t**.92);p.push([SNOW.x+sin(a)*r,SNOW.z+cos(a)*r,lerp(5,88,ss(-.12,1.02,t)*1)])}p[44][2]=88;PATHS.push({w:3.2,p})}
PATHS.push({w:5,p:[[VOLC.x-25,VOLC.z+150,4],[VOLC.x-12,VOLC.z+100,17],[VOLC.x,VOLC.z+55,31],[VOLC.x,VOLC.z+20,32]]});
PATHS.push({w:2.6,p:[[0,252,4.2],[12,205,8],[-20,160,11],[5,110,8],[0,55,3]]});
PATHS.push({w:2.6,p:[[FOREST.x+125,FOREST.z+15,3.5],[FOREST.x+70,FOREST.z+25,8],[FOREST.x+10,FOREST.z-15,12]]});
PATHS.push({w:3,p:[[DESERT.x-120,DESERT.z+5,3.5],[DESERT.x-60,DESERT.z+20,8],[DESERT.x-5,DESERT.z-10,17]]});
function pathAt(x,z){let bw=0,bh=0;for(const P of PATHS){for(let i=0;i<P.p.length-1;i++){const[a,b,h]=P.p[i],[c,d,k]=P.p[i+1],vx=c-a,vz=d-b,t=clamp(((x-a)*vx+(z-b)*vz)/(vx*vx+vz*vz),0,1),D=hypot(x-a-vx*t,z-b-vz*t);if(D<P.w*2.8){const w=1-ss(P.w,P.w*2.8,D);if(w>bw){bw=w;bh=lerp(h,k,t)}}}}return[bw,bh]}
function isleAt(x,z){let b=null,bq=-9;for(const I of ISLES){const q=1-hypot(x-I.x,z-I.z)/I.r;if(q>bq){bq=q;b=I}}return bq>-.25?b:null}
function rawH(x,z){
  let best=-16;
  ISLES.forEach((I,i)=>{
    const d=hypot(x-I.x,z-I.z);if(d>I.r*1.5)return;
    const q=1-d/(I.r*(.84+.34*fbm(x*.011+i*9.1,z*.011-i*4.7,3)));let h;
    if(q<0)h=max(-16,q*75);else{
      const w=ss(.1,.42,q),n=fbm(x*.016+i*3,z*.016,4),big=I.r>100;h=min(q*30,2.7);
      if(!big)h+=w*(4+n*(i===5?14:9));
      else if(I.b==='home')h+=w*max(0,n*30-8)+24*Math.exp(-((x+55)**2+(z-125)**2)/900)+15*Math.exp(-((x-70)**2+(z-150)**2)/700);
      else if(I.b==='forest')h+=w*(4+max(0,n*34-9))+26*Math.exp(-((x-I.x-55)**2+(z-I.z+75)**2)/800);
      else if(I.b==='desert')h+=w*(3+n*4+12*ss(.49,.525,n)+13*ss(.59,.62,n))+20*ss(16,11,hypot(x-I.x+45,z-I.z+75));
      else if(I.b==='snow'){const k=max(0,1-d/(I.r*.86)),rg=1-abs(vn(x*.035,z*.035)*2-1);h+=w*n*9+k**1.35*86+w*rg*13*(k+.2)}
      else{const rg=1-abs(vn(x*.04,z*.04)*2-1),k=clamp(1-(d-50)/(I.r*.9-50),0,1);h+=w*rg*6;h=d>50?h+k**1.35*60:lerp(28.6,66,ss(37,50,d))}
    }
    if(h>best)best=h;
  });
  for(const f of FLATS){const d=hypot(x-f.x,z-f.z);if(d<f.r*1.55)best=lerp(f.h,best,ss(f.r,f.r*1.55,d))}
  if(hypot(x-VOLC.x,z-VOLC.z)<37&&hypot(x-VOLC.x,z-VOLC.z)>28)best=28.6;
  const[w,h]=pathAt(x,z);if(w)best=lerp(best,h,w);
  return best;
}
const H=new Float32Array((N+1)**2);
function ground(x,z){
  const fx=clamp((x+HALF)/CELL,0,N-.001),fz=clamp((z+HALF)/CELL,0,N-.001),i=floor(fx),j=floor(fz),u=fx-i,v=fz-j,k=j*(N+1)+i,a=H[k],b=H[k+1],c=H[k+N+1],d=H[k+N+2];
  return u+v<1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
const slopeAt=(x,z)=>hypot(ground(x+1.5,z)-ground(x-1.5,z),ground(x,z+1.5)-ground(x,z-1.5))/3;
const isLava=(x,z)=>{const d=hypot(x-VOLC.x,z-VOLC.z);return d>27&&d<40&&ground(x,z)<30.4};
const C={sand:hex(0xf0dca0),dsand:hex(0xe9b872),bsand:hex(0x5a5258),ssand:hex(0xc9d3d6),grass:hex(0x86bf4f),grass2:hex(0x5fa347),forest:hex(0x4c8c46),forest2:hex(0x36703f),dirt:hex(0xc79a62),rock:hex(0x8b8780),drock:hex(0xc77747),drock2:hex(0xe09a5c),snow:hex(0xdfe9f2),tundra:hex(0x8fae92),srock:hex(0x7d8b9c),ash:hex(0x4b444a),ash2:hex(0x6a5650),vrock:hex(0x3a343c),bed:hex(0x6fae9c)};
const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
function colorAt(x,z,h,sl){
  const I=isleAt(x,z),b=I?I.b:'home',n=fbm(x*.04,z*.04,2),j=.94+h2(floor(x*3),floor(z*3))*.12;let c;
  const sand={home:C.sand,forest:C.sand,desert:C.dsand,snow:C.ssand,volcano:C.bsand}[b];
  if(h<-1.2)c=mix(sand,C.bed,clamp(-h/7,0,1));
  else if(h<1.9+n*1.2)c=sand;
  else{
    if(b==='home')c=mix(C.grass,C.grass2,ss(.35,.65,n));else if(b==='forest')c=mix(C.forest,C.forest2,ss(.35,.65,n));
    else if(b==='desert')c=mix(C.dsand,C.drock2,ss(.4,.7,n)*.6);else if(b==='snow')c=mix(C.tundra,C.snow,ss(8,17,h+n*8));else c=mix(C.ash,C.ash2,n);
    if(sl>.8)c=b==='desert'?(floor(h/3)%2?C.drock:C.drock2):b==='snow'?C.srock:b==='volcano'?C.vrock:C.rock;
    if(pathAt(x,z)[0]>.6)c=b==='snow'?mix(C.srock,C.snow,.45):b==='volcano'?C.ash2:b==='desert'?mix(C.dsand,C.sand,.6):C.dirt;
  }
  return[c[0]*j,c[1]*j,c[2]*j];
}
/* ---------- 植被与资源模型 ---------- */
const G={};
function propGeos(){
  const tr=hex(0x7a5236),L=(a,b,c)=>[a,b,c].map(hex);
  const broad=(a,b,c)=>[cyl(tr,0,0,0,.2,.36,2.6,6),cyl(tr,0,1.7,0,.08,.15,1.6,5,0,0,-.7),ball(a,0,3.7,0,1.75,1.4,1.75),ball(b,1.05,3.1,.4,1.1,.9,1.1),ball(c,-.8,4.5,-.3,1.15,.95,1.15),ball(b,-.6,3.1,.9,1,.8,1)];
  const pine=(a,b,c)=>[cyl(tr,0,0,0,.18,.32,1.6,6),cyl(a,0,1.2,0,0,1.75,2.4,8),cyl(b,0,2.6,0,0,1.35,2.1,8,0,.4),cyl(c,0,3.9,0,0,.9,1.9,8,0,.8)];
  G.broad=geoVBO(broad(...L(0x5fae45,0x4b9440,0x7cc452)));G.giant=geoVBO([cyl(tr,0,0,0,.55,1,7,8),cyl(tr,0,0,0,.05,.5,2.2,5,0,0,-1.1),cyl(tr,0,0,0,.05,.5,2.2,5,0,2.2,-1.1),ball(hex(0x2f7a46),0,8.4,0,4,2.6,4),ball(hex(0x3f9150),2.5,7.5,1,2.4,1.7,2.4),ball(hex(0x276b42),-2.4,7.9,-.8,2.5,1.8,2.5),ball(hex(0x55a758),.3,10.2,-.3,2.5,1.6,2.5)]);
  G.pine=geoVBO(pine(...L(0x2e6b45,0x3a7d4e,0x4c9159)));G.spine=geoVBO(pine(...L(0x4d7f78,0xcfe2e8,0xf5fbff)));
  G.palm=geoVBO([cyl(hex(0x9c7448),0,0,0,.2,.3,1.8,6,0,0,-.12),cyl(hex(0x9c7448),.21,1.75,0,.16,.2,1.8,6,0,0,-.24),cyl(hex(0x9c7448),.63,3.45,0,.13,.16,1.2,6,0,0,-.34),...Array.from({length:7},(_,i)=>{const a=i/7*TAU,c=hex(i%2?0x57a84c:0x3f9145),x=1.02,y=4.6,s=sin(a),k=cos(a);return[...tri(c,x,y,0,x+s*1.2+k*.35,y+.45,k*1.2-s*.35,x+s*1.2-k*.35,y+.45,k*1.2+s*.35),...tri(c,x+s*1.2+k*.35,y+.45,k*1.2-s*.35,x+s*2.5,y-.6,k*2.5,x+s*1.2-k*.35,y+.45,k*1.2+s*.35)]}),ball(hex(0x6b4226),1.15,4.35,.2,.2),ball(hex(0x6b4226),.85,4.35,-.15,.2)]);
  const ca=hex(0x5c9a55);G.cactus=geoVBO([cyl(ca,0,0,0,.3,.36,2.6,7),ball(ca,0,2.6,0,.3,.25,.3),cyl(ca,0,1.2,0,.18,.18,.7,6,0,0,-1.5),cyl(ca,.75,1.15,0,.17,.18,.9,6),cyl(ca,0,1.6,0,.15,.16,.6,6,0,0,1.5),cyl(ca,-.62,1.6,0,.14,.15,.7,6),ball(hex(0xff7fa0),0,2.85,0,.16)]);
  const dt=hex(0x3d3336);G.dead=geoVBO([cyl(dt,0,0,0,.14,.32,2.8,6,0,0,.08),cyl(dt,-.1,1.6,0,.04,.12,1.6,5,.3,0,-.9),cyl(dt,-.15,2.2,0,.03,.1,1.4,5,-.4,0,.8),cyl(dt,-.2,2.7,0,.02,.12,1.3,5,.2,0,-.2)]);
  G.rock=geoVBO([rock(hex(0x9a968d),0,.45,0,1,.85,.9,1),rock(hex(0x86827b),.75,.2,.35,.5,.45,.5,2)]);G.vrock=geoVBO([rock(hex(0x4d454d),0,.5,0,1,1.1,.9,3),rock(hex(0x3f383f),-.7,.2,.4,.55,.5,.5,4)]);
  G.ore=geoVBO([rock(hex(0x7b7f8a),0,.5,0,1,.95,.95,5),...[[.5,.8,.5],[-.6,.7,.4],[.1,1.2,-.1],[.7,.4,-.4],[-.3,.5,.85],[-.5,.9,-.5]].map(([x,y,z],i)=>rock(hex(i%2?0xf0914a:0xd9713a),x,y,z,.26,.24,.26,i))]);
  G.crystal=geoVBO([[0,0,1.9,.32,0],[.35,.1,1.2,.22,-.4],[-.35,-.1,1.3,.24,.42],[.05,.35,1,.2,0]].flatMap(([x,z,h,r,a],i)=>[cyl(E(i%2?0x58c8e8:0x8be6f2),x,0,z,r,r*.8,h*.75,6,i===3?.5:0,0,a),cyl(E(0xd6fbff),x-sin(a)*h*.75,h*.75*cos(a),z+(i===3?h*.36:0),0,r,h*.3,6,i===3?.5:0,0,a)]));
  G.reed=geoVBO(Array.from({length:9},(_,i)=>{const a=i*2.4,r=.12+.03*i,x=sin(a)*r,z=cos(a)*r,c=hex(i%3?0xb4c95a:0xd9d27a);return[...tri(c,x-.05,0,z,x+.05,0,z,x*2.4,1.1+i%3*.25,z*2.4),...(i%3?[]:box(hex(0x8a5a34),x*2.4,1.15+i%3*.25,z*2.4,.09,.3,.09))]}));
  G.berry=geoVBO([ball(hex(0x3f8a48),0,.5,0,.75,.6,.75),ball(hex(0x4f9c50),.45,.35,.3,.45,.4,.45),...[[.3,.95,.3],[-.35,.8,.45],[.6,.6,.45],[-.55,.55,-.3],[.1,.7,.7],[.2,.9,-.45],[-.1,1.08,0]].map(([x,y,z])=>ball(hex(0xf0384f),x,y,z,.12,.12,.12,0))]);
  G.flower=geoVBO([[0,0,0xffd34e],[.3,.2,0xff8fb0],[-.25,.25,0xffffff],[.1,-.3,0xff7a59]].flatMap(([x,z,c])=>[box(hex(0x4a8c3f),x,.2,z,.04,.4,.04),cyl(hex(c),x,.4,z,.14,.05,.08,5)]));
  G.grass=geoVBO([0,1,2,3].map(i=>{const a=i*1.7,x=sin(a)*.18,z=cos(a)*.18,c=[1,1,1];return tri(c,x-cos(a)*.06,0,z+sin(a)*.06,x+cos(a)*.06,0,z-sin(a)*.06,x*1.7,.5+.12*i,z*1.7)}));
}
/* 可采集物：g 掉落，hp 耐久，hand 直接拾取 */
const NODE={broad:{g:['wood',3],hp:30,r:.45,tree:1},giant:{g:['wood',7],hp:70,r:1.15,tree:1},pine:{g:['wood',3],hp:30,r:.4,tree:1},spine:{g:['wood',3],hp:30,r:.4,tree:1},palm:{g:['wood',2],hp:24,r:.35,tree:1},dead:{g:['wood',2],hp:20,r:.35,tree:1},cactus:{g:['fiber',2],hp:20,r:.4,tree:1},
  rock:{g:['stone',3],hp:36,r:.95},vrock:{g:['stone',3],hp:36,r:.95},ore:{g:['ore',2],hp:50,r:.95},crystal:{g:['crystal',2],hp:44,r:.6},reed:{g:['fiber',2],hand:'割芦苇'},berry:{g:['berry',2],hand:'采浆果'},flower:{deco:1}};
const FLORA={home:[['broad',.33],['pine',.08],['rock',.13],['reed',.13],['berry',.1],['flower',.22],['ore',.01]],forest:[['giant',.13],['pine',.25],['broad',.25],['rock',.08],['reed',.1],['berry',.1],['ore',.05],['flower',.04]],
  desert:[['cactus',.33],['rock',.28],['ore',.14],['crystal',.05],['dead',.1],['reed',.1]],snow:[['spine',.5],['rock',.2],['ore',.13],['crystal',.1],['berry',.07]],volcano:[['dead',.3],['vrock',.36],['ore',.18],['crystal',.14]]};
const nodes=[], batches=[], chunks=[], grid=new Map(), solids=[];
const gk=(x,z)=>floor(x/8)*4096+floor(z/8);
function addSolid(s){for(let i=floor((s.x-s.r)/8);i<=floor((s.x+s.r)/8);i++)for(let j=floor((s.z-s.r)/8);j<=floor((s.z+s.r)/8);j++){const k=i*4096+j;(grid.get(k)||grid.set(k,[]).get(k)).push(s)}return s}
const near=(x,z)=>grid.get(gk(x,z))||[];
function near9(x,z){const o=new Set();for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const s of grid.get(gk(x+i*8,z+j*8))||[])o.add(s);return o}
const POI={fires:[],npcs:[],totems:[],bells:[],drafts:[],stars:[],chests:[],pillars:[],spawns:[]};
function shore(I,a,h=2.2){for(let d=I.r*1.45;d>4;d--){const x=I.x+sin(a)*d,z=I.z+cos(a)*d;if(ground(x,z)>h)return[x,z,d]}return[I.x,I.z,0]}
let mapImg;
function buildWorld(){
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)H[j*(N+1)+i]=rawH(i*CELL-HALF,j*CELL-HALF);
  // 水体高度图
  {const n=N*2,d=new Uint8Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)d[j*n+i]=clamp((ground((i+.5)*CELL/2-HALF,(j+.5)*CELL/2-HALF)+16)/24*255,0,255);heightTex(d,n)}
  // 地形网格块 + 小地图底图
  const img=document.createElement('canvas');img.width=img.height=N;const ic=img.getContext('2d'),id=ic.createImageData(N,N);
  const CH=32;for(let cj=0;cj<N;cj+=CH)for(let ci=0;ci<N;ci+=CH){
    let hi=-99,lo=99,o=0;const a=new Float32Array(CH*CH*54);
    for(let j=cj;j<cj+CH;j++)for(let i=ci;i<ci+CH;i++){
      const k=j*(N+1)+i,x=i*CELL-HALF,z=j*CELL-HALF,q=[H[k],H[k+1],H[k+N+1],H[k+N+2]];hi=max(hi,...q);lo=min(lo,...q);
      for(const t of[[x,q[0],z,x,q[2],z+CELL,x+CELL,q[1],z],[x+CELL,q[1],z,x,q[2],z+CELL,x+CELL,q[3],z+CELL]]){
        const ux=t[3]-t[0],uy=t[4]-t[1],uz=t[5]-t[2],vx=t[6]-t[0],vy=t[7]-t[1],vz=t[8]-t[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;
        const h=(t[1]+t[4]+t[7])/3,c=h<-9?C.bed:colorAt((t[0]+t[3]+t[6])/3,(t[2]+t[5]+t[8])/3,h,sqrt(1-ny*ny)/ny);
        for(let v=0;v<9;v+=3){a[o++]=t[v];a[o++]=t[v+1];a[o++]=t[v+2];a[o++]=nx;a[o++]=ny;a[o++]=nz;a[o++]=c[0];a[o++]=c[1];a[o++]=c[2]}
        const p=(j*N+i)*4,s=h<0?mix(hex(0x7fd4c8),hex(0x1f6f8f),clamp(-h/8,0,1)):c.map(v=>v*(.75+.35*(nx*-.5+ny*.6+nz*-.4)));id.data[p]=s[0]*255;id.data[p+1]=s[1]*255;id.data[p+2]=s[2]*255;id.data[p+3]=255;
      }
    }
    if(hi>-12){const g=geoVBO(a);chunks.push({v:vao(g),n:g.n,x:(ci+CH/2)*CELL-HALF,z:(cj+CH/2)*CELL-HALF,y:(hi+lo)/2,r:hypot(CH*CELL*.71,(hi-lo)/2)})}
  }
  ic.putImageData(id,0,0);mapImg=img;
  buildPOI();
  propGeos();
  ISLES.forEach((I,ii)=>{
    const R=rng(77+ii*13),by={},cnt=round(I.r*I.r*.0195*(I.b==='forest'?1.3:1)),tb=FLORA[I.b];
    for(let k=0,done=0;k<cnt*4&&done<cnt;k++){
      const a=R()*TAU,d=sqrt(R())*I.r*1.05,x=I.x+sin(a)*d,z=I.z+cos(a)*d,h=ground(x,z),sl=slopeAt(x,z),v=R(),s0=R(),ry=R()*TAU;
      if(h<1.1||sl>1||pathAt(x,z)[0]>.35||FLATS.some(f=>hypot(x-f.x,z-f.z)<f.r+2)||(I===VOLC&&d<56))continue;
      if(POI.all.some(p=>hypot(x-p.x,z-p.z)<4.5))continue;
      let t;if(h<2.6)t=(I.b==='home'||I.b==='desert'||I.b==='forest')?(v<.4?'palm':v<.65?'reed':v<.75?'rock':null):v<.2?(I.b==='volcano'?'vrock':'rock'):null;
      else{let q=v;for(const[n,w]of tb){if((q-=w)<0){t=n;break}}}
      if(!t)continue;done++;
      const s=(NODE[t].tree?.85+s0*.55:.75+s0*.5),n={t,x,y:h-.08,z,s,ry,hp:NODE[t].hp||1,max:NODE[t].hp||1,dead:0,id:nodes.length,r:(NODE[t].r||.4)*s,top:h+(NODE[t].tree?6:1.3*s)};
      const L=by[t]||(by[t]=[]);n.i=L.length;L.push(n);if(!NODE[t].deco){nodes.push(n);addSolid(n)}
    }
    for(const t in by){const D=[];for(const n of by[t]){const j=.88+h2(n.i,ii)*.24;D.push(...nodeMat(n),j,j,j,0)}const b=batch(G[t],D);b.I=I;b.sway={reed:.05,flower:.05,palm:.0035,broad:.003,pine:.003,spine:.003}[t]||0;b.small=t==='reed'||t==='flower'||t==='berry';batches.push(b);for(const n of by[t])n.b=b}
  });
}
const nodeMat=n=>n.dead?xf(n.x,-50,n.z,0,0,0,.001):xf(n.x,n.y,n.z,0,n.ry,0,n.s);
function buildPOI(){
  const R=rng(4242),ang=(a,b)=>atan2(b.x-a.x,b.z-a.z),center={x:0,z:-60};
  const add=(L,o)=>{o.y=ground(o.x,o.z);L.push(o);return o};
  add(POI.fires,{x:CAMP.x,z:CAMP.z,name:'归潮营地'});
  for(const[I,n]of[[FOREST,'林岸营火'],[DESERT,'沙岸营火'],[SNOW,'雪岸营火'],[VOLC,'黑沙营火']]){const p=I===VOLC?{x:VOLC.x-25,z:VOLC.z+400}:I===SNOW?{x:SNOW.x+60,z:SNOW.z+400}:{x:PATHS[I===FOREST?3:4].p[0][0]*3-I.x*2,z:I.z};const a=ang(I,p),s=shore(I,a);add(POI.fires,{x:s[0]-sin(a)*5,z:s[1]-cos(a)*5,name:n,I})}
  {const p=PATHS[0].p[27];add(POI.fires,{x:p[0],z:p[1],name:'半山营火',I:SNOW})}
  add(POI.fires,{x:VOLC.x+5,z:VOLC.z+62,name:'火口营火',I:VOLC});
  const F=POI.fires,npc=(f,o)=>{const a=ang({x:f.x,z:f.z},f.I||{x:0,z:150})+1.2;add(POI.npcs,{x:f.x+sin(a)*3.4,z:f.z+cos(a)*3.4,a:a+PI,...o})};
  npc(F[0],{id:'yue',name:'阿岳',col:0x3a6ea8});npc(F[1],{id:'he',name:'青禾',col:0x5e9a4e});npc(F[2],{id:'luo',name:'沙罗',col:0xc65a8a});npc(F[3],{id:'bai',name:'老柏',col:0x8a6b52});
  // 古灯：找平缓处
  const spot=(I,r0,r1,ok=()=>true)=>{for(let k=0;k<900;k++){const a=R()*TAU,d=lerp(r0,r1,R())*I.r,x=I.x+sin(a)*d,z=I.z+cos(a)*d,h=ground(x,z);if(h>3&&slopeAt(x,z)<.45&&ok(x,z,h)&&!FLATS.some(f=>hypot(x-f.x,z-f.z)<f.r+7)&&pathAt(x,z)[0]<.2&&!(I===VOLC&&d<60))return{x,z}}return{x:I.x,z:I.z}};
  for(let i=0;i<3;i++)add(POI.totems,spot(FOREST,.3,.75,(x,z)=>POI.totems.every(t=>hypot(t.x-x,t.z-z)>85)));
  const S=SHR.desert,ord=[2,0,3,1];for(let i=0;i<4;i++){const a=.8+i*1.05;add(POI.bells,{x:S.x+sin(a)*21,z:S.z+cos(a)*21,rank:ord[i],i,h:1.6+ord[i]*.9})}
  for(let i=0;i<5;i++)add(POI.drafts,{...spot(DESERT,.15,.75,(x,z,h)=>h<13&&POI.drafts.every(t=>hypot(t.x-x,t.z-z)>45)),r:4.5,top:62});
  add(POI.drafts,{x:VOLC.x-52,z:VOLC.z+88,r:4.5,top:95});add(POI.drafts,{...spot(HOME,.2,.7),r:4.5,top:60});
  // 星屑放在高处，宝箱散落各地
  ISLES.forEach((I,ii)=>{const big=I.r>100;
    for(let k=0;k<(big?3:1);k++){let b=null,bh=-9;for(let q=0;q<(big?70:60);q++){const p=spot(I,0,.85,(x,z)=>POI.stars.every(s=>hypot(s.x-x,s.z-z)>45)),h=ground(p.x,p.z);if(h>bh){bh=h;b=p}}add(POI.stars,b)}
    for(let k=0;k<(big?3:1);k++)add(POI.chests,{...spot(I,.1,.85,(x,z)=>[...POI.chests,...POI.stars].every(s=>hypot(s.x-x,s.z-z)>(big?35:6))),I,a:R()*TAU});
  });
  for(const k in SHR){const s=SHR[k];for(let i=0;i<8;i++){const a=i/8*TAU+.4,r=k==='volcano'?25.5:24.4,x=s.x+sin(a)*r,z=s.z+cos(a)*r;if(pathAt(x,z)[0]>.4||POI.bells.some(b=>hypot(b.x-x,b.z-z)<4))continue;POI.pillars.push(addSolid({x,z,y:s.h,r:.9,top:s.h+6,h:2.4+R()*3.6,ry:a,k}))}}
  const sp=(I,t,n,r0,r1,ok)=>{for(let i=0;i<n;i++){const p=spot(I,r0,r1,(x,z,h)=>F.every(f=>hypot(f.x-x,f.z-z)>24)&&(!ok||ok(h)));POI.spawns.push({t,...p,until:0,f:null})}};
  const beach=(I,t,n)=>{for(let i=0;i<n;i++){const s=shore(I,R()*TAU,1.4);if(F.every(f=>hypot(f.x-s[0],f.z-s[1])>26))POI.spawns.push({t,x:s[0],z:s[1],until:0,f:null})}};
  beach(HOME,'crab',8);sp(HOME,'slime',6,.1,.7);sp(HOME,'boar',6,.1,.7);
  sp(FOREST,'slime',7,.1,.8);sp(FOREST,'boar',8,.1,.8);sp(FOREST,'guard',4,.1,.6);beach(FOREST,'crab',4);
  sp(DESERT,'scorp',12,.1,.8);sp(DESERT,'guard',5,.1,.7);beach(DESERT,'crab',5);
  sp(SNOW,'wolf',13,.2,.85);sp(SNOW,'guard',4,.2,.7);sp(VOLC,'wisp',12,.36,.85);sp(VOLC,'guard',7,.36,.85);
  ISLES.slice(5).forEach((I,i)=>{sp(I,['guard','slime','scorp','wolf','wisp','boar'][i],3,.1,.7);beach(I,'crab',2)});
  POI.all=[...F,...POI.npcs,...POI.totems,...POI.bells,...POI.stars,...POI.chests,...POI.drafts];
  for(const n of POI.npcs)addSolid({x:n.x,z:n.z,r:.4,top:n.y+2});for(const t of POI.totems)addSolid({x:t.x,z:t.z,r:.6,top:t.y+3});for(const t of POI.bells)addSolid({x:t.x,z:t.z,r:.7,top:t.y+6});
}
