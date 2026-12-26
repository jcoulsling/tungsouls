// Real-time hair grooming with cards: guides are combed over a head from a whorl, fall under gravity, stay outside the skin, then get a curved, tapered card each.
// Units: cm, y up, face toward +z, x to her left. Textures: tools/hair_tex.py (8 x 2 atlas). Shading: src/hair.js.
//   const g=new Groom({tris:Float32Array(9 per triangle of head + anything hair must not enter),C:[x,y,z] centre of the skull,whorl:22});
//   g.ring({n:30,th:[40,60],az:[-180,180],endY:(az,rnd)=>y,cells:'body',w:3,off:1.2,flick:2});   ... one call per layer, inside to outside
//   g.verts -> [{p:[3],n:[3],u,v,c,s}] three per triangle; v is image space (0 = root, top of the picture); c = ambient occlusion 0..1 (goes to COLOR_0); s = 0 root .. 1 tip
export const CELLS={body:[0,1,2,9],lock:[3,4,5,13],point:[6,7,14],under:[8],fringe:[10,11,12],fly:[15]};
const {sin,cos,PI,hypot,min,max,abs,atan2,acos,floor,round}=Math,ss=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],lerp=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)];
const val=(q,...a)=>typeof q==='function'?q(...a):q;
export class Groom{
  constructor({tris,C,whorl=22,swirl=.5,seed=3,unit=1}){this.C=C;this.sd=seed;this.unit=unit;this.verts=[];this.swirl=swirl;const a=whorl*PI/180;this.W=[0,cos(a),-sin(a)];this.F=[0,sin(a),cos(a)];
    // distance to the skin in every direction (outermost hit), once
    const NA=this.NA=120,NT=this.NT=61,R=this.map=new Float32Array(NA*NT);for(let i=0;i<tris.length;i+=9){const A=[tris[i]-C[0],tris[i+1]-C[1],tris[i+2]-C[2]],e1=[tris[i+3]-C[0]-A[0],tris[i+4]-C[1]-A[1],tris[i+5]-C[2]-A[2]],e2=[tris[i+6]-C[0]-A[0],tris[i+7]-C[1]-A[1],tris[i+8]-C[2]-A[2]];
      const q=[A,add(A,e1),add(A,e2)].map(nrm),m=nrm(add(add(q[0],q[1]),q[2])),ca=min(...q.map(v=>dot(v,m)))-.004;(this.T||=[]).push([A,e1,e2,m,ca])}
    for(let t=0;t<NT;t++)for(let k=0;k<NA;k++){const d=this.dir(k/NA*2*PI,t/(NT-1)*PI);let b=0;for(const[A,e1,e2,m,ca]of this.T){if(dot(d,m)<ca)continue;const p=cross(d,e2),det=dot(e1,p);if(abs(det)<1e-9)continue;const s=[-A[0],-A[1],-A[2]],u=dot(s,p)/det;if(u<-.01||u>1.01)continue;const q=cross(s,e1),v=dot(d,q)/det;if(v<-.01||u+v>1.01)continue;const h=dot(e2,q)/det;if(h>b)b=h}R[t*NA+k]=b}}
  dir(a,t){return[sin(a)*sin(t),cos(t),cos(a)*sin(t)]}
  R(d){const{NA,NT,map}=this;let a=atan2(d[0],d[2])/(2*PI)*NA;a=(a+NA)%NA;const t=acos(max(-1,min(1,d[1])))/PI*(NT-1),i=floor(a),j=min(NT-2,floor(t)),x=a-i,y=t-j,g=(i,j)=>map[j*NA+i%NA];return mix(mix(g(i,j),g(i+1,j),x),mix(g(i,j+1),g(i+1,j+1),x),y)}
  rnd(){return(this.sd=(this.sd*16807)%2147483647)/2147483647} r(a,b){return a+(b-a)*this.rnd()}
  // one hair path. az: 0 front, 90 her left; th: degrees from the whorl. comb: sideways pull (deg az drift)
  guide({az,th,endY=-1e9,maxLen=40,off=1,root=-.5,comb=0,hang=1,cling=.5,puff=0,tuck=0,stop}){const{C,W,F,unit:U}=this,a=az*PI/180,t=th*PI/180,ds=.4*U,d0=nrm(add(add([W[0]*cos(t),W[1]*cos(t),W[2]*cos(t)],F,cos(a)*sin(t)),[1,0,0],sin(a)*sin(t)));let p=add(C,d0,this.R(d0)+root*U),T=null;const P=[p];let L=0;
    while(L<maxLen*U&&P.length<200){const d=nrm(sub(p,C)),k=dot(d,W);let f=nrm(sub([d[0]*k,d[1]*k,d[2]*k],W));const sw=this.swirl*Math.exp(-acos(min(1,max(-1,k)))/.35)+comb*PI/180;f=add([f[0]*cos(sw),f[1]*cos(sw),f[2]*cos(sw)],cross(d,f),sin(sw));
      const tk=tuck*.03/U*ss(.15,-.35,d[1]);let g=[-(p[0]-C[0])*tk,-1,-(p[2]-C[2])*tk];const dn=nrm(add([0,-1,0],d,d[1]));const h=ss(.45,-.3,d[1])*hang;const w=nrm(lerp(lerp(f,dn,.35*hang),g,h));T=T?nrm(lerp(T,w,.45)):w;p=add(p,T,ds);L+=ds;
      const q=sub(p,C),r=len(q),e=nrm(q),o=mix(root,off+puff*ss(-.1,1.02,e[1])**1.35,ss(0,2.6,L/U))*U,R=this.R(e)+o;if(r<R)p=add(C,e,R);else if(e[1]>-.3)p=add(C,e,mix(r,R,cling*ss(-.3,.2,e[1])));P.push(p);if(p[1]<=endY||stop&&stop(p,e))break}
    P.L=L;return P}
  resample(P,n){const l=[0];for(let i=1;i<P.length;i++)l.push(l[i-1]+len(sub(P[i],P[i-1])));const L=l[l.length-1],o=[];let j=0;for(let i=0;i<=n;i++){const s=L*i/n;while(j<P.length-2&&l[j+1]<s)j++;o.push(lerp(P[j],P[j+1],min(1,(s-l[j])/((l[j+1]-l[j])||1))))}o.L=L;return o}
  // turn a guide into a card
  card(P,{seg=8,w=3,cell=0,flip=0,flick=0,lift=.6,side=0,wave=.2,roll=0,ao=1,aoRoot=.45,curve=.17,shade=.4,taper=.8,min:gap=.15,uv=[0,1],curl=.62,axis,free}){const{C,unit:U}=this;P=this.resample(P,seg);const n=seg,ph=this.r(0,6.3),up=[0,1,0];
    const O=P.map(p=>axis?nrm(sub(p,axis(p))):nrm([p[0]-C[0],(p[1]-C[1])*(p[1]>C[1]?1:.25),p[2]-C[2]]));P=P.map((p,i)=>{const s=i/n,k=max(0,(s-curl)/(1-curl)),o=nrm([O[i][0],0,O[i][2]]),b=nrm(cross(o,up));let q=add(add(p,o,flick*U*Math.pow(k,1.7)),up,flick*lift*U*k*k*k);q=add(q,b,(side*k*k+wave*sin(ph+s*5)*s)*U);const e=sub(q,C),r=len(e),R=this.R(nrm(e))+gap*U;return !free&&i&&r<R&&R-r<4*U&&s>.12?add(C,nrm(e),R):q});
    const rows=[];for(let i=0;i<=n;i++){const s=i/n,T=nrm(sub(P[min(n,i+1)],P[max(0,i-1)])),d=O[i];let B=nrm(cross(d,T));const cr=cos(roll),sr=sin(roll);let N=nrm(cross(T,B));B=nrm(add([B[0]*cr,B[1]*cr,B[2]*cr],N,sr));N=nrm(cross(T,B));if(dot(N,d)<0)N=[-N[0],-N[1],-N[2]];
      const W=w*U*.5*mix(.62,1,ss(0,.3,s))*mix(1,taper,ss(.5,1,s)),row=[];for(const x of[-1,0,1]){let p=add(add(P[i],B,x*W),N,-abs(x)*W*curve*2);if(s>.12&&!free){const e=sub(p,C),r=len(e),R=this.R(nrm(e))+gap*.7*U;if(r<R&&R-r<4*U)p=add(C,nrm(e),R)}const n0=nrm(add(N,B,x*.55)),nn=nrm(lerp(n0,d,shade));const u=(x+1)/2,v=mix(uv[0],uv[1],s);
        row.push({p,n:nn,u:(cell%8+.012+(flip?1-u:u)*.976)/8,v:(floor(cell/8)+.004+v*.992)/2,c:min(1,ao*mix(aoRoot,1,ss(.02,.42,s))),s,d})}rows.push(row)}
    for(let i=0;i<n;i++)for(let j=0;j<2;j++){const a=rows[i][j],b=rows[i+1][j],c=rows[i][j+1],e=rows[i+1][j+1];this.tri(a,b,c);this.tri(c,b,e)}return rows}
  tri(a,b,c){const n=cross(sub(b.p,a.p),sub(c.p,a.p));if(dot(n,a.n)+dot(n,b.n)+dot(n,c.n)<0)[b,c]=[c,b];this.verts.push(a,b,c)}
  // a layer: n locks spread evenly over az x th, each a little different from the next
  ring({n,az=[-180,180],th,cells='body',w=3,jw=.2,off=1,joff=.25,endY,maxLen=40,flick=0,side=0,ao=1,seg=8,roll=.18,comb=0,...o}){const cs=Array.isArray(cells)?cells.flatMap(c=>CELLS[c]):CELLS[cells];let last=-1;for(let i=0;i<n;i++){const A=mix(az[0],az[1],(i+.5+this.r(-.38,.38))/n),k=(i*.618034)%1,t=mix(th[0],th[1],k),q=this.rnd();let c;do c=cs[floor(this.rnd()*cs.length)];while(c===last&&cs.length>1);last=c;
      const P=this.guide({az:A,th:t,endY:endY?endY(A,q,k):-1e9,maxLen:val(maxLen,A,q,k),off:val(off,A,k)+this.r(-joff,joff),comb:val(comb,A,q),...o});if(P.L<2*this.unit)continue;this.card(P,{seg,w:val(w,A)*this.r(1-jw,1+jw),cell:c,flip:this.rnd()<.5,flick:val(flick,A,q)*this.r(.55,1.25),side:val(side,A,q)+this.r(-.5,.5)*(o.jside??1),roll:this.r(-roll,roll),ao:val(ao,A)*this.r(...(o.jao||[.72,1.12])),...o})}return this}
  get tris(){return this.verts.length/3}
}
