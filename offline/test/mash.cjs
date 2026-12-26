// 결과창이 뜬 뒤 연타해도 넘어가지 않고, 손을 멈추면 단추가 눌리는지 본다.
const {chromium,devices,PAGE}=require('./lib.cjs');
(async()=>{const b=await chromium.launch({channel:'chrome'});const c=await b.newContext({...devices['Galaxy S9+'],viewport:{width:360,height:780}});const p=await c.newPage();const err=[];p.on('pageerror',e=>err.push(e.message));
await p.goto(PAGE);
let kept=0,works=0,N=9;for(let i=0;i<N;i++){const y=[645,690,735][i%3],win=i%2;await p.evaluate(w=>{start('run',0);if(w)game.test.jumpTo(629);else{game.test.finish(false)}},win);
 const vis=()=>p.evaluate(()=>!document.getElementById('panel').hidden);let g=0;while(!(await vis())&&g++<200){await p.touchscreen.tap(180,y);await p.waitForTimeout(100)}
 const t=Date.now();while(Date.now()-t<2000){await p.touchscreen.tap(180,y);await p.waitForTimeout(110)}
 const k=await p.evaluate(()=>state==='over'&&!document.getElementById('panel').hidden);if(k)kept++;await p.waitForTimeout(700);await p.tap('#go');await p.waitForTimeout(60);if(await p.evaluate(()=>state==='play'))works++;}
console.log('결과창이 뜬 뒤 2초 연타해도 유지',kept+'/'+N,' 손 멈춘 뒤 단추 작동',works+'/'+N);
await p.evaluate(()=>{start('run',0);window.my=0;const u=game.update;game.update=d=>{u(d);my=Math.max(my,game.test.st().y)}});await p.waitForTimeout(300);await p.touchscreen.tap(280,680);await p.waitForTimeout(500);console.log('첫날 톡 점프 최고 높이',Math.round(await p.evaluate(()=>my)),'오류',err);await b.close()})().catch(e=>{console.error(e);process.exit(1)})
