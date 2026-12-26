// Rocketbox FBX -> compact GLBs with a clean shared skeleton + one clip bank.
//   node tools/actors_build.mjs            (after: python3 tools/actors_tex.py)
// Skeleton surgery: Bip01 merged into Pelvis, thighs re-parented Spine->Pelvis, clavicles Neck->Spine2,
// face helpers merged into Head (eyes, upper lids and jaw kept). Body proportions are changed by re-binding
// (bone scale baked into the rest mesh), so nothing carries runtime scale.
import fs from 'fs';
import {load,THREE} from './actors_fbx.mjs';
const R='/home/claude/garage/',TMP=R+'tools/actors_tmp/',OUT=R+'assets/mdl/';
const {Vector3:V,Quaternion:Q,Matrix4:M}=THREE;
const cl=n=>n.replace(/^Bip0[12]_?/,'').replace('Clavicle','Clav').replace('UpperArm','Arm').replace('Forearm','Fore');
const KEEP=['Pelvis','Spine','Spine1','Spine2','Neck','Head','LEye','REye','LEyeBlinkTop','REyeBlinkTop','MJaw'];
for(const s of['L','R'])for(const b of['Clav','Arm','Fore','Hand','Thigh','Calf','Foot','Toe0'])KEEP.push(s+'_'+b);
for(const s of['L','R'])for(let f=0;f<5;f++)KEEP.push(`${s}_Finger${f}`,`${s}_Finger${f}1`,`${s}_Finger${f}2`);
const PAR={Pelvis:null,L_Thigh:'Pelvis',R_Thigh:'Pelvis',L_Clav:'Spine2',R_Clav:'Spine2'};
export function skel(o){o.updateMatrixWorld(true);const m={};o.traverse(n=>{if(n.isBone){const c=cl(n.name)||'Bip01';m[c]=n}});return m}
const parentOf=(bones,n)=>{if(n in PAR)return PAR[n];let p=bones[n].parent;while(!KEEP.includes(cl(p.name)))p=p.parent;return cl(p.name)};
import {combine,extras} from './actors_merge.mjs';
function avatar(name,file,mats,scale,opts={}){const vert=null;
  const o=load(R+'raw/av/'+file),bones=skel(o);let mesh;o.traverse(n=>{if(n.isSkinnedMesh)mesh=n});
  if(opts.head||opts.extra)mesh=combine(o,mesh,bones,opts);
  const names=KEEP.filter(n=>bones[n]),par=names.map(n=>{const p=parentOf(bones,n);return p?names.indexOf(p):-1});
  const order=[];const add=i=>{if(order.includes(i))return;if(par[i]>=0)add(par[i]);order.push(i)};names.forEach((_,i)=>add(i));
  const N=order.map(i=>names[i]),P=order.map(i=>par[i]<0?-1:order.indexOf(par[i]));
  // old rest world (cm)
  const W0=N.map(n=>bones[n].matrixWorld.clone()),q0=W0.map(m=>new Q().setFromRotationMatrix(m)),p0=W0.map(m=>new V().setFromMatrixPosition(m));
  const S=N.map(n=>{let s=scale[n]||scale[n.replace(/^[LR]_/,'')]||(/Finger/.test(n)?scale.Finger:/Eye|Jaw/.test(n)?scale.Head:0)||scale.all||[1,1,1];return typeof s==='number'?[s,s,s]:s});
  const p1=[];N.forEach((n,i)=>{if(P[i]<0){p1[i]=p0[i].clone();return}const j=P[i],l=p0[i].clone().sub(p0[j]).applyQuaternion(q0[j].clone().invert());const s=scale.off?.[n.replace(/^[LR]_/,'')]||S[j];l.set(l.x*s[0],l.y*s[1],l.z*s[2]);p1[i]=l.applyQuaternion(q0[j]).add(p1[j])});
  const W1=N.map((n,i)=>new M().compose(p1[i],q0[i],new V(1,1,1)));
  const D=N.map((n,i)=>W1[i].clone().multiply(new M().makeScale(...S[i])).multiply(W0[i].clone().invert()));
  {const hd=N.indexOf('Head');N.forEach((n,i)=>{if(/Eye|Jaw/.test(n))D[i]=D[hd]})} // eyes, lids and jaw are part of the skull: an uneven head scale must not shear them on their own axes (it pulled the mouth open)
  // vertices
  const g=mesh.geometry,at=g.attributes,mw=mesh.bindMatrix.clone();const nv=at.position.count,skb=mesh.skeleton.bones;
  const map=skb.map(b=>{let n=b;while(!N.includes(cl(n.name)))n=n.parent.isBone?n.parent:bones.Pelvis;return N.indexOf(cl(n.name))});
  const nm=new THREE.Matrix3().getNormalMatrix(mw);
  let pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),ji=new Uint8Array(nv*4),cA=at.color?Float32Array.from(at.color.array):null,wt=new Float32Array(nv*4),uvA=null;const v=new V(),t=new V(),n=new V(),a=new V();
  const only=opts.headOnly!==undefined?g.groups.filter(r=>r.materialIndex===opts.headOnly):[];
  for(let i=0;i<nv;i++){const HEADONLY=only.some(r=>i>=r.start&&i<r.start+r.count);v.fromBufferAttribute(at.position,i).applyMatrix4(mw);n.fromBufferAttribute(at.normal,i).applyMatrix3(nm).normalize();
    const w={};if(HEADONLY)w[N.indexOf('Head')]=1;else for(let k=0;k<4;k++){const x=at.skinWeight.getComponent(i,k);if(x>0){const b=map[at.skinIndex.getComponent(i,k)];w[b]=(w[b]||0)+x}}
    let e=Object.entries(w).sort((x,y)=>y[1]-x[1]).slice(0,4),s=e.reduce((x,y)=>x+y[1],0);t.set(0,0,0);a.set(0,0,0);
    e.forEach(([b,x],k)=>{ji[i*4+k]=+b;wt[i*4+k]=x/s;t.addScaledVector(v.clone().applyMatrix4(D[b]),x/s);const nn=n.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(D[b])).normalize();a.addScaledVector(nn,x/s)});
    pos.set([t.x,t.y,t.z],i*3);a.normalize();nor.set([a.x,a.y,a.z],i*3);
    if(HEADONLY){const y0=v.y,k=Math.max(0,Math.min(1,(168-y0)/9));if(v.z>1&&k>0){pos[i*3+1]-=1.9*k*k;pos[i*3+2]+=.45+.25*k;pos[i*3]+=Math.sign(v.x)*.45*k+a.x*.3}else pos[i*3+1]+=a.y*.2}}
  const uv=at.uv,uvG=(i,k)=>uvA?uvA[i*2+k]:k?uv.getY(i):uv.getX(i);
  let g0=g.groups.length?g.groups:[{start:0,count:nv,materialIndex:0}];
  const ctx={pos,nor,uv,wt,ji,N,p1,q0,mats,g0,mesh};if(vert)vert(ctx);
  // floor + metres: lowest vertex to 0
  let lo=1e9,hi=-1e9;for(let i=0;i<nv;i++){lo=Math.min(lo,pos[i*3+1]);hi=Math.max(hi,pos[i*3+1])}
  const G=(scale.global||1)*.01;for(let i=0;i<nv;i++){pos[i*3]*=G;pos[i*3+1]=(pos[i*3+1]-lo)*G;pos[i*3+2]*=G}
  p1.forEach(p=>{p.y-=lo;p.multiplyScalar(G)});
  // first person: the player lives with her hands and sleeves, so those get curved subdivision (split edges only where both ends are arm)
  if(opts.arms){for(let pass=0;pass<2;pass++){const re=pass?/Hand|Finger/:/Hand|Finger|Fore|Arm/,aw=i=>{let w=0;for(let k=0;k<4;k++)if(re.test(N[ji[i*4+k]]))w+=wt[i*4+k];return w>.6};
    const nP=[],nN=[],nU=[],nJ=[],nW=[],nC=[],ng=[];const get=i=>({p:[pos[i*3],pos[i*3+1],pos[i*3+2]],n:[nor[i*3],nor[i*3+1],nor[i*3+2]],u:[uvG(i,0),uvG(i,1)],w:[0,1,2,3].map(k=>[ji[i*4+k],wt[i*4+k]]).filter(x=>x[1]>0),a:aw(i),c:cA?cA[i]:1});
    const mid=(a,b)=>{const m=a.p.map((x,i)=>(x+b.p[i])/2),pr=c=>{const d=m.reduce((s,x,i)=>s+(x-c.p[i])*c.n[i],0);return m.map((x,i)=>x-d*c.n[i])},A=pr(a),B=pr(b),q=m.map((x,i)=>x*.4+(A[i]+B[i])*.3);let n=a.n.map((x,i)=>x+b.n[i]);const l=Math.hypot(...n)||1;n=n.map(x=>x/l);const o={};for(const c of[a,b])for(const[j,w]of c.w)o[j]=(o[j]||0)+w/2;let e=Object.entries(o).map(([j,w])=>[+j,w]).sort((x,y)=>y[1]-x[1]).slice(0,4),t=e.reduce((s,x)=>s+x[1],0);return{p:q,n,u:[(a.u[0]+b.u[0])/2,(a.u[1]+b.u[1])/2],w:e.map(x=>[x[0],x[1]/t]),a:a.a&&b.a}};
    const out=c=>{nP.push(...c.p);nN.push(...c.n);nU.push(...c.u);nC.push(c.c??1);for(let k=0;k<4;k++){nJ.push(c.w[k]?.[0]||0);nW.push(c.w[k]?.[1]||0)}};
    for(const r of g0){const st=nP.length/3;for(let i=r.start;i<r.start+r.count;i+=3){let v=[get(i),get(i+1),get(i+2)],s=[0,1,2].map(k=>v[k].a&&v[(k+1)%3].a),c=s.filter(x=>x).length;if(!c){v.forEach(out);continue}
      if(c===3){const m=[0,1,2].map(k=>mid(v[k],v[(k+1)%3]));[v[0],m[0],m[2],m[0],v[1],m[1],m[2],m[1],v[2],m[0],m[1],m[2]].forEach(out)}
      else{let k=c===1?s.indexOf(true):s.indexOf(false);if(c===1){const[a,b,d]=[v[k],v[(k+1)%3],v[(k+2)%3]],m=mid(a,b);[a,m,d,m,b,d].forEach(out)}else{const[a,b,d]=[v[k],v[(k+1)%3],v[(k+2)%3]],m=mid(b,d),n=mid(d,a);[a,b,m,a,m,n,n,m,d].forEach(out)}}}
      ng.push({start:st,count:nP.length/3-st,materialIndex:r.materialIndex})}
    pos=Float32Array.from(nP);nor=Float32Array.from(nN);uvA=Float32Array.from(nU);ji=Uint8Array.from(nJ);wt=Float32Array.from(nW);cA=Float32Array.from(nC);g0=ng}}
  // dedupe per material
  const prims=[];const key=new Map();const VP=[],VN=[],VU=[],VJ=[],VW=[],VC=[],span=[];
  mats.forEach((m,mi)=>{const idx=[],v0=VP.length/3;if(!m.skip)for(const r of g0)if(r.materialIndex===mi)for(let i=r.start;i<r.start+r.count;i++){
      const wq=[0,1,2,3].map(k=>Math.round(wt[i*4+k]*255));wq[0]+=255-wq.reduce((x,y)=>x+y);
      const f=[...pos.slice(i*3,i*3+3)].map(x=>Math.round(x*2e4)),nn=[...nor.slice(i*3,i*3+3)].map(x=>Math.round(x*127)),u=[uvG(i,0),1-uvG(i,1)],kk=f+'|'+nn.map(x=>x>>3)+'|'+u.map(x=>Math.round(x*8192))+'|'+mi+(m.ao?'|'+Math.round(cA[i]*255):'');
      let j=key.get(kk);if(j===undefined){j=VP.length/3;key.set(kk,j);VP.push(...f.map(x=>x/2e4));VN.push(...nn,0);VU.push(...u);VJ.push(...ji.slice(i*4,i*4+4));VW.push(...wq);if(m.ao){const q=Math.round(Math.min(1,cA[i])*255);VC.push(q,q,q,255)}}idx.push(j)}prims.push(idx);span.push([v0,VP.length/3-v0])});
  let ul=1e9,uh=-1e9;VU.forEach(x=>{ul=Math.min(ul,x);uh=Math.max(uh,x)});
  // glb
  const J={asset:{version:'2.0',generator:'garage actors',copyright:'Microsoft Rocketbox (MIT), modified'},scene:0,scenes:[{nodes:[0,1]}],nodes:[],meshes:[{primitives:[]}],skins:[],accessors:[],bufferViews:[],images:[],textures:[],samplers:[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}],materials:[],buffers:[{}]};
  const chunks=[];let off=0;const bv=(buf,x={})=>{const b=Buffer.from(buf.buffer,buf.byteOffset,buf.byteLength),p=(4-b.length%4)%4;J.bufferViews.push({buffer:0,byteOffset:off,byteLength:b.length,...x});chunks.push(b,Buffer.alloc(p));off+=b.length+p;return J.bufferViews.length-1};
  const acc=(arr,ct,type,count,x={},b={})=>{J.accessors.push({bufferView:bv(arr,b),componentType:ct,type,count,...x});return J.accessors.length-1};
  const nV=VP.length/3,mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];VP.forEach((x,i)=>{mn[i%3]=Math.min(mn[i%3],x);mx[i%3]=Math.max(mx[i%3],x)});
  const A={POSITION:acc(new Float32Array(VP),5126,'VEC3',nV,{min:mn,max:mx}),NORMAL:acc(new Int8Array(VN),5120,'VEC3',nV,{normalized:true},{byteStride:4}),TEXCOORD_0:acc(new Float32Array(VU),5126,'VEC2',nV),JOINTS_0:acc(new Uint8Array(VJ),5121,'VEC4',nV),WEIGHTS_0:acc(new Uint8Array(VW),5121,'VEC4',nV,{normalized:true})};
  J.extensionsUsed=['KHR_mesh_quantization','EXT_texture_webp'];
  const img={},T=f=>{if(!f)return;if(!(f in img)){const w=/webp$/.test(f);J.images.push({bufferView:bv(fs.readFileSync(TMP+f)),mimeType:w?'image/webp':'image/jpeg'});J.textures.push(w?{sampler:0,extensions:{EXT_texture_webp:{source:J.images.length-1}}}:{sampler:0,source:J.images.length-1});img[f]=J.textures.length-1}return{index:img[f]}};
  mats.forEach((m,i)=>{if(!prims[i].length)return;J.materials.push({name:m.name,doubleSided:!!m.ds,...(m.mask?{alphaMode:'MASK',alphaCutoff:m.mask}:{}),pbrMetallicRoughness:{baseColorTexture:T(m.col),metallicRoughnessTexture:T(m.rgh),metallicFactor:0,roughnessFactor:m.r??1},...(m.em?{emissiveTexture:T(m.em),emissiveFactor:[1,1,1]}:{}),normalTexture:m.nor&&{...T(m.nor),scale:m.ns??1}});
    let At=A;if(m.ao){const[v0,n]=span[i];At={};for(const k in A){const q={...J.accessors[A[k]],byteOffset:v0*({POSITION:12,NORMAL:4,TEXCOORD_0:8,JOINTS_0:4,WEIGHTS_0:4}[k]),count:n};if(q.min){q.min=[1e9,1e9,1e9];q.max=[-1e9,-1e9,-1e9];for(let j=v0*3;j<(v0+n)*3;j++){q.min[j%3]=Math.min(q.min[j%3],VP[j]);q.max[j%3]=Math.max(q.max[j%3],VP[j])}}J.accessors.push(q);At[k]=J.accessors.length-1}At.COLOR_0=acc(new Uint8Array(VC),5121,'VEC3',n,{normalized:true},{byteStride:4});prims[i]=prims[i].map(x=>x-v0)}
    J.meshes[0].primitives.push({attributes:At,indices:acc(new Uint16Array(prims[i]),5123,'SCALAR',prims[i].length),material:J.materials.length-1})});
  J.nodes.push({name:name+'_mesh',mesh:0,skin:0});
  N.forEach((n,i)=>{const j=P[i];const q=j<0?q0[i]:q0[j].clone().invert().multiply(q0[i]),p=j<0?p1[i]:p1[i].clone().sub(p1[j]).applyQuaternion(q0[j].clone().invert());const c=P.map((x,k)=>x===i?k+1:0).filter(x=>x);J.nodes.push({name:n,translation:p.toArray(),rotation:q.normalize().toArray(),...(c.length?{children:c}:{})})});
  const ib=new Float32Array(N.length*16);N.forEach((n,i)=>new M().compose(p1[i],q0[i],new V(1,1,1)).invert().toArray(ib,i*16));
  J.skins.push({joints:N.map((_,i)=>i+1),skeleton:1,inverseBindMatrices:acc(ib,5126,'MAT4',N.length)});
  J.buffers[0].byteLength=off;let js=Buffer.from(JSON.stringify(J));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);const bin=Buffer.concat(chunks);
  const h=Buffer.alloc(20);h.write('glTF',0);h.writeUInt32LE(2,4);h.writeUInt32LE(28+js.length+bin.length,8);h.writeUInt32LE(js.length,12);h.write('JSON',16);const h2=Buffer.alloc(8);h2.writeUInt32LE(bin.length,0);h2.write('BIN\0',4);
  fs.writeFileSync(OUT+`act_${name}.glb`,Buffer.concat([h,js,h2,bin]));
  console.log(name,'verts',nV,'tris',prims.map(p=>p.length/3).join('+'),'height',((hi-lo)*G).toFixed(2),'hip',p1[0].y.toFixed(3),'uv',ul.toFixed(2),uh.toFixed(2),'KB',((off+js.length)/1024|0));
}
const tri=(n,m)=>({name:n,col:m+'_col.jpg',nor:m+'_nor.jpg',rgh:m+'_rgh.jpg'}),tri2=(n,m)=>({name:n,col:m+'_col.webp',nor:m+'_nor.webp',rgh:m+'_rgh.jpg'});
const which=process.argv.slice(2),go=n=>!which.length||which.includes(n);
const web=(n,c,m,x={})=>({name:n,col:c+'_col.webp',nor:m+'_nor.'+(x.nw?'webp':'jpg'),rgh:(x.r0||c)+'_rgh.jpg',...x});
// index: 0 body, 1 head, 2 hair, then the added parts
if(go('mother'))avatar('mother','Female_Adult_09__Female_Adult_09.fbx',[web('m_body','mother_body','mother_body',{nw:1}),web('m_head','mother_head','mother_face'),{name:'m_cards',skip:1},{name:'m_bag',col:'mother_bag_col.jpg',nor:'mother_bag_nor.jpg',rgh:'mother_bag_rgh.jpg'},{name:'m_strap',col:'mother_strap_col.jpg',nor:'mother_bag_nor.jpg',rgh:'mother_bag_rgh.jpg',ds:1},{name:'m_wire',col:'mother_wire_col.jpg',rgh:'mother_wire_rgh.jpg'}],
 {Head:[1.03,.98,.96],Spine:[1,.96,.97],Spine1:[1,.95,.96],Spine2:[1,.96,.96],Arm:[1,.95,.95],Fore:[1,.95,.95],Thigh:[1.02,.95,.95],Calf:[1.03,.95,.95]},{arms:1,face:'Business_Female_03__Business_Female_03.fbx',drop:(u,y,h)=>u>.28&&u<.358&&y>.915&&h>138,head:'raw_face/Sports_Female_02_facial.fbx',extra:extras.mother});
