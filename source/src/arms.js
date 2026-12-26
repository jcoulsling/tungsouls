// ===== WEAPONS. what you hold decides how you fight
import * as E from './all.js';
const{T,SC,V,C,L,P,S,PI,FU,glow}=E;

// frame of every weapon: the hand is at 0, the business end goes up +y
const lam=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.45,metalness:.25,flatShading:true,emissive:c,emissiveIntensity:.14,...o});
const mesh=(g,c,o)=>{const m=new T.Mesh(g,lam(c,o));m.castShadow=true;m.frustumCulled=false;return m};
const at=(m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{m.position.set(x,y,z);m.rotation.set(rx,ry,rz);return m};
const cyl=(c,r1,r2,h,y,n=8,o)=>at(mesh(new T.CylinderGeometry(r1,r2,h,n),c,o),0,y);
const box=(c,x,y,z,px=0,py=0,pz=0,rz=0,o)=>at(mesh(new T.BoxGeometry(x,y,z),c,o),px,py,pz,0,0,rz);
const cone=(c,r,h,px,py,pz,rz=0,n=6,o)=>at(mesh(new T.ConeGeometry(r,h,n),c,o),px,py,pz,0,0,rz);
const shape=(c,pts,d,o)=>{const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:1});g.translate(0,0,-d/2);return mesh(g,c,o)};
const steel={metalness:.75,roughness:.25};
const grip=(c=0x5a3420,len=.42)=>[cyl(c,.05,.055,len,-.04),cyl(0x2a1a10,.07,.07,.05,-.04-len/2)];
const MODEL={
 sword:()=>[...grip(),box(0xe8b040,.46,.08,.12,0,.2),shape(0xdfe8f4,[[-.1,.22],[.1,.22],[.085,1.55],[0,1.82],[-.085,1.55]],.05,steel),box(0x9aa8c0,.035,1.25,.075,0,.86)],
 great:()=>[...grip(0x22242c,.72),cyl(0xc89a40,.09,.09,.07,-.44),box(0x6a7080,.78,.13,.17,0,.36,0,0,steel),shape(0xc2ccdc,[[-.2,.4],[.2,.4],[.23,2.05],[0,2.45],[-.23,2.05]],.08,steel),box(0xff7a30,.06,1.55,.11,0,1.25,0,0,{emissive:0xff5a10,emissiveIntensity:.8})],
 spear:()=>[cyl(0x7a5230,.045,.045,2.5,.5),cyl(0xd8b050,.075,.075,.1,1.74),shape(0xc8f4ff,[[0,1.78],[.15,2.02],[0,2.62],[-.15,2.02]],.07,{...steel,emissive:0x40b0e0,emissiveIntensity:.45}),cyl(0x3a2a18,.06,.06,.5,-.05),cone(0xe04a3c,.11,.34,0,1.56,0,PI)],
 // the fish spear: a long pole, a sharp middle point and two sprung prongs with barbs that hold the fish
 gaff:()=>{const l=[cyl(0x9a6a3a,.045,.05,2.45,.45),cyl(0x3a2a18,.062,.062,.46,-.06),cone(0xe8e0d0,.055,.62,0,2.0,0),cyl(0x2a1a10,.085,.085,.16,1.66)];for(const q of[-1,1]){l.push(shape(0xc8a46a,[[q*.04,1.66],[q*.13,1.70],[q*.31,2.06],[q*.26,2.38],[q*.18,2.36],[q*.22,2.06]],.06));l.push(cone(0xf0e8d8,.04,.24,q*.16,2.27,0,q*2.35))}for(let i=0;i<3;i++)l.push(at(mesh(new T.TorusGeometry(.064,.018,5,10),0xb03028),0,1.55-i*.09,0,PI/2));return l},
 hammer:()=>[cyl(0x6a4428,.055,.06,1.75,.3),cyl(0x2a1a10,.075,.075,.4,-.3),box(0x8a8f9c,.88,.5,.5,0,1.38,0,0,steel),box(0xd8b050,.14,.58,.58,-.34,1.38),box(0xd8b050,.14,.58,.58,.34,1.38),cone(0xc8ccd8,.14,.22,0,1.75,0)],
 twin:()=>[...grip(0x222028,.3),box(0x8a7040,.26,.07,.1,0,.14),shape(0xe0e8f8,[[-.07,.15],[.12,.15],[.2,.6],[.12,1.0],[-.02,1.18],[.05,.7]],.05,steel)],
 scythe:()=>[cyl(0x3a2c34,.045,.05,2.2,.45),cyl(0x8a70b0,.075,.075,.12,1.5),shape(0xd8e0f0,[[.02,1.62],[.34,1.72],[.78,1.55],[1.12,1.02],[.74,1.33],[.32,1.42],[.02,1.38]],.05,steel),cone(0xd8e0f0,.06,.25,-.09,1.5,0,PI/2)],
 staff:()=>[cyl(0xe8d8f8,.04,.048,1.75,.35),cyl(0xd8a830,.07,.07,.1,1.18),at(mesh(new T.TorusGeometry(.22,.035,6,20),0xffd23a,steel),0,1.45),at(mesh(new T.OctahedronGeometry(.17),0xff70d8,{emissive:0xff40c0,emissiveIntensity:1.1}),0,1.45),cone(0xffd23a,.05,.2,0,1.76,0)],
 lance:()=>[cyl(0x2a70e0,.055,.065,.6,-.05),cone(0xf4f4f4,.19,2.0,0,1.4,0,0,10),cyl(0xe8302a,.28,.12,.18,.34,10),...[0,1,2].map(i=>at(mesh(new T.TorusGeometry(.15-i*.035,.022,5,14),0xe8302a),0,.8+i*.45,0,PI/2))],
 club:()=>[...grip(0x6a4428,.4),cyl(0xb07a40,.17,.07,1.35,.85,10),at(mesh(new T.SphereGeometry(.17,10,8),0xb07a40),0,1.52),...[0,1,2,3,4,5].map(i=>cone(0xd8d8e0,.045,.16,Math.sin(i*2.4)*.17,.95+i*.1,Math.cos(i*2.4)*.17,-Math.sin(i*2.4)*1.5,5,steel))]
};

