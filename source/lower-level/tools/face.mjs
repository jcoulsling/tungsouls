// The mother's face: Rocketbox blend shapes for the resting look, a few landmark moves for the proportions, skull kept on the old one where the hair lies,
// then Loop subdivision of the face (twice round nose, lips and lids), and lashes. Everything in cm, face to +z.
import {THREE} from './actors_fbx.mjs';
const {Vector3:V}=THREE,ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},A=Math.abs;
// resting look: closed lips, a faint smile stronger on one side, inner brows lifted
export const REST={AK_44_MouthSmileLeft:.68,AK_45_MouthSmileRight:.42,AK_03_BrowInnerUp:.42,AU_06_CheekRaiser:.10};
// the other one, before: no smile, the brow down
export const REST_M={AU_04_BrowLowerer:.30,AK_44_MouthSmileLeft:.10,AU_24_LipPressor:.15};
export function morph(h,set){const g=h.geometry,p=g.attributes.position,d=h.morphTargetDictionary,names=Object.keys(d),q=p.clone();for(const k in set){const n=names.find(x=>x.endsWith(k));if(!n)throw Error('no shape '+k);const m=g.morphAttributes.position[d[n]];for(let i=0;i<p.count;i++){q.setXYZ(i,q.getX(i)+set[k]*m.getX(i),q.getY(i)+set[k]*m.getY(i),q.getZ(i)+set[k]*m.getZ(i))}}g.setAttribute('position',q)}
export const isEye=(u,v)=>u<.40&&u>.155&&v>.775&&Math.hypot(u-.2642,v-.9326)<.12,isMouth=(u,v)=>u<.155&&v>.60;
// landmark moves; s mirrors them. y: chin 150, mouth 154.6, nose base 157, eyes 161.2, brows 163
const bump=(p,c,r)=>Math.exp(-(((A(p.x)-c[0])/r[0])**2+((p.y-c[1])/r[1])**2+((p.z-c[2])/r[2])**2));
function sculpt(p,eye,mouth,skin){
  if(eye)return;if(mouth&&!skin){p.z-=.35;return}
  const jaw=ss(159.5,154.5,p.y)*(1-ss(150.5,147.5,p.y))*ss(-6,0,p.z);p.x*=1-(+(process.env.JAW??.05))*jaw;                       // softer, narrower jaw
  const ck=ss(162.5,158.5,p.y)*(1-ss(157,154,p.y))*ss(-4,2,p.z);p.x*=1-.045*ck;
  {const nk=ss(152,148,p.y)*(1-ss(143,139,p.y))*ss(3.6,1,p.z);p.x*=1-.075*nk;}                          // and a slimmer neck
  if(!mouth){
    const al=bump(p,[1.5,157.2,5.6],[.9,.95,1.5]);p.x*=1-.21*al;p.z-=.05*al;                                // wings of the nose in to the inner corners of the eyes
    const co=bump(p,[2.25,154.75,4.2],[.75,.7,1.6]);p.y+=co*(p.x>0?.20:.13);p.x*=1-.02*co;                    // corners of the mouth: the shy smile, more on her left
    const lo=bump(p,[0,154.15,5.6],[1.9,.42,1.2]);p.y+=.14*lo;                                            // lower lip up to meet the upper
    const tp=bump(p,[0,157.4,7.6],[1.2,1.1,1.5]);p.z-=.30*tp;p.y+=.13*tp;                                  // the tip of the nose a touch shorter and lifted
    const chin=bump(p,[0,150.9,5],[2.2,1.3,2.5]);p.y+=.12*chin;p.z+=.12*chin;
  }}