if(go('monster'))avatar('monster','Male_Adult_20__Male_Adult_20.fbx',[{name:'d_body',col:'dark_body_col.webp',nor:'dark_body_nor.jpg',rgh:'dark_body_rgh.jpg',mask:.5,ds:1},{name:'d_head',col:'dark_head_col.webp',nor:'dark_face_nor.jpg',rgh:'dark_head_rgh.jpg',em:'dark_head_em.jpg'},{name:'d_hair',skip:1,col:'mother_hair_col.webp',rgh:'mother_bag_rgh.jpg',r:.86,mask:.35,ds:1},{name:'d_nail',col:'dark_nail_col.jpg',rgh:'dark_nail_rgh.jpg'}],
 {Head:[1.03,.98,.96],Neck:[1.12,.9,.9],Thigh:[1.10,.90,.88],Calf:[1.20,.86,.84],Spine1:[1.06,1,1],Spine2:[1.05,1,1],Arm:[1.10,.92,.92],Fore:[1.34,.82,.80],Hand:[1.16,.88,.86],Finger:[1.5,.82,.82],off:{Head:[1.35,1,1]}},{head:'raw_face/Sports_Female_02_facial.fbx',face:'Business_Female_03__Business_Female_03.fbx',masc:1,extra:extras.dark,hood:TMP+'dark_hood.raw'});
