// Map of cells where CVHM2 departs from every reading of the airborne data. Valley laid on its side: northwest at left.
{
const c=document.getElementById('gap'),X=c.getContext('2d');let D,M;
const css=n=>{const e=document.createElement('i');e.style.color=`var(${n})`;c.parentNode.append(e);const v=getComputedStyle(e).color;e.remove();return v};
function draw(){if(!D)return;const L=M.nv*M.cell/1e3,H=M.nu*M.cell/1e3,w=c.clientWidth,r=Math.min(devicePixelRatio||1,2),k=w/L,h=H*k;c.style.height=h+'px';c.width=w*r;c.height=h*r;X.setTransform(r,0,0,r,0,0);X.clearRect(0,0,w,h);const s=1.7*k,col={n:css('--none'),o:css('--flown'),c:css('--coarser'),f:css('--finer')};
for(const p of['n','o','c','f']){X.fillStyle=col[p];for(const[a,b,q,z]of D){const t=q<0?'n':q>=30&&q>=z?'c':z>=30?'f':'o';if(t===p)X.fillRect((L-b)*k-s/2,(H-a)*k-s/2,s,s)}}
X.font='600 13px "Hanken Grotesk",system-ui';X.textBaseline='middle';for(const[n,a,b]of M.cities){const x=(1-b)*w,y=(1-a)*h,m=X.measureText(n).width,l=x+m+14>w;X.fillStyle=css('--bg');X.globalAlpha=.85;X.fillRect(l?x-m-12:x+6,y-9,m+6,18);X.globalAlpha=1;X.fillStyle=css('--ink');X.beginPath();X.arc(x,y,3.5,0,7);X.fill();X.fillText(n,l?x-m-9:x+9,y+.5)}}
Promise.all([fetch('data/gaps.csv').then(r=>r.text()),fetch('data/meta.json').then(r=>r.json())]).then(([t,m])=>{M=m;D=t.trim().split('\n').slice(1).map(l=>l.split(',').map(Number));draw();new ResizeObserver(draw).observe(c);new MutationObserver(draw).observe(document.documentElement,{attributes:true});matchMedia('(prefers-color-scheme: dark)').addEventListener('change',draw);document.fonts?.ready.then(draw)}).catch(e=>{console.error(e);c.replaceWith('The map could not load. The table below lists the largest areas.')});
}