// the same head grown up a man: every move is a known difference of the two skulls and the flesh on them, in cm. Eye distance, eye shape, ears, cranium: hers.
function masc(p,eye,mouth,skin){
  const sg=Math.sign(p.x),b=(c,r)=>bump(p,c,r),y0=p.y,front=ss(-7,-1,p.z);
  const orb=b([3.05,161.2,3.6],[1.9,1.0,2.2]);p.z-=.34*(eye?1:orb);                                        // eyes deeper set
  if(!eye&&skin){
    p.z+=.62*b([2.5,162.75,5.2],[2.0,.62,1.8])+.42*b([0,162.5,5.8],[1.1,.75,1.6]);p.y-=.34*b([2.6,162.6,5],[2.6,.85,2]);   // brow ridge, brows low on it
    p.z-=.40*b([0,167.2,5],[5,2.0,3]);                                                                      // forehead slopes back
    const br=b([0,160.4,6.3],[.95,1.7,1.5]),tip=b([0,157.5,7],[1.35,1.25,1.8]);p.z+=.42*br+.20*tip;p.x*=1+.16*br+.13*tip;p.y-=.26*tip; // long strong nose
    p.x+=sg*.30*b([4.9,158.9,2.4],[1.3,.8,2]);                                                             // cheekbone out, flesh under it gone
    const hol=b([3.7,155.9,3.6],[1.4,1.5,1.9]);p.z-=.42*hol;p.x-=sg*.20*hol;
  }
  const low=ss(157.6,155.3,y0)*.42*front+ss(153.4,150.8,y0)*.42*front;p.y-=low*ss(144.5,149,y0);          // long upper lip, long chin
  if(eye||!skin)return;
  if(!mouth||skin){const m=b([0,154.65,5.2],[2.5,1.05,1.8]);p.y+=((154.62-y0)*.42)*m;p.z-=.16*m;}           // thin lips
  const ja=b([5.1,153.4,.2],[1.9,2.1,3.0]);p.x+=sg*.95*ja;p.y-=.45*ja;p.x*=1+.05*ss(158.5,155,y0)*ss(148.5,151,y0)*front; // jaw angles
  const ch=b([0,150.9,5],[2.6,1.25,2.2]);p.z+=.42*ch;p.x+=sg*.55*b([1.7,150.8,4.8],[1.0,1.2,2]);p.z-=.14*b([0,150.6,6],[.32,.8,1.5]); // broad chin, faint cleft
  const nk=ss(151,147.5,y0)*ss(5,1.5,p.z);p.x*=1+.17*nk;p.z+=.45*nk*ss(-6,-1,p.z);
  p.z+=1.05*b([0,146.1,p.z],[.85,1.0,9])*ss(-5,-2.5,p.z);                                                  // Adam's apple
}
const MASC=.72,half=(p,...a)=>{const q=p.clone();masc(q,...a);p.lerp(q,MASC)}; // how far to go: the same person must stay in it
export function face(X,o){
  const{P,N,U,J,W,G}=X;const gi=G.findIndex(g=>g.materialIndex===1);
  const head=G.filter(g=>g.materialIndex===1);const v=new V();
  // corners -> welded points
  const T=[];for(const g of head)for(let i=g.start;i<g.start+g.count;i+=3)T.push(i);
  let pts=[],key=new Map(),tris=[];const wid=(x,y,z)=>{const k=`${Math.round(x*400)},${Math.round(y*400)},${Math.round(z*400)}`;let j=key.get(k);if(j===undefined){j=pts.length;key.set(k,j);pts.push(new V(x,y,z))}return j};
  for(const t of T){const c=[0,1,2].map(k=>{const i=t+k,w={};for(let q=0;q<4;q++)if(W[i*4+q]>0)w[J[i*4+q]]=(w[J[i*4+q]]||0)+W[i*4+q];return{p:wid(P[i*3],P[i*3+1],P[i*3+2]),u:[U[i*2],U[i*2+1]],w}});if(c[0].p===c[1].p||c[1].p===c[2].p||c[0].p===c[2].p)continue;const mu=(c[0].u[0]+c[1].u[0]+c[2].u[0])/3,mv=1-(c[0].u[1]+c[1].u[1]+c[2].u[1])/3;tris.push({c,eye:isEye(mu,mv),mouth:isMouth(mu,mv),hair:o.mask&&c.every(q=>o.mask(...q.u)>.6),tail:mv>.60&&mu>.31&&!!o.mask&&o.mask(mu,1-mv)>.5})}
  if(o.hd)for(const p of pts)p.sub(o.hd); // all landmarks are in the scan's own place
  if(o.noTail)tris=tris.filter(t=>!t.tail);
  if(o.noTail){const ed=new Map();for(const t of tris)for(let k=0;k<3;k++){const a=t.c[k],b=t.c[(k+1)%3],r=b.p+'_'+a.p;if(ed.has(r))ed.delete(r);else ed.set(a.p+'_'+b.p,[a,b])}const L=[...ed.values()].filter(e=>e.every(c=>pts[c.p].z<-7&&pts[c.p].y>149.5&&pts[c.p].y<157.5&&A(pts[c.p].x)<3.5)); // where the ponytail came out: closed
    if(L.length>2){const m=new V();for(const[a]of L)m.add(pts[a.p]);m.divideScalar(L.length);pts.push(m);const a0=L[0][0];for(const[a,b]of L)tris.push({c:[{...b,u:a0.u},{...a,u:a0.u},{p:pts.length-1,u:a0.u,w:a0.w}],hair:true})}console.log('nape closed with',L.length)}
  const fl=[];for(const t of tris)for(const c of t.c)fl[c.p]=(fl[c.p]||0)|(t.eye?1:t.mouth?2:4);
  pts.forEach((p,i)=>{if(fl[i])(o.masc?half:sculpt)(p,fl[i]===1,!!(fl[i]&2)&&!(fl[i]&4),!!(fl[i]&4))});
  if(o.extra)o.extra(pts,fl);
  // hair lies on the old cranium: pull the hair-covered skull (and the ears under it) onto it
  if(o.hull){const C=new V(...o.C),d=new V();let mx=0,sum=0,n=0;const hw=[];for(const t of tris)for(const c of t.c)hw[c.p]=Math.max(hw[c.p]||0,o.mask(c.u[0],c.u[1]));pts.forEach((p,i)=>{if(!(fl[i]&4)||p.y<151)return;d.copy(p).sub(C);const l=d.length();d.divideScalar(l);const r=o.hull(C,d);if(!r)return;const az=A(Math.atan2(d.x,d.z))*57.3,k=hw[i]*ss(151,156,p.y)*Math.max(ss(38,75,az),ss(.35,.7,d.y));let q=l+(r-l)*k;if(az>62&&hw[i]<.5)q=Math.min(q,r-.9);q=Math.max(l-1.4,Math.min(l+1.4,q));if(k>.5){mx=Math.max(mx,A(q-l));sum+=A(q-l);n++}p.copy(C).addScaledVector(d,q)});console.log('skull moved to the old one: mean',(sum/n).toFixed(2),'max',mx.toFixed(2),'cm')}
  // Loop subdivision of a selection; rim of the selection stays put, open edges are curves
  const sub=sel=>{const S=tris.map(sel),ek=(a,b)=>a<b?a*1e6+b:b*1e6+a,E=new Map();tris.forEach((t,ti)=>{for(let k=0;k<3;k++){const a=t.c[k].p,b=t.c[(k+1)%3].p,e=ek(a,b);let x=E.get(e);if(!x)E.set(e,x={a,b,f:[],o:[]});x.f.push(ti);x.o.push(t.c[(k+2)%3].p)}});
    const fix=new Set(),nb=[],cur=[];for(const x of E.values()){x.s=x.f.some(f=>S[f]);if(!x.s)continue;x.all=x.f.every(f=>S[f]);x.open=x.f.length===1;if(!x.all||x.f.length>2){fix.add(x.a);fix.add(x.b);x.lin=true}else if(x.open){(cur[x.a]??=[]).push(x.b);(cur[x.b]??=[]).push(x.a)}(nb[x.a]??=[]).push(x.b);(nb[x.b]??=[]).push(x.a)}
    const smooth=Q=>Q.map((p,i)=>{if(!nb[i]||fix.has(i))return p.clone();if(cur[i]){return cur[i].length===2?p.clone().multiplyScalar(.75).addScaledVector(Q[cur[i][0]],.125).addScaledVector(Q[cur[i][1]],.125):p.clone()}const n=nb[i].length,b=n===3?3/16:3/(8*n),r=p.clone().multiplyScalar(1-n*b);for(const j of nb[i])r.addScaledVector(Q[j],b);return r});
    // the cage is let out first by what the smoothing takes off, so the measures of the scan hold
    const S1=smooth(pts),cage=pts.map((p,i)=>p.clone().addScaledVector(p.clone().sub(S1[i]),.85)),out=smooth(cage),mid=new Map();
    for(const[e,x]of E){if(!x.s)continue;const m=cage[x.a].clone().add(cage[x.b]);if(x.lin)m.copy(pts[x.a]).add(pts[x.b]).multiplyScalar(.5);else if(x.open)m.multiplyScalar(.5);else m.multiplyScalar(.375).addScaledVector(cage[x.o[0]],.125).addScaledVector(cage[x.o[1]],.125);mid.set(e,out.push(m)-1)}
    const mc=(a,b)=>{const w={};for(const c of[a,b])for(const k in c.w)w[k]=(w[k]||0)+c.w[k]/2;return{p:mid.get(ek(a.p,b.p)),u:[(a.u[0]+b.u[0])/2,(a.u[1]+b.u[1])/2],w}},nt=[];
    for(const t of tris){const[a,b,c]=t.c,h=[mid.has(ek(a.p,b.p)),mid.has(ek(b.p,c.p)),mid.has(ek(c.p,a.p))],n=h.filter(Boolean).length,add=(...q)=>nt.push({...t,c:q});if(!n){nt.push(t);continue}
      if(n===3){const x=mc(a,b),y=mc(b,c),z=mc(c,a);add(a,x,z);add(x,b,y);add(z,y,c);add(x,y,z)}else{const k=n===1?h.indexOf(true):h.indexOf(false),p=t.c[k],q=t.c[(k+1)%3],r=t.c[(k+2)%3];if(n===1){const m=mc(p,q);add(p,m,r);add(m,q,r)}else{const m=mc(q,r),l=mc(r,p);add(p,q,m);add(p,m,l);add(l,m,r)}}}
    pts=out;tris=nt};
  const mp=t=>v.copy(pts[t.c[0].p]).add(pts[t.c[1].p]).add(pts[t.c[2].p]).divideScalar(3);const n0=tris.length;
  sub(t=>{const q=mp(t);return !t.eye&&!t.mouth&&!t.hair&&q.z>-4.5&&q.y>148.5&&q.y<169.5});const n1=tris.length;
  sub(t=>{const q=mp(t);return !t.eye&&!t.mouth&&A(q.x)<1.75&&q.y>155.9&&q.y<158.3&&q.z>4.6});
  console.log('head tris',n0,'->',n1,'->',tris.length);
  if(o.hd)for(const p of pts)p.add(o.hd);
  // shading normals from the finished form
  const nn=pts.map(()=>new V()),e=[new V(),new V(),new V()],fn=new V();for(const t of tris){const q=t.c.map(c=>pts[c.p]);for(let k=0;k<3;k++)e[k].copy(q[(k+1)%3]).sub(q[k]).normalize();fn.copy(q[1]).sub(q[0]).cross(v.copy(q[2]).sub(q[0])).normalize();if(!isFinite(fn.x)||fn.lengthSq()<.5)continue;for(let k=0;k<3;k++)nn[t.c[k].p].addScaledVector(fn,Math.acos(Math.max(-1,Math.min(1,-e[k].dot(e[(k+2)%3])))))}nn.forEach(n=>n.normalize());
  // write back: old head groups out, one new group at the end
  for(let i=G.length-1;i>=0;i--)if(G[i].materialIndex===1)G.splice(i,1);const s=P.length/3;
  for(const t of tris)for(const c of t.c){const p=pts[c.p],n=nn[c.p];P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);U.push(...c.u);const w=Object.entries(c.w).map(([j,x])=>[+j,x]).sort((a,b)=>b[1]-a[1]).slice(0,4),z=w.reduce((a,b)=>a+b[1],0);for(let k=0;k<4;k++){J.push(w[k]?w[k][0]:0);W.push(w[k]?w[k][1]/z:0)}}
  G.push({start:s,count:P.length/3-s,materialIndex:1});
}
// lashes on the edge of the upper lids: a fine tapered line and single hairs, riding on the lid
export function lashes(X,m){const{U}=X,head=i=>X.mat(i)===1,E=X.pos('LEye'),dn=new V(0,0,-1);let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,out=[];
  const eyeAt=(x,y)=>{const h=X.hit(new V(x,y,30),dn,head,40);return h&&{h,e:isEye(U[h.i*2],1-U[h.i*2+1])}};
  for(const s of[-1,1]){const L=[];for(let k=0;k<=22;k++){const x=s*(E.x-1.55+k*3.25/22);let y=E.y-.15,a=eyeAt(x,y);if(!a||!a.e)continue;while(y<E.y+1.4){const b=eyeAt(x,y+.03);if(!b||!b.e){if(b)L.push({p:b.h.p,w:[0,1,2,3].map(q=>[X.J[b.h.i*4+q],X.W[b.h.i*4+q]]).filter(q=>q[1]>0),k:k/22});break}y+=.03}}
    if(L.length<6){console.log('lashes: no lid found',L.length);continue}
    const n=L.length;const sm=L.map((l,i)=>{const a=L[Math.max(0,i-1)].p,b=L[Math.min(n-1,i+1)].p;return l.p.clone().multiplyScalar(.5).addScaledVector(a,.25).addScaledVector(b,.25)});
    const at=t=>{const f=Math.min(n-1.001,Math.max(0,t*(n-1))),i=f|0,q=f-i;return{p:sm[i].clone().lerp(sm[i+1],q),w:L[q<.5?i:i+1].w}};
    const add=(a,b,c,w,nn)=>out.push(...[a,b,c].map((p,i)=>({p,n:nn,u:.5,v:.5,w})));
    for(let i=0;i<30;i++){const t=(i+.5+rnd()*.5-.25)/30,{p,w}=at(t),o=ss(0,1,t),len=(.20+.24*ss(0,.75,t)*(1-.35*ss(.85,1,t)))*(.8+.35*rnd()),dir=new V(s*(-.25+1.0*o),.30+.25*rnd(),.80-.35*o).normalize(),side=new V(1,0,0).multiplyScalar(.026),q=p.clone().add(new V(0,.0,.03)),mid=q.clone().addScaledVector(dir,len*.55).add(new V(0,-.03,0)),tip=q.clone().addScaledVector(dir,len).add(new V(0,.05,0)),nn=new V(0,.5,1).normalize();add(q.clone().sub(side),q.clone().add(side),mid.clone().addScaledVector(side,.7),w,nn);add(q.clone().sub(side),mid.clone().addScaledVector(side,.7),mid.clone().addScaledVector(side,-.7),w,nn);add(mid.clone().addScaledVector(side,-.7),mid.clone().addScaledVector(side,.7),tip,w,nn)}
    // the line itself
    for(let i=0;i<20;i++){const a=at(i/20),b=at((i+1)/20),h=t=>.035+.05*ss(.1,.8,t),z=new V(0,-.015,.035),nn=new V(0,.3,1).normalize();const a0=a.p.clone().add(z),b0=b.p.clone().add(z),a1=a0.clone().add(new V(0,h(i/20),.0)),b1=b0.clone().add(new V(0,h((i+1)/20),0));add(a0,b0,a1,a.w,nn);add(b0,b1,a1,b.w,nn)}}
  if(out.length)X.tri(m,out);console.log('lash tris',out.length/3)}
