// ===== PLACES
import * as E from './all.js';
const{T,SC,V,C,L,P,S,PI,rng,flat,need,GL,wCol,wJoin,wM,surf,SURF,ENV,LM,LAND,getLand,FU,CLT,flame,glow,KN,KCOL,GI,tex}=E;
export const LIT={f:null};
export const W={pl:[],wa:[],hz:[],it:[],gates:[],lifts:[],mv:[],br:[],grp:null,terr:null,bound:null,kill:-13,spawn:null,cps:[]};
const TH={water:{fi:['snow',0xecb878],f:['cob',0xd8b088],s:['wall',[0x9cc4d0,0x88b4c4,0xb0d0d4]],t:0xff8a5a,g:0x8ac848},teddy:{fi:['cloth',0xffb0c8],f:['cloth',0xfff0dc],s:['cloth',[0x9ac8ff,0xffc0d4,0xffe0a0]],t:0xff6a98,g:0xff9ac0},block:{fi:['conc',0x7ac85a],f:['conc',0xf0ece0],s:['conc',[0xe04a3c,0x3a7ae0,0xf0c030,0x50b850]],t:0xff8a30,g:0x4aa048},brick:{fi:['conc',0x38b85a],f:['conc',0xd8d8d8],s:['conc',[0xe8302a,0xffd020,0x2a70e0,0xf4f4f4]],t:0xffd020,g:0x30a050},cat:{fi:['cloth',0xe0c498],f:['hard',0xc89868],s:['cloth',[0xd8bc90,0xc4a474,0x58b8b0]],t:0xff8a9a,g:0x7ab860},game:{fi:['conc',0x38c85a],f:['conc',0x8a78ff],s:['conc',[0x6a4aea,0xff5a9a,0x7a5aff]],t:0xffe84a,g:0x30d060},xmas:{fi:['snow',0xf2f6ff],f:['plank',0xb07048],s:['wall',[0xd8e4f4,0xe04848,0xf4f4f4]],t:0xff3a3a,g:0xe0f0ff},tv:{fi:['conc',0x8a8a98],f:['rust',0x9a8478],s:['rust',[0x9a5a2c,0x4a4a5a,0x4a7a8a]],t:0xff4ac8,g:0x9a7aff},gold:{fi:['cob',0xe0a838],f:['cob',0xf0c860],s:['wall',[0xffd060,0xe8b040,0xffe090]],t:0xffe070,g:0xf0c040},ice:{fi:['snow',0xe4f6ff],f:['ice',0xb8e4f8],s:['ice',[0x9fe0ff,0xc8f2ff,0x78c8f0]],t:0x70e8ff,g:0xb0f0ff},magic:{fi:['cob',0xffc0e4],f:['cob',0xffd8f0],s:['wall',[0xffb0e4,0xd8b0ff,0xffd0f0]],t:0xfff07a,g:0xff90d8},fire:{fi:['cliff',0x6a3a30],f:['cliff',0x7a5048],s:['cliff',[0x4a2c2c,0x5a3430,0x3a2226]],t:0xff6a14,g:0xff7a20},metal:{fi:['plate',0x8a96ac],f:['plate',0xa0acc0],s:['panel',[0x7a869c,0x99a5bc,0x626e84]],t:0xff8a40,g:0x90a0b8},wood:{fi:['moss',0x7ab84a],f:['plank',0xc08850],s:['bark',[0x9a6a40,0x7a5230,0xb07a48]],t:0xf0a030,g:0x6ac040}};
export const themeOf=k=>TH[k];
export const clearWorld=()=>{if(W.grp){SC.remove(W.grp);W.grp.traverse(m=>{if(m.geometry&&m.own)m.geometry.dispose()})}Object.assign(W,{pl:[],wa:[],hz:[],it:[],gates:[],lifts:[],mv:[],br:[],grp:new T.Group(),terr:null,bound:null,kill:-13,cps:[],tick:[]});SC.add(W.grp)};
// the highest thing under these feet that he could step onto
export const ground=(x,z,y,up=.75)=>{let h=-1e3,p=null;if(W.terr){const t=W.terr(x,z);if(t<=y+up&&t>h){h=t;p='t'}}for(const q of W.pl){if(x<q.x0||x>q.x1||z<q.z0||z>q.z1||q.rd&&(x-q.cx)**2+(z-q.cz)**2>q.rd*q.rd)continue;const t=q.ax?q.ax=='x'?L(q.y0,q.y1,(x-q.x0)/(q.x1-q.x0)):L(q.y0,q.y1,(z-q.z0)/(q.z1-q.z0)):q.y0;if(t<=y+up&&t>h){h=t;p=q}}for(const w of W.wa)if(w.top&&!w.off&&x>w.x0&&x<w.x1&&z>w.z0&&z<w.z1&&w.y1<=y+up&&w.y1>h){h=w.y1;p=w}return[h,p]};
export const pushOut=(p,r,h=2.4)=>{for(const w of W.wa){if(w.off||p.y>w.y1-(w.top?.3:.05)||p.y+h<w.y0)continue;const cx=C(w.x0,w.x1,p.x),cz=C(w.z0,w.z1,p.z),dx=p.x-cx,dz=p.z-cz,d=dx*dx+dz*dz;if(d<r*r){if(d>1e-6){const k=Math.sqrt(d);p.x=cx+dx/k*r;p.z=cz+dz/k*r}else{const a=[p.x-w.x0,w.x1-p.x,p.z-w.z0,w.z1-p.z],m=a.indexOf(Math.min(...a));m==0?p.x=w.x0-r:m==1?p.x=w.x1+r:m==2?p.z=w.z0-r:p.z=w.z1+r}}}if(W.bound)W.bound(p,r)};
// can the camera see him? shorten the arm if a wall is in the way
export const camHit=(a,d,len)=>{let t=len;const chk=(x0,x1,y0,y1,z0,z1)=>{let lo=0,hi=t;for(const[o,v,m,M]of[[a.x,d.x,x0,x1],[a.y,d.y,y0,y1],[a.z,d.z,z0,z1]]){if(Math.abs(v)<1e-5){if(o<m||o>M)return;continue}let q=(m-o)/v,w=(M-o)/v;if(q>w)[q,w]=[w,q];lo=Math.max(lo,q);hi=Math.min(hi,w);if(lo>hi)return}if(lo>.05)t=Math.min(t,Math.max(1.4,lo-.35))};for(const w of W.wa)if(!w.soft)chk(w.x0-.1,w.x1+.1,w.y0,w.y1,w.z0-.1,w.z1+.1);for(const q of W.pl){const a1=Math.min(q.y0,q.y1??q.y0);if(q.dyn||a1<a.y-.5&&!q.ax)continue;if(!q.ax)chk(q.x0,q.x1,a1-(q.th||.8),a1,q.z0,q.z1)}return t};
// ---- masonry
const mk=()=>({f:[],s:[],t:[]});let BL=mk(),rn=rng(5),CT=null;
const geo=(l,x0,x1,y0,y1,z0,z1,c,ax,ya,yb)=>{const g=new T.BoxGeometry(x1-x0,y1-y0,z1-z0),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i)+(x0+x1)/2,y=p.getY(i)+(y0+y1)/2,z=p.getZ(i)+(z0+z1)/2;if(ax){const k=ax=='x'?(x-x0)/(x1-x0):(z-z0)/(z1-z0);y+=L(ya,yb,k)}p.setXYZ(i,x,y,z)}l.push(wCol(g,c))};
const pick=()=>{const a=CT.s[1];return a[rn()*a.length|0]};
export const wall=(x0,x1,y0,y1,z0,z1,o={})=>{if(x0>x1)[x0,x1]=[x1,x0];if(z0>z1)[z0,z1]=[z1,z0];const w={x0,x1,y0,y1,z0,z1,...o};W.wa.push(w);if(!o.inv){w.top=1;const n=Math.max(1,Math.round((y1-y0)/2.6)),h=(y1-y0)/n;for(let i=0;i<n;i++)geo(BL.s,x0-.02*(i%2),x1+.02*(i%2),y0+i*h,y0+(i+1)*h,z0-.02*(i%2),z1+.02*(i%2),pick());if(o.cap)geo(BL.t,x0-.15,x1+.15,y1,y1+.22,z0-.15,z1+.15,CT.t)}return w};
const leg=(x,z,y,w=1.5)=>{const b=-34,m=w/2+.7;for(const q of W.pl)if(!q.dyn&&x>q.x0-m&&x<q.x1+m&&z>q.z0-m&&z<q.z1+m&&Math.min(q.y0,q.y1??q.y0)<y-2)return;for(let i=0,h=5;b+i*h<y;i++){geo(BL.s,x-w/2-.05*(i%2),x+w/2+.05*(i%2),b+i*h,Math.min(y,b+i*h+h),z-w/2-.05*(i%2),z+w/2+.05*(i%2),pick())}};
export const plat=(cx,cz,w,d,y,o={})=>{const q={x0:cx-w/2,x1:cx+w/2,z0:cz-d/2,z1:cz+d/2,y0:y,th:1};W.pl.push(q);const n=Math.max(1,Math.round(w/4)),m=Math.max(1,Math.round(d/4));for(let i=0;i<n;i++)for(let j=0;j<m;j++)geo(BL.f,q.x0+i*w/n+.03,q.x0+(i+1)*w/n-.03,y-.6,y,q.z0+j*d/m+.03,q.z0+(j+1)*d/m-.03,new T.Color(CT.f[1]).multiplyScalar(.88+.24*rn()));geo(BL.s,q.x0-.12,q.x1+.12,y-1.5,y-.55,q.z0-.12,q.z1+.12,pick());if(!o.nolegs){const e=Math.min(w,d)*.36;for(const a of[-1,1])for(const b of[-1,1])leg(cx+a*(w/2-1.2),cz+b*(d/2-1.2),y-1.4,1.7);if(w>9&&d>9)leg(cx,cz,y-1.4,Math.min(w,d)*.42)}return q};
export const walk=(ax,a,b,c,w,y0,y1=y0,o={})=>{let ya=y0,yb=y1;if(a>b){[a,b]=[b,a];[ya,yb]=[yb,ya]}const q=ax=='x'?{x0:a,x1:b,z0:c-w/2,z1:c+w/2}:{z0:a,z1:b,x0:c-w/2,x1:c+w/2};q.y0=ya;if(ya!=yb){q.y1=yb;q.ax=ax}q.th=1;W.pl.push(q);const n=Math.max(1,Math.round((b-a)/2.4));for(let i=0;i<n;i++){const k=i/n,k2=(i+1)/n,p0=L(a,b,k)+.03,p1=L(a,b,k2)-.03,cl=new T.Color(CT.f[1]).multiplyScalar(.86+.28*rn());ax=='x'?geo(BL.f,p0,p1,-.55,0,q.z0,q.z1,cl,'x',L(ya,yb,k),L(ya,yb,k2)):geo(BL.f,q.x0,q.x1,-.55,0,p0,p1,cl,'z',L(ya,yb,k),L(ya,yb,k2));for(const s of[-1,1]){const e=c+s*(w/2+.02);ax=='x'?geo(BL.t,p0,p1,-.7,.10,e-.12,e+.12,CT.t,'x',L(ya,yb,k),L(ya,yb,k2)):geo(BL.t,e-.12,e+.12,-.7,.10,p0,p1,CT.t,'z',L(ya,yb,k),L(ya,yb,k2))}}if(!o.nolegs)for(let i=1,m=Math.floor((b-a)/11)+1;i<m;i++){const k=i/m,p=L(a,b,k),y=L(ya,yb,k);ax=='x'?leg(p,c,y-.5,1.3):leg(c,p,y-.5,1.3)}return q};
const tower=(x,z,w,y0,y1)=>{for(let i=0,h=4;y0+i*h<y1;i++)geo(BL.s,x-w/2-.12*(i%2),x+w/2+.12*(i%2),y0+i*h,y0+(i+1)*h,z-w/2-.12*(i%2),z+w/2+.12*(i%2),pick());for(let i=0;i<4;i++){const a=i*PI/2+PI/4;geo(BL.t,x+Math.sin(a)*w*.55-.7,x+Math.sin(a)*w*.55+.7,y1,y1+2.4,z+Math.cos(a)*w*.55-.7,z+Math.cos(a)*w*.55+.7,CT.t)}W.wa.push({x0:x-w/2,x1:x+w/2,z0:z-w/2,z1:z+w/2,y0,y1:y1+2})};
const smat=(d,k,o={})=>surf(d[0],{vc:1,sc:4.4,k:.8,ro:.3,rk:.5,nk:1.1,br:.72,sat:.35,env:ENV[k],ei:.8,...o});
const flush=(k)=>{for(const[n,l]of Object.entries(BL)){if(!l.length)continue;const m=new T.Mesh(wJoin(l),n=='t'?smat(['plank'],k,{k:.35,br:.9}):smat(CT[n],k,{ao:0}));m.castShadow=m.receiveShadow=true;m.own=1;W.grp.add(m)}BL=mk()};
// ---- things standing about, straight from that land
export const landProps=(k,M,keep,to=W.grp)=>{const q=LAND[k];for(const m of q.G.children){if(Array.isArray(m.material)||!m.geometry.attributes.position)continue;const p=m.geometry.attributes.position,n=p.count,ix=[];const v=V(0,0,0),K=[...'012'];for(let i=0;i<n;i+=3){let ok=true;for(let j=0;j<3&&ok;j++){v.fromBufferAttribute(p,i+j);if(!keep(v.x,v.y,v.z))ok=false}ok&&ix.push(i)}if(!ix.length)continue;const g=new T.BufferGeometry();for(const a in m.geometry.attributes){const A=m.geometry.attributes[a],z=A.itemSize,o=new Float32Array(ix.length*3*z);ix.forEach((i,j)=>{for(let c=0;c<3*z;c++)o[j*3*z+c]=A.array[i*z+c]});g.setAttribute(a,new T.BufferAttribute(o,z))}const o=new T.Mesh(g,m.material);m.material.clippingPlanes=null;o.applyMatrix4(M);o.castShadow=o.receiveShadow=!m.material.isMeshBasicMaterial;o.own=1;to.add(o)}};
export const gmat=k=>{const m=LAND[k].G.children.find(q=>Array.isArray(q.material)).material[1];m.clippingPlanes=null;return m};
const guv=k=>({fire:9,ice:10,water:9,game:12,tv:9,block:8,brick:9.6,xmas:10,wood:7,teddy:9,cat:6,magic:9,metal:8}[k]||6);
export const setUV=(g,k)=>{const p=g.attributes.position,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){u[i*2]=p.getX(i)/guv(k);u[i*2+1]=p.getZ(i)/guv(k)}g.setAttribute('uv',new T.BufferAttribute(u,2));return g};
const vcM=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.7});
export const prop=(id,x,y,z,h,ry=0,o={})=>{const g=flat(id);g.computeBoundingBox();const b=g.boundingBox,s=h/(b.max.y-b.min.y);const m=new T.Mesh(g,vcM);m.scale.setScalar(s);m.position.set(x,y-b.min.y*s,z);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;m.own=1;W.grp.add(m);if(o.r)W.wa.push(m.w={x0:x-o.r,x1:x+o.r,z0:z-o.r,z1:z+o.r,y0:y-1,y1:y+h,soft:1});return m};
// grass, seaweed, whatever grows here
const blades=(n,f,c)=>{const g=new T.BufferGeometry(),pp=[];for(let i=0;i<5;i++){const a=i*1.3,x=Math.sin(a)*.22,z=Math.cos(a)*.22,h=.9+.35*(i%3),w=.09,lx=Math.sin(a)*.25;{const q=[x-w,0,z,x+w,0,z,x+lx,h,z+Math.cos(a)*.2];pp.push(...q,q[3],q[4],q[5],q[0],q[1],q[2],q[6],q[7],q[8])}}g.setAttribute('position',new T.Float32BufferAttribute(pp,3));g.computeVertexNormals();const mt=new T.MeshLambertMaterial({color:c,side:2});mt.onBeforeCompile=q=>{q.uniforms.tt=FU.t;q.fragmentShader='varying vec2 gh;\n'+q.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(.16,1.15,gh.x*gh.x)*(.72+.5*gh.y);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.35,1.15,.6),gh.x*gh.y);');q.vertexShader='uniform float tt;varying vec2 gh;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngh=vec2(position.y,fract(sin(instanceMatrix[3].x*12.9+instanceMatrix[3].z*78.2)*437.5));transformed.x+=sin(tt*1.8+instanceMatrix[3].x*.6+instanceMatrix[3].z)*.16*position.y;').replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);')};const m=new T.InstancedMesh(g,mt,n);let k=0;for(let i=0;i<n;i++){const q=f(i);if(!q)continue;m.setMatrixAt(k++,wM(q[0],q[1],q[2],q[3],q[4]))}m.count=k;m.frustumCulled=false;m.receiveShadow=true;W.grp.add(m)};
// ---- traps
const steel=new T.MeshStandardMaterial({color:0xc8d2e0,metalness:.6,roughness:.35,flatShading:true}),dark=new T.MeshStandardMaterial({color:0x3a3a48,metalness:.4,roughness:.6});
const blade=(x,y,z,ax,ph,sp=1.7)=>{const g=new T.Group(),H=7.6,rod=new T.Mesh(new T.BoxGeometry(.22,H-1.2,.22),dark);rod.position.y=-(H-1.2)/2;const s=new T.Shape();s.moveTo(-1.5,.9);s.quadraticCurveTo(0,.25,1.5,.9);s.quadraticCurveTo(1.9,-.6,0,-1.25);s.quadraticCurveTo(-1.9,-.6,-1.5,.9);const b=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.16,bevelEnabled:true,bevelSize:.08,bevelThickness:.08,bevelSegments:1}),steel);b.position.set(0,-H+1.7,-.08);g.add(rod,b);g.position.set(x,y+H,z);g.rotation.order='YXZ';g.rotation.y=ax=='x'?PI/2:0;g.traverse(m=>m.castShadow=true);W.grp.add(g);for(const q of[-1,1]){const o=3.4*q;ax=='x'?geo(BL.s,x-.45,x+.45,y-2,y+H+.6,z+o-.45,z+o+.45,pick()):geo(BL.s,x+o-.45,x+o+.45,y-2,y+H+.6,z-.45,z+.45,pick())}ax=='x'?geo(BL.t,x-.4,x+.4,y+H,y+H+.7,z-4,z+4,CT.t):geo(BL.t,x-4,x+4,y+H,y+H+.7,z-.4,z+.4,CT.t);W.hz.push({t:'blade',x,y,z,ax,g,ph,sp,H})};
const boulder=(ax,a,b,c,ya,yb,per,ph)=>{const m=new T.Mesh(new T.IcosahedronGeometry(1.55,2),surf('cliff',{vc:0,sc:2.4,k:1,ro:.4,rk:.6,env:ENV.x}));m.castShadow=true;W.grp.add(m);W.hz.push({t:'ball',ax,a,b,c,ya,yb,per,ph,m})};
const spikes=(x,y,z,w,d,ph)=>{const n=Math.round(w/.8),k=Math.round(d/.8),m=new T.InstancedMesh(new T.ConeGeometry(.17,1.25,5),steel,n*k);let i=0;for(let a=0;a<n;a++)for(let b=0;b<k;b++)m.setMatrixAt(i++,wM(x+(a+.5-n/2)*w/n,0,z+(b+.5-k/2)*d/k));m.castShadow=true;W.grp.add(m);geo(BL.t,x-w/2,x+w/2,y+.005,y+.03,z-d/2,z+d/2,0x4a4048);W.hz.push({t:'spk',x,y,z,w,d,ph,m})};
const fogT=(k)=>new T.ShaderMaterial({transparent:true,side:2,depthWrite:false,uniforms:{t:FU.t,ct:{value:CLT},c:{value:new T.Color(KCOL[GI[k]]).lerp(new T.Color(0xffffff),.45)},o:{value:1}},vertexShader:'varying vec2 u;varying float z;void main(){u=uv;vec4 q=modelViewMatrix*vec4(position,1.);z=-q.z;gl_Position=projectionMatrix*q;}',fragmentShader:'varying vec2 u;varying float z;uniform float t,o;uniform sampler2D ct;uniform vec3 c;void main(){float a=texture2D(ct,u*vec2(.6,.5)+vec2(t*.03,-t*.10)).r*.6+texture2D(ct,u*vec2(1.3,1.)+vec2(-t*.05,-t*.17)).g*.5;float e=smoothstep(0.,.10,u.x)*smoothstep(1.,.90,u.x)*smoothstep(1.,.82,u.y);gl_FragColor=vec4(c*(.45+1.1*a),(.45+.7*a)*e*o*smoothstep(4.6,6.6,z));}'});
export const gate=(x,y,z,ax,w,k,id)=>{const m=new T.Mesh(new T.PlaneGeometry(w,6),fogT(k));m.position.set(x,y+3,z);if(ax=='x')m.rotation.y=PI/2;m.renderOrder=3;W.grp.add(m);const wl={...(ax=='x'?{x0:x-.3,x1:x+.3,z0:z-w/2,z1:z+w/2}:{x0:x-w/2,x1:x+w/2,z0:z-.3,z1:z+.3}),y0:y-1,y1:y+7,soft:1};W.wa.push(wl);const g={x,y,z,ax,m,wl,id,k};W.gates.push(g);for(const s of[-1,1])ax=='x'?wall(x-.8,x+.8,y-1.4,y+7,z+s*(w/2+.8)-.8,z+s*(w/2+.8)+.8,{cap:1}):wall(x+s*(w/2+.8)-.8,x+s*(w/2+.8)+.8,y-1.4,y+7,z-.8,z+.8,{cap:1});return g};
const brazier=(x,y,z,h=1.7)=>{prop('standing-brazier-c9e4ee',x,y,z,h,0,{r:.5});W.tick.push(t=>{if((x-E.cam.position.x)**2+(z-E.cam.position.z)**2>4200)return;flame(x,y+h*.86,z,.42,1.0,x+z,t);LIT.f&&LIT.f(x,y+h+.5,z,0xff9040,1.2);flame(x+.12,y+h*.84,z+.1,.32,.8,x-z,t);glow(x,y+h+.3,z,1.8,.45,x)})};
export const checkpoint=(x,y,z,id)=>{prop('standing-brazier-c9e4ee',x,y,z,1.2,0,{r:.7});const c={x,y,z,id,lit:0,t:0};W.cps.push(c);const pk=E.PCK.clone();pk.visible=true;pk.scale.setScalar(.95);W.grp.add(pk);W.tick.push(t=>{if((x-E.cam.position.x)**2+(z-E.cam.position.z)**2>8000)return;pk.position.set(x,y+1.62+.07*Math.sin(t*2),z);pk.rotation.y=t*.7;pk.visible=true;if(c.lit){for(let i=0;i<4;i++)flame(x+.22*Math.sin(i*1.7),y+1.02,z+.22*Math.cos(i*1.7),.36,.95+.2*Math.sin(i*3),i*2+x,t);LIT.f&&LIT.f(x,y+2.2,z,0xffa850,1.3);glow(x,y+1.6,z,2.6,.5,1)}})};
export const chest=(x,y,z,ry,what)=>{const m=prop('treasure-chest-c2ac4f',x,y,z,1.05,ry,{r:.75});W.it.push({t:'chest',x,y,z,m,what})};
export const barrel=(x,y,z)=>{const m=prop('wooden-barrel-6afab0',x,y,z,1.5,x*3,{r:.6});W.br.push({x,y,z,m})};
const lift=(x,z,w,ya,yb)=>{const q={x0:x-w/2,x1:x+w/2,z0:z-w/2,z1:z+w/2,y0:ya,dyn:1,th:.5};W.pl.push(q);const m=new T.Mesh(new T.BoxGeometry(w-.1,.5,w-.1),steel);m.receiveShadow=m.castShadow=true;W.grp.add(m);const r=new T.Mesh(new T.TorusGeometry(w*.32,.08,6,24),new T.MeshBasicMaterial({color:new T.Color(CT.t).multiplyScalar(1.6)}));r.rotation.x=PI/2;r.position.y=.28;m.add(r);const l={x,z,ya,yb,q,m,go:0,w,on:0,open:0};W.lifts.push(l);return l};
// a slab that goes back and forth and takes you with it
const mover=(ax,a,b,c,w,ya,yb,ph=0)=>{const q={x0:0,x1:0,z0:0,z1:0,y0:ya,dyn:1,mover:1,th:.5};W.pl.push(q);const m=new T.Mesh(new T.BoxGeometry(w-.1,.5,w-.1),steel);m.receiveShadow=m.castShadow=true;W.grp.add(m);const r=new T.Mesh(new T.TorusGeometry(w*.32,.08,6,24),new T.MeshBasicMaterial({color:new T.Color(CT.t).multiplyScalar(1.6)}));r.rotation.x=PI/2;r.position.y=.28;m.add(r);const s=Math.sign(b-a),l={ax,a:a+s*w/2,b:b-s*w/2,c,w,ya,yb,ph,q,m,per:Math.max(5,Math.abs(b-a)/3.2)+3};W.mv.push(l);l.at=t=>{const k0=((t/l.per+ph)%2+2)%2,k1=k0<1?k0:2-k0,k=S(P(k1,.17,.83)),p=L(l.a,l.b,k);l.x=ax=='x'?p:c;l.z=ax=='x'?c:p;l.y=L(ya,yb,k);q.x0=l.x-w/2;q.x1=l.x+w/2;q.z0=l.z-w/2;q.z1=l.z+w/2;q.y0=l.y;m.position.set(l.x,l.y-.24,l.z)};l.at(0);return l};
// a round piece of somebody's land, floating
const isl=(k,x,z,r,y)=>{W.pl.push({x0:x-r,x1:x+r,z0:z-r,z1:z+r,cx:x,cz:z,rd:r,y0:y,th:3});const g=new T.CircleGeometry(r+.35,40);g.rotateX(-PI/2);setUV(g,k);const m=new T.Mesh(g,gmat(k));m.position.set(x,y,z);m.receiveShadow=true;m.own=1;W.grp.add(m);const u=new T.CylinderGeometry(r+.35,r*.3,r*1.25,20,4),p=u.attributes.position;for(let i=0;i<p.count;i++){const yy=p.getY(i);if(yy<r*.6){const a=Math.atan2(p.getX(i),p.getZ(i)),q=1+.13*Math.sin(a*5+yy+x)+.09*Math.sin(a*11);p.setX(i,p.getX(i)*q);p.setZ(i,p.getZ(i)*q)}}const c=new T.Mesh(u,surf('cliff',{sc:5,k:1,ro:.4,rk:.6,nk:1.4,br:.8,env:ENV[k]}));c.material.color.set(CT.s[1][0]);c.castShadow=c.receiveShadow=true;c.position.set(x,y-r*.625-.05,z);c.own=1;W.grp.add(c)};
// which shape each land has
export const LAY={water:0,block:1,teddy:2,brick:0,cat:1,game:2,xmas:3,tv:1,ice:2,magic:0,gold:3,fire:2,metal:3,wood:1};
const P0={wall,plat,walk,tower,brazier,checkpoint,chest,barrel,spikes,boulder,lift,mover,isl,gate,blade};
// ===== A LEVEL. a field, then a fortress stacked on top of itself, then a roof with somebody on it
export const buildLevel=async(k,d,mir=1,alt=0,O=null)=>{if(!O)clearWorld();await getLand(k);
 // every piece of a level, moved by O so a whole fortress can stand out in the open world
 const{x:ox=0,y:oy=0,z:oz=0}=O||{};
 const wall=(a,b,c,e,f,g,o)=>P0.wall(a+ox,b+ox,c+oy,e+oy,f+oz,g+oz,o),plat=(x,z,w,dd,y,o)=>P0.plat(x+ox,z+oz,w,dd,y+oy,o),walk=(ax,a,b,c,w,y0,y1=y0,o)=>ax=='x'?P0.walk(ax,a+ox,b+ox,c+oz,w,y0+oy,y1+oy,o):P0.walk(ax,a+oz,b+oz,c+ox,w,y0+oy,y1+oy,o),tower=(x,z,w,a,b)=>P0.tower(x+ox,z+oz,w,a+oy,b+oy),brazier=(x,y,z,h)=>P0.brazier(x+ox,y+oy,z+oz,h),checkpoint=(x,y,z,id)=>P0.checkpoint(x+ox,y+oy,z+oz,O?k+':'+id:id),chest=(x,y,z,ry,w)=>P0.chest(x+ox,y+oy,z+oz,ry,w),barrel=(x,y,z)=>P0.barrel(x+ox,y+oy,z+oz),spikes=(x,y,z,w,dd,ph)=>P0.spikes(x+ox,y+oy,z+oz,w,dd,ph),boulder=(ax,a,b,c,ya,yb,per,ph)=>{const u=ax=='x'?ox:oz,v=ax=='x'?oz:ox;return P0.boulder(ax,a+u,b+u,c+v,ya+oy,yb+oy,per,ph)},lift=(x,z,w,a,b)=>P0.lift(x+ox,z+oz,w,a+oy,b+oy),mover=(ax,a,b,c,w,ya,yb,ph)=>{const u=ax=='x'?ox:oz,v=ax=='x'?oz:ox;return P0.mover(ax,a+u,b+u,c+v,w,ya+oy,yb+oy,ph)},isl=(k9,x,z,r,y)=>P0.isl(k9,x+ox,z+oz,r,y+oy),gate=(x,y,z,ax,w,k9,id)=>P0.gate(x+ox,y+oy,z+oz,ax,w,k9,id),blade=(x,y,z,ax,ph,sp)=>P0.blade(x+ox,y+oy,z+oz,ax,ph,sp);
 await need(['standing-brazier-c9e4ee','treasure-chest-c2ac4f','wooden-barrel-6afab0','field-rock-5e37c6','mimic-chest-57e440']);CT=TH[k];rn=rng(d*97+31);const M=x=>x*mir,mobs=[];const mob=(t,x,z,y,o={})=>mobs.push({t,x:M(x),z,y,...o});
 const Pl=(x,z,w,dd,y,o)=>plat(M(x),z,w,dd,y,o),Wx=(a,b,z,w,y0,y1,o)=>walk('x',M(a),M(b),z,w,y0,y1,o),Wz=(a,b,x,w,y0,y1,o)=>walk('z',a,b,M(x),w,y0,y1,o),bl=(x,y,z,ax,ph,sp)=>blade(M(x),y,z,ax,ph,sp),Wl=(a,b,y0,y1,z0,z1,o)=>wall(M(a),M(b),y0,y1,z0,z1,o);
 // the field
 const FZ=66,FR=45;const hf=(x,z)=>{if(O)return 0;const r=Math.hypot(x,z-FZ),e=S(P(z,20,34));return(1.05*Math.sin(x*.13+1)*Math.sin(z*.11)+.7*Math.sin(x*.07-z*.09+d)+.18*Math.sin(x*.42+z*.3))*e+S(P(r,37,46))*4*e};if(!O)W.terr=(x,z)=>{const r=Math.hypot(x,z-FZ);return r<FR+3&&z>19.9?hf(x,z):-1e3};if(!O)W.bound=(p,r)=>{if(p.z>21&&p.y>-3&&p.y<9&&!(p.z<30&&p.y>4)){const a=p.x,b=p.z-FZ,q=Math.hypot(a,b);if(q>FR-5&&p.z>32){p.x=a/q*(FR-5);p.z=FZ+b/q*(FR-5)}}if(p.y<3&&p.z>19&&p.z<33){const m=30;p.x=C(-m,m,p.x)}};
 if(!O){
 {const N=72,g=new T.PlaneGeometry(FR*2+6,FR*2+6,N,N);g.rotateX(-PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i)+FZ;const r=Math.hypot(x,z-FZ);if(r>FR+2){const q=(FR+2)/r;x*=q;z=FZ+(z-FZ)*q}z=Math.max(20,z);p.setXYZ(i,x,z<20.01?hf(x,20):hf(x,z),z)}g.computeVertexNormals();const m=new T.Mesh(g,surf(CT.fi[0],{g:1,sc:6,k:.9,ro:.35,rk:.6,nk:1.2,br:.78,sat:.35,env:ENV[k],ei:.7}));m.material.color.set(CT.fi[1]);m.receiveShadow=true;m.own=1;W.grp.add(m)}
 landProps(k,wM(0,.2,FZ,1.72,PI),(x,y,z)=>{const r=Math.hypot(x,z);return r>16.5&&r<31&&!(z>2&&Math.abs(x)<9)&&!(z>17)&&!(z<0&&Math.abs(x)<7.5&&r<27)});
 blades(520,i=>{const a=E.bhA(i)*6.283,r=6+30*Math.sqrt(E.bhA(i+900)),c=Math.floor(i/26),x=Math.sin(c*2.4)*(8+c*1.35)+Math.sin(a)*E.bhA(i+90)*3.6,z=FZ+Math.cos(c*2.4)*(8+c*1.35)+Math.cos(a)*E.bhA(i+91)*3.6;if(Math.hypot(x,z-FZ)>39||z<30||Math.abs(x)<2.5&&z<60)return null;return[x,hf(x,z)-.05,z,1+E.bhA(i+5)*.9,a]},CT.g);
 for(const[x,z]of[[-9,80],[-10.4,81],[12,60],[13.3,61.2],[-18,50],[7,40],[8.4,39.2],[20,76],[-24,66]])barrel(M(x),hf(M(x),z),z);
 checkpoint(0,hf(0,96),96,'field');W.spawn={x:0,z:101,y:hf(0,101),yaw:PI};
 }
 for(const x of[-34,34])tower(x,17,9,-34,25);Wl(-30,-5.2,-34,9.5,15.6,19.6,{cap:1});Wl(5.2,30,-34,9.5,15.6,19.6,{cap:1});Wl(-5.2,5.2,6.6,9.5,15.6,19.6);for(const s of[-1,1])brazier(s*6.6,hf(s*6.6,23),23,2);
 const E1=mobSet(k,d);
 if(!O){mob(E1[0],-6,82);mob(E1[0],9,74);mob(E1[1],-13,63);mob(E1[0],4,56);mob(E1[0],16,54);mob(E1[2],0,38);mob(E1[0],-8,44);if(d>1)mob(E1[3],14,42)}
 const lay=LAY[k]??0;let BX=-20,BY=23,BZ=-116,HZ=-20,HR=120;
 const Mv=(ax,a,b,c,w,ya,yb,ph)=>ax=='x'?mover(ax,M(a),M(b),c,w,ya,yb,ph):mover(ax,a,b,M(c),w,ya,yb,ph),Is=(x,z,r,y)=>isl(k,M(x),z,r,y),Gt=(x,y,z,ax,w,id)=>gate(M(x),y,z,ax,w,k,id),Ch=(x,y,z,ry,w)=>chest(M(x),y,z,ry,w),Cp=(x,y,z,id)=>checkpoint(M(x),y,z,id),Sp=(x,y,z,w,dd,ph)=>spikes(M(x),y,z,w,dd,ph);
 const E1x=E1,mb=(i,x,z,y,o)=>mob(E1x[i],x,z,y,o);
 if(lay==0){
 // A: over the drop, past the blades
 const kA=(d+alt)%3;Wz(21,-8,0,5.2,.0,0);if(kA==0){bl(0,0,10,'z',0);bl(0,0,2,'z',1.4)}else if(kA==1){spikes(0,0,10,5,3,0);spikes(0,0,3,5,3,1.6)}else{bl(0,0,10,'z',0,2.0);spikes(0,0,2,5,3,.8)}
 Pl(0,-14,13,12,0);mob(E1[1],-3,-15,0);mob(E1[2],3.5,-16.5,0);barrel(M(-4.6),0,-18);barrel(M(-3.2),0,-18.6);
 Wx(6.5,30,-14,5.2,0,5);if((d+alt)%2==0)boulder('x',M(29),M(8),-14,5,0,5.2,0);else{spikes(M(15),L(0,5,8.5/23.5),-14,.1,.1,9);bl(18,2.6,-14,'x',.5);bl(25,4,-14,'x',2)}
 Pl(36,-14,12,12,5);mob(E1[2],37,-14,5);mob(E1[3],39,-17,5);chest(M(40.2),5,-10,M(1)>0?-PI/2:PI/2,'pan');tower(M(45.5),-14,7,-34,20);
 Wz(-20,-46,36,4.2,5,7);bl(36,5.9,-31,'z',.3);if(d>2)bl(36,6.5,-39,'z',1.9);mob(E1[3],36,-42,6.8,{hold:1});
 Pl(36,-52,12,12,7);checkpoint(M(38.4),7,-54.6,'mid');
 Wx(30,-30,-52,5.2,7,9);[18,6,-6,-18].forEach((x,i)=>{const y=7+2*(30-x)/60;(i+d+alt)%3==2?spikes(M(x),y+.0,-52,3,5,i):bl(x,y,-52,'x',i*1.3,1.7+.05*d)});mob(E1[0],0,-52,8);mob(E1[1],-24,-52,8.8);
 Pl(-36,-52,12,12,9);mob(E1[2],-38,-54,9);mob(E1[0],-34,-50,9);chest(M(-40.4),9,-55.6,M(1)>0?PI/2:-PI/2,d%3==1?'mimic':'flask');tower(M(-45.5),-52,7,-34,27);
 Wz(-46,-33,-38,5.2,9,9);
 // the yard in the middle
 const YZ=-19;Pl(-38,YZ,29,28,9);gate(M(-38),9,-33.4,'z',5.2,k,'sub');for(const[a,b,z0,z1]of[[-53.2,-52.2,-33,-5],[-23.8,-22.8,-33,-5]])Wl(a,b,7.6,11,z0,z1,{cap:1});Wl(-52.5,-41.6,7.6,11,-33.8,-32.8,{cap:1});Wl(-34.4,-23.5,7.6,11,-33.8,-32.8,{cap:1});Wl(-52.5,-41.6,7.6,11,-5.6,-4.6,{cap:1});Wl(-34.4,-23.5,7.6,11,-5.6,-4.6,{cap:1});for(const[a,b]of[[-50.5,-31],[-25.5,-31],[-50.5,-7.4],[-25.5,-7.4]])brazier(M(a),9,b);W.sub={x:M(-38),y:9,z:-17,r:12.5};gate(M(-38),9,-5,'z',5.2,k,'subout');
 Wz(-5,8,-38,5.2,9,10);Pl(-36,14,12,12,10);checkpoint(M(-38.8),10,16.4,'yard');
 {const x=M(-36),z=23,l=lift(x,z,4.4,hf(x,z)+.1,10);l.from='top'}
 // back over the top of everything
 Wx(-30,30,14,4.8,10,15);if((d+alt)%2)boulder('x',M(29),M(-26),14,15,10.4,7,1);else{bl(-14,11.4,14,'x',0,1.9);bl(-2,12.4,14,'x',1.1,2);bl(12,13.5,14,'x',2.3,2.1)}mob(E1[1],4,14,13);mob(E1[3],24,14,14.6,{hold:1});
 Pl(36,14,12,12,15);mob(E1[4],36,14,15);chest(M(39.8),15,17.6,PI,'pan2');
 Wz(8,-28,36,4.2,15,18);spikes(M(36),L(15,18,14/36),-6,4,3,.4);bl(36,L(15,18,26/36),-18,'z',.9,2);mob(E1[3],36,-24,17.6,{hold:1});
 Pl(36,-34,12,12,18);mob(E1[2],38,-36,18);mob(E1[1],34,-33,18);
 Wx(30,-14,-34,4.6,18,20);bl(20,18.5,-34,'x',.2,2);spikes(M(8),19,-34,3,4.4,.9);bl(-4,19.5,-34,'x',1.7,2.1);
 Pl(-20,-34,13,13,20);mob(E1[4],-20,-36,20);mob(E1[3],-24,-31,20);Wz(-40.5,-66,-20,5.6,20,22);mob(E1[2],-20,-56,21.2);
 Pl(-20,-72,14,13,22);checkpoint(M(-24.4),22,-73,'roof');for(const s of[-1,1])tower(M(-20+s*10.5),-72,6.5,-34,33);
 Wz(-78,-90,-20,6.4,22,23);
 }else if(lay==1){
 // ---- THE SPIRAL: round and round one enormous tower
 Wz(21,-18,0,5.2,0,0);bl(0,0,8,'z',0);bl(0,0,-4,'z',1.4,2);
 tower(0,-40,21,-34,34);for(const[x,z]of[[-10.5,-29.5],[10.5,-29.5],[-10.5,-50.5],[10.5,-50.5]])tower(M(x),z,4.4,-34,39);
 Pl(0,-23,12,10,0);mb(1,-3,-24,0);mb(0,3,-23,0);Wx(6,14,-23,5,0,2);Pl(18,-23,9,10,2);mb(2,19,-24,2);barrel(M(20.6),2,-20);
 Wz(-28,-52,18,4.8,2,5);spikes(M(18),L(2,5,.3),-35,4,3,0);bl(18,4.2,-45,'z',.6);mb(0,18,-49,4.6);
 Pl(18,-57,10,11,5);Cp(20.4,5,-59.6,'mid');mb(3,17,-58,5);
 Wx(13,-13,-57,4.8,5,8);bl(5,5.9,-57,'x',0,1.9);bl(-6,7.2,-57,'x',1.5,1.9);mb(1,-1,-57,6.6);
 Pl(-18,-57,10,11,8);mb(2,-18,-58,8);Ch(-18,8,-60.6,0,'flask');
 Wx(-23,-33,-57,5.2,8,9);Gt(-31,9,-57,'x',5.2,'sub');
 Pl(-47,-57,28,27,9);Wl(-61.5,-60.5,7.6,11,-70.5,-43.5,{cap:1});Wl(-61,-33,7.6,11,-71,-70,{cap:1});Wl(-34,-33,7.6,11,-70.5,-60.6,{cap:1});Wl(-34,-33,7.6,11,-53.4,-43.5,{cap:1});Wl(-61,-50.6,7.6,11,-44,-43,{cap:1});Wl(-43.4,-33,7.6,11,-44,-43,{cap:1});for(const[a,b]of[[-58.6,-68],[-36,-68],[-58.6,-46],[-36,-46]])brazier(M(a),9,b);
 W.sub={x:M(-47),y:9,z:-57,r:12.5};Gt(-47,9,-43,'z',5.2,'subout');
 Wz(-43.5,-29,-47,5.2,9,11);Pl(-47,-23,12,12,11);Cp(-49.6,11,-20.6,'yard');mb(1,-45,-24,11);
 Wx(-41,-23,-23,4.8,11,13);bl(-32,12,-23,'x',.4,2);
 Pl(-18,-23,10,10,13);mb(4,-18,-24,13);Ch(-21.4,13,-19.8,PI,'pan');
 Wx(-13,13,-23,4.6,13,16);spikes(M(-4),L(13,16,9/26),-23,3,4,0);bl(6,15.2,-23,'x',1,2.1);mb(3,10,-23,15.6,{hold:1});
 Pl(18,-23,9,10,16);mb(1,18,-24,16);
 Wz(-28,-52,18,4.6,16,19);bl(18,16.8,-34,'z',0,2.1);bl(18,17.9,-42,'z',1.2,2.1);bl(18,18.9,-50,'z',2.4,2.1);
 Pl(18,-57,10,11,19);mb(4,18,-58,19);Ch(21.4,19,-60.4,PI/2*mir,d%2?'mimic':'pan2');
 Wx(13,-13,-57,4.6,19,22);if(d%2)boulder('x',M(-13),M(13),-57,22,19.2,6,1);else{Sp(5,L(19,22,8/26),-57,3,4,.4);bl(-5,21.1,-57,'x',.5,2.2)}mb(3,-10,-57,21.6,{hold:1});
 Pl(-18,-57,10,11,22);mb(2,-17,-58,22);Cp(-20.6,22,-54.6,'roof');
 Wz(-62.5,-80,-18,5.6,22,23);BX=-18;BZ=-107.5;HZ=-30;
 }else if(lay==2){
 // ---- THE ISLANDS: bits of the land floating about, and slabs that carry you over
 Wz(21,1,0,5.2,0,1);bl(0,.3,12,'z',0);Is(0,-9,11,1);mb(0,-4,-8,1);mb(1,4,-11,1);mb(2,0,-14,1);barrel(M(-6),1,-3);barrel(M(6.4),1,-14);
 Mv('x',10.6,21.6,-9,5,1,3);Is(31,-9,10,3);mb(3,33,-12,3);mb(0,29,-7,3);mb(1,34,-6,3);Ch(38,3,-9,-PI/2*mir,'pan');
 Wz(-18.4,-34,31,4.6,3,5);bl(31,3.8,-23,'z',.3,1.9);bl(31,4.6,-29,'z',1.6,1.9);
 Is(31,-43,10,5);Cp(37,5,-46,'mid');mb(2,30,-45,5);mb(1,27,-41,5);
 Mv('x',21.4,8.4,-43,4.6,5,6.5,.3);Is(-1,-43,9.6,6.5);mb(3,-1,-46,6.5);mb(0,-4,-40,6.5);mb(2,2,-41,6.5);
 Mv('z',-52.4,-62.4,-1,4.4,6.5,7.5,.5);Is(-1,-68,6,7.5);Ch(-1,7.5,-71.4,0,d%2?'flask':'mimic');mb(4,-1,-67,7.5);
 Wx(-10.4,-26,-43,5.2,6.5,8);spikes(M(-15),L(6.5,8,4.6/15.6),-43,3,5,0);Gt(-23,8,-43,'x',5.2,'sub');
 Is(-41,-43,16,8);for(const[a,b]of[[-49,-34],[-33,-34],[-49,-52],[-33,-52]])brazier(M(a),8,b);W.sub={x:M(-41),y:8,z:-43,r:13};
 Wz(-58.6,-68,-41,5.2,8,9);Gt(-41,8.6,-64,'z',5.2,'subout');
 Is(-41,-78,10.5,9);Cp(-46,9,-82,'yard');mb(1,-38,-79,9);
 Mv('x',-30.9,-17.4,-78,4.6,9,12,.2);Is(-8,-78+0,9.6,12);mb(4,-8,-80,12);mb(3,-5,-75,12);
 Wx(1.4,17,-78,4.4,12,15);bl(5,12.7,-78,'x',0,2);bl(10,13.7,-78,'x',1.2,2);bl(14.6,14.6,-78,'x',2.4,2);
 Is(26,-78,9.6,15);mb(2,27,-80,15);mb(1,23,-75,15);mb(3,30,-77,15);Ch(33,15,-78,-PI/2*mir,'pan2');
 Mv('z',-87.4,-100.6,26,4.6,15,19,.6);Is(26,-110,9.6,19);mb(4,26,-112,19);Cp(20,19,-108,'roof');
 Wz(-119,-132,26,5.6,19,21);BX=26;BY=21;BZ=-159.5;HZ=-75;HR=170;
 }else{
 // ---- THE HALLS: rooms, corners, and things waiting behind the corners
 const hw=(o,a,b,c,y,gaps)=>{let p=a;for(const g of[...gaps.map(v=>v).sort((p,q)=>p-q),null]){const e=g===null?b:g-3;if(e-p>.4)o=='x'?Wl(p,e,y-1.4,y+3.3,c-.6,c+.6,{cap:1}):Wl(c-.6,c+.6,y-1.4,y+3.3,p,e,{cap:1});if(g===null)break;p=g+3}};
 const room=(x,z,w,dd,y,D={})=>{Pl(x,z,w,dd,y);hw('x',x-w/2,x+w/2,z+dd/2,y,D.s||[]);hw('x',x-w/2,x+w/2,z-dd/2,y,D.n||[]);hw('z',z-dd/2,z+dd/2,x-w/2,y,D.w||[]);hw('z',z-dd/2,z+dd/2,x+w/2,y,D.e||[])};
 const col=(x,z,y)=>Wl(x-.9,x+.9,y,y+5.4,z-.9,z+.9,{cap:1});
 Wz(21,-5,0,5.2,0,0);bl(0,0,9,'z',0);
 room(0,-14,18,18,0,{s:[0],e:[-14],w:[-18]});col(-3.6,-11,0);col(3.8,-17,0);mb(0,-5,-17,0);mb(1,5,-19,0);mb(2,0,-20,0);barrel(M(7),0,-7);barrel(M(7),0,-8.6);
 Wx(-9,-19,-18,5,0,0);room(-26,-18,14,14,0,{e:[-18]});mb(1,-27,-15,0);mb(3,-28,-20,0);Ch(-30.6,0,-18,PI/2*mir,'pan');
 Wx(9,19,-14,5,0,1);Sp(14,.5,-14,3,5,0);
 room(28,-14,18,18,1,{w:[-14],n:[31]});col(25,-17,1);mb(2,30,-12,1);mb(3,33,-20,1);mb(0,24,-9,1);
 Wz(-23,-33,31,5,1,2);bl(31,1.5,-28,'z',.4,2);
 room(28,-42,18,18,2,{s:[31],w:[-45]});Cp(34,2,-37,'mid');mb(1,24,-39,2);col(25,-47,2);
 Wx(19,9,-45,5,2,3);Sp(14,2.5,-45,3,5,.8);
 room(0,-42,18,18,3,{e:[-45],w:[-39],n:[3]});mb(2,-3,-42,3);mb(4,3,-38,3);mb(0,-5,-47,3);col(0,-44,3);
 Wz(-51,-59,3,5,3,3);room(3,-66,14,14,3,{s:[3]});mb(3,0,-69,3);mb(1,6,-66,3);Ch(3,3,-71,0,d%2?'mimic':'flask');
 Wx(-9,-21,-39,5.2,3,4);bl(-12.5,3.3,-39,'x',0,2);Gt(-18.5,4,-39,'x',5.2,'sub');
 room(-35,-39,28,28,4,{e:[-39],n:[-35]});for(const[a,b]of[[-46,-28],[-24,-28],[-46,-50],[-24,-50]])brazier(M(a),4,b);W.sub={x:M(-35),y:4,z:-39,r:12.5};
 Wz(-53,-65,-35,5.2,4,5);Gt(-35,4.6,-57,'z',5.2,'subout');
 room(-35,-74,18,18,5,{s:[-35],e:[-78]});Cp(-41,5,-70,'yard');mb(1,-32,-76,5);col(-37,-78,5);
 Wx(-26,-14,-78,4.8,5,8);bl(-20,6.5,-78,'x',.3,2.1);
 room(-5,-82,18,18,8,{w:[-78],e:[-86],n:[-8]});mb(4,-6,-84,8);mb(3,0,-77,8);col(-3,-81,8);
 Wz(-91,-99,-8,4.6,8,8);room(-8,-106,14,14,8,{s:[-8]});mb(4,-8,-108,8);mb(2,-5,-104,8);Ch(-8,8,-111,0,'pan2');
 Wx(4,17,-86,4.8,8,12);if(d%2==0)boulder('x',M(17),M(4),-86,12,8.2,5,0);else{Sp(8,L(8,12,4/13),-86,3,4,0);bl(13,10.8,-86,'x',1,2.1)}
 room(26,-86,18,18,12,{w:[-86],n:[26]});mb(2,28,-84,12);mb(4,24,-90,12);mb(3,31,-91,12);col(23,-83,12);Cp(32,12,-80,'roof');
 Wz(-95,-113,26,5.4,12,16);bl(26,13.2,-100,'z',0,2.2);bl(26,14.6,-106,'z',1.4,2.2);BX=26;BY=16;BZ=-140.5;HZ=-65;HR=160;
 }
 // the roof: his own land, floating
 {const bx=M(BX)+ox,bz=BZ+oz,by=BY+oy,R9=27.5,s=1.55;const g=setUV((()=>{const g=new T.CircleGeometry(R9+3,56);g.rotateX(-PI/2);return g})(),k);const m=new T.Mesh(g,gmat(k));m.position.set(bx,by,bz);m.receiveShadow=true;m.own=1;W.grp.add(m);const u=new T.CylinderGeometry(R9+3,9,26,30,5),p=u.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<12){const a=Math.atan2(p.getX(i),p.getZ(i)),q=1+.14*Math.sin(a*5+y)+.1*Math.sin(a*11);p.setX(i,p.getX(i)*q);p.setZ(i,p.getZ(i)*q)}}const c=new T.Mesh(u,surf('cliff',{sc:7,k:1,ro:.4,rk:.6,nk:1.4,br:.8,env:ENV[k]}));c.material.color.set(CT.s[1][0]);c.position.set(bx,by-13.05,bz);c.own=1;W.grp.add(c);landProps(k,wM(bx,by-.05,bz,s,0),(x,y,z)=>{const r=Math.hypot(x,z);return r>13.2&&r<19.5&&!(Math.abs(x)<4.2&&z>0)});W.pl.push({x0:bx-R9-2,x1:bx+R9+2,z0:bz-R9-2,z1:bz+R9+2,y0:by,th:6});P0.gate(bx,by,bz+R9-1.4,'z',6.4,k,'boss');W.boss={x:bx,y:by,z:bz,r:19.4}}
 if(O){W.sub={...W.sub,x:W.sub.x+ox,y:W.sub.y+oy,z:W.sub.z+oz};for(const m of mobs){m.x+=ox;m.z+=oz;m.y=(m.y??0)+oy}flush(k);return mobs}
 const ob=W.bound;W.bound=(p,r)=>{ob(p,r);const b=W.boss;if(p.y>b.y-2&&p.z<b.z+26){const a=p.x-b.x,c=p.z-b.z,q=Math.hypot(a,c),lim=Math.abs(a)<3.2&&c>0?40:b.r;if(q>lim){p.x=b.x+a/q*lim;p.z=b.z+c/q*lim}}};
 // far below
 {const g=new T.CircleGeometry(260,40);g.rotateX(-PI/2);const m=new T.Mesh(g,surf(k=='fire'?'lava':'wat',{g:1,wat:k=='fire'?0:1,lava:k=='fire'?1:0,sc:14,k:0,ro:.1,rk:.1,nk:.8,br:.5,env:ENV[k]}));m.material.color.set(LM[k].sky[1]);m.position.y=-33;W.grp.add(m)}
 // hills a long way off, soft with distance
 {const l=[];for(let i=0;i<34;i++){const a=i/34*2*PI+rn()*.1,r=HR+rn()*50,h=22+rn()*46,w=9+rn()*13;const g=new T.CylinderGeometry(w*.72,w*1.15,h,7,1);l.push(wCol(g,LM[k].sky[1]).applyMatrix4(wM(Math.sin(a)*r,h/2-34,Math.cos(a)*r+HZ,1,a)))}const m=new T.Mesh(wJoin(l),new T.MeshLambertMaterial({vertexColors:true}));m.own=1;W.grp.add(m)}
 flush(k);return mobs};