// ---- the moves. each row: [when, pose, ease]. g is the hand, d is where the weapon points
const IDLE={g:[-.56,1.2,.34],d:[-.16,.96,.22],two:0,free:[.62,1.05,.1],cr:.05,hk:[0,0,0],x:0,y:0,z:0,yaw:0,rx:0,kick:0,run:0,st:.24};
const clip=(dur,hit,K)=>({dur,hit,K:K.map(([t,p,e])=>[t,{...IDLE,...p},e])});
const nrm=d=>{const l=Math.hypot(...d)||1;return[d[0]/l,d[1]/l,d[2]/l]};
const sample=(c,u)=>{const K=c.K;let i=0;while(i<K.length-2&&u>=K[i+1][0])i++;const a=K[i],b=K[Math.min(K.length-1,i+1)],e=b[2],p=a===b?1:P(u,a[0],b[0]),k=e=='in'?p**1.9:e=='out'?1-(1-p)**2:S(p),A=a[1],B=b[1],mix=(x,y)=>x.map((v,j)=>L(v,y[j],k));
 const da=V(...nrm(A.d)),db=V(...nrm(B.d));let d;const q=new T.Quaternion().setFromUnitVectors(da,db);d=da.applyQuaternion(new T.Quaternion().slerp(q,k));
 return{g:V(...mix(A.g,B.g)),d,free:V(...mix(A.free,B.free)),hk:mix(A.hk,B.hk),two:L(A.two,B.two,k),cr:L(A.cr,B.cr,k),x:L(A.x,B.x,k),y:L(A.y,B.y,k),z:L(A.z,B.z,k),yaw:L(A.yaw,B.yaw,k),rx:L(A.rx,B.rx,k),kick:L(A.kick,B.kick,k),st:L(A.st,B.st,k),run:0}};
