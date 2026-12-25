
// eyes were measured once
TG[0].g.visible=false;SPI.visible=false;SC.remove(TG[0].g,SPI,KEY);EYC.value=TH.eyc.map(v=>new T.Vector2(...v));
const BAK=new T.DirectionalLight(0xffffff,0);SC.add(BAK,BAK.target);SC.background=null;SC.fog=new T.FogExp2(0x203050,.012);R.localClippingEnabled=false;
const setCUR=(g,s=1)=>{CURG=g;CURS=s};const fxReset=()=>{AIRP.visible=AIRB.visible=false;fln=0;dust.n=0;PLS.forEach(p=>p.off());for(const m of[BUL,ROK,CUB])m.k=0;for(const m of[DOME,PUD,BLB,PCK,...RNG,...FLA,...SMK])m.visible=false};
const fxDone=()=>{flameEnd();for(const m of[BUL,ROK,CUB]){m.count=m.k;m.visible=m.k>0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}};
const cats=async()=>{if(!CATS){await need(CATID);CATS=CATID.map(flat)}};
// ---- one Tung, ready to be put anywhere, at any size
const makeTung=async(k,lod='ixm')=>{if(k=='cat')await cats();if(k=='water'&&!aIce)freeTung(await makeTung('ice'));LODI=lod;const i=GI[k],root=new T.Group(),real=SC.add;SC.add=(...a)=>{root.add(...a);return SC};let o;try{o=mkF(i);WP[i]=undefined;await BUILD[k]();o.wp=WP[i]||new T.Group();if(!o.wp.parent)root.add(o.wp);regA(o,i);regB(o,i)}finally{SC.add=real}root.matrixAutoUpdate=false;real.call(SC,root);o.root=root;o.act=ACT[k];o.G=new T.Matrix4();root.traverse(m=>{if(m.isMesh&&!m.isSkinnedMesh&&!m.isInstancedMesh)m.frustumCulled=false});return o};
const freeTung=o=>{SC.remove(o.root);o.root.traverse(m=>{if(m.geometry&&!m.isSkinnedMesh)m.geometry.dispose()})};
const _I=new T.Matrix4();
// ===== EVERYBODY AT ONCE. each part is a real piece of the Tung it came from, all moving to the same pose
const zoneOf=(b,x,y,z)=>b>=10&&b<=42?'La':b>=43&&b<=73?'Ra':b>=104?'Ll':b>=100&&b<=103?'Rl':y>17.6?(x>0?'Fl':'Fr'):x>0?'Tl':'Tr';
const cutBody=(m,zones)=>{const G=m.geometry,ix=G.index,p=G.attributes.position,I=G.attributes.skinIndex,W9=G.attributes.skinWeight,k=[];const bone=a=>{let b=I.getX(a),w=W9?W9.getX(a):1;if(W9)for(let i=1;i<4;i++)if(W9.getComponent(a,i)>w){w=W9.getComponent(a,i);b=I.getComponent(a,i)}return b};for(let i=0;i<ix.count;i+=3){const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2),x=(p.getX(a)+p.getX(b)+p.getX(c))/3,y=(p.getY(a)+p.getY(b)+p.getY(c))/3,z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3;if(zones.includes(zoneOf(bone(a),x,y,z)))k.push(a,b,c)}G.setIndex(k)};
const cellZone=c=>{const b=c.b&&c.b[0]&&c.b[0][0],l=c.b&&c.b.every(q=>q[0]<10||q[0]>73&&q[0]<100);return zoneOf(l?6:b,c.p.x*10,c.p.y*10,c.p.z*10)};
// who gives what. z: which parts of the body, g: which of his things, r: loose things that stay on (by place in the list)
const FUS={gold:{z:['Tr','Fr'],g:[0,2,3],r:[]},metal:{z:['Tl','Fl'],g:[1,2,5],r:[]},fire:{z:[],g:[],r:[],fx:1},ice:{z:[],g:[1,3],r:[]},water:{z:['Rl'],g:[],r:[4]},game:{z:[],g:[1],r:[]},tv:{z:[],g:['tv'],r:[]},block:{z:[],g:[],r:[],cells:['La']},brick:{z:[],g:[],r:[],cells:['Ll']},xmas:{z:[],g:[9,10,11],r:[]},wood:{z:[],g:[20],r:['cape','sprout']},teddy:{z:['Ra'],g:[0,1,2,3],r:[],fur:1},cat:{z:[],g:[],r:['bak']}};
const makeFusion=async(lod='ixm')=>{const main=await makeTung('gold',lod);main.parts=[];const all=[];for(const k of KN){if(k=='magic')continue;const o=k=='gold'?main:await makeTung(k,lod),D=FUS[k];const hide=[],zero=[];o.fk=k;
  o.gear.forEach((m,i)=>{if(!D.g.includes(i)&&!(k=='tv'&&i==0))hide.push(m)});
  if(k!='teddy')cutBody(o.m,D.z);
  if(k=='teddy'){cutBody(o.m,D.z);for(const m of o.g.children)if(m!=o.m&&m.isSkinnedMesh)cutBody(m,D.z)}
  for(const m of o.g.children)if(m!=o.m&&!m.isSkinnedMesh){if(D.cells&&m.cells)zero.push([m,m.cells.map((c,i)=>D.cells.includes(cellZone(c))?-1:i).filter(i=>i>=0)]);else hide.push(m)}
  const loose=o.root.children.filter(m=>m!=o.g&&m!=o.wp);o.tidy=()=>{hide.forEach(m=>m.visible=false);const e=new T.Matrix4().makeScale(0,0,0);zero.forEach(([m,l])=>{l.forEach(i=>m.setMatrixAt(i,e));m.instanceMatrix.needsUpdate=true});loose.forEach((m,i)=>{const n=m.geometry?.attributes.position?.count||0;let ok=D.r.includes(i+o.gear.length);if(k=='wood')ok=m.isMesh&&!m.isInstancedMesh;if(k=='cat')ok=m==o.bakm;if(!ok)m.visible=false})};
  if(k=='cat'){const l=loose.filter(m=>m.isMesh&&m.geometry.attributes.position.count>6000);o.bakm=l[1]||l[0]}
  if(k=='tv'){const m=o.gear[0],k7=.60,w=m.position.clone().multiplyScalar(.1).add(o.W0[77]);o.J[6].add(m);m.position.set(w.x-o.W0[6].x,1.27-o.W0[6].y+(w.y-2.42)*k7,.29-o.W0[6].z).multiplyScalar(10);m.scale.multiplyScalar(k7)}
  o.wpT=new T.Group();all.push(o);if(o!=main){SC.remove(o.root);main.root.add(o.root);o.root.matrixAutoUpdate=false}}
 main.parts=all.filter(o=>o!=main);main.fusion=1;
 // fourteen weapons, open like a fan behind him, or wherever the fight has sent them
 main.fan=all.map((o,i)=>({o,i,p:V(0,0,0),q:_q(),s:1,out:null}));return main};