// who lives where: [small, small, tough, throws things, elite]
export const mobSet=(k,d)=>({water:['crab','crab','hermit','octo','hermit'],teddy:['rat','snail','hermit','bee','beetle'],block:['rat','crab','hermit','bee','skel'],brick:['crab','rat','beetle','bee','skel'],cat:['rat','rat','skel','bee','spider'],game:['crab','bee','beetle','octo','skel'],xmas:['rat','snail','skel','jelly','skel'],tv:['spider','rat','skel','bee','beetle'],gold:['rat','snail','skel','bee','skel'],ice:['crab','jelly','hermit','octo','skel'],magic:['bee','snail','beetle','jelly','beetle'],fire:['spider','rat','skel','bee','beetle'],metal:['beetle','spider','skel','octo','skel'],wood:['bee','spider','beetle','snail','skel']}[k]);
// ===== THE BATTLE ARENA. as many slices as there are fighters, every slice cut from its owner's land
export const buildArena=async(ks,fin)=>{clearWorld();const n=ks.length,R9=44,rin=39;for(const k of ks)await getLand(k);await need(['treasure-chest-c2ac4f','field-rock-5e37c6']);rn=rng(n*13+ks.join().length);W.terr=(x,z)=>Math.hypot(x,z)<R9+4?0:-1e3;W.bound=(p,r)=>{const q=Math.hypot(p.x,p.z);if(q>rin){p.x*=rin/q;p.z*=rin/q}};
 ks.forEach((k,i)=>{const c=i/n*2*PI,h=PI/n,g=new T.BufferGeometry(),pp=[],N=Math.max(6,Math.ceil(60/n));for(let j=0;j<N;j++)for(let q=0;q<6;q++){const a=c-h+2*h*j/N,b=c-h+2*h*(j+1)/N,r0=q/6*62,r1=(q+1)/6*62,A=[Math.sin(a)*r0,0,Math.cos(a)*r0],B=[Math.sin(b)*r0,0,Math.cos(b)*r0],D=[Math.sin(a)*r1,0,Math.cos(a)*r1],F=[Math.sin(b)*r1,0,Math.cos(b)*r1];pp.push(...A,...D,...F,...A,...F,...B)}g.setAttribute('position',new T.Float32BufferAttribute(pp,3));g.computeVertexNormals();setUV(g,k);const m=new T.Mesh(g,gmat(k));m.receiveShadow=true;m.own=1;W.grp.add(m);
  const cp=Math.max(1,Math.ceil(2*h/.75));for(let q=0;q<cp;q++){const a=c-h+2*h*(q+.5)/cp,hw=h/cp,Mx=wM(Math.sin(a)*29,0,Math.cos(a)*29,1.15,a+PI),v=V(0,0,0);landProps(k,Mx,(x,y,z)=>{v.set(x,y,z).applyMatrix4(Mx);const r=Math.hypot(v.x,v.z);if(r<41||r>66)return false;let e=Math.atan2(v.x,v.z)-a;e=Math.atan2(Math.sin(e),Math.cos(e));return Math.abs(e)<hw})}
  // cover, in the colours of whoever owns the slice
  CT=TH[k];for(let q=0;q<(fin?0:Math.max(2,Math.round(9/n)+1));q++){const a=c+(rn()-.5)*h*1.5,r=14+rn()*20,x=Math.sin(a)*r,z=Math.cos(a)*r,w=1.6+rn()*2.2,dd=1.6+rn()*2.2,H=1.4+rn()*3;if(rn()<.45){const H=.85+.45*rn();for(const s of[0,1]){const q9=1-s*.0;wall(x-w/2,x+w/2,s*H*.5,(s+1)*H*.5,z-dd/2,z+dd/2,{soft:H<2})}}else{wall(x-.65,x+.65,0,H+3,z-.65,z+.65,{cap:1})}}flushOne(k)});
 CT={f:['cob',0xd0ccd8],s:['wall',[0xd8d0c8,0xb8b0b0]],t:0xffc040};if(!fin){W.pl.push({x0:-5.5,x1:5.5,z0:-5.5,z1:5.5,y0:1.2,th:1.2});W.pl.push({x0:-3.4,x1:3.4,z0:-3.4,z1:3.4,y0:2.1,th:1});for(const[r,y]of[[5.5,1.2],[3.4,2.1]])geo(BL.f,-r,r,0,y,-r,r,CT.f[1]);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])a?walk('x',a*11,a*5.4,0,4,0,1.2,{nolegs:1}):walk('z',b*11,b*5.4,0,4,0,1.2,{nolegs:1});for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])a?walk('x',a*5.4,a*3.3,0,3,1.2,2.1,{nolegs:1}):walk('z',b*5.4,b*3.3,0,3,1.2,2.1,{nolegs:1});flushOne(ks[0])}
 // where the good stuff is
 for(let i=0;i<Math.max(8,n+4);i++){const a=i*2.4+.5,r=i==0?0:9+((i*7.3)%25),x=Math.sin(a)*r,z=Math.cos(a)*r;fin&&r<12||chest(x,i==0?2.1:0,z,a,'loot')}};
