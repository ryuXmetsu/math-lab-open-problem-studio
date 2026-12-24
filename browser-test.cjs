'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {pathToFileURL} = require('node:url');
const chrome = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium', '/usr/bin/google-chrome'
].find(p => fs.existsSync(p));
if (!chrome) throw Error('Set CHROME_PATH to a Chromium browser executable.');
const profile = fs.mkdtempSync(path.join(os.tmpdir(),'mathlab-browser-'));
const proc = spawn(chrome, ['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'], {stdio:'ignore'});
const delay = ms => new Promise(r=>setTimeout(r,ms));
let ws;
(async()=>{
  const portFile=path.join(profile,'DevToolsActivePort');
  for(let i=0;i<100&&!fs.existsSync(portFile);i++) await delay(100);
  if(!fs.existsSync(portFile)) throw Error('Browser failed to start.');
  const port=fs.readFileSync(portFile,'utf8').split('\n')[0];
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
  let seq=0;const pending=new Map(),errors=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}
    else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);};
  const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
  const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  await send('Runtime.enable');await send('Page.enable');
  await send('Page.navigate',{url:pathToFileURL(path.join(__dirname,'dist','index.html')).href});
  for(let i=0;i<100;i++){if(await evaluate("document.readyState==='complete' && !!document.querySelector('nav button.active')"))break;await delay(100);}
  const click=sel=>evaluate("document.querySelector("+JSON.stringify(sel)+").click()");
  const go=id=>click('nav button[data-id="'+id+'"]');
  const set=async(id,val)=>evaluate("document.getElementById("+JSON.stringify(id)+").value="+JSON.stringify(String(val)));
  const text=id=>evaluate("document.getElementById("+JSON.stringify(id)+").textContent");
  await evaluate("window.exports=[]; URL.createObjectURL=b=>{window.lastBlob=b;return 'blob:test'}; URL.revokeObjectURL=()=>{}; HTMLAnchorElement.prototype.click=function(){window.exports.push(this.download)}");
  const exportData=async id=>{await click('#export');const data=await evaluate("window.lastBlob.text().then(JSON.parse)");assert.equal(data.experiment,id);return data;};
  assert.equal(await evaluate("document.querySelectorAll('nav button').length"),8);
  assert.equal((await exportData('collatz')).steps,111);
  await click('#rewind');assert.equal(await evaluate("document.querySelector('#position').value"),'0');
  await click('#forward');assert.equal(await evaluate("document.querySelector('#position').value"),'1');
  await click('#back');assert.equal(await evaluate("document.querySelector('#position').value"),'0');
  await click('#play');await delay(350);
  assert.ok(Number(await evaluate("document.querySelector('#position').value"))>0);
  await click('#play');const paused=await evaluate("document.querySelector('#position').value");
  await delay(200);assert.equal(await evaluate("document.querySelector('#position').value"),paused);
  await evaluate("document.querySelector('#position').value=50;document.querySelector('#position').dispatchEvent(new Event('input'))");
  assert.match(await text('current-value'),/Step 50 of 111/);
  await click('#play');
  await set('start',1);await click('#run');assert.equal((await exportData('collatz')).steps,0);
  await set('start',0);await click('#run');assert.match(await text('status'),/positive integer/);
  await go('goldbach');await click('#rewind');assert.match(await text('current-value'),/0 of /);await click('#forward');assert.match(await text('current-value'),/1 of /);await set('even',4);await click('#run');assert.deepEqual((await exportData('goldbach')).pairs,[[2,2]]);
  await set('even',9);await click('#run');assert.match(await text('status'),/even integer/);
  await set('even',1000000);await click('#run');assert.ok((await exportData('goldbach')).pairs.length>500);
  await go('twins');await click('#play');await delay(300);await click('#play');assert.ok(Number(await evaluate("document.querySelector('#position').value"))>0);await set('bound',20);await click('#run');assert.deepEqual((await exportData('twins')).pairs,[[3,5],[5,7],[11,13],[17,19]]);
  await set('bound',2);await click('#run');assert.equal((await exportData('twins')).pairs.length,0);
  await go('odd');await set('bound',1000);await click('#run');assert.equal((await exportData('odd')).checked,499);
  await go('straus');await set('bound',5000);await click('#run');assert.equal((await exportData('straus')).denominators.length,3);
  await set('bound',1);await click('#run');assert.match(await text('status'),/2 to 5000/);
  await go('cuboid');await set('bound',250);await click('#run');
  for(let i=0;i<200;i++){if((await text('status')).includes('Search complete'))break;await delay(50);}
  assert.match(await text('status'),/Search complete/);const box=await exportData('cuboid');assert.equal(box.complete,true);assert.ok(box.faceMatches>0);
  await set('bound',500);await click('#run');await click('#stop');assert.match(await text('status'),/stopped|No search is running/);
  for(const id of ['unit','distinct']){
    await go(id);const before=await exportData(id);
    await evaluate("(()=>{const c=document.querySelector('canvas'),r=c.getBoundingClientRect(),g=c.grid;c.dispatchEvent(new MouseEvent('click',{clientX:r.left+g.x0+g.step,clientY:r.top+g.y0+19*g.step,bubbles:true}));})()");
    assert.equal((await exportData(id)).points.length,before.points.length+1);
    await set('iterations',100);await set('seed',42);await click('#run');
    assert.equal((await exportData(id)).optimization.iterations,100);
    await click('#reset');assert.equal((await exportData(id)).points.length,16);
  }
  assert.deepEqual(errors,[]);
  console.log('Browser smoke tests passed for all eight explorers.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{
  if(ws)ws.close();proc.kill();await delay(500);
  try{fs.rmSync(profile,{recursive:true,force:true});}catch{}
});
