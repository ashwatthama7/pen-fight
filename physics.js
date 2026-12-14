const D={x:50,y:50,w:1020,h:560},H=1/120,SUB=8,I=(2*CFG.half)**2/12;
const cross=(a,b,x,y)=>a*y-b*x;
const ends=p=>{const x=Math.cos(p.a)*CFG.half,y=Math.sin(p.a)*CFG.half;return[{x:p.x-x,y:p.y-y},{x:p.x+x,y:p.y+y}]};
function nearest(q,[a,b]){const x=b.x-a.x,y=b.y-a.y,t=Math.max(0,Math.min(1,((q.x-a.x)*x+(q.y-a.y)*y)/(x*x+y*y)));return{x:a.x+x*t,y:a.y+y*t}}
function contact(A,B){const a=ends(A),b=ends(B);let best;
  for(const [p,q] of [...a.map(p=>[p,nearest(p,b)]),...b.map(q=>[nearest(q,a),q])]){
    const d=Math.hypot(q.x-p.x,q.y-p.y);if(!best||d<best.d)best={p,q,d}}
  return best}

function collide(A,B){
  const k=contact(A,B);if(k.d>=2*CFG.r)return;
  let nx=k.q.x-k.p.x,ny=k.q.y-k.p.y,l=Math.hypot(nx,ny);
  if(l<.01){nx=B.x-A.x;ny=B.y-A.y;l=Math.hypot(nx,ny)||1}
  nx/=l;ny/=l;
  const push=(2*CFG.r-k.d)/2;A.x-=nx*push;A.y-=ny*push;B.x+=nx*push;B.y+=ny*push;
  const px=(k.p.x+k.q.x)/2,py=(k.p.y+k.q.y)/2,ax=px-A.x,ay=py-A.y,bx=px-B.x,by=py-B.y;
  const rel=()=>[B.vx-B.w*by-A.vx+A.w*ay,B.vy+B.w*bx-A.vy-A.w*ax];
  const apply=(x,y)=>{A.vx-=x;A.vy-=y;A.w-=cross(ax,ay,x,y)/I;B.vx+=x;B.vy+=y;B.w+=cross(bx,by,x,y)/I};
  const eff=(x,y)=>2+(cross(ax,ay,x,y)**2+cross(bx,by,x,y)**2)/I;
  let [vx,vy]=rel();const vn=vx*nx+vy*ny;if(vn>=0)return;
  const j=-(1+CFG.bounce)*vn/eff(nx,ny);apply(nx*j,ny*j);
  [vx,vy]=rel();const tx=-ny,ty=nx;
  const jt=Math.max(-j*CFG.grip,Math.min(j*CFG.grip,-(vx*tx+vy*ty)/eff(tx,ty)));apply(tx*jt,ty*jt);
}
// desk friction is sampled along the pen, so sliding and spinning slow together
function rub(p,dt){
  const cs=Math.cos(p.a),sn=Math.sin(p.a);let fx=0,fy=0,t=0;
  for(let i=-2;i<=2;i++){const rx=cs*CFG.half*i/2.2,ry=sn*CFG.half*i/2.2,vx=p.vx-p.w*ry,vy=p.vy+p.w*rx,s=Math.max(Math.hypot(vx,vy),12);
    const x=-vx/s*CFG.friction/5,y=-vy/s*CFG.friction/5;fx+=x;fy+=y;t+=cross(rx,ry,x,y)}
  p.vx+=fx*dt;p.vy+=fy*dt;p.w+=t/I*dt;
  if(Math.hypot(p.vx,p.vy)<5&&Math.abs(p.w)<.12)p.vx=p.vy=p.w=0;
}
function step(ps){
  const dt=H/SUB;
  for(let s=0;s<SUB;s++){
    for(const p of ps){if(p.out)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.w*dt;rub(p,dt)}
    if(!ps[0].out&&!ps[1].out)collide(ps[0],ps[1]);
    for(const p of ps)if(p.x<D.x||p.x>D.x+D.w||p.y<D.y||p.y>D.y+D.h){p.out=true;p.vx=p.vy=p.w=0}
  }
}
const still=ps=>ps.every(p=>!p.vx&&!p.vy&&!p.w);
function flick(p,at,vx,vy){p.vx=vx;p.vy=vy;p.w=CFG.spin*cross(at.x-p.x,at.y-p.y,vx,vy)/I}

