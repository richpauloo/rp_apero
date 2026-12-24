/* The interactive pictures in the story. Real models use the library’s own player. */
{
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion: reduce)').matches,css=n=>getComputedStyle(document.documentElement).getPropertyValue(n);
const S='http://www.w3.org/2000/svg';

/* hero: the real player as it was before the fix and as it is now, each with its own recording of the fold */
const info={id:'elephant',view:[.35,.1],idle:'sway'},look={c:'#8d97a8',p:'plain',r:'#f6f6f2'},turn={x:0,y:0};let pair=[],until=0,live=false;
const span=P=>P===pair[0]?[P.D.segs[5].t0,P.D.segs[5].t1]:[P.D.segs[5].t0,P.D.segs[6].t1];
const draw=dt=>pair.forEach(P=>{const [a,b]=span(P),f=$('fold').value/1000;P.t=a+(b-a)*Math.min(.9995,f);P.dy=turn.x;P.dp=turn.y;P.frame(dt,false)});
let last=0;const loop=now=>{const dt=Math.min(.05,(now-last)/1000);last=now;draw(dt);if(now<until)requestAnimationFrame(loop);else live=false};
const wake=(ms=900)=>{until=performance.now()+ms;if(!live){live=true;last=performance.now();requestAnimationFrame(loop)}};
const still=()=>{const W=560,H=413;['old','new'].forEach((t,k)=>{const m=new Image,c=$('c'+k).cloneNode();$('c'+k).replaceWith(c);c.width=1120;c.height=826;c.style.objectFit='contain';const go=()=>{const i=Math.round($('fold').value/25),g=c.getContext('2d');g.clearRect(0,0,1120,826);g.drawImage(m,i%7*W,Math.floor(i/7)*H,W,H,0,0,1120,826)};m.onload=go;m.src=`fold-${t}.webp`;$('fold').addEventListener('input',go)})}; // no 3D graphics here: use pictures
try{pair=[OldPlayer,Player].map((C,k)=>{const P=new C($('c'+k),document.createElementNS(S,'svg'));P.locked=true;P.cv.style.touchAction='pan-y';P.guides=false;P.look=look;P.load(GOT[k],info);P.guides=false;P.pad={l:8,r:8,t:4,b:4};P.snap=true;return P})}catch(e){console.warn(e);pair=[];still()}
if(pair.length){
 new ResizeObserver(()=>{pair.forEach(P=>{P.resize();P.snap=true});wake(200)}).observe($('c0').parentNode);
 pair.forEach(P=>{let p=null;const c=P.cv;c.addEventListener('pointerdown',e=>{p=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId)});c.addEventListener('pointermove',e=>{if(!p)return;turn.x-=(e.clientX-p[0])*.009;turn.y=Math.max(-1.3,Math.min(1.2,turn.y+(e.clientY-p[1])*.009));p=[e.clientX,e.clientY];wake()});for(const n of['pointerup','pointercancel'])c.addEventListener(n,()=>p=null);c.addEventListener('dblclick',()=>{turn.x=turn.y=0;wake()})});
 let auto=!calm,t0=0;const stop=()=>auto=false;$('fold').addEventListener('input',()=>{stop();wake()});$('fold').addEventListener('pointerdown',stop);
 const sweep=t=>{if(!auto)return;t0=t0||t;const q=(t-t0)/6500;$('fold').value=q>=1?740:q<.72?1000*(q/.72)**1.05:1000-260*((q-.72)/.28);wake();if(q<1)requestAnimationFrame(sweep)};
 if(auto){$('fold').value=0;setTimeout(()=>requestAnimationFrame(sweep),700)}wake()}

$('bar').innerHTML=[49,59,15,28,490].map(m=>`<i style="flex:${m} 0 0"></i>`).join('');

/* the wall */
const NAMES={elephant:'Elephant',crane:'Crane',tulip:'Tulip',lily:'Lily',lotus:'Lotus',fortune:'Fortune teller',butterfly:'Butterfly',chameleon:'Chameleon',dragon:'Dragon',penguin:'Penguin',frog:'Frog',swan:'Swan',hummingbird:'Hummingbird',manta:'Manta ray',jfrog:'Jumping frog',pinwheel:'Pinwheel',ball:'Magic ball',tower:'Twist tower',masu:'Masu box',whale:'Whale',easyheart:'Heart',heart:'Dollar bill heart'};
$('wall').innerHTML=Object.entries(NAMES).map(([k,n])=>`<figure><img loading="lazy" src="wall/${k}_1.webp" data-k="${k}" width="300" height="300" alt="${n}, with one layer cutting through another">${n}</figure>`).join('');
$('mark').addEventListener('click',()=>{const on=$('mark').getAttribute('aria-pressed')!=='true';$('mark').setAttribute('aria-pressed',on);$('mark').textContent=on?'Cuts marked':'Mark the cuts';document.querySelectorAll('#wall img').forEach(m=>m.src=`wall/${m.dataset.k}_${on?1:0}.webp`)});