// toddlers: whole body down, head kept large, limbs a little shorter and rounder (x is along the bone)
if(go('girl'))avatar('girl','Female_Child_01__Female_Child_01.fbx',[tri('g_body','girl_body'),tri('g_head','girl_head')],{global:.70,Head:1.22,off:{Head:[.85,1,1]},Neck:[.8,1.06,1.06],Thigh:[.88,1.12,1.12],Calf:[.86,1.12,1.12],Arm:[.9,1.12,1.12],Fore:[.86,1.12,1.12],Hand:[1,1.05,1.05],Foot:[1.02,1.02,1.08]});
if(go('boy'))avatar('boy','Male_Child_01__Male_Child_01.fbx',[tri('b_body','boy_body'),tri('b_head','boy_head')],{global:.585,Head:1.42,off:{Head:[.7,1,1]},Neck:[.7,1.15,1.15],Spine1:[.95,1.05,1.05],Thigh:[.78,1.2,1.2],Calf:[.76,1.2,1.2],Arm:[.84,1.2,1.2],Fore:[.8,1.2,1.2],Hand:[1,1.12,1.12],Foot:[1.05,1.08,1.12]});
// the surgeon: long shins, forearms, neck and fingers, narrow hips and small head
if(go('surgeon'))avatar('surgeon','Medical_Male_05__Medical_Male_05.fbx',[{...tri('x_body','monster_body'),ds:true},tri('x_head','monster_head'),{...tri('x_mask','monster_mask'),ds:true}],
 {global:1.0,Thigh:[1.20,.90,.86],Calf:[1.42,.84,.80],Foot:[1.05,1.12,1.0],Toe0:[1.15,1,1],Spine:[1.1,.96,.92],Spine1:[1.14,.96,.92],Spine2:[1.10,.98,.98],Neck:[1,.92,.92],Head:[1.06,.98,.92],off:{Head:[3.1,1,1]},Clav:[1.06,1,1],Arm:[1.16,.86,.84],Fore:[1.58,.80,.78],Hand:[1.22,.9,.86],Finger:[1.62,.82,.82]},
 {headOnly:2});
