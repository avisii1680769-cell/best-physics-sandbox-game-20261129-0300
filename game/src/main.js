import { PhysicsWorkshop, PARTS, Body } from './physics.js';
import { CONTRACTS, buildScene, makeRover, makeAirship, evaluateContract } from './contracts.js';
import { WorkshopFeedback } from './feedback.js';
import { AtelierRenderer } from './render.js';
import { ContraptionEditor, TOOLS } from './editor.js';
const $=id=>document.getElementById(id);
const fx=new WorkshopFeedback();
const sim=new PhysicsWorkshop((p,s,k)=>fx.impact(p,s,k));
const renderer=new AtelierRenderer($('workshop'));
let contractIndex=0,contract,blueprint=null,noticeTimer;
const state={won:false,lost:false,hold:0,slow:false,stress:false};
let victoryShown=false;
function notify(text) {
  $('notice').textContent=text;$('notice').classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').classList.remove('show'),2600);
}
const editor=new ContraptionEditor($('workshop'),renderer,sim,refreshUI,notify);
for(const [tool,icon,name,key] of TOOLS) {
  const b=document.createElement('button');b.dataset.tool=tool;b.title=name+(key?` (${key})`:'');b.setAttribute('aria-label',name);
  b.innerHTML=`<span class="key">${key}</span><span class="icon">${icon}</span><span class="tool-label">${name}</span>`;
  b.addEventListener('click',()=>{editor.choose(tool);fx.tone(400,.035,.025);});$('tools').appendChild(b);
}
function refreshUI() {
  $('part-count').textContent=sim.parts.length;$('joint-count').textContent=sim.links.length;
  $('phase').textContent=sim.running?'SIMULATION LIVE':'BUILD MODE';
  $('run').innerHTML=sim.running?'Ⅱ Pause simulation <kbd>SPACE</kbd>':'▶ Run simulation <kbd>SPACE</kbd>';
  $('time').textContent=sim.time.toFixed(1)+'s';
  const b=editor.selected;$('inspector').hidden=!b;
  if(b) {
    $('selection-name').textContent=PARTS[b.plugin.type].name;
    $('selection-info').textContent=`${b.mass===Infinity?'PINNED':b.mass.toFixed(1)+' kg'} · ${Math.round(b.angle*180/Math.PI)}°`;
    $('power').hidden=!['wheel','balloon','thruster'].includes(b.plugin.type);
    $('power').textContent=b.plugin.power?'Power: ON':'Power: OFF';
  }
  let progress=0;
  if(contract?.goal) {
    if(contract.mode==='stress')progress=state.hold/12;
    else { const cargo=sim.parts.find(b=>b.plugin.cargo);progress=cargo?Math.max(0,Math.min(.95,(cargo.position.x-220)/(contract.goal.x-220))):0; }
  }
  if(state.won)progress=1;
  $('progress').style.width=(progress*100)+'%';
  $('status').textContent=state.won?'CONTRACT COMPLETE':state.lost?'CARGO LOST — R TO REBUILD':sim.running?(contract.mode==='stress'?`HOLD ${state.hold.toFixed(1)} / 12s`:'EXPERIMENT IN PROGRESS'):'READY TO EXPERIMENT';
}
function loadContract(index) {
  editor.resetSelection();editor.history=[];
  contractIndex=index;contract=buildScene(sim,index);sim.gravity=Number($('gravity').value);
  Object.assign(state,{won:false,lost:false,hold:0});victoryShown=false;$('result').hidden=true;
  blueprint=sim.snapshot();$('contract').value=String(index);$('contract-tag').textContent=contract.tag;$('objective').textContent=contract.text;
  editor.choose('select');refreshUI();
}
function toggleRun() {
  fx.unlock();editor.endDrag();
  if(!sim.running&&sim.time===0)blueprint=sim.snapshot();
  sim.running=!sim.running;refreshUI();
}
function rebuild() {
  editor.resetSelection();sim.running=false;
  if(blueprint)sim.restore(blueprint);
  Object.assign(state,{won:false,lost:false,hold:0});victoryShown=false;$('result').hidden=true;refreshUI();notify('Blueprint restored. A fresh experiment awaits.');
}
function editAction(action) {if(sim.running) return notify('Pause the simulation before editing.');editor.remember();action();refreshUI();}
$('run').onclick=toggleRun;$('retry').onclick=rebuild;$('next').onclick=()=>loadContract((contractIndex+1)%CONTRACTS.length);
$('contract').onchange=e=>loadContract(Number(e.target.value));
$('undo').onclick=()=>editor.undo();$('delete').onclick=()=>editor.deleteSelected();
$('power').onclick=()=>editAction(()=>{if(editor.selected)editor.selected.plugin.power=editor.selected.plugin.power?0:1;});
$('pin').onclick=()=>editAction(()=>{const b=editor.selected;if(b)Body.setStatic(b,!b.isStatic);});
$('clear').onclick=()=>editAction(()=>{editor.resetSelection();for(const b of [...sim.parts])sim.remove(b);notify('Empty airspace. Make it yours.');});
$('rover').onclick=()=>editAction(()=>{makeRover(sim,230,465);notify('Rover assembled. Every part is editable.');});
$('airship').onclick=()=>editAction(()=>{makeAirship(sim,480,450);notify('Airship assembled. Balance its lift and thrust.');});
$('snap').onchange=e=>editor.snap=e.target.checked;
$('slow').onclick=()=>{state.slow=!state.slow;$('slow').setAttribute('aria-pressed',String(state.slow));};
$('stress').onclick=()=>{state.stress=!state.stress;$('stress').setAttribute('aria-pressed',String(state.stress));};
$('gravity').onchange=e=>{sim.gravity=Number(e.target.value);notify('Gravity changed. Experiment freely.');};
$('sound').onclick=()=>{fx.unlock();fx.sound=!fx.sound;$('sound').textContent=fx.sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(fx.sound));fx.tone(320,.08);};
$('motion').onclick=()=>{fx.motion=!fx.motion;$('motion').textContent=fx.motion?'Motion on':'Motion off';};
function saveDesign() {
  try {localStorage.setItem('aeroworks-blueprint-v1',JSON.stringify({version:1,contractIndex,design:sim.running?blueprint:sim.snapshot()}));notify('Design saved on this browser.');}
  catch {notify('Storage unavailable. Your current design is still here.');}
}
function validateDesign(data) {
  if(data?.version!==1||!Number.isInteger(data.contractIndex)||data.contractIndex<0||data.contractIndex>3)throw Error('Invalid contract');
  const d=data.design;if(!Array.isArray(d?.parts)||d.parts.length>180||!Array.isArray(d?.links)||d.links.length>340)throw Error('Invalid size');
  const ids=new Set();
  for(const p of d.parts) {
    if(!PARTS[p.type]||![p.x,p.y,p.angle,p.uid,p.power].every(Number.isFinite)||Math.abs(p.x)>10000||Math.abs(p.y)>10000||Math.abs(p.angle)>10000||ids.has(p.uid))throw Error('Invalid part');
    if(p.w!==undefined&&(!Number.isFinite(p.w)||p.w<1||p.w>240))throw Error('Invalid width');
    if(p.h!==undefined&&(!Number.isFinite(p.h)||p.h<1||p.h>100))throw Error('Invalid height');
    ids.add(p.uid);
  }
  for(const l of d.links) {
    if(!['rope','weld','hinge'].includes(l.kind)||![l.pa?.x,l.pa?.y,l.pb?.x,l.pb?.y,l.length].every(Number.isFinite)||l.length<0||l.length>20000||(l.a!==null&&!ids.has(l.a))||(l.b!==null&&!ids.has(l.b)))throw Error('Invalid joint');
  }
  return data;
}
$('save').onclick=saveDesign;
$('load').onclick=()=>{
  try {const data=validateDesign(JSON.parse(localStorage.getItem('aeroworks-blueprint-v1')));loadContract(data.contractIndex);sim.restore(data.design);blueprint=sim.snapshot();refreshUI();notify('Saved design loaded.');}
  catch {notify('No valid saved design yet. Use Save first.');}
};
function openGuide(){$('guide').showModal();sim.running=false;refreshUI();}
$('help').onclick=openGuide;$('close-help').onclick=()=>$('guide').close();$('start').onclick=()=>{$('guide').close();fx.unlock();};
window.addEventListener('keydown',e=>{
  if(e.target.matches('select,input')||$('guide').open)return;
  const key=e.key.toLowerCase();
  if([' ','delete','backspace'].includes(key))e.preventDefault();
  if(key===' '&&!e.repeat)toggleRun();
  else if(key==='r')rebuild();
  else if(key==='q')editor.rotate(-Math.PI/12);
  else if(key==='e')editor.rotate(Math.PI/12);
  else if(key==='c')editor.clone();
  else if(key==='delete'||key==='backspace')editor.deleteSelected();
  else if(key==='escape')editor.cancel();
  else if(key==='z'&&(e.ctrlKey||e.metaKey)){e.preventDefault();editor.undo();}
  else if(key==='f'){if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{});}
  else {const t=TOOLS.find(t=>t[3]===key);if(t)editor.choose(t[0]);}
});
let accumulator=0,last=performance.now(),manualUntil=0;
function tick(dt) {
  const wasWon=state.won;
  sim.step(dt);evaluateContract(sim,contract,state,dt);
  if(state.won&&!wasWon) {
    fx.impact(contract.goal||{x:640,y:400},15,'snap');fx.tone(660,.25,.04);
    try {localStorage.setItem('aeroworks-contract-'+contractIndex,'complete');}catch{}
  }
  if(state.won&&!victoryShown) {
    victoryShown=true;$('result').hidden=false;$('result-title').textContent=contract.mode==='stress'?'Structurally splendid.':'Special delivery.';
    $('result-text').textContent=`Contract complete in ${sim.time.toFixed(1)} seconds. ${sim.parts.length} parts, ${sim.broken} broken joints. Keep experimenting or take the next job.`;
  }
}
function frame(now) {
  const real=Math.min(.05,(now-last)/1000);last=now;
  if(now>manualUntil){accumulator+=real*(state.slow?.25:1);let steps=0;while(accumulator>=1/120&&steps++<8){tick(1/120);accumulator-=1/120;}}
  fx.update(real);renderer.render(sim,editor,contract,state,fx,real);refreshUI();requestAnimationFrame(frame);
}
window.advanceTime=ms=>{
  manualUntil=performance.now()+100;
  const steps=Math.max(1,Math.round(ms/(1000/120)));for(let i=0;i<steps;i++){tick(1/120);fx.update(1/120);}
  renderer.render(sim,editor,contract,state,fx,ms/1000);refreshUI();
};
window.render_game_to_text=()=>JSON.stringify({title:'Aeroworks',coordinates:'1280x800; origin top-left; x right; y down',
  contract:contractIndex,mode:sim.running?'running':'build',time:+sim.time.toFixed(2),tool:editor.tool,selected:editor.selected?.plugin.uid||null,
  goal:contract.goal,won:state.won,lost:state.lost,hold:+state.hold.toFixed(2),parts:sim.parts.map(b=>({id:b.plugin.uid,type:b.plugin.type,x:+b.position.x.toFixed(1),y:+b.position.y.toFixed(1),angle:+b.angle.toFixed(2),cargo:b.plugin.cargo,power:b.plugin.power,pinned:b.isStatic})),joints:sim.links.length,broken:sim.broken,slow:state.slow,gravity:sim.gravity});
loadContract(0);requestAnimationFrame(frame);
