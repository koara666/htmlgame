"use strict";
/* 小型 WebGL2 渲染器：万物皆实例化网格，顶点色 + 平面法线 + 阴影贴图 */
const {sin,cos,atan2,hypot,min,max,floor,ceil,abs,sqrt,PI,round,sign}=Math, TAU=PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, ss=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a), pick=a=>a[floor(Math.random()*a.length)];
const angd=(a,b)=>{let d=(a-b)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;return d};
const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255], E=h=>hex(h).map(v=>v+2); // E(): 自发光色

/* 仿射矩阵：3 行 4 列 */
function xf(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){
  const a=cos(rx),b=sin(rx),c=cos(ry),d=sin(ry),e=cos(rz),f=sin(rz);
  return[(c*e+d*b*f)*sx,(-c*f+d*b*e)*sy,d*a*sz,x, a*f*sx,a*e*sy,-b*sz,y, (-d*e+c*b*f)*sx,(d*f+c*b*e)*sy,c*a*sz,z];
}
function mul(a,b){const o=new Array(12);for(let r=0;r<3;r++){const i=r*4;for(let c=0;c<4;c++)o[i+c]=a[i]*b[c]+a[i+1]*b[4+c]+a[i+2]*b[8+c]+(c===3?a[i+3]:0)}return o}
const app=(m,x,y,z)=>[m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]];
/* 4x4 列主序 */
function mul4(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o}
function look(e,f,u){ // f: 单位前向
  let rx=f[1]*u[2]-f[2]*u[1],ry=f[2]*u[0]-f[0]*u[2],rz=f[0]*u[1]-f[1]*u[0];const l=hypot(rx,ry,rz);rx/=l;ry/=l;rz/=l;
  const ux=ry*f[2]-rz*f[1],uy=rz*f[0]-rx*f[2],uz=rx*f[1]-ry*f[0];
  const m=new Float32Array([rx,ux,-f[0],0,ry,uy,-f[1],0,rz,uz,-f[2],0,-(rx*e[0]+ry*e[1]+rz*e[2]),-(ux*e[0]+uy*e[1]+uz*e[2]),f[0]*e[0]+f[1]*e[1]+f[2]*e[2],1]);
  m.right=[rx,ry,rz];m.up=[ux,uy,uz];return m;
}
const persp=(fov,as,n,f)=>{const t=1/Math.tan(fov/2);return new Float32Array([t/as,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])};
const ortho=(r,n,f)=>new Float32Array([1/r,0,0,0,0,1/r,0,0,0,0,2/(n-f),0,0,0,(f+n)/(n-f),1]);

/* 几何拼装：每顶点 9 个浮点（位置、法线、颜色） */
function tris(pos,col,m){
  const out=[],p=[];for(let i=0;i<pos.length;i+=3)p.push(m?app(m,pos[i],pos[i+1],pos[i+2]):[pos[i],pos[i+1],pos[i+2]]);
  for(let i=0;i<p.length;i+=3){const[a,b,c]=[p[i],p[i+1],p[i+2]],ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;for(const q of[a,b,c])out.push(q[0],q[1],q[2],nx,ny,nz,col[0],col[1],col[2])}
  return out;
}
const BOX=(()=>{const o=[],f=(a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d),v=(x,y,z)=>[x/2,y/2,z/2];
  f(v(-1,-1,1),v(1,-1,1),v(1,1,1),v(-1,1,1));f(v(1,-1,-1),v(-1,-1,-1),v(-1,1,-1),v(1,1,-1));f(v(1,-1,1),v(1,-1,-1),v(1,1,-1),v(1,1,1));
  f(v(-1,-1,-1),v(-1,-1,1),v(-1,1,1),v(-1,1,-1));f(v(-1,1,1),v(1,1,1),v(1,1,-1),v(-1,1,-1));f(v(-1,-1,-1),v(1,-1,-1),v(1,-1,1),v(-1,-1,1));return o})();
