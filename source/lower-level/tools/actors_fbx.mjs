// loads Rocketbox FBX in node with three's FBXLoader (textures ignored)
import fs from 'fs';
const el=()=>({style:{},addEventListener(){},removeEventListener(){},setAttribute(){},getContext:()=>null});
globalThis.window??=globalThis;globalThis.document??={createElementNS:el,createElement:el};globalThis.self??=globalThis;
const {FBXLoader}=await import('three/examples/jsm/loaders/FBXLoader.js');
export const THREE=await import('three');
const mgr=new THREE.LoadingManager();
const w=console.warn;
export function load(f){console.warn=()=>{};const b=fs.readFileSync(f);const o=new FBXLoader(mgr).parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');console.warn=w;return o}
export const clean=n=>n.replace(/^Bip0[12]_?\s?/,'').replace(/\s/g,'_')||'root';