const _fq=_q(),_fm=new T.Matrix4();
const poseFusion=(o,clip,u,G,sc,t)=>{poseTung(o,clip,u,G,sc);const S9=o.sL;o.tidy();o.root.matrix.identity();o.root.matrixWorld.identity();o.g.updateMatrixWorld(true);for(const q of o.parts){q.mix=()=>({...S9,g:S9.g.clone(),d:S9.d.clone(),free:S9.free&&S9.free.clone()});q.off&&q.off();q.root.visible=true;q.root.matrix.identity();q.root.matrixWorld.identity();CURG=q.fk=='fire'?G:_fz;CURS=q.fk=='fire'?sc:0;const S0=SC.fog;play(q,clip,u,{});CURG=null;q.tidy();q.root.matrixWorldNeedsUpdate=true}
 // weapons
 const inv=_fm.copy(G).invert(),b=o.J[6].matrixWorld.clone();o.root.matrix.copy(G);o.root.matrixWorldNeedsUpdate=true;const c=V(0,0,0).setFromMatrixPosition(b),fq=_q().setFromRotationMatrix(new T.Matrix4().extractRotation(b));const yw=new T.Euler().setFromQuaternion(o.g.quaternion,'YXZ').y;for(const w of o.fan){const m=w.o.wp;if(w.o==o){m.visible=true;continue}m.visible=true;const n=w.i-1,a=(n-5.5)*.285+.03*Math.sin(t*2+n);if(w.out){if(w.out.near&&Math.hypot(w.out.p.x-cam.position.x,w.out.p.z-cam.position.z)<6.5)m.visible=false;m.position.copy(w.out.p).applyMatrix4(inv);m.quaternion.setFromEuler(new T.Euler(w.out.rx||0,w.out.ry||0,w.out.rz||0));m.quaternion.premultiply(_fq.setFromRotationMatrix(inv.clone().extractRotation(inv)));m.scale.setScalar(w.out.s||1);w.k=0}else{w.k=Math.min(1,(w.k??1)+.03);const y=_q().setFromEuler(new T.Euler(0,yw,0)),r=1.12+.10*Math.sin(t*1.7+n*.8);m.position.set(Math.sin(a)*r,1.72+Math.cos(a)*r*.95,-.62-.02*Math.abs(n-5.5)).applyQuaternion(y).add(V(o.g.position.x*0,0,0));m.position.x+=c.x*.6;m.position.z+=c.z*.6;m.position.y+=c.y-1.35;m.quaternion.setFromEuler(new T.Euler(-.12,0,-a)).premultiply(y);m.scale.setScalar(.9*S(w.k)+.001)}m.updateMatrix()}};
const _fz=new T.Matrix4().makeScale(0,0,0);
const freeFusion=o=>{o.parts.forEach(q=>q.root.traverse(m=>{if(m.geometry&&!m.isSkinnedMesh)m.geometry.dispose()}));freeTung(o)};
const poseTung=(o,clip,u,G,sc=1,fx=true)=>{o.off&&o.off();o.root.visible=true;o.root.matrix.identity();o.root.matrixWorld.identity();CURG=G;CURS=sc;play(o,clip,u,{});CURG=null;o.root.matrix.copy(G);o.root.matrixWorldNeedsUpdate=true};
const getLand=async k=>{if(LAND[k])return LAND[k];if(k=='cat')await cats();const ids=[...LDEF[k].toString().matchAll(/["'`]([a-z0-9-]+-[0-9a-f]{6})["'`]/g)].map(m=>m[1]);await need(ids);LDEF[k]();dress(k);return LAND[k]};
export{LM,T,skClone,PK,bin,loadTex,gl,GL,need,CV,R,C,L,P,S,back,V,PI,rng,tex,SC,cam,flat,HEM,SUN,FLL,FU,flame,glow,puff,EYC,UP,_q,wp,KN,GI,KCOL,ACT,WP,TX,LAND,LDEF,wCol,wJoin,wM,wTint,surf,SURF,ENV,envOf,MOOD,TP,CLT,ALLS,BAK,SKY,SKU,setSky,air,AIRP,AIRB,trail,aura,beam,orb,dome,hit9,crater,dust,zap9,BUL,ROK,CUB,RG9,STR,blobs,PUD,DOME,PCK,LE,bmp,pol,bhA,makeTung,freeTung,poseTung,makeFusion,poseFusion,freeFusion,getLand,fxReset,fxDone,setCUR};