/* fold a corner: the crease is the perpendicular bisector */
const Q=[[110,60],[430,60],[430,380],[110,380]],P0=Q[2];let P1=[236,196];
const cut=(L,s)=>{const o=[];L.forEach((a,i)=>{const b=L[(i+1)%L.length],u=s(a),v=s(b);if(u>=0)o.push(a);if(u*v<0){const t=u/(u-v);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}});return o};
const tex=(c,p)=>{const k=document.createElement('canvas');k.width=k.height=1024;Papers.draw(k,c,p,1);return k},FRONT=tex('#e4572e','hemp'),BACK=tex('#f6f6f2','plain');
const drawSheet=()=>{const g=$('sheet').getContext('2d'),dx=P1[0]-P0[0],dy=P1[1]-P0[1],L=Math.hypot(dx,dy)||1,n=[dx/L,dy/L],m=[(P0[0]+P1[0])/2,(P0[1]+P1[1])/2],s=a=>(a[0]-m[0])*n[0]+(a[1]-m[1])*n[1];
 const keep=cut(Q,s),flap=cut(Q,a=>-s(a)),c=flap.filter(a=>Math.abs(s(a))<1e-6),path=A=>{g.beginPath();A.forEach((a,i)=>i?g.lineTo(...a):g.moveTo(...a));g.closePath()};
 g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,520,440);g.lineJoin='round';
 path(flap);g.fillStyle='#12234712';g.fill();g.setLineDash([2,6]);g.lineCap='round';g.lineWidth=1.8;g.strokeStyle='#122347';g.stroke();g.setLineDash([]);
 g.save();g.shadowColor='#0a1c3870';g.shadowBlur=34;g.shadowOffsetX=14;g.shadowOffsetY=22;path(keep);g.fillStyle='#fff';g.fill();g.restore();
 g.save();path(keep);g.clip();g.drawImage(BACK,110,60,320,320);g.restore();path(keep);g.lineWidth=2.2;g.stroke();
 // the flap is the same sheet seen in a mirror along the crease
 const [a,b]=n,k=2*(m[0]*a+m[1]*b);g.save();path(keep);g.clip();g.transform(1-2*a*a,-2*a*b,-2*a*b,1-2*b*b,k*a,k*b);
 g.save();g.shadowColor='#0a1c3890';g.shadowBlur=26;g.shadowOffsetX=6;g.shadowOffsetY=10;path(flap);g.fillStyle='#e4572e';g.fill();g.restore();g.restore();
 g.save();g.transform(1-2*a*a,-2*a*b,-2*a*b,1-2*b*b,k*a,k*b);path(flap);g.save();g.clip();g.drawImage(FRONT,110,60,320,320);const G=g.createLinearGradient(m[0],m[1],m[0]-a*70,m[1]-b*70);G.addColorStop(0,'#3a0d0066');G.addColorStop(.12,'#ffffff30');G.addColorStop(1,'#ffffff00');g.fillStyle=G;g.fillRect(0,0,520,440);g.restore();g.lineWidth=2.2;g.stroke();g.restore();
 g.lineWidth=1.8;g.beginPath();g.moveTo(...P0);g.lineTo(...P1);g.stroke();for(const [p,r,f] of[[P0,6,'#fff'],[m,4.5,'#122347']]){g.beginPath();g.arc(p[0],p[1],r,0,7);g.fillStyle=f;g.fill();g.stroke()}
 if(c.length>1){g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(...c[0]);g.lineTo(...c[1]);g.stroke()}
 $('grab').style.left=P1[0]/5.2+'%';$('grab').style.top=P1[1]/4.4+'%'};
