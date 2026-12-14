const c=document.getElementById('c'),g=c.getContext('2d'),msg=document.getElementById('msg');
let pens,turn,first=0,score=[0,0],vsAI=true,state,drag,acc=0,last=0,simTime=0,timer;

function newRound(){
  clearTimeout(timer);
  pens=[{x:280,y:330,a:1.45},{x:840,y:330,a:1.7}].map(p=>({...p,vx:0,vy:0,w:0,out:false}));
  turn=first;drag=null;ready();
}
function restart(){score=[0,0];first=0;newRound()}
const name=i=>vsAI?['You','Computer'][i]:['Blue','Red'][i];
function say(t){msg.textContent=`${name(0)} ${score[0]} : ${score[1]} ${name(1)}. ${t}`}
function ready(){
  state='aim';say(vsAI?(turn?'Computer is aiming…':'Your flick.'):name(turn)+' to flick.');
  if(vsAI&&turn)timer=setTimeout(think,600);
}
function think(){
  let best;
  for(let n=0;n<CFG.aiTries;n++){
    const ps=pens.map(p=>({...p})),me=ps[1],foe=ps[0],e=ends(me),u=Math.random();
    const at={x:e[0].x+(e[1].x-e[0].x)*u,y:e[0].y+(e[1].y-e[0].y)*u};
    const ang=Math.atan2(foe.y-at.y,foe.x-at.x)+(Math.random()-.5)*1.4,v=CFG.maxSpeed*(.2+.8*Math.random());
    const m={at,ang,v};flick(me,at,Math.cos(ang)*v,Math.sin(ang)*v);
    for(let t=0;t<600&&!still(ps);t++)step(ps);
    const edge=p=>Math.min(p.x-D.x,D.x+D.w-p.x,p.y-D.y,D.y+D.h-p.y);
    m.s=me.out?-1e4:foe.out?1e4+edge(me):edge(me)-edge(foe)*1.5;
    if(!best||m.s>best.s)best=m;
  }
  const a=best.ang+(Math.random()-.5)*2*CFG.aiError;
  flick(pens[1],best.at,Math.cos(a)*best.v,Math.sin(a)*best.v);go();
}
function go(){state='move';simTime=0;acc=0}
function settle(){
  const [a,b]=pens;
  if(a.out||b.out){
    const win=a.out&&b.out?1-turn:a.out?1:0;score[win]++;first=1-first;state='over';
    const done=score[win]===2;
    say(`${name(win)} won the ${done?'match':'round'}.`);
    timer=setTimeout(done?restart:newRound,2200);
  }else{turn=1-turn;ready()}
}

const pos=e=>{const r=c.getBoundingClientRect();return{x:(e.clientX-r.left)*1120/r.width,y:(e.clientY-r.top)*660/r.height}};
c.onpointerdown=e=>{
  if(state!=='aim'||(vsAI&&turn))return;
  const q=pos(e),at=nearest(q,ends(pens[turn]));
  if(Math.hypot(q.x-at.x,q.y-at.y)>40)return;
  drag={at,from:q,to:q};c.setPointerCapture(e.pointerId);
};
c.onpointermove=e=>{if(drag)drag.to=pos(e)};
c.onpointercancel=()=>drag=null;
function pull(){let x=drag.from.x-drag.to.x,y=drag.from.y-drag.to.y;const l=Math.hypot(x,y),p=Math.min(l,CFG.maxDrag)/CFG.maxDrag;return{x:x/(l||1),y:y/(l||1),p}}
c.onpointerup=()=>{
  if(!drag)return;const v=pull();
  if(v.p>.05){flick(pens[turn],drag.at,v.x*v.p*CFG.maxSpeed,v.y*v.p*CFG.maxSpeed);go()}
  drag=null;
};

function line(a,b,w,col){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}
function draw(){
  g.clearRect(0,0,1120,660);g.lineCap='round';
  g.fillStyle='#5a3a22';g.fillRect(D.x,D.y+D.h,D.w,22);
  g.fillStyle='#c4905a';g.fillRect(D.x,D.y,D.w,D.h);
  for(let y=D.y+20;y<D.y+D.h;y+=37)line({x:D.x+4,y},{x:D.x+D.w-4,y:y+6},2,'#b37f4c');
  pens.forEach((p,i)=>{
    g.globalAlpha=p.out?.35:1;
    const [a,b]=ends(p),at=t=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}),col=i?'#c0262d':'#1d4ed8';
    line({x:a.x+4,y:a.y+7},{x:b.x+4,y:b.y+7},18,'#0003');
    line(a,b,18,col);line(at(.2),at(.75),10,'#ffffff55');line(at(.93),b,8,'#d8d8d8');line(a,at(.3),5,'#111a');
    if(state==='aim'&&i===turn){g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(p.x,p.y,CFG.half+18,0,7);g.stroke()}
  });
  g.globalAlpha=1;
  if(drag){const v=pull(),o=drag.at;
    line(o,{x:o.x+v.x*v.p*220,y:o.y+v.y*v.p*220},5,v.p>.75?'#7f1010':'#fff');
    g.fillStyle='#111';g.beginPath();g.arc(o.x,o.y,6,0,7);g.fill();
    g.font='28px Kalam';g.fillText(Math.round(v.p*100)+'%',o.x+12,o.y-14)}
}
function loop(t){
  acc+=Math.min((t-last)/1000,.05);last=t;
  while(acc>=H){acc-=H;if(state==='move'){step(pens);simTime+=H;if(still(pens)||simTime>8){pens.forEach(p=>p.vx=p.vy=p.w=0);settle()}}}
  draw();requestAnimationFrame(loop);
}
function mode(ai){vsAI=ai;document.getElementById('ai').setAttribute('aria-pressed',ai);document.getElementById('two').setAttribute('aria-pressed',!ai);restart()}
document.getElementById('ai').onclick=()=>mode(true);
document.getElementById('two').onclick=()=>mode(false);
document.getElementById('re').onclick=restart;
restart();requestAnimationFrame(loop);