function icoPos(sub){
  const t=(1+sqrt(5))/2,v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]],n=a=>{const l=hypot(...a);return a.map(q=>q/l)};
  let f=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]].map(q=>q.map(i=>n(v[i])));
  while(sub--)f=f.flatMap(([a,b,c])=>{const m=(p,q)=>n([p[0]+q[0],p[1]+q[1],p[2]+q[2]]),x=m(a,b),y=m(b,c),z=m(c,a);return[[a,x,z],[b,y,x],[c,z,y],[x,y,z]]});
  return f.flat(2);
}
const ICO=[icoPos(0),icoPos(1),icoPos(2)];
const box=(c,x,y,z,sx,sy,sz,rx,ry,rz)=>tris(BOX,c,xf(x,y,z,rx,ry,rz,sx,sy,sz));
const ball=(c,x,y,z,sx,sy=sx,sz=sx,d=1,rx,ry,rz)=>tris(ICO[d],c,xf(x,y,z,rx,ry,rz,sx,sy,sz));
function rock(c,x,y,z,sx,sy,sz,seed=1){const p=ICO[1].slice();for(let i=0;i<p.length;i+=3){const k=.78+.4*abs(sin(p[i]*12.9+p[i+1]*78.2+p[i+2]*37.7+seed*5.1));p[i]*=k;p[i+1]*=k;p[i+2]*=k}return tris(p,c,xf(x,y,z,0,seed,0,sx,sy,sz))}
function cyl(c,x,y,z,rt,rb,h,n=7,rx,ry,rz){ // 底面在 y，高 h
  const o=[];for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,A=[sin(a),cos(a)],B=[sin(b),cos(b)];
    if(rb)o.push(A[0]*rb,0,A[1]*rb,B[0]*rb,0,B[1]*rb,B[0]*rt,h,B[1]*rt,0,0,0,B[0]*rb,0,B[1]*rb,A[0]*rb,0,A[1]*rb);
    if(rt)o.push(A[0]*rb,0,A[1]*rb,B[0]*rt,h,B[1]*rt,A[0]*rt,h,A[1]*rt,0,h,0,A[0]*rt,h,A[1]*rt,B[0]*rt,h,B[1]*rt)}
  return tris(o,c,xf(x,y,z,rx,ry,rz));
}
const tri=(c,...p)=>[...tris(p,c),...tris([p[0],p[1],p[2],p[6],p[7],p[8],p[3],p[4],p[5]],c)]; // 双面三角

/* GL */
const canvas=document.getElementById('gl'), gl=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});
const VS=`#version 300 es
precision highp float;
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in vec4 r0;layout(location=4)in vec4 r1;layout(location=5)in vec4 r2;layout(location=6)in vec4 aT;
uniform mat4 uVP;uniform float uTime,uSway;out vec3 vW,vN,vC;out vec4 vT;
void main(){vec4 p=vec4(aP,1.);vec3 w=vec3(dot(r0,p),dot(r1,p),dot(r2,p));
 float s=uSway*max(0.,aP.y)*aP.y;w.x+=sin(uTime*1.7+r0.w*.35+r2.w*.2)*s;w.z+=cos(uTime*1.3+r0.w*.2)*s*.6;
 vW=w;vN=vec3(dot(r0.xyz,aN),dot(r1.xyz,aN),dot(r2.xyz,aN));vC=aC;vT=aT;gl_Position=uVP*vec4(w,1.);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 vW,vN,vC;in vec4 vT;out vec4 o;
uniform vec3 uSun,uSunC,uAmb,uGnd,uFog,uCam;uniform vec2 uFogR;uniform float uUnlit;uniform mat4 uLVP;uniform sampler2DShadow uSh;uniform vec4 uPL;
void main(){
 if(uUnlit>.5){float f=smoothstep(uFogR.x,uFogR.y*1.6,distance(vW,uCam));o=vec4(vC*vT.rgb,vT.a*(1.-f));return;}
 vec3 c=vC,n=normalize(vN);bool em=c.r>=1.9;if(em)c-=2.;c*=vT.rgb;
 vec3 lit;if(em)lit=c*1.15;else{
  float d=max(0.,dot(n,uSun)),sh=1.;vec4 l=uLVP*vec4(vW+n*.12,1.);vec3 q=l.xyz*.5+.5;
  if(d>0.&&q.x>.01&&q.x<.99&&q.y>.01&&q.y<.99&&q.z<1.){vec2 t=vec2(1./2048.);sh=0.;for(int i=0;i<4;i++)sh+=texture(uSh,vec3(q.xy+(vec2(i&1,i>>1)-.5)*t*1.6,q.z-.0012))*.25;
   vec2 e=abs(q.xy-.5)*2.;sh=mix(sh,1.,smoothstep(.85,.98,max(e.x,e.y)));}
  float pl=max(0.,1.-distance(vW,uPL.xyz)/uPL.w);
  lit=c*(mix(uGnd,uAmb,n.y*.5+.5)+uSunC*d*sh+vec3(1.,.55,.22)*pl*pl*clamp(1.75-uAmb.g*2.7,.12,1.4));
  lit=mix(lit,.72+.28*(1.-exp(-(lit-.72)/.28)),step(.72,lit));}
 lit=mix(lit,vec3(1.,.93,.85),vT.a);
 float f=smoothstep(uFogR.x,uFogR.y,distance(vW,uCam));o=vec4(mix(lit,uFog,f*.94),1.);}`;
