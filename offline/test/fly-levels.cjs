// 숙제 격추: 맛별로 봇이 몇 교시까지 가는지, 교시와 보스전 길이, 뽑기 확률을 잰다. 몇 분 걸린다.
const {chromium,PAGE}=require('./lib.cjs');
(async()=>{const b=await chromium.launch({channel:'chrome'});const p=await b.newPage({viewport:{width:360,height:780}});const err=[];p.on('pageerror',e=>err.push(e.stack.slice(0,300)));
await p.goto(PAGE);
await p.evaluate(()=>{paint=()=>{};
window.bot=(god,maxSec)=>{const T=game.test;let i=0;const log=[],seen={},bossT=[];let bs=0;let s0=1,t0=0,hits=0,pl=3;
 for(;i<60*maxSec&&state==='play';i++){const s=T.state();if(s.stage!==s0){log.push(Math.round((i-t0)/60));s0=s.stage;t0=i}
  if(god)T.god();if(s.boss&&!bs)bs=i;if(!s.boss&&bs){bossT.push(Math.round((i-bs)/60));bs=0}
  s.foes.forEach(f=>seen[f.k]=(seen[f.k]||0)+1);
  // 여러 이동 후보 가운데 앞으로 0.7초 동안 가장 안전한 쪽
  if(i%4===0){let best=null,bv=-1e9;const good=s.items.find(i=>!['gum','sleep','minus'].includes(i.k));const tgt=good?good.x:(s.boss||s.foes.filter(f=>f.y<s.py-120).sort((a,b)=>b.y-a.y)[0]||{x:W/2}).x;
   for(const [dx,dy] of [[0,0],[1,0],[-1,0],[.5,0],[-.5,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]){let v=0;
    for(const q of [.1,.2,.3,.45,.6]){const x=Math.max(18,Math.min(W-18,s.px+dx*300*q)),y=Math.max(90,Math.min(s.H-40,s.py+dy*300*q));
     for(const o of s.bad){const d=Math.hypot(o.x+o.vx*q-x,o.y+o.vy*q-y);if(d<o.r+22)v-=60*(1.2-q);}
     for(const f of s.foes){const vy=f.k==='pen'?(f.wait>q?0:520):(f.vy||60);if(Math.abs(f.x-x)<f.w/2+18&&(f.k==='pen'||f.beam?y>f.y:Math.abs(f.y+vy*q-y)<f.h/2+26))v-=60*(1.2-q);}
     if(q===.6)v-=Math.abs(x-tgt)*.06+Math.abs(y-s.H*.76)*.05;}
    if(v>bv){bv=v;best=[dx,dy]}}window.mv=best}
  T.go(mv[0]*5,mv[1]*5);step(1/60)}
 const s=T.state();return{stage:s.stage,sec:Math.round(i/60),score:game.score(),lv:s.level,log,bossT}}});
for(const m of ['mild','normal','hot']){const r=await p.evaluate(m=>{taste=m;const o=[];for(let i=0;i<10;i++){start('fly');cancelAnimationFrame(raf);const r=bot(false,600);o.push(r)}state='menu';return o},m);
 console.log(m,r.map(x=>x.stage+'교시/'+x.sec+'초/'+x.score).join(' '));}
const g=await p.evaluate(()=>{taste='normal';start('fly');cancelAnimationFrame(raf);const r=bot(true,620);state='menu';return r});console.log('무적 봇 교시별 초',g.log.join(' '),'보스전 초',g.bossT.join(' '));
console.log('뽑기 1000번',await p.evaluate(()=>{const c={};start('fly');cancelAnimationFrame(raf);for(let i=0;i<1000&&state==='play';i++){const T=game.test;T.god();T.set(1,3);const a=T.state(),bl=a.lives,lv=a.level;delete a.buff.rapid;T.gamble();const z=T.state();const k=z.lives<bl?'목숨-1':z.level>lv?'단계+2':z.level<lv?'단계-2':z.curse.gum?'느림':z.curse.sleep?'졸음':z.buff.rapid?'전부':z.buff.legend?'전설':z.shield?'방패':'기타';c[k]=(c[k]||0)+1;start('fly');cancelAnimationFrame(raf)}state='menu';return JSON.stringify(c)}));
console.log('오류',err);await b.close()})().catch(e=>{console.error(e);process.exit(1)})
