export const CONTRACTS = [
  { name:'The long way over', tag:'01 / SKYFREIGHT', text:'Deliver the golden cargo across the ravine.', hint:'A working rover is ready. Run it, then improve it.', goal:{x:1060,y:490,w:150,h:100}, mode:'cross' },
  { name:'Lighter than air', tag:'02 / HIGH ALTITUDE', text:'Lift the golden cargo into the upper dock.', hint:'Lift cells pull upward. Balance them with ropes.', goal:{x:1030,y:310,w:160,h:110}, mode:'lift' },
  { name:'Built to take it', tag:'03 / STRESS TEST', text:'Keep the cargo above the ravine for 12 seconds.', hint:'The test weight drops after launch. Brace your bridge.', goal:{x:640,y:490,w:170,h:90}, mode:'stress' },
  { name:'Your sky, your rules', tag:'∞ / FREE YARD', text:'Build something wonderfully unreasonable.', hint:'No deadlines. No limits to the idea. 180 parts max.', goal:null, mode:'free' }
];
export function buildScene(sim, index = 0) {
  sim.clear(); sim.ground(150,604,430,92); sim.ground(1120,604,430,92);
  sim.ground(-25,320,40,650); sim.ground(1305,320,40,650);
  const left = index !== 1 ? sim.add('anchor',345,400) : null;
  const right = index !== 1 ? sim.add('anchor',935,400) : null;
  if(index === 1) {
    sim.ground(1050,390,230,30);
    makeAirship(sim,280,445);
  } else {
    makeBridge(sim,left,right,index === 2);
    if(index === 2) {
      const cargo=sim.add('crate',640,510,0,{cargo:true});
      // Secure the payload to the deck so the falling load tests the bridge,
      // rather than knocking a loose box off an otherwise intact structure.
      sim.weld(sim.parts.find(b=>b.plugin.type==='beam' && b.position.x===590),cargo);
      sim.add('ball',640,180);
    } else makeRover(sim,220,508);
  }
  return CONTRACTS[index];
}
export function makeBridge(sim,left,right,reinforced=false) {
  const beams=[];
  for(let i=0;i<6;i++) {
    const x=390+i*100;
    const b=sim.add('beam',x,548); beams.push(b);
    if(i) sim.attach(beams[i-1],b,{x:x-50,y:548},{x:x-50,y:548},'hinge');
    const apex={x:640,y:335};
    sim.attach(i<3?left:right,b,(i<3?left:right).position,{x,y:548},'rope');
    if(reinforced) {
      const brace=sim.add('steel',x,580,0);
      sim.weld(b,brace);
      sim.attach(i<3?left:right,brace,(i<3?left:right).position,brace.position,'rope');
    }
  }
  sim.attach(left,beams[0],{x:345,y:400},{x:340,y:548},'rope');
  sim.attach(right,beams[5],{x:935,y:400},{x:940,y:548},'rope');
}
export function makeRover(sim,x,y) {
  const group=-Math.floor(Math.random()*100000)-1;
  const deck=sim.add('steel',x,y-25,0,{group});
  const a=sim.add('wheel',x-34,y+2,0,{group}), b=sim.add('wheel',x+34,y+2,0,{group});
  sim.attach(deck,a,a.position,a.position,'hinge'); sim.attach(deck,b,b.position,b.position,'hinge');
  const cargo=sim.add('crate',x,y-55,0,{cargo:true,group}); sim.weld(deck,cargo);
  return deck;
}
export function makeAirship(sim,x,y) {
  const group=-Math.floor(Math.random()*100000)-1;
  const deck=sim.add('steel',x,y,0,{group});
  const cargo=sim.add('crate',x,y-27,0,{cargo:true,group}); sim.weld(deck,cargo);
  for(const dx of [-60,60]) {
    const cell=sim.add('balloon',x+dx,y-135,0,{group});
    // Two suspension lines per cell keep the gondola level without scripted motion.
    for(const offset of [-18,18]) sim.attach(cell,deck,
      {x:x+dx+offset,y:y-115},{x:x+dx+offset,y},'rope');
  }
  const jet=sim.add('thruster',x-60,y-25,0,{group}); sim.weld(deck,jet);
  return deck;
}
export function evaluateContract(sim, contract, state, dt) {
  if(!sim.running || state.won || contract.mode==='free') return;
  const cargo=sim.parts.filter(b=>b.plugin.cargo);
  if(contract.mode==='stress') {
    state.hold = cargo.some(b=>b.position.y<570 && b.position.x>400 && b.position.x<890) ? state.hold+dt : 0;
    if(state.hold>=12) state.won=true;
  } else {
    const g=contract.goal;
    state.hold=cargo.some(b=>Math.abs(b.position.x-g.x)<g.w/2 && Math.abs(b.position.y-g.y)<g.h/2) ? state.hold+dt : 0;
    if(state.hold>(contract.mode==='lift'?.25:.65)) state.won=true;
  }
  if(cargo.length===0 || cargo.every(b=>b.position.y>850)) state.lost=true;
}
