import { Vector2D } from '../engine/Vector2D.js';
import { Atlas, pattern, stampGlow } from '../view/Proc.js';

export class MiningDrone {
  constructor({ pos, vel, damage, maxHp, radius = 8 }) {
    this.pos = pos;
    this.vel = vel;
    this.radius = radius;
    this.damage = damage;
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.trail = [];
    this.bounces = 0;
    this.bankT = 0;
    this.bounceLock = 0;
    this.rockLock = 0;
  }

  integrate(dt) {
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;
    this.bankT = Math.max(0, this.bankT - dt);
    this.bounceLock = Math.max(0, this.bounceLock - dt);
    this.rockLock = Math.max(0, this.rockLock - dt);
  }

  recordTrail() {
    this.trail.push(this.pos.copy());
    if (this.trail.length > 9) {
      this.trail.shift();
    }
  }

  isDestroyed() {
    return this.hp <= 0;
  }

  applyStats({ damage, maxHp, speed, radius }) {
    this.damage = damage;
    const wasDead = this.hp <= 0;
    const hpRatio = this.maxHp > 0 ? this.hp / this.maxHp : 1;
    this.maxHp = maxHp;
    if (wasDead) {
      this.hp = 0;
    } else {
      this.hp = Math.min(maxHp, Math.max(1, hpRatio * maxHp));
    }
    if (typeof radius === 'number') {
      this.radius = radius;
    }
    const mag = this.vel.mag();
    if (mag > speed && mag > 0) {
      this.vel.normalize().mult(speed);
    }
  }

  draw(ctx) {
    if (this.trail.length > 0) {
      ctx.lineCap = 'square';
      ctx.lineJoin = 'miter';
      const banked = this.bankT > 0;
      const n = this.trail.length;
      for (let i = 1; i <= n; i++) {
        const prev = this.trail[i - 1];
        const cur = i === n ? this.pos : this.trail[i];
        const t = i / n;
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(cur.x, cur.y);
        ctx.strokeStyle = banked
          ? `rgba(255, 159, 26, ${0.1 + 0.62 * t})`
          : `rgba(214, 255, 58, ${0.08 + 0.48 * t})`;
        ctx.lineWidth = 0.8 + 1.8 * t;
        ctx.stroke();
      }
    }

    const heading = this.vel.magSq() > 4 ? this.vel.heading() : -Math.PI / 2;
    const pct = Math.max(0, this.hp / this.maxHp);
    const r = this.radius;
    const live = this.bankT > 0 ? '#ff9f1a' : '#d6ff3a';
    const hull = this.bankT > 0 ? '#c47a12' : `rgb(${36 + pct * 78}, ${44 + pct * 96}, ${8 + pct * 22})`;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    stampGlow(ctx, this.bankT > 0 ? Atlas.payGlow : Atlas.glow, this.pos.x, this.pos.y, r * 3.4, r * 2.4);
    ctx.globalCompositeOperation = 'source-over';
    ctx.translate(this.pos.x, this.pos.y);
    ctx.rotate(heading);
    ctx.beginPath();
    ctx.moveTo(r + 5, 0);
    ctx.lineTo(r * 0.18, r * 0.7);
    ctx.lineTo(-r * 0.55, r * 0.48);
    ctx.lineTo(-r * 1.05, r * 0.34);
    ctx.lineTo(-r * 0.62, 0);
    ctx.lineTo(-r * 1.05, -r * 0.34);
    ctx.lineTo(-r * 0.55, -r * 0.48);
    ctx.lineTo(r * 0.18, -r * 0.7);
    ctx.closePath();
    ctx.fillStyle = hull;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = pattern(ctx, Atlas.carbon);
    ctx.fillRect(-r * 1.2, -r, r * 2.6, r * 2);
    ctx.restore();
    ctx.strokeStyle = live;
    ctx.lineWidth = 1.35;
    ctx.stroke();
    ctx.fillStyle = '#050505';
    ctx.fillRect(-r * 0.22, -r * 0.18, r * 0.5, r * 0.36);
    ctx.strokeStyle = live;
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-r * 0.22, -r * 0.18, r * 0.5, r * 0.36);
    ctx.fillStyle = live;
    ctx.fillRect(-r * 1.22, -1.2, r * 0.48, 2.4);
    ctx.fillRect(-r * 0.18, r * 0.52, r * 0.58, 1.6);
    ctx.fillRect(-r * 0.18, -r * 0.52 - 1.6, r * 0.58, 1.6);
    ctx.fillStyle = '#1a1a16';
    ctx.fillRect(-r * 0.95, r * 0.58, 3.2, 5);
    ctx.fillStyle = live;
    ctx.fillRect(-r * 0.95, r * 0.58 + 5 * (1 - pct), 3.2, 5 * pct);
    ctx.restore();
  }
}

export function launchMiningDrone(stats, playfield) {
  const radius = stats.probeRadius || 8;
  const pos = new Vector2D(playfield.width / 2, playfield.height - radius - 26);
  const cone = (120 * Math.PI) / 180;
  const heading = -Math.PI / 2 + (Math.random() - 0.5) * cone;
  const vel = new Vector2D(Math.cos(heading), Math.sin(heading)).mult(stats.droneSpeed);
  return new MiningDrone({
    pos,
    vel,
    damage: stats.droneDamage,
    maxHp: stats.droneMaxHp,
    radius
  });
}