const flushOne=k=>flush(k);

// ===== THE OPEN WORLD. every land is a field with a camp, and behind it that land's fortress over a chasm, boss on the roof
export const OW_R=490;
const OW_ORDER=['water','block','teddy','brick','cat','game','xmas','tv','ice','magic','gold','fire','metal','wood'];
const OW_PROPS={water:[['table-coral-193fa6',2.2],['staghorn-coral-422d23',2.6],['karst-limestone-peak-ee1b76',11]],block:[['tall-pine-tree-ab4108',6],['field-rock-5e37c6',1.6],['log-store-25e0b5',3]],teddy:[['lollipop-toy-tree-2cf8d2',5],['wrapped-present-pile-b2ddd9',2],['sack-of-toys-c53e9e',1.9]],brick:[['toy-rocket-e51241',6],['wooden-barrel-6afab0',1.5],['field-rock-5e37c6',1.5]],cat:[['lounging-cat-a35803',2],['ragdoll-cat-e88828',2.2],['siamese-cat-4e8612',2.4]],game:[['toy-rocket-e51241',7],['treasure-chest-c2ac4f',1],['lollipop-toy-tree-2cf8d2',4]],xmas:[['snow-laden-spruce-36716e',6.5],['village-christmas-tree-54277a',7],['wrapped-present-pile-b2ddd9',1.8]],tv:[['riveted-boiler-hall-da0c09',6],['scorched-tree-e927a3',5],['field-rock-5e37c6',1.6]],ice:[['snow-laden-spruce-36716e',5],['karst-limestone-peak-ee1b76',9],['field-rock-5e37c6',2]],magic:[['lollipop-toy-tree-2cf8d2',6],['staghorn-coral-422d23',3],['standing-brazier-c9e4ee',2]],gold:[['gold-coin-stack-a9ef52',2],['gold-hoard-mound-d0a2be',2.2],['looted-gilded-throne-008fc3',3.6]],fire:[['lava-rock-pile-d56d19',2.6],['volcanic-boulder-cluster-7e29ea',4],['scorched-tree-e927a3',5.5]],metal:[['smelting-furnace-3209f1',4.5],['riveted-boiler-hall-da0c09',5.5],['greatsword-a956f3',4]],wood:[['tall-pine-tree-ab4108',8],['log-store-25e0b5',2.6],['log-cabin-4fac3b',5.5]]};
// five across, three deep. the road snakes from the first camp; Everything Tung has the middle square
const CW=160,CD=320,HX=400,HZ=480,SLOT=[[2,2],[1,2],[0,2],[0,1],[1,1],[0,0],[1,0],[2,0],[3,0],[4,0],[4,1],[3,1],[4,2],[3,2]];
const CELL={},AT={};OW_ORDER.forEach((k,i)=>{const[c,r]=SLOT[i],x=(c-2)*CW,oz=r*CD-270;CELL[k]={x,oz,c,r,d:i};AT[c+','+r]=k});AT['2,1']='all';
export const owRegion=(x,z)=>{const wx=x+9*Math.sin(z*.045),wz=z+7*Math.sin(x*.05),c=C(0,4,Math.floor((wx+HX)/CW)),r=C(0,2,Math.floor((wz+HZ-18)/CD));return AT[c+','+r]};
// filled in as the fortresses go up
export const OW_SITES=(()=>{const o={};for(const k of OW_ORDER){const{x,oz}=CELL[k],at=(dx,dz)=>({x:x+dx,y:0,z:oz+dz});o[k]={camp:at(0,100),boss:at(0,-120),sub:at(0,0),packs:[at(-14,72),at(13,62),at(-6,44),at(16,36),at(-24,30),at(74,-60),at(-74,-130)],chests:[at(-46,66),at(74,-160),at(-74,-20)]}}o.all={boss:{x:0,y:0,z:0},camp:{x:0,y:0,z:40}};return o})();
export const CPS={},FORTS={};
const inPit=(x,z)=>{for(const k of OW_ORDER){const c=CELL[k];if(x>c.x-68&&x<c.x+68&&z>c.oz-202&&z<c.oz+18)return true}return false};
export const owHeight=(x,z)=>{let near=1;for(const k of OW_ORDER){const c=CELL[k],dx=Math.max(c.x-68-x,0,x-c.x-68),dz=Math.max(c.oz-202-z,0,z-c.oz-18);near=Math.min(near,P(Math.hypot(dx,dz),1,18),P(Math.hypot(x-c.x,(z-c.oz-62)*.8),34,50))}near=Math.min(near,P(Math.hypot(x,z),48,70));const q=Math.max(Math.abs(x)-HX+16,Math.abs(z)-HZ+16,0);return S(near)*(1.4*Math.sin(x*.07+1)*Math.cos(z*.06)+1.1*Math.sin((x+z)*.09)+1.6)*(1-C(0,1,q/14))-S(C(0,1,q/24))*1.6};
// only the fortresses somebody is near can be bumped into
let BASE=null,LIVE='';const KEYS=['pl','wa','hz','it','gates','lifts','mv','br','cps'];
export const fortsNear=list=>{const on=OW_ORDER.filter(k=>{const c=CELL[k];return list.some(p=>Math.abs(p.x-c.x)<95&&p.z>c.oz-235&&p.z<c.oz+112)}),id=on.join();if(id!==LIVE&&BASE){LIVE=id;for(const n of KEYS)W[n]=BASE[n].concat(...on.map(k=>FORTS[k][n]))}return on};
export const fortsSee=cam=>{for(const k of OW_ORDER){const f=FORTS[k],c=CELL[k];if(f)f.grp.visible=Math.hypot(cam.x-c.x,cam.z-c.oz+90)<430}};
export const buildOpen=async tick=>{clearWorld();BASE=null;LIVE='?';for(const k of OW_ORDER)await getLand(k);await getLand('magic');await need([...new Set([...Object.values(OW_PROPS).flat().map(q=>q[0]),'standing-brazier-c9e4ee','treasure-chest-c2ac4f','wooden-barrel-6afab0','field-rock-5e37c6','mimic-chest-57e440'])]);
 const root=W.grp,sky={water:0};
 W.terr=(x,z)=>Math.abs(x)<HX+8&&Math.abs(z)<HZ+8&&!inPit(x,z)?owHeight(x,z):-1e3;
 W.bound=(p,r)=>{p.x=C(-HX+2,HX-2,p.x);p.z=C(-HZ+2,HZ-2,p.z);for(const k in FORTS){const b=FORTS[k].boss,a=p.x-b.x,c=p.z-b.z;if(p.y>b.y-2&&p.y<b.y+8&&Math.abs(a)<24&&Math.abs(c)<24){const q=Math.hypot(a,c),lim=Math.abs(a)<3.2&&c>0?40:b.r;if(q>lim){p.x=b.x+a/q*lim;p.z=b.z+c/q*lim}}}};
 // the fortresses: the same levels, stood up where they belong
 let n=0;for(const k of OW_ORDER){const c=CELL[k],lens={};for(const q of KEYS)lens[q]=W[q].length;const grp=new T.Group();root.add(grp);W.grp=grp;
  const mobs=await buildLevel(k,c.d,c.d%2?-1:1,c.d>>1,{x:c.x,y:0,z:c.oz});W.grp=root;
  const f=FORTS[k]={grp,mobs,boss:W.boss,sub:W.sub,d:c.d};for(const q of KEYS)f[q]=W[q].splice(lens[q]);
  Object.assign(OW_SITES[k].boss,W.boss);Object.assign(OW_SITES[k].sub,W.sub);
  f.it.forEach((it,i)=>it.id=k+':'+i);for(const q of f.cps)CPS[q.id]={x:q.x,y:q.y,z:q.z};
  // the bottom of the chasm, a long way down
  CT=TH[k];const g=new T.PlaneGeometry(136,220);g.rotateX(-PI/2);const m=new T.Mesh(g,surf(k=='fire'?'lava':'wat',{g:1,wat:k=='fire'?0:1,lava:k=='fire'?1:0,sc:14,k:0,ro:.1,rk:.1,nk:.8,br:.5,env:ENV[k]}));m.material.color.set(LM[k].sky[1]);m.position.set(c.x,-31,c.oz-92);m.own=1;root.add(m);
  // and its sides
  for(const[a,b,z0,z1]of[[-69.5,-68,-202,18],[68,69.5,-202,18],[-68,68,-203.5,-202]])P0.wall(c.x+a,c.x+b,-34,-.05,c.oz+z0,c.oz+z1);for(const[a,b]of[[-68,-34],[34,68]])P0.wall(c.x+a,c.x+b,-34,-.05,c.oz+16.5,c.oz+18);flush(k);
  tick&&tick(++n/14)}
 rn=rng(7741);
 // the ground, in squares, so only what can be seen is drawn
 const STEP=4,CH=72,bins=new Map(),H=new Map(),hh=(x,z)=>{const k=x*4096+z;let v=H.get(k);if(v===undefined)H.set(k,v=owHeight(x,z));return v};
 for(let x=-HX-12;x<HX+12;x+=STEP)for(let z=-HZ-12;z<HZ+12;z+=STEP){const cx=x+STEP/2,cz=z+STEP/2;if(inPit(cx,cz))continue;const k=owRegion(cx,cz),m=k=='all'?'gold':k,id=m+'|'+Math.floor(x/CH)+'|'+Math.floor(z/CH);let b=bins.get(id);if(!b)bins.set(id,b={k:m,p:[]});const a=[x,hh(x,z),z],c=[x+STEP,hh(x+STEP,z),z],d=[x,hh(x,z+STEP),z+STEP],e=[x+STEP,hh(x+STEP,z+STEP),z+STEP];b.p.push(...a,...d,...e,...a,...e,...c)}
 for(const b of bins.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.computeVertexNormals();setUV(g,b.k);g.computeBoundingSphere();const m=new T.Mesh(g,gmat(b.k));m.receiveShadow=true;m.own=1;W.grp.add(m)}
 // the sea all round
 const seaM=new T.ShaderMaterial({uniforms:{t:FU.t},vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:'varying vec3 w;uniform float t;void main(){float a=sin(w.x*.21+t*.9+sin(w.z*.13))*sin(w.z*.17-t*.7+sin(w.x*.09));vec3 c=mix(vec3(.03,.16,.34),vec3(.08,.36,.56),a*.5+.5)+smoothstep(.75,1.,a)*.18;c=mix(c,vec3(.45,.6,.78),smoothstep(250.,900.,distance(w,cameraPosition)));gl_FragColor=vec4(c,1.);}'});
 for(const[x,z,w,d]of[[0,-HZ-600,2*HX+2400,1200],[0,HZ+600,2*HX+2400,1200],[-HX-600,0,1200,2*HZ],[HX+600,0,1200,2*HZ]]){const g=new T.PlaneGeometry(w,d);g.rotateX(-PI/2);const m=new T.Mesh(g,seaM);m.position.set(x,-.55,z);m.own=1;W.grp.add(m)}
 // trees, rocks and odd things, drawn many at a time. never on the road through a field
 const sites=[];for(const k in OW_SITES){const s=OW_SITES[k];sites.push([s.camp.x,s.camp.z,12]);for(const c of s.chests||[])sites.push([c.x,c.z,4])}
 const lists=new Map();let cnt=0;const M=new T.Matrix4(),e=new T.Euler();
 for(let i=0;i<9000&&cnt<1300;i++){const x=(rn()*2-1)*(HX-8),z=(rn()*2-1)*(HZ-8);if(inPit(x,z)||inPit(x+5,z)||inPit(x-5,z)||inPit(x,z+7)||inPit(x,z-5)||Math.hypot(x,z)<56||sites.some(([sx,sz,sr])=>(x-sx)**2+(z-sz)**2<sr*sr))continue;const k=owRegion(x,z);if(k=='all')continue;const c=CELL[k];if(Math.abs(x-c.x)<34&&z>c.oz+17&&z<c.oz+104)continue;const set=OW_PROPS[k],q=rn(),[id,ht]=set[q<.55?0:q<.88?1:2],big=ht>7;if(big&&rn()<.55)continue;const sc=ht*(.75+.55*rn()),key=id+'|'+Math.floor(x/CH)+'|'+Math.floor(z/CH);let l=lists.get(key);if(!l)lists.set(key,l={id,m:[]});l.m.push([x,owHeight(x,z)-.15,z,sc,rn()*6.283]);cnt++;if(sc>3.2){const rr=Math.min(1.4,sc*.14);W.wa.push({x0:x-rr,x1:x+rr,z0:z-rr,z1:z+rr,y0:-2,y1:owHeight(x,z)+sc,soft:1})}}
 const geos={};for(const{id,m}of lists.values()){let g=geos[id];if(!g){g=geos[id]=flat(id);g.computeBoundingBox()}const b=g.boundingBox,hg=b.max.y-b.min.y,im=new T.InstancedMesh(g,vcM,m.length);m.forEach(([x,y,z,h,ry],i)=>{const s=h/hg;M.compose(V(x,y-b.min.y*s,z),new T.Quaternion().setFromEuler(e.set(0,ry,0)),V(s,s,s));im.setMatrixAt(i,M)});im.computeBoundingSphere();im.castShadow=im.receiveShadow=true;W.grp.add(im)}
 // camps, and a lit road from each one to its fortress door
 for(const k of OW_ORDER){const s=OW_SITES[k],c=CELL[k];CT=TH[k];const{x,z}=s.camp;s.camp.y=owHeight(x,z);checkpoint(x,s.camp.y,z,k);CPS[k]={x,y:s.camp.y,z};for(const[dx,dz]of[[-5,3],[5,3]])brazier(x+dx,owHeight(x+dx,z+dz),z+dz,1.8);barrel(x+6,owHeight(x+6,z-3),z-3);barrel(x+7.2,owHeight(x+7.2,z-2.2),z-2.2);for(const dz of[24,48,72])for(const dx of[-9,9])brazier(c.x+dx,owHeight(c.x+dx,c.oz+dz),c.oz+dz,1.6)}
 // the middle: a ring of fire
 CT=TH.gold;for(let i=0;i<14;i++){const a=i/14*6.283;brazier(Math.sin(a)*20,owHeight(0,0),Math.cos(a)*20,3.4)}checkpoint(0,owHeight(0,40),40,'all');OW_SITES.all.camp.y=owHeight(0,40);CPS.all={x:0,y:owHeight(0,40),z:40};
 // grass
 for(const k of OW_ORDER){const c=CELL[k];blades(300,i=>{const g=Math.floor(i/12),a=E.bhA(i+c.x+c.oz)*6.283,cx=c.x+Math.sin(g*2.4)*(12+g*1.4),cz=c.oz+62+Math.cos(g*2.4)*(10+g*1.2),x=cx+Math.sin(a)*E.bhA(i+90)*3.5,z=cz+Math.cos(a)*E.bhA(i+91)*3.5;if(inPit(x,z)||Math.abs(x-c.x)<3)return null;return[x,owHeight(x,z)-.05,z,.7+E.bhA(i+5)*.7,a]},TH[k].g)}
 BASE={};for(const q of KEYS)BASE[q]=W[q];LIVE='?';fortsNear([]);
 W.spawn={x:OW_SITES.water.camp.x,z:OW_SITES.water.camp.z+4,y:owHeight(OW_SITES.water.camp.x,OW_SITES.water.camp.z+4),yaw:PI};W.kill=-26;return{sites:OW_SITES,order:OW_ORDER}};