// building blocks
const thrust=(dur,hit,{h=1.35,back=-.25,far=.95,drop=0,two=1,z=.5,side=-.2}={})=>clip(dur,hit,[[0,{}],[hit*.55,{g:[-.55,h,back],d:[.05,drop*-.3,1],two,cr:.24,yaw:-.45,z:-.15,st:.4,free:[.5,h,.5]}],[hit,{g:[side,h,far],d:[0,drop,1],two,cr:.34,yaw:.18,z,st:.46,free:[.5,h-.2,.2]},'in'],[hit+.14,{g:[side,h,far],d:[0,drop,1],two,cr:.34,yaw:.18,z,st:.46}],[dur,{}]]);
const slash=(dur,hit,dir,{h=1.45,wide=1,two=0,z=.45,cr=.28}={})=>clip(dur,hit,[[0,{}],[hit*.55,{g:[-.55-.1*dir,h+.45*(dir>0),-.05],d:[-.75*dir*wide,.55,-.45],two,cr:.16,yaw:-.45*dir,st:.34}],[hit,{g:[-.15,h,.72],d:[0,0,1],two,cr,yaw:.15*dir,z,st:.42},'in'],[hit+.15,{g:[.2*dir-.1,h-.35,.48],d:[.9*dir*wide,-.4,.35],two,cr:cr+.05,yaw:.55*dir,z,st:.42},'out'],[dur,{}]]);
const chop=(dur,hit,{two=1,jump=0,z=.55,back=-.93}={})=>clip(dur,hit,[[0,{}],[hit*.55,{g:[-.35,2.3,-.02],d:[-.05,.4,back],two,cr:.16,z:-.14,hk:[-.2,0,0],y:jump*.5,st:.34}],[hit*.82,{g:[-.22,2.28,.3],d:[0,.85,.5],two,cr:.05,z:z*.4,y:jump,st:.34},'in'],[hit,{g:[-.12,1.0,.72],d:[0,-.34,.94],two,cr:.58,z,hk:[.2,0,0],st:.46},'in'],[hit+.22,{g:[-.12,.98,.72],d:[0,-.38,.92],two,cr:.6,z,st:.46}],[dur,{}]]);
const spin=(dur,hit,{two=0,h=1.4,jump=.15,turns=1}={})=>clip(dur,hit,[[0,{}],[hit*.4,{g:[-.62,h-.2,-.1],d:[-.7,-.1,-.7],two,cr:.4,yaw:-.7,st:.36}],[hit,{g:[-.2,h+.1,.7],d:[0,.05,1],two,cr:.2,yaw:6.283*turns*.92,y:jump,z:.3,st:.4}],[hit+.16,{g:[.1,h,.5],d:[.85,0,.5],two,cr:.3,yaw:6.283*turns+.35,z:.3,st:.4},'out'],[dur,{yaw:6.283*turns}]]);
const flick=(dur,hit)=>clip(dur,hit,[[0,{}],[hit*.6,{g:[-.5,.95,.1],d:[-.2,-.75,.62],two:1,cr:.5,z:-.05,st:.42}],[hit,{g:[-.2,1.55,.75],d:[0,.35,.93],two:1,cr:.2,z:.45,st:.42},'in'],[hit+.16,{g:[-.25,2.2,.45],d:[.1,.95,.25],two:1,cr:.02,y:.15,z:.45},'out'],[dur,{}]]);
const jab=(dur,hit,q)=>clip(dur,hit,[[0,{}],[hit*.5,{g:[-.62,1.5,-.05],d:[-.3*q,.3,.9],cr:.2,yaw:-.35*q,free:[.7,1.6,-.05],st:.34}],[hit,{g:[-.2,1.45,.8],d:[.55*q,0,.85],cr:.3,yaw:.3*q,z:.35,free:[.55,1.4,.7],st:.42},'in'],[dur,{}]]);
// holds: how it sits in the hands while standing and running
const HOLD={great:{g:[-.42,1.55,.2],d:[-.35,.7,-.62],two:0},spear:{g:[-.5,1.3,.25],d:[-.04,.22,.97],two:0},gaff:{g:[-.6,1.25,.3],d:[-.1,.98,.12],two:0},hammer:{g:[-.45,1.5,.25],d:[-.2,.75,-.62],two:0},scythe:{g:[-.58,1.25,.3],d:[-.2,.96,.12],two:0},staff:{g:[-.6,1.3,.35],d:[0,1,.08],two:0},lance:{g:[-.55,1.15,.3],d:[-.02,.35,.94],two:0},twin:{g:[-.62,1.15,.3],d:[-.5,.25,.83],two:0,free:[.62,1.15,.45]}};