const move=(x,y)=>{P1=[Math.max(115,Math.min(425,x)),Math.max(65,Math.min(372,y))];drawSheet()};
let drag=false;const at=e=>{const r=$('sheet').getBoundingClientRect();move((e.clientX-r.left)*520/r.width,(e.clientY-r.top)*440/r.height)};
$('grab').addEventListener('pointerdown',e=>{drag=true;$('grab').setPointerCapture(e.pointerId)});
$('grab').addEventListener('pointermove',e=>{if(drag)at(e)});
for(const n of['pointerup','pointercancel'])$('grab').addEventListener(n,()=>drag=false);
$('grab').addEventListener('keydown',e=>{const d={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[e.key];if(!d)return;e.preventDefault();move(P1[0]+d[0],P1[1]+d[1])});
drawSheet();

/* all 24 stackings of four stamps, edge-on */
const perms=a=>a.length<2?[a]:a.flatMap((x,i)=>perms([...a.slice(0,i),...a.slice(i+1)]).map(p=>[x,...p]));
const inside=(x,a,b)=>x>Math.min(a,b)&&x<Math.max(a,b);
const stacks=perms([0,1,2,3]).map(p=>({p,bad:inside(p[2],p[0],p[1])!==inside(p[3],p[0],p[1])})).sort((a,b)=>a.bad-b.bad);
const TINT=['#e4572e','#f0b429','#4ba6dc','#8b7ac8'];
$('st').innerHTML=stacks.map(({p,bad})=>{const y=k=>16+p[k]*17,X0=34,X1=76,E=[[0,1,X1,1],[1,2,X0,-1],[2,3,X1,1]].map(([a,b,x,d])=>({x,d,c:(y(a)+y(b))/2,r:Math.abs(y(a)-y(b))/2,a,b}));
 const arc=e=>`M${e.x} ${y(e.a)}A${e.r*.72} ${e.r} 0 0 ${(y(e.a)<y(e.b))===(e.d>0)?1:0} ${e.x} ${y(e.b)}`,seg=[0,1,2,3].map(k=>`M${X0} ${y(k)}H${X1}`),all=[...seg,...E.map(arc)].join('');
 let hit='';if(bad){const [u,,v]=E;let best=9,q;for(let t=-1.57;t<1.57;t+=.01){const px=u.r*.72*Math.cos(t),py=u.c+u.r*Math.sin(t),f=Math.abs((px/(v.r*.72))**2+((py-v.c)/v.r)**2-1);if(f<best){best=f;q=[X1+px,py]}}hit=`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="8.5" fill="none" stroke="#c43d1a" stroke-width="4"/>`}
 return`<svg viewBox="4 0 112 86"${bad?' style="opacity:.92"':''}><path d="${all}" transform="translate(2.5 5)" fill="none" stroke="#0a1c38" stroke-opacity=".17" stroke-width="10"/><path d="${all}" fill="none" stroke="#122347" stroke-width="9.6"/>${E.map(e=>`<path d="${arc(e)}" fill="none" stroke="#f6f6f2" stroke-width="6"/>`).join('')}${seg.map((d,k)=>`<path d="${d}" stroke="${TINT[k]}" stroke-width="6"/>`).join('')}${hit}</svg>`}).join('');
$('pairs').innerHTML=[['Elephant',207],['Crane',892],['Dragon',1040],['Frog',4536]].map(([n,v])=>`<div>${n}<span><i style="width:${(v/4536*70).toFixed(1)}%"></i>${v.toLocaleString('en-US')}</span></div>`).join('');

/* the book fold, exactly, in 3D: four stiff pieces, turned by the formula */
const T3=1.15;let look3=null;
const book=()=>{const be=+$('shut').value*Math.PI/180,al=+$('ang').value*Math.PI/180,psi=2*Math.atan(Math.tan(al)*Math.sin(be)),dg=x=>Math.round(x*180/Math.PI);
 $('say').textContent=`Each page has turned ${dg(be)}°, so the trunk has swung ${dg(psi)}°. Edge lengths: unchanged.`;if(look3)look3(be,al,psi)};
try{const T=THREE,cv=$('book'),gl=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true});gl.outputEncoding=T.sRGBEncoding;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
 const sc=new T.Scene,cam=new T.PerspectiveCamera(24,1.2,1,30),rig=new T.Group;sc.add(rig,new T.HemisphereLight('#ffffff','#bcc6da',.66));const L=new T.DirectionalLight('#fffaf0',.66);L.position.set(-2.2,3.2,5.2);L.castShadow=true;L.shadow.mapSize.set(2048,2048);L.shadow.radius=6;L.shadow.bias=-.0008;Object.assign(L.shadow.camera,{left:-2.4,right:2.4,top:2.4,bottom:-2.4,near:.5,far:12});rig.add(L,L.target);
 const wall=new T.Mesh(new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.19,color:'#0a1c38'}));wall.position.z=-1.25;wall.receiveShadow=true;rig.add(wall);
 const map=(c,p)=>{const t=new T.CanvasTexture(tex(c,p));t.encoding=T.sRGBEncoding;t.anisotropy=gl.capabilities.getMaxAnisotropy();return t},mt=(m,side)=>new T.MeshStandardMaterial({map:m,side,shadowSide:T.DoubleSide,roughness:.85}),white=map('#f6f6f2','plain'),M=[[mt(map('#8d97a8','plain'),T.FrontSide),mt(white,T.BackSide)],[mt(map('#e4572e','plain'),T.FrontSide),mt(white,T.BackSide)]];
 const ink=new T.MeshBasicMaterial({color:new T.Color('#1a2140').convertSRGBToLinear()}),rod=new T.CylinderGeometry(1,1,1,8),ball=new T.SphereGeometry(1,10,8),pc=[];
 for(const s of[1,-1])for(const body of[1,0]){const g=new T.BufferGeometry,n=body?5:3;g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2));const ix=[];for(let i=1;i<n-1;i++)ix.push(0,...(s>0?[i+1,i]:[i,i+1]));g.setIndex(ix);
  const me=M[body?0:1].map((m,i)=>{const h=new T.Mesh(g,m);h.castShadow=!i;h.receiveShadow=true;h.frustumCulled=false;sc.add(h);return h}),ed=Array.from({length:n},()=>{const r=new T.Mesh(rod,ink),b=new T.Mesh(ball,ink);r.castShadow=b.castShadow=true;sc.add(r,b);return[r,b]});pc.push({s,body,g,n,ed})}
 const spin={x:0,y:0},va=new T.Vector3,vb=new T.Vector3,up=new T.Vector3(0,1,0);
 look3=(be,al,psi)=>{const sl=.8/(T3+1.15),r=T3*sl/(Math.sin(al)+sl*Math.cos(al)),K=[0,0],C=[-r*Math.cos(al),r*Math.sin(al)],B=[1.15,.8],E1=[1.55,.38],E0=[1.55,0],tip=[-T3,0],o=.011*Math.sin(be);
  for(const p of pc){const flat=p.body?[K,E0,E1,B,C]:[K,C,tip],pos=p.g.attributes.position,uv=p.g.attributes.uv,pts=flat.map((q,i)=>{uv.setXY(i,(q[0]+1.2)/2.8,(p.s*q[1]+1.4)/2.8);if(q===tip)return[-T3*Math.cos(psi),-T3*Math.sin(psi),p.s*o*.4];return[q[0],-q[1]*Math.sin(be),p.s*(q[1]*Math.cos(be)+o*(p.body?1:.4))]});
   pts.forEach((v,i)=>pos.setXYZ(i,...v));pos.needsUpdate=uv.needsUpdate=true;p.g.computeVertexNormals();
   p.ed.forEach(([rd,b],i)=>{va.set(...pts[i]);vb.set(...pts[(i+1)%p.n]);b.position.copy(va);b.scale.setScalar(.0088);rd.position.copy(va).add(vb).multiplyScalar(.5);rd.scale.set(.0088,va.distanceTo(vb),.0088);rd.quaternion.setFromUnitVectors(up,vb.sub(va).normalize())})}
  const w=cv.parentNode.clientWidth,h=w/1.2;gl.setPixelRatio(Math.min(2,devicePixelRatio||1));gl.setSize(w,h,false);
  const y=-.32+spin.x,pt=Math.max(-1.4,Math.min(1.5,1.2-.92*be/(Math.PI/2)+spin.y)),d=6.7,c=[.22,-.3*Math.sin(be),0];cam.position.set(c[0]+d*Math.sin(y)*Math.cos(pt),c[1]+d*Math.sin(pt),c[2]+d*Math.cos(y)*Math.cos(pt));cam.lookAt(...c);cam.updateMatrixWorld();rig.position.set(...c);rig.quaternion.copy(cam.quaternion);gl.render(sc,cam)};
 cv.style.touchAction='pan-y';let p=null;cv.addEventListener('pointerdown',e=>{p=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)});cv.addEventListener('pointermove',e=>{if(!p)return;spin.x-=(e.clientX-p[0])*.009;spin.y+=(e.clientY-p[1])*.009;p=[e.clientX,e.clientY];book()});for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>p=null);
 new ResizeObserver(book).observe(cv.parentNode)}catch(e){console.warn(e);$('book').parentNode.hidden=true}
