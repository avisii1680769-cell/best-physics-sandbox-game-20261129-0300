import { PARTS, Body, Constraint, Composite, Vector } from './physics.js';
export const TOOLS = [
  ['select','↖','Select','1'], ['beam','━','Timber','2'], ['steel','▰','Steel','3'], ['wheel','◉','Motor','4'],
  ['crate','▧','Cargo','5'], ['balloon','◒','Lift cell','6'], ['thruster','➜','Thruster','7'],
  ['rope','⌁','Cable','8'], ['weld','⋈','Weld','9'], ['hinge','⊙','Hinge','0'],
  ['anchor','✣','Anchor',''], ['ball','●','Weight',''], ['blast','✴','Blast','']
];
export class ContraptionEditor {
  constructor(canvas,renderer,sim,changed,notify) {
    this.canvas=canvas;this.renderer=renderer;this.sim=sim;this.changed=changed;this.notify=notify;
    this.tool='select';this.cursor={x:640,y:400};this.angle=0;this.snap=true;this.selected=null;
    this.pointerInside=false;this.first=null;this.start=null;this.history=[];
    canvas.addEventListener('pointerdown',e=>this.down(e));
    canvas.addEventListener('pointermove',e=>this.move(e));
    canvas.addEventListener('pointerup',e=>this.up(e));
    canvas.addEventListener('pointercancel',()=>this.cancel());
    canvas.addEventListener('pointerleave',()=>{this.pointerInside=false;});
    canvas.addEventListener('contextmenu',e=>{e.preventDefault();this.choose('select');});
  }
  point(e) {
    const p=this.renderer.pointer(e);
    return this.snap&&!this.sim.running&&this.tool!=='select'?{x:Math.round(p.x/10)*10,y:Math.round(p.y/10)*10}:p;
  }
  remember() { if(!this.sim.running){this.history.push(this.sim.snapshot());if(this.history.length>35)this.history.shift();} }
  undo() {
    if(this.sim.running)return this.notify('Return to build mode to undo.');
    const s=this.history.pop();if(s){this.sim.restore(s);this.selected=null;this.first=null;this.changed();this.notify('Last edit undone.');}
  }
  choose(tool) {
    this.tool=tool;this.first=null;this.start=null;this.pointerInside=false;
    document.querySelectorAll('[data-tool]').forEach(b=>{b.classList.toggle('active',b.dataset.tool===tool);b.setAttribute('aria-pressed',String(b.dataset.tool===tool));});
    const hints={select:'Drag to move · Click to inspect · C clone',beam:'Click to place · Drag to draw a beam',steel:'Click to place · Drag to draw steel',rope:'Click two parts · Empty sky makes a fixed endpoint',weld:'Click two parts to lock their angle',hinge:'Click two parts to make a rotating joint',blast:'Click to test your construction with an impulse'};
    document.getElementById('tool-hint').textContent=hints[tool]||'Click to place · Q / E rotate · Auto-connects nearby';
  }
  down(e) {
    if(e.button!==0)return;
    this.pointerInside=true;this.cursor=this.point(e);const p=this.cursor,sim=this.sim;
    this.canvas.setPointerCapture(e.pointerId);
    if(this.tool==='select') {
      const b=sim.at(p);this.selected=b;this.changed();
      if(b){this.remember();if(sim.running){
        sim.drag=Constraint.create({pointA:{...p},bodyB:b,pointB:Vector.sub(p,b.position),stiffness:.13,damping:.2,length:0});
        sim.drag.plugin={kind:'drag',stress:0};Composite.add(sim.world,sim.drag);
      } else this.moving={body:b,offset:Vector.sub(p,b.position)};}
      return;
    }
    if(this.tool==='blast'){this.remember();sim.blast(p);this.changed();return;}
    if(['rope','weld','hinge'].includes(this.tool)) {
      const b=sim.at(p)||sim.nearby(p,12);
      if(!this.first) {
        if(!b&&this.tool!=='rope')return this.notify('Choose a part for the first endpoint.');
        this.first={body:b,point:{...p}};this.notify('Choose the other endpoint. Escape cancels.');
      } else {
        const a=this.first;
        if(a.body===b)return this.notify('Choose a different part.');
        if(!b&&this.tool!=='rope')return this.notify('Choose another part to join.');
        this.remember();
        if(this.tool==='weld')sim.weld(a.body,b);
        else if(this.tool==='hinge')sim.attach(a.body,b,p,p,'hinge');
        else sim.attach(a.body,b,a.point,p,'rope');
        this.first=null;this.changed();
      }
      return;
    }
    if(this.tool==='beam'||this.tool==='steel'){this.start={...p};return;}
    this.place(this.tool,p,this.angle);
  }
  place(type,p,angle,extra={}) {
    this.remember();const sim=this.sim;
    const nearby=sim.nearby(p,75);
    const b=sim.add(type,p.x,p.y,angle,{...extra,cargo:type==='crate'});
    if(!b)return this.notify('The bench is full (180 parts). Delete something first.');
    if(nearby&&['wheel','thruster','balloon'].includes(type)) {
      if(type==='wheel') {b.collisionFilter.group=nearby.collisionFilter.group||-nearby.id;nearby.collisionFilter.group=b.collisionFilter.group;sim.attach(nearby,b,p,p,'hinge');}
      else if(type==='thruster')sim.weld(nearby,b);
      else sim.attach(nearby,b,nearby.position,b.position,'rope');
    }
    this.selected=b;this.changed();
  }
  move(e) {
    this.pointerInside=true;this.cursor=this.point(e);
    if(this.sim.drag)this.sim.drag.pointA={...this.cursor};
    if(this.moving){Body.setPosition(this.moving.body,Vector.sub(this.cursor,this.moving.offset));this.changed();}
  }
  up(e) {
    this.cursor=this.point(e);
    if(this.start){
      const a=this.start,p=this.cursor,d=Vector.sub(p,a),len=Vector.magnitude(d);
      if(len>20) this.place(this.tool,Vector.mult(Vector.add(a,p),.5),Math.atan2(d.y,d.x),{w:Math.min(240,Math.max(30,len))});
      else this.place(this.tool,a,this.angle);
      this.start=null;
    }
    this.endDrag();this.changed();
  }
  endDrag() {
    if(this.sim.drag){Composite.remove(this.sim.world,this.sim.drag);this.sim.drag=null;}
    this.moving=null;
  }
  cancel() {this.first=null;this.start=null;this.endDrag();this.choose('select');}
  rotate(amount) {
    this.angle+=amount;
    if(this.selected&&this.tool==='select'&&!this.sim.running){this.remember();Body.rotate(this.selected,amount);this.changed();}
  }
  deleteSelected() {
    if(this.selected){this.remember();this.sim.remove(this.selected);this.selected=null;this.first=null;this.changed();}
  }
  clone() {
    if(!this.selected)return;
    const b=this.selected;
    const {uid, ...properties}=b.plugin;
    this.place(b.plugin.type,{x:b.position.x+30,y:b.position.y-45},b.angle,properties);
  }
  resetSelection() {this.selected=null;this.first=null;this.start=null;this.endDrag();}
}
