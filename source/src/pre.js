import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone as skClone} from 'three/examples/jsm/utils/SkeletonUtils.js';
// ===== the box everything comes in
const PK=await(async()=>{const el=document.getElementById('pk');let b;if(el){const s=atob(el.textContent.trim());b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);el.remove()}else b=new Uint8Array(await(await fetch('pack.bin.gz')).arrayBuffer());
 const u=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),n=new DataView(u.buffer).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(u.subarray(4,4+n)));const o=Math.ceil((4+n)/4)*4;return k=>{const e=H[k];if(!e)throw Error('missing '+k);return u.buffer.slice(o+e[0],o+e[0]+e[1])}})();
window.LOADP?.(.15);
const loadTex=async(n,srgb=1)=>{const im=await createImageBitmap(new Blob([PK('tx/'+n)],{type:'image/jpeg'}));const x=new T.Texture(im);x.flipY=true;if(srgb)x.colorSpace=T.SRGBColorSpace;const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);x.image=c;x.needsUpdate=true;return x};
const glP=new GLTFLoader(),gl={loadAsync:u=>glP.parseAsync(PK(u),'')},GL={};
const need=async l=>{for(const i of l)if(!GL[i])GL[i]=(await gl.loadAsync('pf/'+i+'.glb')).scene};
const bin=k=>{const b=PK(k),n=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=Math.ceil((4+n)/4)*4;return[H,(q,A)=>{const e=H[q];return new A(b,o+e[0],e[1])}]};
const [TH,tb]=bin('tung.bin'),TA=(()=>{const f=(k,A,s,d)=>new T.BufferAttribute(Float32Array.from(tb(k,A),v=>v*s),d);return{position:f('pos',Int16Array,TH.ps/32767,3),normal:f('nor',Int8Array,1/127,3),uv:f('uv',Int16Array,TH.us/32767,2),skinIndex:new T.BufferAttribute(new Uint16Array(tb('si',Uint8Array)),4),skinWeight:f('sw',Uint8Array,1/255,4)}})();
let LODI='ix';const tungMesh=()=>{const G=new T.BufferGeometry();for(const k in TA)G.setAttribute(k,TA[k]);const a=LODI=='ix'?[]:tb('ixb',Uint16Array),b=tb(LODI,Uint16Array),ix=new Uint16Array(a.length+b.length);ix.set(a);ix.set(b,a.length);G.setIndex(new T.BufferAttribute(ix,1));const m=new T.SkinnedMesh(G,new T.MeshBasicMaterial()),B=TH.bones.map(([n,,p,q])=>{const b=new T.Bone();b.name=n;b.position.set(...p);b.quaternion.set(...q);return b});TH.bones.forEach(([,p],i)=>(p<0?m:B[p]).add(B[i]));m.updateMatrixWorld(true);m.bind(new T.Skeleton(B),new T.Matrix4());return m};
const lowq=(()=>{try{return JSON.parse(localStorage.getItem('tungsouls_q')||'null')}catch(e){return null}})();
const CV=document.getElementById('g'),R=new T.WebGLRenderer({canvas:CV,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:!!window.TEST});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