for(const i of['shut','ang'])$(i).addEventListener('input',book);book();

/* the chart */
const R=[[16.13,14,13],[16.27,15,13],[16.35,18,13],[16.68,16,13],[16.77,19,13],[17.07,17,13],[17.3,19,36],[19.37,21,36],[20.22,20,60],[21.98,24,61],[22.55,24,61],[23.1,29,196],[23.78,29,109],[24.05,30,109],[24.43,30,109]];
const chart=()=>{const w=$('chart').clientWidth||$('chart').parentNode.clientWidth,h=w<560?330:380,l=30,b=62,X=t=>l+(t-15.6)/(24.7-15.6)*(w-l-14),Y=v=>12+(30-v)/30*(h-b-12),c='var(--ink)',r='var(--red)';
 $('chart').setAttribute('viewBox',`0 0 ${w} ${h}`);$('chart').style.height=h+'px';
 const tx=(x,y,s,a='middle',e='')=>`<text x="${x}" y="${y}" text-anchor="${a}" fill="${c}" font-size="14" font-weight="700" ${e}>${s}</text>`;
 let o=[0,10,20,30].map(v=>`<line x1="${l}" x2="${w}" y1="${Y(v)}" y2="${Y(v)}" stroke="${c}" stroke-opacity="${v?.25:1}" stroke-width="${v?1:2}"/>`+tx(l-7,Y(v)+5,v,'end')).join('');
 [[16.13,17.12,'13,000'],[17.3,19.6,'36,000'],[20.2,22.6,'60,000'],[23.05,24.5,'109,000+']].forEach(([a,z,s])=>{o+=`<line x1="${X(a)}" x2="${X(z)}" y1="${h-44}" y2="${h-44}" stroke="${c}" stroke-width="3"/>`+tx((X(a)+X(z))/2,h-25,s)});
 o+=tx(l,h-5,'Checks in each run','start');
 o+=`<path d="M${R.map(q=>X(q[0]).toFixed(1)+' '+Y(q[1])).join('L')}" fill="none" stroke="${r}" stroke-width="4" stroke-linejoin="round"/>`+R.map(q=>`<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="5" fill="${r}"/>`).join('');
 o+=tx(X(16.13),Y(14)+24,'14')+tx(X(24.43)-4,Y(30)+26,'30','end')+tx(X(20.22),Y(20)+26,'20');
 const wide=w>700;[[19.43,8,'Trunk fold opened like a book'],[20.13,4.5,'Builds made repeatable'],[21.5,8,'Same trick for the crane, dragon and frog']].forEach(([t,v,n],i)=>{if(!wide&&i===1)return;o+=`<line x1="${X(t)}" x2="${X(t)}" y1="${Y(v)-14}" y2="${Y(R.filter(q=>q[0]<=t).pop()[1])+16}" stroke="${c}" stroke-width="1.5" stroke-dasharray="2 5"/>`;if(wide)o+=tx(X(t)+(i?6:-6),Y(v),n,i?'start':'end');else o+=tx(X(t),Y(v),i?'Same trick, 3 more':'Book fold',i?'start':'end')});
 $('chart').innerHTML=o};