const DFS=`#version 300 es
precision mediump float;void main(){}`;
const QVS=`#version 300 es
precision highp float;out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(v,.99999,1.);}`;
const NOISE=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`;
const SKY=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform vec3 uR,uU,uF,uSunD,uTop,uFog,uSunC;uniform float uTime,uNight;${NOISE}
void main(){vec3 d=normalize(uF+uR*v.x+uU*v.y);float y=max(0.,d.y);vec3 c=mix(uFog,uTop,pow(min(1.,y*1.7),.6));
 float s=dot(d,uSunD);c+=uSunC*(smoothstep(.9996,.99985,s)*1.2+pow(max(0.,s),24.)*.28);
 float m=dot(d,-uSunD);c+=vec3(.85,.92,1.)*uNight*(smoothstep(.9988,.9993,m)+pow(max(0.,m),60.)*.2);
 if(uNight>.02&&y>.02){vec2 g=d.xz/(d.y+.25)*42.;float r=h2(floor(g));c+=step(.982,r)*uNight*smoothstep(.35,.05,length(fract(g)-.5))*(.6+.4*sin(uTime*2.+r*900.));}
 if(y>.03){vec2 q=d.xz/(d.y+.12)*1.5+uTime*.008;float n=ns(q)*.55+ns(q*2.3+3.)*.28+ns(q*5.1)*.17;float k=smoothstep(.52,.62,n)*smoothstep(.03,.2,y);float e=smoothstep(.6,.72,n);c=mix(c,mix(uFog*1.12+.08,uTop*.55+uFog*.45,e*.7),k*.8);}
 o=vec4(c,1.);}`;
const WVS=`#version 300 es
precision highp float;uniform mat4 uVP;uniform vec3 uCam;out vec3 w;void main(){vec2 p=vec2((gl_VertexID==1||gl_VertexID==2||gl_VertexID==4)?1.:-1.,(gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)?1.:-1.);w=vec3(uCam.x+p.x*1500.,0.,uCam.z+p.y*1500.);gl_Position=uVP*vec4(w,1.);}`;
const WFS=`#version 300 es
precision highp float;in vec3 w;out vec4 o;uniform vec3 uCam,uSun,uSunC,uFog,uTop,uAmb;uniform vec2 uFogR;uniform float uTime,uHalf;uniform sampler2D uH;${NOISE}
void main(){vec2 uv=w.xz/(uHalf*2.)+.5;float h=(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.)?texture(uH,uv).r*24.-16.:-16.;float d=max(0.,-h);
 vec2 p=w.xz;float t=uTime;float dist=distance(w,uCam);
 vec2 g=vec2(ns(p*.35+vec2(t*.5,t*.2))-ns(p*.35+vec2(.6,0)+vec2(t*.5,t*.2)),ns(p*.4-vec2(t*.3,t*.4))-ns(p*.4+vec2(0,.6)-vec2(t*.3,t*.4)));g+=.5*vec2(sin(p.x*.13+t*.8+p.y*.06),cos(p.y*.15+t*.7))*.12;
 vec3 n=normalize(vec3(g.x*.55,1.,g.y*.55)),V=normalize(uCam-w);
 vec3 lt=uAmb+uSunC*.75;vec3 c=mix(vec3(.36,.86,.78),vec3(.03,.36,.5),1.-exp(-d*.28))*lt;
 float fr=pow(1.-max(0.,dot(n,V)),4.);c=mix(c,mix(uFog,uTop,.45),fr*.6);
 c+=uSunC*pow(max(0.,dot(reflect(-uSun,n),V)),90.)*1.1;
 float wv=ns(p*.6+t*.25);float line=smoothstep(.78,.95,sin(d*3.4-t*1.4+wv*3.)*.5+.5)*smoothstep(2.4,.3,d);float edge=smoothstep(.45,.1,d+wv*.25);
 float cap=smoothstep(.8,.86,ns(p*.22+vec2(t*.3,0))*.6+ns(p*vec2(.9,1.7)+t*.4)*.4)*smoothstep(260.,40.,dist)*step(2.,d);
 float fm=clamp(max(max(line*.7,edge),cap*.5),0.,1.);c=mix(c,vec3(1.)*lt*.95,fm);
 float a=mix(.5,.97,1.-exp(-d*.5));a=max(a,fm);a=max(a,fr);float f=smoothstep(uFogR.x,uFogR.y,dist);o=vec4(mix(c,uFog,f*.94),mix(a,1.,f));}`;
