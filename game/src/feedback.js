export class WorkshopFeedback {
  constructor() { this.particles=[]; this.rings=[]; this.trauma=0; this.motion=true; this.sound=false; this.lastSound=0; }
  unlock() {
    if(!this.audio) { const A=window.AudioContext||window.webkitAudioContext; if(A) this.audio=new A(); }
    this.audio?.resume();
  }
  tone(freq=220, duration=.06, volume=.04, type='sine') {
    if(!this.sound || !this.audio) return;
    const t=this.audio.currentTime, o=this.audio.createOscillator(), g=this.audio.createGain();
    o.type=type; o.frequency.setValueAtTime(freq,t); o.frequency.exponentialRampToValueAtTime(Math.max(25,freq*.35),t+duration);
    g.gain.setValueAtTime(volume,t); g.gain.exponentialRampToValueAtTime(.001,t+duration);
    o.connect(g); g.connect(this.audio.destination); o.start(); o.stop(t+duration);
  }
  impact(p, strength, kind) {
    if(this.particles.length>280) return;
    const count=kind==='blast'?50:Math.ceil(strength*1.2);
    for(let i=0;i<count;i++) {
      const angle=Math.random()*Math.PI*2, speed=(1+Math.random()*strength)*1.4;
      this.particles.push({x:p.x,y:p.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-2,
        life:.35+Math.random()*.65,max:1,size:1+Math.random()*3,
        color:kind==='snap'?'#f6cb74':kind==='blast'?['#f8d573','#eb7749','#bcb49b'][i%3]:'#d6c6a2'});
    }
    if(kind==='blast' || kind==='snap') this.rings.push({x:p.x,y:p.y,r:8,life:.5,color:kind==='blast'?'#ffb46a':'#f9d692'});
    this.trauma=Math.min(.7,this.trauma+strength*.012);
    if(performance.now()-this.lastSound>90) { this.tone(kind==='snap'?340:90+strength*6,.09,strength*.003,'triangle'); this.lastSound=performance.now(); }
  }
  update(dt) {
    this.trauma=Math.max(0,this.trauma-dt*1.8);
    for(const p of this.particles) { p.x+=p.vx*dt*30; p.y+=p.vy*dt*30; p.vy+=dt*16; p.life-=dt; }
    this.particles=this.particles.filter(p=>p.life>0);
    for(const r of this.rings) { r.r+=dt*170; r.life-=dt; }
    this.rings=this.rings.filter(r=>r.life>0);
  }
  draw(c) {
    for(const p of this.particles) { c.globalAlpha=Math.min(1,p.life*2); c.fillStyle=p.color; c.fillRect(p.x,p.y,p.size,p.size); }
    for(const r of this.rings) { c.globalAlpha=r.life; c.strokeStyle=r.color; c.lineWidth=2; c.beginPath(); c.arc(r.x,r.y,r.r,0,Math.PI*2); c.stroke(); }
    c.globalAlpha=1;
  }
}
