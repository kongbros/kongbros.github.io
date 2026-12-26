// 실제 손가락 속도로 긁었을 때 점프 없이(y0) 미끄러지는지 본다. 터치 응답을 기다리면 손가락보다 느려지므로 기다리지 않고 보낸다.
const {chromium,devices,PAGE}=require('./lib.cjs');
(async()=>{const b=await chromium.launch({channel:'chrome'});const c=await b.newContext({...devices['Galaxy S9+'],viewport:{width:360,height:780}});const p=await c.newPage();
await p.goto(PAGE);const cd=await c.newCDPSession(p);
await p.evaluate(()=>{window.L=[];const t0=performance.now();for(const n of ['pointerdown','pointermove','pointerup','touchmove'])cv.addEventListener(n,e=>L.push(n+' '+Math.round(e.timeStamp-t0)+'/'+Math.round(performance.now()-t0)+' y'+Math.round(e.clientY||0)),true);start('run');game.test.solo(0,270);const u=game.update;game.update=d=>{u(d);const s=game.test.st();if(s.y>0||s.slide)L.push('  y'+Math.round(s.y)+(s.slide?' 슬':''))}});
await p.waitForTimeout(300);
const T=(type,y)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:180,y}]});
// 응답을 기다리지 않고 실제 손가락 간격(8ms)으로 보낸다
const ps=[T('touchStart',600)];for(let i=1;i<=8;i++){await new Promise(r=>setTimeout(r,28));ps.push(T('touchMove',600+i*7))}ps.push(T('touchEnd'));await Promise.all(ps);await p.waitForTimeout(500);
console.log((await p.evaluate(()=>L)).slice(0,40).join('\n'));await b.close()})()
