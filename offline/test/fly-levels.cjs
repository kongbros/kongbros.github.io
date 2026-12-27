// 숙제 격추: 맛별로 봇이 방학까지 가는 비율(친구를 무작위로 고름 / 친구 없이), 교시와 보스전 길이, 뽑기 확률, 늦은 교시 시작을 잰다.
// 첫 인자: 맛마다 몇 판(기본 120, 백 판 이상으로 잰다). 몇 분 걸린다. 봇은 fly-bot.cjs.
const {chromium,PAGE}=require('./lib.cjs');
const {measure,pct}=require('./fly-bot.cjs');
(async()=>{const N=+process.argv[2]||120;const b=await chromium.launch({channel:'chrome'});const p=await b.newPage({viewport:{width:360,height:780}});const err=[];p.on('pageerror',e=>err.push(e.stack.slice(0,300)));
for(const m of ['mild','normal','hot']){
 const a=await measure(Array.from({length:N},()=>({m,from:1})),10),n=await measure(Array.from({length:N},()=>({m,from:1,pick:'none'})),10);
 const avg=(o,k)=>(o.reduce((s,x)=>s+x[k],0)/o.length).toFixed(1);
 console.log(m,N+'판','친구 무작위 방학',pct(a.out,o=>o.win)+'%','평균 교시',avg(a.out,'stage'),'평균 친구',avg(a.out,'friends'),'| 친구 없이 방학',pct(n.out,o=>o.win)+'%','평균 교시',avg(n.out,'stage'),'| 오류',a.errs.length+n.errs.length)}
// 늦은 교시 시작(5교시)·친구 선택 무작위
const l=await measure(Array.from({length:N},()=>({m:'normal',from:5})),10);console.log('보통맛 5교시부터',N+'판','방학',pct(l.out,o=>o.win)+'%','평균 도달 교시',(l.out.reduce((s,o)=>s+o.stage,0)/N).toFixed(1),'오류',l.errs.length);
const g=await measure([{m:'normal',from:1,god:true,maxSec:900}],1);console.log('무적 봇(보통맛) 교시별 초',g.out[0].log.join(' '),'방학',g.out[0].win);
await p.goto(PAGE);
console.log('뽑기 1000번',await p.evaluate(()=>{const c={};start('fly');cancelAnimationFrame(raf);for(let i=0;i<1000&&state==='play';i++){const T=game.test;T.god();T.set(1,3);const a=T.state(),bl=a.lives,lv=a.level;delete a.buff.rapid;T.gamble();const z=T.state();const k=z.lives<bl?'목숨-1':z.level>lv?'단계+2':z.level<lv?'단계-2':z.curse.gum?'느림':z.curse.sleep?'졸음':z.buff.rapid?'전부':z.buff.legend?'전설':z.shield?'방패':'기타';c[k]=(c[k]||0)+1;start('fly');cancelAnimationFrame(raf)}state='menu';return JSON.stringify(c)}));
console.log('오류',err);await b.close()})().catch(e=>{console.error(e);process.exit(1)})