function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]={l:gl.getUniformLocation(p,a.name),t:a.type}}
  return{p,use(o){gl.useProgram(p);for(const k in o){const q=u[k];if(!q)continue;const x=o[k];if(q.t===gl.FLOAT)gl.uniform1f(q.l,x);else if(q.t===gl.FLOAT_VEC2)gl.uniform2fv(q.l,x);else if(q.t===gl.FLOAT_VEC3)gl.uniform3fv(q.l,x);else if(q.t===gl.FLOAT_VEC4)gl.uniform4fv(q.l,x);else if(q.t===gl.FLOAT_MAT4)gl.uniformMatrix4fv(q.l,false,x);else gl.uniform1i(q.l,x)}}}}
let PM,PD,PS,PW,shFB,shTex,emptyVAO,hTex;const SHN=2048;
function initGL(){
  PM=prog(VS,FS);PD=prog(VS,DFS);PS=prog(QVS,SKY);PW=prog(WVS,WFS);emptyVAO=gl.createVertexArray();
  shTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,SHN,SHN,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  shFB=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shFB);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shTex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.enable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);
}
function heightTex(data,n){hTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,hTex);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,n,n,0,gl.RED,gl.UNSIGNED_BYTE,data);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)}
const FS4=4;
function geoVBO(parts){const d=parts instanceof Float32Array?parts:new Float32Array(parts.flat());const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return{b,n:d.length/9}}
function vao(g,inst){const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,g.b);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12)}
  if(inst){gl.bindBuffer(gl.ARRAY_BUFFER,inst);for(let i=0;i<4;i++){gl.enableVertexAttribArray(3+i);gl.vertexAttribPointer(3+i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(3+i,1)}}gl.bindVertexArray(null);return v}
/* 动态网格：每帧 emit，再统一上传 */
const dyn=[], fxs=[];
function mesh(...parts){const m={g:geoVBO(parts),data:new Float32Array(64),c:0};m.ib=gl.createBuffer();m.v=vao(m.g,m.ib);dyn.push(m);return m}
function fxMesh(...parts){const m=mesh(...parts);dyn.pop();fxs.push(m);return m}
function emit(m,a,r=1,g=1,b=1,e=0){if((m.c+1)*16>m.data.length){const d=new Float32Array(m.data.length*2);d.set(m.data);m.data=d}const o=m.c++*16;m.data.set(a,o);const d=m.data;d[o+12]=r;d[o+13]=g;d[o+14]=b;d[o+15]=e}
function upload(list){for(const m of list)if(m.c){gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);gl.bufferData(gl.ARRAY_BUFFER,m.data.subarray(0,m.c*16),gl.DYNAMIC_DRAW)}}
function drawDyn(list){for(const m of list)if(m.c){gl.bindVertexArray(m.v);gl.drawArraysInstanced(gl.TRIANGLES,0,m.g.n,m.c)}}
/* 静态实例批次 */
function batch(g,data){const ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ib);const d=new Float32Array(data);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW);return{g,ib,d,n:d.length/16,v:vao(g,ib)}}
function setInst(b,i,m){b.d.set(m,i*16);gl.bindBuffer(gl.ARRAY_BUFFER,b.ib);gl.bufferSubData(gl.ARRAY_BUFFER,i*64,b.d.subarray(i*16,i*16+16))}
