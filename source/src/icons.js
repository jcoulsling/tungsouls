// a picture on every button, so nobody has to read
import{FACE}from './faces.js';
const sv=(d,v=48)=>`<svg class=ic viewBox="0 0 ${v} ${v}" aria-hidden=true fill=currentColor>${d}</svg>`,st='fill=none stroke=currentColor stroke-width=5 stroke-linecap=round stroke-linejoin=round';
const man=(x,y,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})"><circle cx=0 cy=-9 r=7 /><path d="M-10 15v-6a10 10 0 0 1 20 0v6z"/></g>`;
export const PIC={
 map:sv(`<path d="M4 11 16 6l16 6 12-5v30l-12 5-16-6-12 5z" opacity=.45 /><path d="M22 34V8l18 7-14 7v12z"/>`),
 swords:sv(`<g ${st}><path d="M9 9 34 34M39 9 14 34M28 40l12-12M8 28l12 12M37 37l5 5M11 37l-5 5"/></g>`),
 friends:sv(man(13,27)+man(35,27)+`<path d="M19 9q5-5 10 0M15 5q9-8 18 0" ${st} stroke-width=3.5 />`),
 boss:sv(`<path d="M6 6l9 9 9-12 9 12 9-9v14q4 7 0 15-5 11-18 11T6 35q-4-8 0-15z"/><path d="M12 22l9 5-8 3zM36 22l-9 5 8 3zM15 36q9-6 18 0l-4 3-5-3-5 3z" fill="#2a0c0c"/>`),
 back:sv(`<path d="M22 7 4 24l18 17V31h22V17H22z"/>`),
 home:sv(`<path d="M24 4 3 23h6v20h11V30h8v13h11V23h6z"/>`),
 door:sv(`<path d="M6 4h24v10h-6v-4H12v28h12v-4h6v10H6z"/><path d="M33 13l13 11-13 11v-7H18v-8h15z"/>`),
 again:sv(`<path d="M38 27a15 15 0 1 1-4.5-13.5" ${st} /><path d="M38.5 4.5v13h-13z"/>`),
 trash:sv(`<path d="M17 4h14l2 5h9v6H6V9h9zM10 18h28l-3 26H13z"/><path d="M19 23v15M29 23v15" stroke="#0008" stroke-width=3 />`),
 play:sv(`<path d="M12 6 42 24 12 42z"/>`),
 check:sv(`<path d="M7 26l11 11L41 12" ${st} stroke-width=9 />`),
 lock:sv(`<path d="M15 21v-6a9 9 0 0 1 18 0v6" ${st} /><rect x=9 y=20 width=30 height=23 rx=4 />`),
 unlock:sv(`<path d="M15 21v-9a9 9 0 0 1 18 0" ${st} /><rect x=9 y=20 width=30 height=23 rx=4 />`),
 left:sv(`<path d="M32 5 9 24l23 19z"/>`),right:sv(`<path d="M16 5l23 19-23 19z"/>`),
 star:sv(`<path d="M24 3l6.5 13.5 14.5 2-10.5 10.5 2.5 15L24 37l-13 7 2.5-15L3 18.500l14.500-2z"/>`),
 eye:sv(`<path d="M2 24Q24-2 46 24 24 50 2 24z"/><circle cx=24 cy=24 r=10 fill="#14101a"/><circle cx=24 cy=24 r=4.500 />`),
 loud:sv(`<path d="M5 17h9L27 6v36L14 31H5z"/><path d="M33 16q7 8 0 16M39 10q12 14 0 28" ${st} stroke-width=4 />`),
 mute:sv(`<path d="M5 17h9L27 6v36L14 31H5z"/><path d="M32 17l13 14M45 17 32 31" ${st} />`),
 all:sv(man(10,30,.75)+man(38,30,.75)+man(24,24,1)),
 three:sv(man(9,27,.7)+man(24,27,.7)+man(39,27,.7)),
 plus:sv(`<path d="M20 6h8v14h14v8H28v14h-8V28H6v-8h14z"/>`),
 heart:sv(`<path d="M24 43C-6 24 8 3 24 15 40 3 54 24 24 43z" fill="#ff5a5a"/>`),
 bolt:sv(`<path d="M28 3 9 27h12l-3 18 21-26H26z" fill="#7ae060"/>`),
 sword:sv(`<path d="M30 5h13v13L22 39l-4-4-7 9-7-7 9-7-4-4z" fill="#ffc060"/>`),
 clock:sv(`<circle cx=24 cy=24 r=19 ${st} /><path d="M24 13v11l8 6" ${st} />`),
};
export const face=k=>`<img class=face alt="" src="${FACE[k]}">`;
export const decorate=(root,{pick,muted,ready})=>{
  const MAP={m1:'map',m2:'swords',m4:'friends',m3:'trash',o1:'swords',o2:'boss',bk:'back',t1:'again',t2:'home',a1:'again',a2:'home',q1:'play',q2:'eye',q3:muted?'mute':'loud',q4:'home',gb:'play',ua:'unlock',ok:'check',tr:'eye',al1:'all',cl1:'three'};
  root.querySelectorAll('button').forEach(b=>{const d=b.dataset;
    if(d.k){b.classList.add('pf');b.setAttribute('aria-label',b.textContent);b.innerHTML=face(d.k)+`<span>${b.innerHTML}</span>`;return}
    let n=MAP[b.id],only=0;if(d.u){n='plus';only=1}
    if(b.id=='pv'){n='left';only=1}if(b.id=='nx'){n='right';only=1}
    if(b.id=='go')n=b.disabled&&b.textContent=='Locked'?'lock':'play';
    if(b.id=='v')n=ready?'check':'play';
    if(b.id=='bk'&&b.textContent=='Leave')n='door';
    if(b.id=='ch'){b.innerHTML=face(pick)+`<span>${b.innerHTML}</span>`;b.classList.add('has');return}
    if(!n)return;b.classList.add('has');b.setAttribute('aria-label',b.textContent);
    b.innerHTML=PIC[n]+(only?'':`<span>${b.innerHTML}</span>`)});
  root.querySelectorAll('.stat>span').forEach(s=>{const n={HEALTH:'heart',ATTACK:'sword',SPEED:'bolt'}[s.textContent];if(n){s.setAttribute('aria-label',s.textContent);s.innerHTML=PIC[n]}});
};
