import * as T from 'three';import{GLTFLoader}from'three/examples/jsm/loaders/GLTFLoader.js';
// attack poses. w is how far it has wound up, h how far it has struck. Angles turn a part about the model's own axes: x tips the nose down, y turns it left, z rolls
const Q0=new T.Quaternion(),R0=new T.Quaternion(),AX={x:new T.Vector3(1,0,0),y:new T.Vector3(0,1,0),z:new T.Vector3(0,0,1)};
const tw=(g,n,ax,a)=>{const o=g.getObjectByName(n);if(!o||!a)return;g.updateMatrixWorld(true);o.parent.getWorldQuaternion(Q0);R0.setFromAxisAngle(AX[ax],a);o.quaternion.premultiply(Q0.clone().invert().multiply(R0).multiply(Q0))};
const jaws=(g,a,L='LeftMandible',R='RightMandible')=>{tw(g,L,'y',a);tw(g,R,'y',-a)},legs=(g,n,a)=>{tw(g,'LeftLeg'+n+'Hip','x',a);tw(g,'RightLeg'+n+'Hip','x',a)};
const bite=(g,w,h)=>{tw(g,'Hips','x',-.16*w+.12*h);tw(g,'Head','x',-.45*w+.4*h);jaws(g,.65*w-.2*h);legs(g,1,-.35*w)};
const sting=(g,w,h)=>{tw(g,'Hips','x',-.35*w-.75*h);tw(g,'Abdomen','x',.3*w-1.25*h);tw(g,'Head','x',.3*h);legs(g,1,-.4*h)};
const ATK={ant:bite,queen:bite,ladybird:bite,firefly:bite,wasp:sting,bumblebee:sting,
beetle:(g,w,h)=>{tw(g,'Hips','x',.14*w-.3*h);tw(g,'Head','x',.4*w-.7*h);jaws(g,.4*w-.25*h);legs(g,1,-.3*h)},
caterpillar:(g,w,h)=>{for(const n of['Fore2','Fore3','Fore4'])tw(g,n,'x',-.34*w+.16*h);tw(g,'Head','x',-.3*w+.55*h)},
aphid:(g,w,h)=>{tw(g,'Hips','x',-.2*w+.4*h);tw(g,'Rostrum','x',.3*w-1.1*h);tw(g,'Head','x',-.3*w+.2*h)},
hopper:(g,w,h)=>{tw(g,'Hips','x',-.4*w+.18*h);tw(g,'Head','x',-.25*w+.5*h);legs(g,1,-1.1*w+.2*h);legs(g,2,.35*w)},
woodlouse:(g,w,h)=>{tw(g,'Chest','x',-.5*w+.2*h);tw(g,'Head','x',-.2*w+.5*h)},
centipede:(g,w,h)=>{tw(g,'Body','x',-.22*w+.05*h);tw(g,'Chest','x',-.5*w+.25*h);tw(g,'Head','x',-.3*w+.4*h);jaws(g,.6*w-.2*h,'LeftFang','RightFang')},
snail:(g,w,h)=>{tw(g,'Neck','x',-.5*w+.3*h);tw(g,'Head','x',-.4*w+.5*h);tw(g,'LeftFeeler','x',-.5*h);tw(g,'RightFeeler','x',-.5*h)},
rat:(g,w,h)=>{tw(g,'Spine','x',-.18*w);tw(g,'Neck','x',-.35*w+.3*h);tw(g,'Head','x',-.3*w+.25*h);tw(g,'Jaw','x',.75*w-.05*h)},
worm:(g,w,h)=>{for(const n of['Fore1','Fore2','Fore3'])tw(g,n,'x',-.42*w+.1*h);tw(g,'Head','x',.6*w+.35*h)},
spider:(g,w,h)=>{tw(g,'Hips','x',-.35*w+.1*h);legs(g,1,-.75*w+.35*h);legs(g,2,-.3*w+.15*h);jaws(g,.5*w-.2*h,'LeftFang','RightFang')},
butterfly:(g,w,h)=>{tw(g,'Hips','x',-.3*w+.3*h);tw(g,'Proboscis','x',.3*w-1.2*h)},
pigeon:(g,w,h)=>{tw(g,'Neck','x',-.4*w+.8*h);tw(g,'Head','x',-.2*w+.5*h)},
mantis:(g,w,h)=>{tw(g,'Prothorax','x',-.22*w+.4*h);for(const s of['Left','Right']){tw(g,s+'RaptorCoxa','x',.5*w-1.1*h);tw(g,s+'RaptorFemur','x',-.5*w+.9*h)}tw(g,'Head','x',.2*h)},
raccoon:(g,w,h)=>{tw(g,'Spine','x',-.55*w-.1*h);tw(g,'Chest','x',-.3*w+.2*h);tw(g,'RightFrontUpLeg','x',-1.5*w-.5*h);tw(g,'RightFrontElbow','x',-.6*w+.3*h);tw(g,'LeftFrontUpLeg','x',-.9*w-.3*h);tw(g,'Head','x',.4*w+.1*h);tw(g,'Jaw','x',.5*w)}};
const WH=[[.55,0],[1,0],[.3,.6],[0,1],[0,.6],[0,.2]];

