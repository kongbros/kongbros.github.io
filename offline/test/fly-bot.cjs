// 숙제 격추 봇 도구: 여러 판을 여러 크롬에 나눠 돌린다. 다른 시험이 불러다 쓴다(직접 돌리는 파일이 아니다).
// pickIds는 앞쪽일수록 먼저 고른다. 봇은 먼저 닿을 아이템만 노리고(길이 먼 것은 포기), 앞으로 0.6초 동안 가장 안전한 쪽으로 움직이고(실수율 mist만큼은 엉뚱한 쪽), 쉬는 시간에는 pick 규칙으로 친구를 고른다.
const {chromium,PAGE}=require('./lib.cjs');
const BOT=`
window.flyBot=o=>{
 const R=()=>Math.random();paint=()=>{};taste=o.m;start('fly',o.from||1);cancelAnimationFrame(raf);const T=game.test;
 if(o.join)for(const id of o.join)T.join(id);
 let i=0,mv=[0,0],q=[],lagN=Math.round((o.lag||0)*60),mist=o.mist||0,sec=0,vac=false,lives0=3,picks=[],lunch=0;const log=[],bossT={};let s0=1,t0=0,bs=0;const max=60*(o.maxSec||900);
 for(;i<max&&state==='play';i++){
  let s=T.state();
  if(s.ph==='cards'){
   if(s.ck==='vac'){vac=true;break}
   const c=T.cards();let k=0;if(o.pick==='none'){T.skip();continue}else if(o.pick)k=o.pick(c.set);else k=Math.floor(R()*c.n);
   if(k<0)k=0;picks.push(c.set[k]);T.pick(k);continue}
  sec++;if(s.boss&&!bs)bs=sec;if(!s.boss&&bs){(bossT[s0]=bossT[s0]||[]).push(Math.round((sec-bs)/6)/10);bs=0}   // 교시별 보스전 초
  if(o.god)T.god();
  if(s.stage!==s0){log.push(Math.round((sec-t0)/60));s0=s.stage;t0=sec}
  if(i%4===0){let best=null,bv=-1e9;let good=null,bt=1e9;for(const it of s.items){if(['gum','sleep','minus','random'].includes(it.k))continue;const tt=(s.py-it.y)/85;if(tt<-0.3||Math.abs(it.x-s.px)>300*Math.max(0,tt)+40)continue;if(tt<bt){bt=tt;good=it}}const tgt=good?good.x:(s.boss||s.foes.filter(f=>f.y<s.py-120).sort((a,b)=>b.y-a.y)[0]||{x:W/2}).x;
   const sv=s.sv;
   for(const [dx,dy] of [[0,0],[1,0],[-1,0],[.5,0],[-.5,0],[.25,0],[-.25,0],[.1,0],[-.1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]){let v=0;
    for(const q of [.1,.2,.3,.45,.6]){const x=Math.max(18,Math.min(W-18,s.px+dx*300*q)),y=Math.max(90,Math.min(s.H-40,s.py+dy*300*q));
     for(const b of s.bad){const d=Math.hypot(b.x+b.vx*sv*q-x,b.y+b.vy*sv*q-y);if(d<b.r+22)v-=60*(1.2-q);}
     for(const f of s.foes){const vy=f.k==='pen'?(f.wait>q?0:520):(f.vy||60);if(Math.abs(f.x-x)<f.w/2+18&&(f.k==='pen'||f.beam?y>f.y:Math.abs(f.y+vy*q-y)<f.h/2+26))v-=60*(1.2-q);}
     if(q===.6)v-=Math.abs(x-tgt)*.06+Math.abs(y-s.H*.76)*.05;}
    if(v>bv){bv=v;best=[dx,dy]}}
   q.push([i+lagN,R()<mist?[[0,0],[1,0],[-1,0],[0,1],[0,-1]][Math.floor(R()*5)]:best])}   // lag: 위험을 알아채고 손이 움직이기까지의 늦음(초)
  while(q.length&&q[0][0]<=i)mv=q.shift()[1];
  T.go(mv[0]*5,mv[1]*5);step(1/60)}
 const s=T.state();
 return{win:vac,stage:s.stage,sec:Math.round(sec/60),score:game.score(),friends:s.friends.length,hits:s.hitsN,log,bossT,picks,ph:s.ph,over:state!=='play'}};
`;
// jobs: [{m,from,mist,...}] 를 workers개의 크롬에 나눠 돌리고 결과를 같은 순서로 돌려준다
async function measure(jobs,workers){
 workers=Math.min(workers||10,jobs.length);const out=new Array(jobs.length),errs=[];let next=0;
 await Promise.all(Array.from({length:workers},async()=>{
  const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:360,height:780}});p.on('pageerror',e=>errs.push(e.stack.slice(0,300)));
  await p.goto(PAGE);await p.evaluate(BOT);
  while(next<jobs.length){const k=next++;const j=jobs[k];
   await p.evaluate(h=>{localStorage.clear();if(h!==undefined)FLY_HPF[h[0]]=h[1]},j.hpf);
   out[k]=await p.evaluate(j2=>{const o=Object.assign({},j2);delete o.hpf;if(o.pickIds){const ids=o.pickIds;o.pick=set=>{let k=0,r=99;set.forEach((x,j)=>{const q=ids.indexOf(x);if(q>=0&&q<r){r=q;k=j}});return k}}return flyBot(o)},j)}
  await b.close()}));
 return {out,errs}}
const pct=(a,f)=>Math.round(100*a.filter(f).length/a.length);
module.exports={measure,pct,BOT};
