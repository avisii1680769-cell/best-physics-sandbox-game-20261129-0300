import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
let chromium;try{({chromium}=require('playwright'));}catch{({chromium}=require(process.env.PLAYWRIGHT_MODULE||'/tmp/physics-tools/node_modules/playwright'));}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/home/hatch/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
const errors=[],external=[];let passed=0;
page.on('pageerror',e=>errors.push(e.message));
page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:8080')&&!r.url().startsWith('data:'))external.push(r.url());});
const state=()=>page.evaluate(()=>JSON.parse(render_game_to_text()));
const step=ms=>page.evaluate(ms=>advanceTime(ms),ms);
const tool=async name=>page.click(`[data-tool="${name}"]`);
const click=async(x,y)=>page.mouse.click(x,y);
async function test(name,fn){await fn();passed++;console.log('PASS',name);}
try {
 await page.goto('http://127.0.0.1:8080');
 await test('Fresh editable scene and offline runtime',async()=>{const s=await state();assert.equal(s.mode,'build');assert.equal(s.parts.length,12);assert.equal(s.joints,17);assert.equal(external.length,0);});
 await page.selectOption('#contract','3');await page.click('#clear');
 await tool('beam');await page.mouse.move(480,400);await page.mouse.down();await page.mouse.move(680,400);await page.mouse.up();
 await tool('select');await click(580,400);
 await test('Clone creates an independently saveable identity',async()=>{
  await page.keyboard.press('c');const s=await state();assert.equal(s.parts.length,2);assert.equal(new Set(s.parts.map(p=>p.id)).size,2,'clones need distinct identities');
  await page.click('#save');await page.click('#clear');await page.click('#load');assert.equal((await state()).parts.length,2);
 });
 await test('Undo restores construction and deletion',async()=>{
  await page.keyboard.press('Control+z');assert.equal((await state()).parts.length,2); // Load starts a new history; no stale scene may return.
  await tool('crate');await click(760,400);assert.equal((await state()).parts.length,3);
  await page.keyboard.press('Control+z');assert.equal((await state()).parts.length,2);
  await tool('select');await click(580,400);await page.keyboard.press('Delete');assert.equal((await state()).parts.length,1);
 });
 await page.click('#clear');await tool('steel');await click(600,420);
 await test('Motor auto-connects, power toggles, pin survives save',async()=>{
  await tool('wheel');await click(620,450);let s=await state();assert.equal(s.parts.length,2);assert.equal(s.joints,1);
  await page.click('#power');s=await state();assert.equal(s.parts.find(p=>p.type==='wheel').power,0);
  await page.click('#pin');await page.click('#save');await page.click('#clear');await page.click('#load');s=await state();assert.equal(s.parts.find(p=>p.type==='wheel').pinned,true);
 });
 await test('Cable and weld tools join actual bodies',async()=>{
  await tool('crate');await click(750,420);
  await tool('rope');await click(750,320);await click(750,420);assert.equal((await state()).joints,2);
  await tool('weld');await click(600,420);await click(750,420);assert.equal((await state()).joints,4);
  await tool('select');await click(750,420);await page.keyboard.press('Delete');assert.equal((await state()).joints,1);
 });
 await test('Move, rotate, snap and rescale pointer mapping',async()=>{
  await page.click('#clear');await tool('beam');await click(600,400);await tool('select');
  await page.mouse.move(600,400);await page.mouse.down();await page.mouse.move(650,430);await page.mouse.up();await page.keyboard.press('q');
  let s=await state();assert.ok(Math.abs(s.parts[0].x-650)<1);assert.ok(Math.abs(s.parts[0].angle+Math.PI/12)<.02);
  await page.setViewportSize({width:1000,height:700});await tool('crate');
  // The canvas preserves a uniform 1280x800 world, centred in the viewport.
  await click(700*1000/1280,37.5+390*1000/1280);s=await state();assert.equal(s.parts.at(-1).x,700);assert.equal(s.parts.at(-1).y,390);
  await page.setViewportSize({width:1280,height:800});
 });
 await test('Rover crosses bridge and reaches real contract success',async()=>{
  await page.selectOption('#contract','0');await page.click('#run');await step(10000);const s=await state();assert.equal(s.won,true);assert.equal(s.lost,false);assert.ok(s.parts.find(p=>p.cargo).x>985);
  await page.keyboard.press('r');const r=await state();assert.equal(r.mode,'build');assert.equal(r.time,0);assert.equal(r.parts.find(p=>p.cargo).x,220);assert.equal(r.won,false);
 });
 await test('Lift cells deliver a suspended cargo to upper dock',async()=>{
  await page.selectOption('#contract','1');await page.click('#run');await step(6000);const s=await state();assert.equal(s.won,true);assert.equal(s.lost,false);assert.ok(s.parts.find(p=>p.cargo).y<375);assert.equal(s.broken,0);
 });
 await test('Stress test survives falling weight and completes',async()=>{
  await page.selectOption('#contract','2');await page.click('#run');await step(13000);const s=await state();assert.equal(s.won,true);assert.equal(s.lost,false);
 });
 await test('Blast breaks construction, rebuild restores original joints',async()=>{
  await page.selectOption('#contract','0');await page.click('#run');await step(2500);await tool('blast');await click(640,540);assert.ok((await state()).broken>0);
  await page.keyboard.press('r');const s=await state();assert.equal(s.broken,0);assert.equal(s.joints,17);
 });
 await test('Slow motion, gravity, help and malformed storage',async()=>{
  await page.click('#slow');assert.equal((await state()).slow,true);await page.selectOption('#gravity','0');assert.equal((await state()).gravity,0);
  await page.click('#help');assert.equal(await page.locator('#guide').evaluate(e=>e.open),true);await page.click('#start');
  await page.evaluate(()=>localStorage.setItem('aeroworks-blueprint-v1','{"version":1,"contractIndex":99}'));await page.click('#load');assert.match(await page.locator('#notice').innerText(),/No valid saved design/);
 });
 await test('No browser errors or external network requests',async()=>{assert.deepEqual(errors,[]);assert.deepEqual(external,[]);});
 await page.screenshot({path:'/tmp/aeroworks-verified.png'});
 console.log(`VERIFIED ${passed} browser scenarios`);
}finally{await browser.close();}
