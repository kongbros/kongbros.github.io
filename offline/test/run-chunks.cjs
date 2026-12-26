// 지각이다!: 길 조각마다 느릴 때(270)·빠를 때(520) 안 다치고 지날 수 있는지, 욕심내면 점수가 더 나는지 찾는다. 최소가 1000000000이면 못 지나는 조각이다.
const {chromium,PAGE}=require('./lib.cjs');
(async()=>{const b=await chromium.launch({channel:'chrome'});const p=await b.newPage({viewport:{width:360,height:780}});const err=[];p.on('pageerror',e=>err.push(e.stack.slice(0,300)));
await p.goto(PAGE);
// 조각마다: 시도한 계획을 조금씩 고치며 (안 다침, 점수) 최대·최소를 찾는다
const r=await p.evaluate(()=>{paint=()=>{};const out=[];start('run');const N=game.test.chunks.length;
 const play=(k,v,plan)=>{start('run');cancelAnimationFrame(raf);const T=game.test;T.solo(k,v);const dur=T.chunks[k][2],lead=(W+50-84)/v;let q=0,cur=null,rel=0;plan=[...plan].sort((a,b)=>a.at-b.at);
  for(let tt=-.7;tt<lead+dur+.05;tt+=1/60){const n=tt-lead;if(cur&&n>=rel){game.up();cur=null}while(q<plan.length&&n>=plan[q].at){if(cur)game.up();cur=plan[q];rel=n+cur.len;cur.s?T.slide(true):T.jump();q++}step(1/60)}
  const s=T.st();return{h:s.hits,p:s.pts}};
 const mk=d=>({at:Math.random()*d-.1,len:Math.random()<.4?.05:.1+Math.random()*.4,s:Math.random()<.4});
 for(let k=0;k<N;k++)for(const v of [270,520]){const d=game.test.chunks[k][2];let hi=-1,lo=1e9;
  for(const sign of [1,-1])for(let run=0;run<4;run++){let best=[],bs=-1e9;for(let i=0;i<220;i++){let c=best.map(x=>({...x}));const m=Math.random();if(m<.45||!c.length)c.push(mk(d));else if(m<.6)c.splice(Math.floor(Math.random()*c.length),1);else{const x=c[Math.floor(Math.random()*c.length)];x.at+=(Math.random()-.5)*.2;x.len=Math.max(.04,x.len+(Math.random()-.5)*.15)}
   const z=play(k,v,c),val=-z.h*1000+sign*z.p-c.length;if(val>=bs){bs=val;best=c}if(z.h===0){hi=Math.max(hi,z.p);lo=Math.min(lo,z.p)}}}
  out.push(`${k}@${v} 안전 최소 ${lo} / 욕심 최대 ${hi}`)}state='menu';return out});
console.log(r.join('\n'),'\n오류',err);await b.close()})().catch(e=>{console.error(e);process.exit(1)})