// dmg, rch: times the Tung's own numbers. arc: how far round a hit reaches (radians each side)
export const ARMS={
 bat:{n:'Bat',d:'Two swings and an overhead. Honest work.',dmg:[1,1.05,1.35],rch:1,arc:1.05,spd:1},
 sword:{n:'Sword',d:'Quick cuts, then a full spin.',dmg:[.85,.9,1.25],rch:1.05,arc:1.1,spd:1.12,model:'sword',c:[slash(.72,.3,1),slash(.72,.3,-1),spin(.9,.45)],heavy:chop(1.05,.55,{two:0})},
 great:{n:'Greatsword',d:'Two hands. Slow, wide and enormous.',dmg:[1.5,1.6,2.1],rch:1.25,arc:1.6,spd:.84,model:'great',c:[slash(1.0,.48,1,{two:1,wide:1.2}),slash(1.0,.46,-1,{two:1,wide:1.2,h:1.25}),chop(1.15,.62)],heavy:spin(1.3,.7,{two:1,turns:2,jump:.35}),quake:1},
 spear:{n:'Spear',d:'Stabs from far away. Narrow and fast.',dmg:[.95,1,1.4],rch:1.45,arc:.42,spd:1.08,model:'spear',c:[thrust(.66,.28,{two:1}),thrust(.66,.26,{h:1.65,drop:-.08}),slash(.95,.45,1,{two:1,wide:1.2})],heavy:thrust(1.05,.55,{far:1.15,z:1.5,back:-.55})},
 gaff:{n:'Fish spear',d:'Low stab, downward spike, then flick them up.',dmg:[1,1.15,1.35],rch:1.4,arc:.55,spd:1.02,model:'gaff',always:1,c:[thrust(.72,.3,{h:1.15,drop:-.22}),chop(.9,.45,{z:.7,back:-.5}),flick(.95,.42)],heavy:chop(1.2,.66,{jump:1.1,z:1.2,back:-.2}),up:1},
 hammer:{n:'Hammer',d:'The ground shakes when it lands.',dmg:[1.55,1.7,2.2],rch:1.0,arc:1.2,spd:.8,model:'hammer',c:[chop(1.05,.5),slash(1.0,.48,-1,{two:1}),flick(1.05,.5)],heavy:chop(1.35,.75,{jump:1.3,z:.9}),quake:2},
 twin:{n:'Twin blades',d:'One in each hand. Never stops.',dmg:[.62,.62,1],rch:.92,arc:1.15,spd:1.35,model:'twin',dual:1,c:[jab(.55,.22,1),jab(.55,.2,-1),spin(.75,.36)],heavy:spin(1.05,.5,{turns:2,jump:.6}),hits:2},
 scythe:{n:'Scythe',d:'Reaches nearly all the way round.',dmg:[1.05,1.1,1.6],rch:1.3,arc:2.3,spd:.95,model:'scythe',c:[slash(.9,.42,1,{wide:1.35,two:1,h:1.3}),slash(.9,.4,-1,{wide:1.35,two:1,h:1.05,cr:.45}),spin(1.05,.52,{two:1,h:1.15})],heavy:spin(1.4,.72,{two:1,turns:3,jump:.5})},
 staff:{n:'Wand staff',d:'Every swing throws a star.',dmg:[.55,.6,.8],rch:.9,arc:1,spd:1.05,model:'staff',c:[slash(.75,.36,1,{h:1.55}),slash(.75,.36,-1,{h:1.55}),thrust(.9,.45,{two:0,h:1.6,far:.85})],heavy:chop(1.15,.6,{jump:.5}),bolt:1},
 lance:{n:'Lance',d:'Charges straight through them.',dmg:[1.15,1.2,1.6],rch:1.5,arc:.35,spd:.95,model:'lance',c:[thrust(.75,.32,{two:0,z:.9}),thrust(.75,.32,{two:0,h:1.55,z:.9}),thrust(1.0,.5,{two:1,z:1.3,far:1.1})],heavy:thrust(1.25,.65,{two:1,z:2.4,far:1.15,back:-.5}),dash:1},
 club:{n:'Spiked club',d:'Big lazy swings that knock everyone over.',dmg:[1.25,1.35,1.75],rch:1.05,arc:1.45,spd:.9,model:'club',c:[slash(.95,.46,1,{wide:1.15}),slash(.95,.46,-1,{wide:1.15}),spin(1.15,.6,{jump:.1})],heavy:chop(1.15,.62,{two:1,jump:.7}),kb:1.7}};
