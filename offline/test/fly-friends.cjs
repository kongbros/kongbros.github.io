// 숙제 격추: 친구 열여섯의 효과를 켜고 끄며 잰다. 맛(기본 보통맛)에서 친구 하나만 처음부터 데리고 봇이 몇 판 방학까지 가는지, 없을 때와 견준다.
// 쓰기: node test/fly-friends.cjs [판수=300] [맛] [번호,번호...]. 도움이 안 보이는 친구는 수치를 올린다.
const {measure,pct}=require('./fly-bot.cjs');const {CASTN}={CASTN:['고함찬','최고봉','오졸려','금방가','조용희','신나라','도레미','나또박','왕눈이','방방이','이리와','한입만','구르미','배고파','하하하','차분해']};
(async()=>{const N=+process.argv[2]||300,m=process.argv[3]||'normal',ids=process.argv[4]?process.argv[4].split(',').map(Number):[-1,...Array(16).keys()];
 for(const id of ids){const {out}=await measure(Array.from({length:N},()=>({m,from:1,pick:'none',join:id<0?undefined:[id],hpf:[m,+process.env.HPF||0]})),10);
  console.log(id<0?'없음':CASTN[id],m,N+'판 방학',pct(out,o=>o.win)+'%','평균 교시',(out.reduce((a,o)=>a+o.stage,0)/N).toFixed(2),'평균 점수',Math.round(out.reduce((a,o)=>a+o.score,0)/N),'교시당 맞음',(out.reduce((a,o)=>a+o.hits,0)/out.reduce((a,o)=>a+o.stage,0)).toFixed(2),'교시당 초',(out.reduce((a,o)=>a+o.sec,0)/out.reduce((a,o)=>a+o.stage,0)).toFixed(1))}})();
