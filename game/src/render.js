import { PARTS } from './physics.js';
const TAU=Math.PI*2;
function line(c,x,y,a,b,color,width=1) { c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke(); }
function circle(c,x,y,r,color,stroke=null) { c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();} }
function label(c,text,x,y,color='#9bb6a7',size=10,align='left') { c.fillStyle=color;c.font=`${size}px monospace`;c.textAlign=align;c.fillText(text,x,y);c.textAlign='left'; }
export class AtelierRenderer {
  constructor(canvas) {
    this.canvas=canvas;this.c=canvas.getContext('2d');this.scale=1;this.ox=0;this.oy=0;this.clock=0;
    this.resize();window.addEventListener('resize',()=>this.resize());
  }
  resize() {
    const dpr=Math.min(2,window.devicePixelRatio||1);
    this.canvas.width=innerWidth*dpr;this.canvas.height=innerHeight*dpr;
    this.dpr=dpr;this.scale=Math.min(innerWidth/1280,innerHeight/800);this.ox=(innerWidth-1280*this.scale)/2;this.oy=(innerHeight-800*this.scale)/2;
  }
  pointer(event) { return {x:(event.clientX-this.ox)/this.scale,y:(event.clientY-this.oy)/this.scale}; }
  background(c,time) {
    const g=c.createLinearGradient(0,0,0,800);g.addColorStop(0,'#26484c');g.addColorStop(.52,'#50706c');g.addColorStop(1,'#9fae91');c.fillStyle=g;c.fillRect(0,0,1280,800);
    const sun=c.createRadialGradient(775,288,8,775,288,230);sun.addColorStop(0,'#e9ce8c37');sun.addColorStop(1,'#d8cd8b00');c.fillStyle=sun;c.fillRect(500,100,550,420);
    circle(c,775,262,66,'#d3c48b40');circle(c,775,262,59,'#d8c99518');
    // Drafting grid is part of the workshop's airspace.
    c.strokeStyle='#c0d5ba0b';c.lineWidth=.7;
    for(let x=0;x<1280;x+=32)line(c,x,88,x,650,'#c0d5ba0b',.7);
    for(let y=96;y<660;y+=32)line(c,0,y,1280,y,'#c0d5ba0b',.7);
    for(let layer=0;layer<3;layer++) {
      c.fillStyle=['#264c4b38','#31545144','#375c5555'][layer];
      c.beginPath();c.moveTo(0,650);
      for(let x=0;x<=1320;x+=35) { const y=460+layer*47+Math.sin(x*.007+layer*3)*35+Math.cos(x*.021+layer)*17;c.lineTo(x,y); }
      c.lineTo(1280,800);c.lineTo(0,800);c.fill();
    }
    for(let i=0;i<8;i++) {
      const x=((i*211+time*2*(i%3+1))%1600)-160,y=290+(i%4)*85;
      c.globalAlpha=.055+i%3*.015;c.fillStyle='#e7e9c5';
      c.beginPath();c.ellipse(x,y,70+i*4,8+i%3*3,0,0,TAU);c.fill();
    }
    c.globalAlpha=1;
    this.distantIsland(c,78,340,65);this.distantIsland(c,1140,286,90);
    for(let i=0;i<5;i++) { const x=620+i*33,y=220+Math.sin(i*2)*9; c.beginPath();c.moveTo(x-4,y);c.quadraticCurveTo(x,y-4,x+4,y);c.quadraticCurveTo(x+8,y-4,x+12,y);c.strokeStyle='#c0d1b947';c.lineWidth=1.3;c.stroke(); }
  }
  distantIsland(c,x,y,w) {
    c.fillStyle='#acc1a421';c.beginPath();c.moveTo(x-w,y);c.lineTo(x+w,y);c.lineTo(x+w*.4,y+20);c.lineTo(x,y+69);c.lineTo(x-w*.5,y+25);c.fill();
    line(c,x-w,y,x+w,y,'#d8d6b13b',2);
    line(c,x,y,x,y-32,'#b4c7b136',3);circle(c,x,y-38,15,'#94b3a139');
  }
  island(c,left) {
    const x=left?0:914, w=left?366:366;
    c.fillStyle='#344f4c';c.beginPath();c.moveTo(x,567);c.lineTo(x+w,567);
    const pts=left?[[354,596],[330,601],[316,640],[275,658],[245,725],[215,687],[172,707],[143,655],[98,680],[67,625],[0,640]]:[[1280,654],[1240,634],[1200,694],[1170,671],[1110,724],[1087,672],[1030,685],[991,638],[950,622],[924,591]];
    for(const p of pts)c.lineTo(...p);c.closePath();c.fill();
    c.save();c.clip();
    for(let i=0;i<15;i++) {
      const a=x+(i*73)%w,y=580+(i*29)%130;
      c.fillStyle=['#78917a20','#152f333b','#b7b58d14'][i%3];c.beginPath();c.moveTo(a,y);c.lineTo(a+70,y+25);c.lineTo(a+22,y+83);c.lineTo(a-20,y+49);c.fill();
      line(c,a,y,a+30,y+50,'#a5b09517');
    }
    c.restore();
    c.fillStyle='#6b7b66';c.fillRect(x,558,w,12);c.fillStyle='#bdc19b';c.fillRect(x,556,w,3);
    c.fillStyle='#263f3e';c.fillRect(x,566,w,7);
    // Wooden platform deck with individually drawn fasteners.
    for(let i=0;i<w;i+=29){c.fillStyle=i%58?'#8f8b66':'#9d9670';c.fillRect(x+i,550,28,7);c.fillStyle='#d1c394';c.fillRect(x+i+4,552,2,2);}
    for(let i=0;i<9;i++) {const a=x+20+i*43;line(c,a,579,a+10,588,'#b2a57440',2);}
    if(left){label(c,'WORKSHOP / 07',34,590,'#bdc2a2',11);label(c,'KEEP THE IMPOSSIBLE IN MOTION',34,607,'#9aac96',8);}
    else {label(c,'EAST DOCK',1125,590,'#bdc2a2',11);label(c,'ALT. 2,480 m',1125,607,'#9aac96',8);}
  }
  gantry(c,x) {
    c.fillStyle='#314e4b';c.fillRect(x-8,400,16,150);c.fillStyle='#71867a';c.fillRect(x-9,405,4,145);
    for(let y=426;y<545;y+=29) {line(c,x-6,y,x+6,y+23,'#9d9e7860',3);line(c,x+6,y,x-6,y+23,'#9d9e7860',3);}
    c.fillStyle='#405d55';c.fillRect(x-16,540,32,11);c.fillRect(x-14,394,28,8);
    line(c,x,392,x,361,'#6c8976',2);c.fillStyle='#d6b36d';c.beginPath();c.moveTo(x,361);c.lineTo(x+29,368);c.lineTo(x,376);c.fill();
    circle(c,x,400,14,'#263f3d','#b5b892');circle(c,x,400,5,'#e8c17e');
  }
  drawGoal(c,contract,time,won) {
    if(!contract.goal) return;
    const g=contract.goal;
    c.save();c.globalAlpha=.8;c.setLineDash([5,6]);c.strokeStyle=won?'#d8edb4':'#b7d6a2';c.lineWidth=1.5;
    c.strokeRect(g.x-g.w/2,g.y-g.h/2,g.w,g.h);c.setLineDash([]);
    const fade=c.createLinearGradient(0,g.y-g.h/2,0,g.y+g.h/2);fade.addColorStop(0,'#bde7a00b');fade.addColorStop(1,'#c4eca028');c.fillStyle=fade;c.fillRect(g.x-g.w/2,g.y-g.h/2,g.w,g.h);
    label(c,contract.mode==='stress'?'HOLD FOR 12s':'CARGO ARRIVAL',g.x,g.y-g.h/2-12,'#d2e4b9',10,'center');
    for(let i=0;i<3;i++) {const y=g.y+20-i*18-(time*12%18);c.strokeStyle=`rgba(208,231,176,${.25+i*.12})`;c.beginPath();c.moveTo(g.x-10,y+5);c.lineTo(g.x,y-1);c.lineTo(g.x+10,y+5);c.stroke();}
    c.restore();
  }
  drawLink(c,sim,j,stressView) {
    if(j===sim.drag)return;
    const a=sim.point(j,'A'),b=sim.point(j,'B'),m=j.plugin;
    const hot=m.stress>.3;
    const color=hot?`rgb(239,${Math.round(190-m.stress*100)},92)`:m.kind==='rope'?'#c2c5a0':'#94bcae';
    if(m.kind==='rope') {
      line(c,a.x+1,a.y+2,b.x+1,b.y+2,'#173e3b80',4);
      line(c,a.x,a.y,b.x,b.y,stressView?color:'#c0c4a2',2.1);
      line(c,a.x,a.y,b.x,b.y,'#f4e4b53b',.6);
      circle(c,b.x,b.y,3,'#e1c48a','#3e5952');
    } else if(m.kind==='hinge') {circle(c,a.x,a.y,6,'#233f40','#b5bd98');circle(c,a.x,a.y,2.2,'#f3c77d');}
    else if(stressView) line(c,a.x,a.y,b.x,b.y,color,3);
  }
  drawPart(c,b,running,time,selected=false,stress=false) {
    const m=b.plugin,s={...PARTS[m.type],...(m.w?{w:m.w}:{}),...(m.h?{h:m.h}:{})};if(!PARTS[m.type])return;
    c.save();c.translate(b.position.x,b.position.y);c.rotate(b.angle);
    if(selected){c.shadowColor='#f8d996';c.shadowBlur=12;}
    if(m.type==='beam'||m.type==='steel') {
      const w=s.w,h=s.h;
      c.fillStyle='#17333460';c.fillRect(-w/2+3,-h/2+5,w,h);
      c.fillStyle=s.color;c.strokeStyle=m.type==='beam'?'#543d2b':'#263f47';c.lineWidth=2;
      c.beginPath();c.roundRect(-w/2,-h/2,w,h,3);c.fill();c.stroke();c.shadowBlur=0;
      line(c,-w/2+3,-h/2+2,w/2-3,-h/2+2,m.type==='beam'?'#e3ba80':'#bad0be',1.5);
      if(m.type==='beam')for(let i=0;i<4;i++)line(c,-w/2+12+i*4,-4+i*3,w/2-15-i*3,-3+i*2,'#6a492638',1);
      else {c.fillStyle='#365f682f';c.fillRect(-w/2+10,-3,w-20,6);for(let x=-w/2+20;x<w/2-10;x+=18)line(c,x,-6,x+10,6,'#344b4c',2);}
      for(const x of [-w/2+7,w/2-7])circle(c,x,0,2.5,'#4b5145','#e0c690');
    } else if(m.type==='wheel') {
      circle(c,3,4,s.r,'#16353b60');circle(c,0,0,s.r,'#22383c','#0e292e');
      for(let i=0;i<16;i++){const a=i*TAU/16;c.save();c.rotate(a);c.fillStyle='#57696a';c.fillRect(18,-2,5,4);c.restore();}
      circle(c,0,0,15,'#7d9184','#b2b79a');circle(c,0,0,10,'#314a4b');
      for(let i=0;i<6;i++){const a=i*TAU/6;line(c,Math.cos(a)*5,Math.sin(a)*5,Math.cos(a)*14,Math.sin(a)*14,'#c3bd8d',2);}
      circle(c,0,0,5,m.power?'#eac27c':'#879b91','#263f41');
    } else if(m.type==='crate') {
      c.fillStyle='#806445';c.fillRect(-19,-19,38,38);c.fillStyle='#e1ae56';c.fillRect(-16,-16,32,32);
      for(const x of [-11,8]){c.fillStyle='#b28140';c.fillRect(x,-17,4,34);c.fillStyle='#edce84';c.fillRect(x,-17,1,34);}
      line(c,-15,10,14,-11,'#9d743e',4);c.fillStyle='#f6dc96';c.fillRect(-7,-8,14,15);
      label(c,'↑',0,4,'#615b40',17,'center');
      if(m.cargo){c.fillStyle='#fae6a9';c.beginPath();c.moveTo(0,-27);c.lineTo(5,-22);c.lineTo(0,-17);c.lineTo(-5,-22);c.fill();}
    } else if(m.type==='balloon') {
      const g=c.createLinearGradient(-30,-30,30,30);g.addColorStop(0,'#f5d49a');g.addColorStop(.5,'#d9a369');g.addColorStop(1,'#986a4c');
      circle(c,0,0,s.r,g,'#735b49');
      c.strokeStyle='#85664b';c.lineWidth=1.6;
      for(const x of [-17,0,17]){c.beginPath();c.ellipse(0,0,Math.abs(x)||3,32,0,0,TAU);c.stroke();}
      line(c,-29,-6,29,-6,'#f0cf92',3);line(c,-30,7,30,7,'#a5794f',2);
      c.fillStyle='#647d70';c.fillRect(-8,26,16,8);circle(c,-11,-15,5,'#fff1be65');
      if(m.power) {line(c,-5,-44,0,-50,'#cdebc58a',1.5);line(c,0,-50,5,-44,'#cdebc58a',1.5);}
    } else if(m.type==='thruster') {
      c.fillStyle='#263e43';c.fillRect(-23,-10,8,20);c.fillStyle='#df7853';c.fillRect(-15,-12,35,24);c.strokeStyle='#714b3f';c.strokeRect(-15,-12,35,24);
      c.fillStyle='#f4c180';c.fillRect(-13,-9,30,3);for(let x=-9;x<8;x+=6)line(c,x,-4,x,7,'#7b5750',2);
      c.fillStyle='#e9d4a4';c.beginPath();c.moveTo(8,-5);c.lineTo(16,0);c.lineTo(8,5);c.fill();
      if(running&&m.power) {
        const len=24+Math.sin(time*49)*8;c.fillStyle='#eabb6880';c.beginPath();c.moveTo(-24,-8);c.lineTo(-24-len,0);c.lineTo(-24,8);c.fill();c.fillStyle='#fff2b4';c.beginPath();c.moveTo(-23,-4);c.lineTo(-35-len*.4,0);c.lineTo(-23,4);c.fill();
      }
    } else if(m.type==='ball') {
      const g=c.createRadialGradient(-11,-12,2,0,0,34);g.addColorStop(0,'#a1afa1');g.addColorStop(1,'#4c6261');circle(c,0,0,32,g,'#304948');
      for(let i=0;i<7;i++)line(c,-20+i*7,-25,-33+i*8,22,'#304b4c38',2);
      label(c,'1t',0,5,'#d3d9bd',15,'center');
    } else if(m.type==='anchor') {circle(c,0,0,9,'#253f40','#a6d3b5');line(c,-4,-4,4,4,'#d1ddbb',2);line(c,4,-4,-4,4,'#d1ddbb',2);}
    if(b.isStatic&&m.type!=='anchor'){c.fillStyle='#bce3bf';c.fillRect(-3,-3,6,6);}
    if(selected){c.strokeStyle='#f6d494';c.lineWidth=1;c.setLineDash([3,3]);const r=s.r||0;c.strokeRect(-(s.w/2||r)-5,-(s.h/2||r)-5,(s.w||r*2)+10,(s.h||r*2)+10);}
    c.restore();
  }
  render(sim,editor,contract,state,fx,dt=0) {
    this.clock+=dt;const c=this.c;
    c.setTransform(this.dpr,0,0,this.dpr,0,0);c.fillStyle='#203b3e';c.fillRect(0,0,innerWidth,innerHeight);
    c.translate(this.ox,this.oy);c.scale(this.scale,this.scale);
    this.background(c,this.clock);
    c.save();const shake=fx.motion?fx.trauma*fx.trauma*5:0;c.translate(Math.sin(this.clock*49)*shake,Math.cos(this.clock*39)*shake);
    this.island(c,true);this.island(c,false);this.gantry(c,345);this.gantry(c,935);
    if(contract.mode==='lift'){c.fillStyle='#53776c';c.fillRect(935,375,230,16);line(c,935,374,1165,374,'#c3ce9f',3);label(c,'UPPER DOCK / 120 m',955,414,'#bbd6b5',10);}
    this.drawGoal(c,contract,this.clock,state.won);
    for(const j of sim.links)if(j.plugin.kind==='rope')this.drawLink(c,sim,j,state.stress);
    for(const b of sim.parts)this.drawPart(c,b,sim.running,sim.time,b===editor.selected,state.stress);
    for(const j of sim.links)if(j.plugin.kind!=='rope')this.drawLink(c,sim,j,state.stress);
    if(sim.drag){const a=sim.point(sim.drag,'A'),b=sim.point(sim.drag,'B');line(c,a.x,a.y,b.x,b.y,'#edd69b',1);}
    fx.draw(c);this.drawEditor(c,editor,sim);
    // Fine measuring ticks make the physical scale readable without obscuring construction.
    line(c,395,625,885,625,'#d2d4af55');for(let x=395;x<=885;x+=49)line(c,x,621,x,629,'#d2d4af66');
    label(c,'THE LOW CLOUD PASS  /  590 m',640,643,'#c0c7a2',9,'center');
    label(c,sim.running?'LIVE EXPERIMENT':'BLUEPRINT / EDITABLE',640,305,'#d3d9b875',10,'center');
    c.restore();
  }
  drawEditor(c,e,sim) {
    if(!e.pointerInside)return;
    const p=e.cursor;
    if(e.first){const a=e.first.body?e.first.body.position:e.first.point;line(c,a.x,a.y,p.x,p.y,'#f5d498',2);circle(c,a.x,a.y,6,'#f1d297');}
    if(e.start){line(c,e.start.x,e.start.y,p.x,p.y,'#f4d399',3);circle(c,e.start.x,e.start.y,4,'#f5d69d');}
    if(PARTS[e.tool]&&!e.start){c.globalAlpha=.4;this.drawPart(c,{position:p,angle:e.angle,plugin:{type:e.tool,power:1},isStatic:false},false,0);c.globalAlpha=1;}
    if(e.tool==='blast'){c.strokeStyle='#f5b47d77';c.setLineDash([4,5]);c.beginPath();c.arc(p.x,p.y,75,0,TAU);c.stroke();c.setLineDash([]);}
    if(e.tool==='select'){line(c,p.x-8,p.y,p.x+8,p.y,'#dfe8c375');line(c,p.x,p.y-8,p.x,p.y+8,'#dfe8c375');}
  }
}
