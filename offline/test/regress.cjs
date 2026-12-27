// QA에서 나온 결함이 되살아나지 않는지 본다. 모두 "통과"여야 한다.
const {chromium,devices,PAGE}=require('./lib.cjs');
const U=PAGE;
(async()=>{const b=await chromium.launch({channel:'chrome'});const err=[];
const mk=async(init,vp)=>{const c=await b.newContext({...devices['Galaxy S9+'],viewport:vp||{width:360,height:780}});const p=await c.newPage();p.on('pageerror',e=>err.push(e.stack.slice(0,300)));if(init)await p.addInitScript(init);await p.goto(U);return p};
const ok=(n,v,x)=>console.log(v?'통과':'실패',n,x===undefined?'':x);
let p=await mk();
// 3 도착 직후 나가기
await p.evaluate(()=>{localStorage.clear();start('run',0);cancelAnimationFrame(raf);game.test.jumpTo(630);step(1/60);step(1/60);pause();document.getElementById('home').click()});ok('도착 순간 저장',await p.evaluate(()=>runBook().stars[0]&1&&!document.querySelectorAll('[data-day]')[1].disabled));
// 4 뒤로
await p.evaluate(()=>menu());await p.tap('[data-game=run]');await p.tap('[data-day="0"]');await p.waitForTimeout(200);
const back=async()=>{await p.evaluate(()=>history.back());await p.waitForTimeout(250);return p.evaluate(()=>state+(document.getElementById('map').hidden?'':' 달력')+(document.getElementById('menu').hidden?'':' 첫화면'))};
const seq=[await back(),await back(),await back()];ok('뒤로 가기',seq.join('>')==='pause>menu 달력>menu 첫화면',seq.join(' > '));
// 5 회전
await p.setViewportSize({width:780,height:360});let ov=0;for(let i=0;i<12;i++){await p.setViewportSize({width:780,height:360});await p.evaluate(()=>{start('run',-1);cancelAnimationFrame(raf);game.test.jumpTo(700);for(let i=0;i<150&&state==='play';i++)step(1/60)});await p.setViewportSize({width:360,height:780});await p.waitForTimeout(60);
 ov+=await p.evaluate(()=>{resume();cancelAnimationFrame(raf);let bad=0;const seen=new Set();for(let i=0;i<240&&state==='play';i++){step(1/60);const X=game.test.place,o=game.test.things().filter(o=>(game.test.SIZE[o.k]||o.k==='pit')&&!o.fly&&o.up<60);for(const a of o)for(const c of o)if(a.id<c.id&&!seen.has(a.id+'-'+c.id)&&X(a)<X(c)+c.w&&X(c)<X(a)+a.w){seen.add(a.id+'-'+c.id);bad++}}return bad})}ok('회전 뒤 겹침 없음',ov===0,ov);
// 6,7 도착+시계0, 도착 중 강화 종료
ok('도착 뒤 지각 없음·별3 유지',await p.evaluate(()=>{for(const k of ['giant','dash']){start('run',0);cancelAnimationFrame(raf);game.test.jumpTo(630);step(1/60);game.test.power(k);game.test.st().buff[k]=.05;for(let i=0;i<20;i++)step(1/60);game.test.things().push({k:'cone',x:120,w:24,h:30,up:0,id:9999});for(let i=0;i<50;i++)step(1/60);if(game.test.st().hits)return false}return true}));
// 2 코인 0 무충돌. 3주차와 4주차
const res=await p.evaluate(()=>{paint=()=>{};const o=[];for(let d=9;d<20;d++){let w=0;for(let n=0;n<20;n++){let R=null;start('run',d);cancelAnimationFrame(raf);const T=game.test;for(let i=0;i<5000&&state==='play';i++){const L=T.things();for(let j=L.length-1;j>=0;j--)if(!['clock'].includes(L[j].k))L.splice(j,1);step(1/60);if(T.extra().fin){w++;break}if(T.extra().dying)break}state='menu'}o.push(d+1+'일째 '+w*5+'%')}return o});ok('3·4주차 코인 0·무충돌 도착',res.every(x=>x.endsWith('100%')),res.join(', '));
// 12 가로 성공창
p=await mk(null,{width:780,height:360});await p.evaluate(()=>{start('run',0);cancelAnimationFrame(raf);end('월요일 등교 성공!',{win:true,stars:[1,1,0],note:'a\nb',next:1})});await p.waitForTimeout(1300);ok('가로 결과창 잘림 없음',await p.evaluate(()=>{const r=document.querySelector('#panel .box').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1}));
// 13 저장 불가, 14 망가진 값
p=await mk("Object.defineProperty(window,'localStorage',{get(){throw new Error('x')}})");await p.evaluate(()=>{start('run',0);cancelAnimationFrame(raf);game.test.jumpTo(630);step(1/60);map()});ok('저장 불가 기기',await p.evaluate(()=>!document.querySelectorAll('[data-day]')[1].disabled&&document.getElementById('map').textContent.includes('저장되지 않아요')));
p=await mk("localStorage.setItem('busgame.runbook',JSON.stringify({stars:Array(18).fill(99),fit:77}));localStorage.setItem('busgame.run3','abc');localStorage.setItem('busgame.run4','{}')");await p.tap('[data-game=run]');ok('망가진 저장값',await p.evaluate(()=>document.getElementById('mapstars').textContent==='별 '+runStars(runBook())+'/60'&&document.getElementById('endless').textContent==='무한 달리기'&&!document.getElementById('endnote').textContent),await p.textContent('#mapstars'));
// 슈팅
p=await mk();await p.tap('[data-game=fly]');await p.tap('#plango');await p.waitForTimeout(1500);await p.tap('#pause');await p.waitForTimeout(150);const s1=await p.evaluate(()=>state);await p.tap('#go');ok('슈팅 멈춤·재개',s1==='pause'&&await p.evaluate(()=>state)==='play');
console.log('화면 오류',err);await b.close()})().catch(e=>{console.error(e);process.exit(1)})
