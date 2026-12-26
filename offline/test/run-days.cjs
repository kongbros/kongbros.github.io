// 지각이다!: 실수율이 다른 봇으로 15판과 무한 달리기를 돌려 난이도 곡선을 잰다.
const {chromium,PAGE}=require('./lib.cjs');
(async()=>{const b=await chromium.launch({channel:'chrome'});const p=await b.newPage({viewport:{width:360,height:780}});const err=[];p.on('pageerror',e=>err.push(e.stack.slice(0,400)));
await p.goto(PAGE);
await p.evaluate(()=>{paint=()=>{};const E=end;window.R=null;end=(m,x)=>{R={m,x};state='menu'};
window.go=(day,err,greedy)=>{R=null;start('run',day);cancelAnimationFrame(raf);let up=0,miss=new Set(),seen=new Set(),i=0;
 for(;i<60*400&&state==='play';i++){const T=game.test,s=T.st(),v=s.speed,th=T.things().filter(o=>!o.fly&&!o.dead);
  const obs=th.filter(o=>(T.SIZE[o.k]||o.k==='pit')&&o.x+o.w>74).sort((a,b)=>a.x-b.x);
  for(const o of obs)if(!seen.has(o.id)){seen.add(o.id);if(Math.random()<err)miss.add(o.id)}
  const a=obs.find(o=>!miss.has(o.id)&&o.up<60&&o.k!=='banner'&&s.y<o.up+o.h+4),ban=obs.find(o=>o.k==='banner'&&!miss.has(o.id));
  if(ban&&ban.x-95<v*.1&&ban.x+ban.w>70)T.slide(true);else if(s.slide)T.slide(false);
  if(up>0&&--up===0)game.up();const bn=ban&&ban.x-95<v*.35;
  if(a&&!(bn&&ban.x<a.x)){const e=a.x-95;if(s.on&&e<v*.13&&e>-20){T.jump();up=(a.w>60||a.h>40)?16:4}else if(!s.on&&s.vy<0&&s.jumps<2&&e<v*.12&&s.y<60&&a.x+a.w>70){T.jump();up=6}}
  if(greedy&&s.on&&!up&&!s.slide){const c=th.find(o=>['coin','roof','gem'].includes(o.k)&&o.up>70&&o.x>84&&o.x-84<v*.33&&o.up>s.y+40);if(c&&!(ban&&ban.x-84<v*.8)){T.jump();up=20}}
  step(1/60)}const s=game.test.st();return{win:!!(R&&R.x.win),st:R&&R.x.stars,sec:i/60,hits:s.hits,score:game.score(),m:s.m,near:game.test.extra().near,ratio:game.test.extra().gotCoins/Math.max(1,game.test.extra().seenCoins)}}});
console.log('판 | 실수0% 성공·초·부딪힘 | 10% | 25% | 40% | 욕심10% 코인%');
console.log((await p.evaluate(()=>{const o=[];for(let d=0;d<15;d++){const f=(e,g,n=16)=>{const L=[];for(let i=0;i<n;i++)L.push(go(d,e,g));const a=k=>L.reduce((x,z)=>x+z[k],0)/n;return Math.round(a('win')*100)+'% '+Math.round(a('sec'))+'s '+a('hits').toFixed(1)+' 코인'+Math.round(a('ratio')*100)};o.push((d+1)+' '+RUN_DAYS[d].len+'m | '+[f(0),f(.1),f(.25),f(.4),f(.1,true)].join(' | '))}return o})).join('\n'));
console.log((await p.evaluate(()=>{const f=(e,g)=>{const n=25,L=[];for(let i=0;i<n;i++)L.push(go(-1,e,g));const a=k=>Math.round(L.reduce((x,z)=>x+z[k],0)/n);return `점수 ${a('score')} ${a('m')}m ${a('sec')}초 부딪힘 ${a('hits')} 아슬 ${a('near')}`};return['무한 0%: '+f(0),'무한 10%: '+f(.1),'무한 25%: '+f(.25),'무한 욕심10%: '+f(.1,true)]})).join('\n'));
console.log('오류',err);await b.close()})().catch(e=>{console.error(e);process.exit(1)})
