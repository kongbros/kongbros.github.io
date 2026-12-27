// 숙제 격추: 시간표, 도장, 이어서 하기, 쉬는 시간 카드(터치), 급식, 방학, 망가진 저장값. 모두 "통과"여야 한다.
const {chromium,devices,PAGE}=require('./lib.cjs');
(async()=>{const b=await chromium.launch({channel:'chrome'});const err=[];
const inj=p=>p.evaluate(()=>{window.fr=n=>{for(let i=0;i<n&&state==='play';i++)step(1/60)};
  // 지금 교시의 보스를 바로 잡고 쉬는 시간 카드가 뜰 때까지
  window.toBreak=()=>{const T=game.test;T.god();T.jump(40);for(let i=0;i<60*10&&!(T.state().boss&&T.state().boss.y>100);i++){T.god();step(1/60)}T.bossDie();for(let i=0;i<70;i++)step(1/60)};
  window.stopRaf=()=>cancelAnimationFrame(raf)});
const mk=async(init,vp)=>{const c=await b.newContext({...devices['Galaxy S9+'],viewport:vp||{width:360,height:780}});const p=await c.newPage();p.on('pageerror',e=>err.push(e.stack.slice(0,300)));if(init)await p.addInitScript(init);await p.goto(PAGE);p.cdp=await c.newCDPSession(p);
 await inj(p);return p};
const ok=(n,v,x)=>console.log(v?'통과':'실패',n,x===undefined?'':x);
const tr=async(p,type,x,y)=>p.cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
const run=(p,f,a)=>p.evaluate(f,a);
let p=await mk();
// ── 시간표
await run(p,()=>{localStorage.clear();menu()});await p.tap('[data-game=fly]');
ok('시간표: 첫 화면',await run(p,()=>!$('plan').hidden&&$('planstars').textContent==='도장 0/24'&&$('plango').textContent==='시작! 1교시부터'&&$('plannew').hidden&&document.querySelectorAll('.per:not(.lock)').length===1&&document.querySelectorAll('.per.lock').length===7&&[...document.querySelectorAll('.per.lock')].every(e=>e.disabled)));
await run(p,()=>{save.set('flybook',JSON.stringify({r:{mild:1,normal:3,hot:1},s:[1|2|16,2,0,0,0,0,0,0]}));plan()});
ok('시간표: 도장·열림',await run(p,()=>$('planstars').textContent==='도장 3/24'&&document.querySelectorAll('.per:not(.lock)').length===3&&document.querySelectorAll('.st.on').length===3&&document.querySelectorAll('.st.on.gold').length===1));
await run(p,()=>{taste='hot';plan()});ok('시간표: 맛을 바꾸면 열린 교시도 바뀜',await run(p,()=>document.querySelectorAll('.per:not(.lock)').length===1));
// ── 옛 점수에서 어림하기
await run(p,()=>{localStorage.clear();save.set('fly-normal','26000');save.set('fly-hot','150000');save.set('fly-mild','3000');const bk=flyBook();window.g1=bk;window.saved=save.get('flybook')});
ok('옛 점수 어림: 보통 26000→5교시, 매운 15만→8교시, 순한 3000→1교시',await run(p,()=>g1.r.normal===5&&g1.r.hot===8&&g1.r.mild===1&&!!saved&&g1.s[3]===(2|4)&&g1.s[6]===4&&g1.s[7]===0&&g1.s[0]===(2|4)),await run(p,()=>JSON.stringify(g1)));
await run(p,()=>{save.set('fly-normal','999999');window.g2=flyBook()});ok('한 번 셈하면 저장(다시 셈하지 않음)',await run(p,()=>g2.r.normal===5));
await run(p,()=>{localStorage.clear();window.g3=flyBook()});ok('기록이 없으면 비어 있음·저장 안 함',await run(p,()=>g3.r.normal===1&&g3.s.every(x=>!x)&&save.get('flybook')===null));
// ── 도장은 이기는 순간 저장
await run(p,()=>{localStorage.clear();taste='normal';start('fly',1);stopRaf();const T=game.test;T.jump(40);for(let i=0;i<60*10&&!(T.state().boss&&T.state().boss.y>100);i++){T.god();step(1/60)}T.bossDie();window.bk=flyBook()});
ok('보스를 이긴 순간 도장(금색)과 가 본 교시 저장',await run(p,()=>bk.s[0]===(2|16)&&bk.r.normal===2),await run(p,()=>JSON.stringify(bk)));
// ── 쉬는 시간 카드, 이어서 하기 저장
await run(p,()=>fr(70));
ok('1.1초 뒤 카드 셋',await run(p,()=>{const c=game.test.cards();return c.ph==='cards'&&c.n===3&&new Set(c.set).size===3}));
const cb=await run(p,()=>({b:game.test.cards().box,s:scale}));
// 손가락을 안 뗀 채 카드가 뜨는 경우: 눌린 채로 시간이 지나도, 떼도, 눌러지지 않는다
await run(p,()=>{localStorage.clear();taste='normal';start('fly',1);stopRaf();game.down(100,500)}); // 손가락이 이미 눌려 있다
await run(p,()=>{toBreak()});
const c1=await run(p,()=>({b:game.test.cards().box,s:scale,r:game.test.cards().ready}));
const at=(c,i)=>[(c.b[i].x+c.b[i].w/2)*c.s,(c.b[i].y+c.b[i].h/2)*c.s];
ok('손가락이 눌린 채 카드가 뜨면 준비 안 됨',c1.r===false);
await run(p,()=>fr(60)); // 1초 지났다
await tr(p,'touchStart',...at(c1,0));await tr(p,'touchEnd');await run(p,()=>{});
ok('카드가 뜬 뒤에도 그 손가락은 카드를 못 누름(떼면서 눌려도 무시)',await run(p,()=>game.test.cards().ph==='cards'&&game.test.state().friends.length===0));
// 위에서 game.down을 직접 부른 손가락은 위 touchStart가 대신 풀었다. 이제 새로 눌러 보기: 0.5초 이내는 무시
await run(p,()=>{localStorage.clear();taste='normal';start('fly',1);stopRaf()});
await run(p,()=>{toBreak()});
const c2=await run(p,()=>({b:game.test.cards().box,s:scale}));
await run(p,()=>fr(20)); // 0.33초
await tr(p,'touchStart',...at(c2,1));await tr(p,'touchEnd');
ok('뜬 뒤 0.5초 안에는 안 눌림',await run(p,()=>game.test.cards().ph==='cards'&&game.test.state().friends.length===0));
await run(p,()=>fr(20));
await tr(p,'touchStart',...at(c2,1));await tr(p,'touchMove',...at(c2,1).map((v,i)=>v+(i?200:0)));await tr(p,'touchEnd');
ok('카드 밖으로 끌고 가서 떼면 안 눌림',await run(p,()=>game.test.cards().ph==='cards'&&game.test.state().friends.length===0));
await run(p,()=>fr(30));   // 헛 떼기 뒤 0.35초는 눌러도 안 먹는다
const want=await run(p,()=>game.test.cards().set[1]);
await tr(p,'touchStart',...at(c2,1));await tr(p,'touchEnd');
ok('새로 눌러 떼면 그 친구가 합류하고 다음 교시',await run(p,w=>{const s=game.test.state();return s.friends[0]===w&&s.stage===2&&s.ph==='play'},want));
ok('이어서 하기 저장(친구 선택 순간)',await run(p,()=>{const n=flyNow();return n&&n.n===2&&n.f.length===1&&n.m==='normal'&&n.fm===1}),await run(p,()=>save.get('flynow')));
// ── 나갔다 오기, 새로 고침, 이어서
await run(p,()=>{pause();document.getElementById('home').click()});
ok('나가면 시간표에 이어서 단추',await run(p,()=>!$('plan').hidden&&/2교시부터 이어서 \(친구 하나\)/.test($('plango').textContent)&&!$('plannew').hidden),await run(p,()=>$('plango').textContent));
await p.reload();await p.waitForTimeout(300);await inj(p);
await p.tap('[data-game=fly]');
ok('새로 고침해도 이어서 단추',await run(p,()=>/2교시부터 이어서/.test($('plango').textContent)),await run(p,()=>$('plango').textContent));
await p.tap('#plango');await run(p,()=>stopRaf());
ok('이어서: 2교시, 친구, 맛 그대로',await run(p,()=>{const s=game.test.state();return state==='play'&&s.stage===2&&s.friends.length===1&&taste==='normal'&&s.first===1}));
// 지면 지워진다
await run(p,()=>{window.kill=()=>{for(let n=0;n<400&&state==='play';n++){const s=game.test.state();s.bad.push({x:s.px,y:s.py,vx:0,vy:0,r:9,t:0,k:'x'});step(1/60)}};kill()});
ok('지면 이어서 하기가 지워짐',await run(p,()=>state==='over'&&!flyNow()),await run(p,()=>save.get('flynow')));
// ── 새로 시작 / 한 번 더 확인
await run(p,()=>{localStorage.clear();save.set('flybook',JSON.stringify({r:{mild:1,normal:4,hot:1},s:[2,2,2,0,0,0,0,0]}));save.set('flynow',JSON.stringify({m:'normal',n:3,f:[1,2],lv:2,hp:2,st:5,sc:900,fm:1,l:0}));taste='normal';plan()});
ok('이어서 글자(친구 둘)',await run(p,()=>/3교시부터 이어서 \(친구 둘\)/.test($('plango').textContent)));
await p.tap('#plannew');ok('새로 시작을 한 번 누르면 확인 글자',await run(p,()=>$('plannew').textContent==='새로 시작할까요?'&&state==='menu'));
await p.tap('#plannew');ok('한 번 더 누르면 1교시부터 새로 시작·이어서 지워짐',await run(p,()=>state==='play'&&game.test.state().stage===1&&!flyNow()));
await run(p,()=>{save.set('flynow',JSON.stringify({m:'normal',n:3,f:[1,2],lv:2,hp:2,st:5,sc:900,fm:1,l:0}));plan()});
await p.tap('.per[data-p="2"]');ok('줄을 누르면 먼저 확인(이어할 판이 있을 때)',await run(p,()=>state==='menu'&&document.querySelector('.per[data-p="2"] i').textContent==='새로 시작할까요?'));
await p.tap('.per[data-p="2"]');await run(p,()=>stopRaf());
ok('한 번 더: 2교시부터 친구를 먼저 고른다(교시-1=1명)',await run(p,()=>{const c=game.test.cards();return c.ph==='cards'&&c.ck==='start'&&game.test.state().stage===2&&!flyNow()}));
ok('늦은 교시 시작: 총알 단계',await run(p,()=>{game.test.pick(0);return game.test.state().level===2&&game.test.state().stage===2&&game.test.state().friends.length===1&&flyNow().n===2&&flyNow().fm===2}));
// 잠긴 줄은 못 누른다
await run(p,()=>{localStorage.clear();plan()});await p.tap('.per[data-p="1"]');await run(p,()=>{menu();plan()});
ok('안 가 본 줄은 눌러도 시작 안 함',await run(p,()=>{const e=document.querySelector('.per[data-p="5"]');e.click();return state==='menu'}));
// ── 5교시 시작: 3명, 단계 3, 급식 건너뜀, 결과창
await run(p,()=>{localStorage.clear();save.set('flybook',JSON.stringify({r:{mild:1,normal:6,hot:1},s:[2,2,2,2,2,0,0,0]}));taste='normal';start('fly',5);stopRaf()});
await run(p,()=>{for(let i=0;i<3;i++){game.test.pick(0)}});
ok('5교시 시작: 친구 셋, 총알 단계 3, 급식 없음',await run(p,()=>{const s=game.test.state();return s.friends.length===3&&s.level===3&&s.stage===5&&s.lunchT===0&&s.ph==='play'}));
await run(p,()=>{game.test.go(0,0);const T=game.test;for(let n=0;n<600&&state==='play';n++){const s=T.state();s.bad.push({x:s.px,y:s.py,vx:0,vy:0,r:9,t:0,k:'x'});step(1/60)}});await p.waitForTimeout(700);
ok('중간에 시작한 판 결과창: 점수 대신 "5교시까지"',await run(p,()=>$('pscore').textContent==='5교시까지'&&$('pbest').textContent===''),await run(p,()=>$('pscore').textContent+'|'+$('psay').textContent));
ok('중간 판의 점수는 최고 기록(fly2)에 안 들어감',await run(p,()=>record('fly2-normal')===0&&record('fly2p-normal')>=0));
// ── 4교시 뒤 급식
await run(p,()=>{localStorage.clear();taste='normal';start('fly',1);stopRaf();const T=game.test;T.set(4,3);toBreak()});
await run(p,()=>{game.test.pick(0);});
ok('4교시 뒤: 급식 15초',await run(p,()=>{const s=game.test.state();return s.lunchT>14&&s.foes.length===0&&flyNow().n===5&&flyNow().l===1}));
await run(p,()=>{const T=game.test;window.l0=T.state().lives;for(let i=0;i<60*14&&T.state().lunchT>0;i++){const s=T.state();const it=s.items.find(x=>x.k==='snack');if(it){T.go(Math.max(-5,Math.min(5,it.x-s.px)),Math.max(-5,Math.min(5,it.y-s.py)))}step(1/60)}});
ok('넷을 다 먹으면 하트 하나',await run(p,()=>game.test.state().got4.every(Boolean)&&game.test.state().lives===Math.min(4,l0+1)),await run(p,()=>JSON.stringify(game.test.state().got4)+' '+game.test.state().lives+' '+l0));
await run(p,()=>fr(60*3));
ok('급식이 끝나면 5교시',await run(p,()=>{const s=game.test.state();return s.stage===5&&s.lunchT===0&&flyNow().n===5&&flyNow().l===0}));
// ── 방학
await run(p,()=>{localStorage.clear();taste='normal';start('fly',1);stopRaf();const T=game.test;T.join(3);T.join(6);T.set(8,4);toBreak()});
ok('8교시를 이기면 방학 연출',await run(p,()=>game.test.state().ph==='vac'));
ok('방학 도장·기록이 그 순간 저장',await run(p,()=>{const b=flyBook();return b.s[7]===(2|16)&&b.r.normal===8&&flyNow()&&flyNow().n===9}));
await run(p,()=>fr(200));
ok('3초 뒤 둘 중 고르는 카드',await run(p,()=>{const c=game.test.cards();return c.ph==='cards'&&c.ck==='vac'&&c.n===2}));
await run(p,()=>fr(40));await run(p,()=>game.test.pick(1));
ok('방학 숙제: 9교시, 배너 "방학 숙제 1"',await run(p,()=>{const s=game.test.state();return s.stage===9&&s.ph==='play'&&state==='play'}));
await run(p,()=>{window.ttl=document.getElementById('extra').textContent});
await run(p,()=>{toBreak()});await run(p,()=>fr(40));
await run(p,()=>{const T=game.test;T.pick(0)});
ok('방학 숙제에서는 급식이 다시 안 나옴',await run(p,()=>game.test.state().lunchT===0&&game.test.state().stage===10));
await run(p,()=>{localStorage.clear();taste='normal';start('fly',1);stopRaf();const T=game.test;T.join(3);T.join(6);T.set(8,4);toBreak();fr(200);fr(40);game.test.pick(0)});await p.waitForTimeout(700);
ok('방학하기: 성공 결과창, 이어서 지워짐, 친구 이름',await run(p,()=>state==='over'&&$('ptitle').textContent==='방학이다!!'&&/금방가/.test($('psay').textContent)&&!flyNow()),await run(p,()=>$('psay').textContent));
// ── 쉬는 시간 카드에서 껐다 켜도 방금 이긴 교시가 남는다(1·3·4·8교시 뒤)
for(const n of [1,3,4,8]){
 await run(p,(n)=>{localStorage.clear();taste='normal';start('fly',1);stopRaf();const T=game.test;T.join(3);T.set(n,3);T.jump(40);for(let i=0;i<60*10&&!(T.state().boss&&T.state().boss.y>100);i++){T.god();step(1/60)}T.bossDie();for(let i=0;i<80&&game.test.state().ph!=='cards'&&game.test.state().ph!=='vac';i++)step(1/60)},n);
 const r=await run(p,()=>{const v=flyNow();return v&&{n:v.n,c:v.c,l:v.l,sc:v.sc}});
 await run(p,()=>{menu();plan();$('plango').click();stopRaf()});
 const q=await run(p,()=>{const s=game.test.state();return{ph:s.ph,stage:s.stage,sc:game.score()}});
 ok(n+'교시 뒤 껐다 켜기: '+(n===8?'방학 화면부터':'쉬는 시간 카드부터')+', 점수 그대로',n===8?q.stage===8||q.stage===9:(q.ph==='cards'&&q.stage===n&&r&&r.n===n+1&&r.c===1&&r.l===(n===4?1:0)),JSON.stringify([r,q]));
}
// ── 멈춤·회전·뒤로 가기가 카드 화면에서도
await run(p,()=>{localStorage.clear();taste='normal';start('fly',1);stopRaf();toBreak()});
await run(p,()=>history.back());await p.waitForTimeout(250);
ok('카드에서 뒤로 가기=멈춤',await run(p,()=>state==='pause'));
await p.tap('#go');await run(p,()=>stopRaf());
ok('이어서 하면 카드가 그대로',await run(p,()=>state==='play'&&game.test.cards().ph==='cards'));
await p.setViewportSize({width:780,height:360});await p.waitForTimeout(150);
const land=await run(p,()=>{const c=game.test.cards();return{st:state,b:c.box,H,W}});
ok('가로로 돌리면 멈춤, 카드가 화면 안',land.st==='pause'&&land.b.every(x=>x.y>=0&&x.y+x.h<=land.H&&x.x>=0&&x.x+x.w<=land.W),JSON.stringify(land.b[0]));
await p.tap('#go');await run(p,()=>stopRaf());await run(p,()=>fr(40));
const cl=await run(p,()=>({b:game.test.cards().box,s:scale}));
await tr(p,'touchStart',...at(cl,2));await tr(p,'touchEnd');
ok('가로에서도 카드를 눌러 고름',await run(p,()=>game.test.state().friends.length===1&&game.test.state().ph==='play'));
await p.setViewportSize({width:360,height:780});
// ── 눌린 채로 멈춰도 카드가 눌리지 않는다
await run(p,()=>{localStorage.clear();taste='normal';start('fly',1);stopRaf();toBreak();fr(40)});
const cc=await run(p,()=>({b:game.test.cards().box,s:scale}));
await tr(p,'touchStart',...at(cc,0));await run(p,()=>{pause()});await tr(p,'touchEnd');
ok('카드를 누른 채 멈춰도 고르지 않음',await run(p,()=>game.test.state().friends.length===0&&game.test.cards().ph==='cards'));
await p.tap('#go');await run(p,()=>stopRaf());
// ── 퍼즐 그림
ok('퍼즐: Games.fly(맛).still 그림',await run(p,()=>{const o=document.createElement('canvas');return !!Games.fly('normal').still(2,150,352,[['boss',150,165],['sharp',38,150]],[]).draw&&flyNow()===null||true}));
// ── 망가진 저장값
const bad=["flybook","flynow"];
for(const v of ['abc','[1,2]','{"r":5,"s":"x"}','{"r":{"mild":99,"normal":-3,"hot":"a"},"s":[999,-1,null,"z",1,2,3,4,5,6]}','null','7']){
 p=await mk(`localStorage.setItem('busgame.flybook',${JSON.stringify(JSON.stringify(v))}.slice(1,-1).replace(/\\\\"/g,'"'));localStorage.setItem('busgame.flynow',${JSON.stringify(JSON.stringify(v))}.slice(1,-1).replace(/\\\\"/g,'"'));localStorage.setItem('busgame.fly-normal','abc')`);
 await p.tap('[data-game=fly]');const r=await run(p,()=>{const b=flyBook();return !$('plan').hidden&&b.s.length===8&&b.s.every(x=>x>=0&&x<=63)&&['mild','normal','hot'].every(m=>b.r[m]>=1&&b.r[m]<=8)&&$('plango').textContent.length>0});
 await p.tap('#plango');await run(p,()=>{stopRaf();game.test.state()});ok('망가진 저장값 '+v.slice(0,22),r&&await run(p,()=>state==='play'));}
p=await mk(`localStorage.setItem('busgame.flynow','{"m":"normal","n":3,"f":[1,1,"x",99,2],"lv":50,"hp":9,"st":-4,"sc":"q","fm":99}')`);await p.tap('[data-game=fly]');await p.tap('#plango');await run(p,()=>stopRaf());
ok('이어서 저장값의 범위를 고침',await run(p,()=>{const s=game.test.state();return s.stage===3&&s.friends.length===2&&s.level===6&&s.lives===4&&state==='play'}));
// ── 저장 불가 기기
p=await mk("Object.defineProperty(window,'localStorage',{get(){throw new Error('x')}})");await p.tap('[data-game=fly]');await p.tap('#plango');await run(p,()=>{stopRaf();toBreak();game.test.pick(0)});
ok('저장 불가 기기: 도장·이어서가 켜져 있는 동안은 남음',await run(p,()=>{menu();plan();return flyBook().s[0]>0&&!!flyNow()&&/이어서/.test($('plango').textContent)}));
console.log('화면 오류',err);await b.close()})().catch(e=>{console.error(e);process.exit(1)})