const ro=new ResizeObserver(chart);ro.observe($('chart').parentNode);chart();

/* the log */
LOG.forEach(e=>{const d=document.createElement('div'),t=document.createElement('time'),b=document.createElement('section'),p=document.createElement('p');b.style.padding='0';t.textContent=e.t;p.textContent=(e.w==='you'?'> ':'')+e.x;d.className=e.w;b.append(p);if(e.p!==undefined){const m=new Image(...e.s);m.loading='lazy';m.src=`log/${e.p}.webp`;m.alt='Picture Claude was checking at this point';b.append(m)}d.append(t,b);$('log').append(d)});
const go=[['The request',e=>e.w==='you'],['First crane',e=>/strain is 0.5%/.test(e.x)],['30 models',e=>/^10, 10 and 10/.test(e.x)],['White patch',e=>e.w==='you'&&/white blob/.test(e.x)],['Exact formula',e=>/tan\(/.test(e.x)],['Trunk fixed',e=>/trunk fold is now exact/.test(e.x)],['All clear',e=>/^Step 6 is clean/.test(e.x)]];
go.forEach(([n,f])=>{const i=LOG.findIndex(f);if(i<0)return;const b=document.createElement('button');b.textContent=n;b.addEventListener('click',()=>{const r=$('log').children[i];$('log').scrollTo({top:r.offsetTop-$('log').offsetTop-14,behavior:calm?'auto':'smooth'})});$('jump').append(b)});
}