// each Tung's own weapon. water keeps the key 'water' underneath; his name is Gaff now
export const SIG={wood:'bat',gold:'sword',fire:'twin',ice:'spear',water:'gaff',metal:'great',game:'lance',tv:'staff',block:'hammer',brick:'sword',xmas:'scythe',teddy:'club',cat:'twin',magic:'staff'};
export const RARE={sword:4,great:4,spear:4,gaff:4,hammer:4,twin:4,scythe:4,staff:4,lance:4,club:4};
export const CHARMS={ruby:['Ruby',0xff2450],sapphire:['Sapphire',0x2a70ff],emerald:['Emerald',0x20d070],amethyst:['Amethyst',0xb060ff],topaz:['Topaz',0xffb020],pearl:['Pearl',0xf4f0ff],bell:['Little bell',0xffd23a],snow:['Snowflake',0x9fe8ff],fish:['Little salmon',0xff7a68],pancake:['Tiny pancake',0xe8a850],star:['Star',0xfff070],heart:['Heart',0xff70c0]};

const charmMesh=k=>{const[,c]=CHARMS[k],g=new T.Group(),chain=new T.Group();chain.add(at(mesh(new T.CylinderGeometry(.008,.008,.2,4),0xd8b050,steel),0,-.1),at(mesh(new T.TorusGeometry(.028,.008,4,8),0xd8b050,steel),0,-.02));g.add(chain);
 const o={emissive:c,emissiveIntensity:.55,metalness:.5,roughness:.15};let m;
 if(k=='bell')m=mesh(new T.ConeGeometry(.085,.13,10),c,o);else if(k=='pearl')m=mesh(new T.SphereGeometry(.075,10,8),c,o);else if(k=='pancake')m=mesh(new T.CylinderGeometry(.09,.09,.045,12),c,o),m.rotation.x=PI/2;
 else if(k=='fish'){m=new T.Group();const b=mesh(new T.SphereGeometry(.07,8,6),c,o);b.scale.set(.6,1.5,.5);m.add(b,at(mesh(new T.ConeGeometry(.055,.08,4),c,o),0,-.13))}
 else if(k=='star'||k=='heart'||k=='snow'){const pts=[];if(k=='heart')pts.push([0,-.09],[.09,.01],[.08,.07],[.04,.085],[0,.045],[-.04,.085],[-.08,.07],[-.09,.01]);else{const n=k=='star'?5:6;for(let i=0;i<n*2;i++){const a=i*PI/n,r=i%2?.04:.1;pts.push([Math.sin(a)*r,Math.cos(a)*r])}}m=shape(c,pts,.03,o)}
 else{m=mesh(new T.OctahedronGeometry(.085),c,o);m.scale.y=1.35}
 m.position.y=-.29;g.add(m);return g};