const b64=a=>{const u=new Uint8Array(a.buffer);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)};
window.bake=async(name,b,clips,split,atk)=>{const G=await new GLTFLoader().parseAsync(Uint8Array.from(atob(b),x=>x.charCodeAt(0)).buffer,''),g=G.scene;const out={};const MX=new T.AnimationMixer(g);
const under=(o,n)=>{for(;o;o=o.parent)if(o.name===n)return true;return false};let info=[];
for(const part of split?['a','b']:['a']){const ms=[];g.updateMatrixWorld(true);g.traverse(o=>{if(o.isMesh&&(!split||under(o,split)===(part==='b')))ms.push(o)});
 const src=[];ms.forEach((m,mi)=>{const ge=m.geometry,ix=ge.index,n=ix?ix.count:ge.attributes.position.count,c=ge.attributes.color,mt=m.material;if(mt.map)info.push('MAP '+m.name);for(let i=0;i<n;i++){const v=ix?ix.getX(i):i;const col=mt.color.clone();if(c){col.r*=c.getX(v);col.g*=c.getY(v);col.b*=c.getZ(v)}src.push([mi,v,col,mt.transparent&&mt.opacity<.99?1:0])}});
 const clip=async(cn,N)=>{const F=[];const a=cn&&G.animations.find(x=>x.name===cn);MX.stopAllAction();if(a)MX.clipAction(a).play();const rest=[];g.traverse(o=>rest.push([o,o.quaternion.clone()]));for(let f=0;f<N;f++){for(const[o,q]of rest)o.quaternion.copy(q);if(a&&atk){MX.setTime(.0001)}if(a)MX.setTime(a.duration*f/N);if(name.startsWith('pigeon')){const s=Math.sin(f/N*6.283);for(const[n,d]of[['LeftWing',1],['RightWing',-1]]){const o=g.getObjectByName(n);o.userData.q??=o.quaternion.clone();o.quaternion.copy(o.userData.q);o.rotateZ(d*(1.35+s*.7))}}if(atk)ATK[atk](g,...WH[f]);g.updateMatrixWorld(true);const v=new T.Vector3(),P=new Float32Array(src.length*3);src.forEach(([mi,i],k)=>{const m=ms[mi];if(m.isSkinnedMesh)m.getVertexPosition(i,v);else v.fromBufferAttribute(m.geometry.attributes.position,i);v.applyMatrix4(m.matrixWorld);P.set([v.x,v.y,v.z],k*3)});F.push(P)}return[F,a?a.duration:0]};
 const [F,dur]=await clip(clips,atk?6:clips?14:1);const bx=new T.Box3();F.forEach(P=>{for(let i=0;i<P.length;i+=3)bx.expandByPoint(new T.Vector3(P[i],P[i+1],P[i+2]))});const sz=bx.getSize(new T.Vector3()),S=Math.max(sz.x,sz.y,sz.z),mn=bx.min;
 const map=new Map(),keep=[],idx=[[],[]];src.forEach((s,k)=>{const key=s[0]+'|'+[0,1,2].map(c=>Math.round(F[0][k*3+c]/S*20000)).join()+'|'+s[2].getHexString()+(F.length>1?'|'+[0,1,2].map(c=>Math.round(F[5][k*3+c]/S*20000)).join():'');let i=map.get(key);if(i===undefined){i=keep.length;map.set(key,i);keep.push(k)}idx[s[3]].push(i)});
 const pos=new Uint16Array(keep.length*3*F.length);F.forEach((P,f)=>keep.forEach((k,i)=>{for(let c=0;c<3;c++)pos[(f*keep.length+i)*3+c]=Math.round((P[k*3+c]-mn.getComponent(c))/S*65535)}));const col=new Uint8Array(keep.length*3);keep.forEach((k,i)=>{const c=src[k][2].clone().convertLinearToSRGB();col.set([c.r,c.g,c.b].map(x=>Math.round(Math.min(1,x)*255)),i*3)});
 out[part==='b'?name+'_b':name]={n:keep.length,f:F.length,d:+dur.toFixed(3),s:+S.toFixed(5),m:mn.toArray().map(v=>+v.toFixed(5)),z:sz.toArray().map(v=>+v.toFixed(4)),p:b64(pos),c:b64(col),i:b64(new Uint16Array(idx[0])),t:idx[1].length?b64(new Uint16Array(idx[1])):0}}
return[out,info]}