/* ---------- clips ---------- */
if(go('clips')){
const BN=KEEP.filter(n=>!/Finger|Eye|Jaw/.test(n));
const list=[ // name, file, fps, loop, [t0,t1], idle crossfade s
 ['fw_slow','an/f_walk_slow_01',30,1],['fw','an/f_walk_neutral_01',30,1],['fw_fast','an/f_walk_fast_01',30,1],['fr_slow','an/f_run_slow_01',30,1],['fr','an/f_run_neutral_01',30,1],['fr_fast','an/f_run_fast_01',30,1],
 ['fi','an/f_idle_breathe_01',15,1],['fi_look','an/f_idle_look_around_01',15,1],['fi_nerv','an/f_idle_nervous_01',15,2,[2,14]],['fi_nerv2','an/f_idle_nervous_02',15,2,[4,14]],['fc','an/f_crouch_idle',15,1],
 ['f_start','an/f_walk_start',30,0],['f_stop','an/f_walk_stop',30,0],['fr_stop','an/f_run_stop',30,0],
 ['mw_drunk','an/m_walk_drunk',30,1],['mw_bruised','an/m_walk_bruised',30,1],['mr_inj','an/m_run_injured',30,1],['mr_fast','an/m_run_fast_01',30,1],['mw_slow','an/m_walk_slow_01',30,1],
 ['mi_drunk','an/m_idle_drunk_01',15,2,[3,15]],['mi_drunk2','an/m_idle_drunk_02',15,2,[6,16]],['mc','an/m_crouch_idle',15,1],
 ['s_look','an2/f_sit_chair_idle_look_around',15,1],['s_idle','an2/f_sit_chair_idle_neutral_01',12,2,[1,11]],['s_nerv','an2/m_sit_chair_idle_nervous_01',15,2,[2,10]],
 ['fr_ext','raw_new/f_run_extremefemale',30,1]];
const head=[],body=[];let off=0;
for(const[name,f,fps,loop,win,]of list){const o=load(R+(/^raw_new/.test(f)?'':'raw/')+f+'.fbx');const c=o.animations[0],mx=new THREE.AnimationMixer(o);const ac=mx.clipAction(c);ac.setLoop(THREE.LoopOnce);ac.clampWhenFinished=true;ac.play();
  const b=skel(o),hip=b.Bip01?1:1;let[t0,t1]=win||[0,c.duration];const n=Math.round((t1-t0)*fps)+1;const fr=[];
  const rest=name[0]==='m'?89.5:92.3; // hip height of the avatar family the clip was captured on
  let root0=null,rootN=null;
  const grab=t=>{mx.setTime(Math.min(t,c.duration-1e-4));o.updateMatrixWorld(true);const w={};for(const k of BN)w[k]=new Q().setFromRotationMatrix(b[k].matrixWorld);
    const h=new V();o.traverse(x=>{if(x.name==='MotionExtractionHelper')h.copy(x.position)});const p=new V().setFromMatrixPosition(b.Pelvis.matrixWorld);return{w,p,h}};
  for(let i=0;i<n;i++)fr.push(grab(t0+(t1-t0)*i/(n-1)));
  const hz0=fr[0].h.clone();const travel=fr[n-1].h.clone().sub(hz0);
  // root motion out. looped gaits: subtract the constant-speed line so pelvis surge is kept
  fr.forEach((x,i)=>{const lin=loop===1?hz0.clone().addScaledVector(travel,i/(n-1)):x.h;x.p.sub(lin.setY(0))});
  if(loop===2){const k=Math.round(fps*1.0);for(let i=0;i<k;i++){const u=i/k,s=u*u*(3-2*u),e=fr[n-1-k+1+i],a=fr[i];/* tail blends toward head */
      const j=n-1-k+1+i;const A=grab(Math.max(0,t0-(k-i-1+0)/fps));for(const q in e.w)e.w[q]=e.w[q].clone().slerp(A.w[q],s);e.p=e.p.clone().lerp(A.p.sub(A.h.setY(0)),s)}}
  const F=n,arr=new Int16Array(F*(BN.length*4+3));let k=0;const prev={};
  for(const x of fr){for(const q of BN){const p=PAR[q]!==undefined?PAR[q]:parentOf(b,q);const l=p?x.w[p].clone().invert().multiply(x.w[q]):x.w[q].clone();if(prev[q]&&prev[q].dot(l)<0)l.set(-l.x,-l.y,-l.z,-l.w);prev[q]=l;arr[k++]=Math.round(l.x*32767);arr[k++]=Math.round(l.y*32767);arr[k++]=Math.round(l.z*32767);arr[k++]=Math.round(l.w*32767)}
    arr[k++]=Math.round(x.p.x/rest*16000);arr[k++]=Math.round(x.p.y/rest*16000);arr[k++]=Math.round(x.p.z/rest*16000)}
  head.push({n:name,fps:(F-1)/(t1-t0),f:F,loop:!!loop,d:t1-t0,v:+(travel.z/rest/(t1-t0)).toFixed(4),o:off});body.push(Buffer.from(arr.buffer));off+=arr.length;
  console.log(name,F,'d',(t1-t0).toFixed(2),'v m/s@rest',(travel.z/(t1-t0)/100).toFixed(2),'hipY',fr.map(x=>x.p.y).reduce((a,b)=>Math.min(a,b)).toFixed(0),'x',fr[0].p.x.toFixed(1),'z',fr[0].p.z.toFixed(1))}
let j=Buffer.from(JSON.stringify({bones:BN,clips:head,src:'Microsoft Rocketbox motion capture, MIT'}));j=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)]);const l=Buffer.alloc(4);l.writeUInt32LE(j.length);
fs.writeFileSync(OUT+'act_clips.bin',Buffer.concat([l,j,...body]));console.log('clips KB',(off*2+j.length)/1024|0)}
