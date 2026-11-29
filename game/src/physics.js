const { Engine, Bodies, Body, Composite, Constraint, Vector, Query, Events } = window.Matter;
export const PARTS = {
  beam: { name: 'Timber', w: 110, h: 16, color: '#c6945a', density: .0018 },
  steel: { name: 'Steel', w: 92, h: 20, color: '#6f9299', density: .004 },
  wheel: { name: 'Motor', r: 23, color: '#364b50', density: .003 },
  crate: { name: 'Cargo', w: 36, h: 36, color: '#edb74e', density: .002 },
  balloon: { name: 'Lift cell', r: 32, color: '#eaaa66', density: .0003 },
  thruster: { name: 'Thruster', w: 42, h: 24, color: '#e36b48', density: .001 },
  anchor: { name: 'Anchor', r: 9, color: '#8de2c5', density: .003 },
  ball: { name: 'Boulder', r: 32, color: '#94a3a2', density: .008 },
};
export class PhysicsWorkshop {
  constructor(onImpact = () => {}) {
    this.engine = Engine.create({ positionIterations: 10, velocityIterations: 8, constraintIterations: 6 });
    this.world = this.engine.world;
    this.parts = []; this.links = []; this.terrain = []; this.serial = 1;
    this.running = false; this.time = 0; this.broken = 0; this.gravity = 1; this.drive = 1;
    this.onImpact = onImpact;
    Events.on(this.engine, 'collisionStart', e => {
      for (const p of e.pairs) {
        const speed = Vector.magnitude(Vector.sub(p.bodyA.velocity, p.bodyB.velocity));
        if (speed > 2.2) this.onImpact(p.collision.supports[0] || p.bodyA.position, Math.min(speed, 18), 'impact');
      }
    });
  }
  clear() {
    Composite.clear(this.world, false); Engine.clear(this.engine);
    this.parts = []; this.links = []; this.terrain = []; this.serial = 1;
    this.time = 0; this.broken = 0; this.running = false;
  }
  ground(x, y, w, h, angle = 0) {
    const b = Bodies.rectangle(x, y, w, h, { isStatic: true, angle, friction: 1 });
    b.plugin = { terrain: true, w, h }; this.terrain.push(b); Composite.add(this.world, b); return b;
  }
  add(type, x, y, angle = 0, extra = {}) {
    if (!PARTS[type] || this.parts.length >= 180) return null;
    const spec = { ...PARTS[type], ...(extra.w ? {w:extra.w} : {}), ...(extra.h ? {h:extra.h} : {}) };
    const opts = { angle, density: spec.density, friction: type === 'wheel' ? 1.4 : .6, frictionStatic: 3,
      restitution: type === 'ball' ? .25 : .05, frictionAir: type === 'balloon' ? .035 : .007,
      isStatic: type === 'anchor' || !!extra.pinned, collisionFilter: { group: extra.group || 0 } };
    const b = spec.r ? Bodies.circle(x, y, spec.r, opts) : Bodies.rectangle(x, y, spec.w, spec.h, { ...opts, chamfer: { radius: 3 } });
    b.plugin = { type, uid: extra.uid || this.serial++, w: spec.w, h: spec.h, r: spec.r, power: extra.power ?? 1, cargo: !!extra.cargo };
    this.serial = Math.max(this.serial, b.plugin.uid + 1);
    this.parts.push(b); Composite.add(this.world, b); return b;
  }
  endpoint(body, point) { return body ? Vector.rotate(Vector.sub(point, body.position), -body.angle) : { ...point }; }
  attach(a, b, pointA, pointB, type = 'rope', extra = {}) {
    if (a === b || this.links.length >= 340) return null;
    const len = Vector.magnitude(Vector.sub(pointA, pointB));
    const c = Constraint.create({ bodyA: a || undefined, bodyB: b || undefined,
      pointA: a ? Vector.sub(pointA,a.position) : {...pointA}, pointB: b ? Vector.sub(pointB,b.position) : {...pointB},
      length: type === 'hinge' ? 0 : len, stiffness: type === 'rope' ? .78 : .96,
      damping: .14, angularStiffness: 0 });
    c.plugin = { kind: type, base: len, stress: 0, ...extra };
    this.links.push(c); Composite.add(this.world, c); return c;
  }
  weld(a, b) {
    if (!a || !b || a === b) return;
    const mid = Vector.mult(Vector.add(a.position, b.position), .5);
    this.attach(a, b, { x: mid.x - 14, y: mid.y }, { x: mid.x - 14, y: mid.y }, 'weld');
    this.attach(a, b, { x: mid.x + 14, y: mid.y }, { x: mid.x + 14, y: mid.y }, 'weld');
  }
  point(c, side) {
    const b = c['body' + side], p = c['point' + side];
    // Matter rotates constraint point offsets during its solver. They are already world-oriented.
    return b ? Vector.add(b.position, p) : p;
  }
  remove(body) {
    for (const c of [...this.links]) if (c.bodyA === body || c.bodyB === body) this.cut(c);
    Composite.remove(this.world, body); this.parts = this.parts.filter(b => b !== body);
  }
  cut(c) { Composite.remove(this.world, c); this.links = this.links.filter(l => l !== c); }
  at(p) { return Query.point(this.parts, p).reverse()[0] || null; }
  nearby(p, radius = 40) {
    return this.parts.filter(b => Vector.magnitude(Vector.sub(p, b.position)) < radius + (b.plugin.r || 15))
      .sort((a,b) => Vector.magnitude(Vector.sub(a.position,p)) - Vector.magnitude(Vector.sub(b.position,p)))[0];
  }
  step(dt) {
    if (!this.running) return;
    this.time += dt;
    this.engine.gravity.y = this.gravity;
    for (const b of this.parts) {
      const m = b.plugin;
      if (m.type === 'wheel' && m.power) Body.setAngularVelocity(b, .15 * this.drive * m.power);
      if (m.type === 'balloon') Body.applyForce(b, b.position, { x: 0, y: -b.mass * .01 * m.power * Math.max(.15, Math.min(1.6, (b.position.y + 80) / 400)) });
      if (m.type === 'thruster') Body.applyForce(b, b.position, {
        x: Math.cos(b.angle) * .0027 * m.power, y: Math.sin(b.angle) * .0027 * m.power });
      if (b.speed > 28) Body.setVelocity(b, Vector.mult(b.velocity, 28 / b.speed));
    }
    Engine.update(this.engine, dt * 1000);
    for (const c of [...this.links]) {
      if (c === this.drag) continue;
      const a = this.point(c, 'A'), b = this.point(c, 'B');
      const error = Math.abs(Vector.magnitude(Vector.sub(a,b)) - c.length);
      c.plugin.stress = c.plugin.stress * .88 + Math.min(1, error / (c.plugin.kind === 'rope' ? 16 : 7)) * .12;
      if (error > (c.plugin.kind === 'rope' ? 60 : 32)) {
        this.cut(c); this.broken++; this.onImpact(a, 10, 'snap');
      }
    }
  }
  snapshot() {
    return {
      parts: this.parts.map(b => ({ type:b.plugin.type, x:b.position.x, y:b.position.y, angle:b.angle, ...b.plugin, pinned:b.isStatic, group:b.collisionFilter.group })),
      links: this.links.filter(c => c !== this.drag).map(c => ({ a:c.bodyA?.plugin.uid || null, b:c.bodyB?.plugin.uid || null,
        pa: this.endpoint(c.bodyA, this.point(c, 'A')), pb: this.endpoint(c.bodyB, this.point(c, 'B')), length:c.length, kind:c.plugin.kind }))
    };
  }
  restore(data) {
    for (const b of [...this.parts]) this.remove(b);
    for (const c of [...this.links]) this.cut(c);
    const map = new Map();
    for (const p of data.parts) map.set(p.uid, this.add(p.type, p.x, p.y, p.angle, p));
    for (const l of data.links) {
      const a = map.get(l.a), b = map.get(l.b);
      const world = (body,p) => body ? Vector.add(body.position, Vector.rotate(p, body.angle)) : p;
      const c = this.attach(a,b,world(a,l.pa),world(b,l.pb),l.kind);
      if(c) c.length = l.length;
    }
    this.time = 0; this.broken = 0;
  }
  blast(p) {
    for (const b of this.parts) {
      const d = Vector.sub(b.position, p), dist = Math.max(22, Vector.magnitude(d));
      if (dist < 180 && !b.isStatic) Body.setVelocity(b, Vector.add(b.velocity, Vector.mult(Vector.normalise(d), 18 * (1-dist/200))));
    }
    for (const c of [...this.links]) if (Vector.magnitude(Vector.sub(this.point(c,'A'),p)) < 65) { this.cut(c); this.broken++; }
    this.onImpact(p, 18, 'blast');
  }
}
export { Body, Vector, Constraint, Composite };