// The owner's choice is the face the other one wore first: Business_Female_03. Both scans lie on one uv layout, so the form of that face is read off through the uv
// and laid on this mesh (which has the clean skin, the free brows and the better lids). Smoothed a little: form comes over, not the noise of two different meshes.
export function like(h,m,K){
  const R=768,PM=new Float32Array(R*R*3),OK=new Uint8Array(R*R),v=new V(),at=m.geometry.attributes;
  for(const g of m.geometry.groups)if(g.materialIndex===1)for(let i=g.start;i<g.start+g.count;i+=3){const q=[0,1,2].map(k=>({p:new V().fromBufferAttribute(at.position,i+k).applyMatrix4(m.bindMatrix),x:at.uv.getX(i+k)*R,y:(1-at.uv.getY(i+k))*R}));const[a,b,c]=q,D=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(A(D)<1e-6)continue;if(isMouth((a.x+b.x+c.x)/3/R,(a.y+b.y+c.y)/3/R))continue;
    for(let y=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y)));y<=Math.min(R-1,Math.max(a.y,b.y,c.y));y++)for(let x=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x)));x<=Math.min(R-1,Math.max(a.x,b.x,c.x));x++){const s=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/D,t=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/D,r=1-s-t;if(s<-.02||t<-.02||r<-.02)continue;v.set(0,0,0).addScaledVector(a.p,s).addScaledVector(b.p,t).addScaledVector(c.p,r);PM.set([v.x,v.y,v.z],(y*R+x)*3);OK[y*R+x]=1}}
  const g=h.geometry,p=g.attributes.position,uv=g.attributes.uv,key=new Map(),pts=[],D=[],w=[],fl=[],idx=[],nb=[];
  for(const r of g.groups)if(r.materialIndex===1)for(let i=r.start;i<r.start+r.count;i+=3){const c=[0,1,2].map(k=>{v.fromBufferAttribute(p,i+k).applyMatrix4(h.bindMatrix);const s=`${Math.round(v.x*400)},${Math.round(v.y*400)},${Math.round(v.z*400)}`;let j=key.get(s);if(j===undefined){j=pts.length;key.set(s,j);pts.push(v.clone());D.push(new V());w.push(0);fl.push(4);nb.push(new Set())}idx.push([i+k,j]);const U=uv.getX(i+k),Y=1-uv.getY(i+k);if(isEye(U,Y))fl[j]=1;else if(isMouth(U,Y))fl[j]=2;else{const y2=Y+.0077*Math.exp(-(((Y-.408)/.030)**2)-((U-.5)/.10)**2)+.0025*Math.exp(-(((Y-.287)/.03)**2)),n=Math.min(R-1,Math.round(y2*R))*R+Math.min(R-1,Math.round(U*R));const q=pts[j];if(OK[n]&&q.z>-5&&q.y>146&&!w[j]){v.fromArray(PM,n*3).sub(q);if(v.length()<1.8){D[j].copy(v);w[j]=1}}}return j});for(let k=0;k<3;k++){nb[c[k]].add(c[(k+1)%3]);nb[c[k]].add(c[(k+2)%3])}}
  for(let it=0;it<4;it++){const o=D.map(d=>d.clone());D.forEach((d,j)=>{if(fl[j]!==4)return;let s=1;for(const k of nb[j])if(fl[k]===4){d.add(o[k]);s++}d.divideScalar(s)})}
  const eye=q=>Math.min(1,Math.exp(-(((A(q.x)-3.05)/1.9)**4+((q.y-161.25)/1.15)**4))),skin=pts.map((q,j)=>j).filter(j=>fl[j]===4&&w[j]&&pts[j].z>2&&A(pts[j].x)<3.5&&pts[j].y>151&&pts[j].y<158);let mx=0;
  const E=D.map((d,j)=>{const q=pts[j];if(fl[j]===1)return new V();if(fl[j]===2){const o=new V();let s=0;for(const k of skin){const e=Math.exp(-pts[k].distanceToSquared(q)/1.2)+1e-9;o.addScaledVector(D[k],e);s+=e}return o.divideScalar(s)}mx=Math.max(mx,d.length());return d.clone().multiplyScalar((1-eye(q))*ss(168.5,165,q.y)*ss(-5,-2,q.z)*ss(146,148.5,q.y))});
  const im=h.bindMatrix.clone().invert(),out=p.clone();for(const[i,j]of idx){v.copy(pts[j]).addScaledVector(E[j],K).applyMatrix4(im);out.setXYZ(i,v.x,v.y,v.z)}g.setAttribute('position',out);console.log('form of the first face laid on, K',K,'largest move',mx.toFixed(2))}