// hang the right things on a Tung. w: weapon key (empty means his own), ch: charm key
export const dress=(o,w,ch)=>{undress(o);const k=o.k,sig=SIG[k],key=w&&ARMS[w]?w:sig,A=ARMS[key];const R=o.rig={key,A,own:key==sig&&(key=='bat'||key=='sword'),hold:HOLD[key],g:null,off:null,ch:null,sw:0,vs:0,last:V(0,0,0),t:0};
 const root=o.wp.parent;if(!R.own&&A.model){R.g=new T.Group();MODEL[A.model]().forEach(m=>R.g.add(m));R.g.scale.setScalar(1.05);root.add(R.g);if(A.dual){R.off=new T.Group();MODEL[A.model]().forEach(m=>R.off.add(m));root.add(R.off)}}
 if(ch&&CHARMS[ch]){R.ch=charmMesh(ch);R.ch.scale.setScalar(1.35);root.add(R.ch)}
 return R};
export const undress=o=>{const R=o.rig;if(!R)return;for(const m of[R.g,R.off,R.ch])if(m){m.removeFromParent();m.traverse(q=>{q.geometry?.dispose();q.material?.dispose?.()})}o.rig=null};
// the pose he is in, changed to suit the weapon. called before the pose is blended
export const style=(o,clipName,u,s)=>{const R=o.rig;if(!R||!R.A.c)return s;const A=R.A;
 const i={atk1:0,atk2:1,atk3:2}[clipName];if(i!==undefined)return{...s,...sample(A.c[i],u),p0:undefined};
 if(clipName=='special')return{...s,...sample(A.heavy,u),p0:undefined};
 if(R.hold&&(clipName=='idle'||clipName=='run')){const h=R.hold,b=Math.sin(u*(clipName=='run'?16:2.4))*(clipName=='run'?.06:.02),q={...s,p0:undefined,g:V(h.g[0],h.g[1]+b,h.g[2]),d:V(...h.d).normalize(),two:h.two};if(h.free)q.free=V(...h.free);return q}
 return s};
export const timing=(o,clipName)=>{const R=o.rig;if(!R||!R.A.c)return null;const i={atk1:0,atk2:1,atk3:2}[clipName];return i!==undefined?R.A.c[i]:clipName=='special'?R.A.heavy:null};
const _q=new T.Quaternion(),_v=V(0,0,0),_d=V(0,0,0),DOWN=V(0,-1,0),_M=new T.Matrix4();
// after he is posed: put the new weapon where the old one was, and let the charm swing
export const settle=(o,dt)=>{const R=o.rig;if(!R)return;const wp=o.wp;
 if(R.g){const show=wp.visible;R.g.visible=show;wp.visible=false;R.g.position.copy(wp.position);R.g.quaternion.copy(wp.quaternion);const k=Math.min(1,wp.scale.x);R.g.scale.setScalar(1.05*Math.max(.01,k));
  if(R.off){R.off.visible=show;const L9=o.sL;if(L9&&L9.free&&L9.g){_v.copy(L9.free).sub(L9.g).applyQuaternion(o.g.quaternion);R.off.position.copy(wp.position).add(_v)}else R.off.position.copy(wp.position);_d.set(0,1,0).applyQuaternion(wp.quaternion);R.off.quaternion.copy(wp.quaternion);R.off.rotateZ(.5);R.off.rotateX(.25)}}
 if(R.ch){const w=R.g||wp;R.ch.visible=w.visible||!!R.g&&R.g.visible;_d.set(0,R.A.model?-.3:.02,0).applyQuaternion(w.quaternion).multiplyScalar(w.scale.x);_v.copy(w.position).add(_d);
  // a little pendulum
  const vx=(_v.x-R.last.x)/Math.max(dt,.016),vz=(_v.z-R.last.z)/Math.max(dt,.016);R.last.copy(_v);R.t+=dt;R.sw+=(Math.min(1.4,Math.hypot(vx,vz)*.11)-R.sw)*Math.min(1,dt*6);R.ch.position.copy(_v);const sp=Math.hypot(vx,vz)||1;R.ch.rotation.set(-vz/sp*R.sw+.18*Math.sin(R.t*5),0,vx/sp*R.sw+.14*Math.cos(R.t*4.3))}};
