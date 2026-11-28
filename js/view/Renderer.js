import { Atlas, pattern, stampGlow } from './Proc.js';

export class Renderer {
  constructor(engine) {
    this.engine = engine;
    this._cache = {
      key: '',
      nebula: [],
      vignette: null
    };
  }

  draw() {
    const engine = this.engine;
    const ctx = engine.ctx;
    const { width: W, height: H } = engine.playfield;
    const reduced = engine.state.settings.reducedMotion;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, engine.view.cssW, engine.view.cssH);
    this._drawVoid(ctx, engine.view.cssW, engine.view.cssH, reduced);
    engine.applyViewTransform();
    ctx.save();
    if (engine.shake > 0 && !reduced) {
      ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
    }
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    this._drawFloor(ctx, W, H);
    this._drawStars(ctx, W, H, reduced);
    this._drawNebula(ctx, W, H, reduced);
    this._drawSectorTint(ctx, W, H);
    this._drawGrid(ctx, W, H);
    this._drawApproach(ctx, W, H);
    this._drawDepot(ctx);
    for (const asteroid of engine.asteroids) {
      asteroid.draw(ctx, engine.playfield, { level: engine.stats.scanLevel || 0 });
    }
    this._drawBolts(ctx);
    this._drawRipples(ctx);
    this._drawSparks(ctx);

    for (const particle of engine.particles) {
      particle.draw(ctx, reduced);
    }
    for (const collector of engine.collectors) {
      collector.draw(ctx);
    }
    for (const drone of engine.drones) {
      drone.draw(ctx);
    }
    this._drawFloating(ctx);
    if (engine.flash > 0) {
      ctx.fillStyle = `rgba(255, 159, 26, ${0.16 * (engine.flash / 0.25)})`;
      ctx.fillRect(0, 0, W, H);
    }
    this._drawScan(ctx, W, H, reduced);
    this._drawVignette(ctx, W, H);
    ctx.restore();
    this._drawClaimWalls(ctx, W, H);
  }

  invalidate() {
    this._cache.key = '';
  }

  _cacheKey(width, height) {
    const tint = this.engine.stats.sector?.tint || '';
    return `${width}|${height}|${tint}|${this.engine.stars.length}`;
  }

  _ensureCache(ctx, width, height) {
    const key = this._cacheKey(width, height);
    if (this._cache.key === key && this._cache.vignette) {
      return;
    }
    this._cache.key = key;
    this._cache.nebula = (this.engine.nebula || []).map((cloud) => {
      const x = cloud.x * width;
      const y = cloud.y * height;
      const r = cloud.r * Math.max(width, height);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, cloud.tint);
      g.addColorStop(1, 'rgba(8, 8, 8, 0)');
      return { x, y, r, fill: g };
    });
    const vignette = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.32,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.74
    );
    vignette.addColorStop(0, 'rgba(5, 5, 5, 0)');
    vignette.addColorStop(0.7, 'rgba(5, 5, 5, 0.18)');
    vignette.addColorStop(1, 'rgba(5, 5, 5, 0.62)');
    this._cache.vignette = vignette;
  }

  _drawFloor(ctx, width, height) {
    const t = this.engine.elapsed;
    ctx.fillStyle = '#080808';
    ctx.fillRect(-8, -8, width + 16, height + 16);
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = pattern(ctx, Atlas.diamond);
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = pattern(ctx, Atlas.iso);
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = pattern(ctx, Atlas.grain);
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 0.12;
    ctx.translate(Math.sin(t * 0.13) * 18, Math.cos(t * 0.09) * 12);
    ctx.fillStyle = pattern(ctx, Atlas.wave);
    ctx.fillRect(-24, -24, width + 48, height + 48);
    ctx.restore();
  }

  _drawVoid(ctx, width, height, reduced) {
    const t = this.engine.elapsed;
    for (const star of this.engine.stars) {
      if (star.layer) {
        continue;
      }
      const twinkle = reduced ? 0.55 : 0.4 + 0.35 * Math.sin(t * 1.1 + star.p);
      ctx.fillStyle = `rgba(138, 134, 120, ${star.a * twinkle})`;
      ctx.fillRect(star.x * width, star.y * height, 1.2, 1.2);
    }
  }

  _drawClaimWalls(ctx, width, height) {
    ctx.save();
    ctx.strokeStyle = 'rgba(5, 5, 5, 0.92)';
    ctx.lineWidth = 14;
    ctx.strokeRect(-4, -4, width + 8, height + 8);
    ctx.strokeStyle = 'rgba(214, 255, 58, 0.22)';
    ctx.lineWidth = 5;
    ctx.strokeRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(232, 228, 216, 0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, width - 1, height - 1);
    ctx.strokeStyle = 'rgba(214, 255, 58, 0.28)';
    ctx.lineWidth = 1;
    const tick = 6;
    const step = 40;
    ctx.beginPath();
    for (let x = step; x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, tick);
      ctx.moveTo(x, height);
      ctx.lineTo(x, height - tick);
    }
    for (let y = step; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(tick, y);
      ctx.moveTo(width, y);
      ctx.lineTo(width - tick, y);
    }
    ctx.stroke();
    const b = Math.min(22, width * 0.055);
    ctx.strokeStyle = '#d6ff3a';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'square';
    const corners = [
      [0, 0, 1, 1],
      [width, 0, -1, 1],
      [0, height, 1, -1],
      [width, height, -1, -1]
    ];
    for (const [x, y, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(x + sx * b, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + sy * b);
      ctx.stroke();
      ctx.fillStyle = '#d6ff3a';
      ctx.fillRect(x + sx * 3 - 1.5, y + sy * 3 - 1.5, 3, 3);
    }
    ctx.restore();
  }

  _drawStars(ctx, width, height, reduced) {
    const t = this.engine.elapsed;
    for (const star of this.engine.stars) {
      const twinkle = reduced ? 1 : 0.55 + 0.45 * Math.sin(t * (star.layer ? 1.4 : 2.1) + star.p);
      const drift = reduced || !star.layer ? 0 : Math.sin(t * 0.05 + star.p) * 6;
      ctx.fillStyle = `rgba(232, 228, 216, ${star.a * twinkle * 0.7})`;
      ctx.fillRect(star.x * width + drift, star.y * height, star.r + star.layer, star.r + star.layer);
    }
  }

  _drawNebula(ctx, width, height, reduced) {
    if (reduced) {
      return;
    }
    this._ensureCache(ctx, width, height);
    const drift = Math.sin(this.engine.elapsed * 0.07);
    for (const cloud of this._cache.nebula) {
      ctx.save();
      ctx.translate(drift * 8, 0);
      ctx.fillStyle = cloud.fill;
      ctx.beginPath();
      ctx.arc(cloud.x, cloud.y, cloud.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawVignette(ctx, width, height) {
    this._ensureCache(ctx, width, height);
    ctx.fillStyle = this._cache.vignette;
    ctx.fillRect(0, 0, width, height);
  }

  _drawScan(ctx, width, height, reduced) {
    ctx.fillStyle = 'rgba(214, 255, 58, 0.018)';
    for (let y = 0; y < height; y += 3) {
      ctx.fillRect(0, y, width, 1);
    }
    if (reduced) {
      return;
    }
    const y = ((this.engine.elapsed * 46) % (height + 36)) - 18;
    const g = ctx.createLinearGradient(0, y - 10, 0, y + 10);
    g.addColorStop(0, 'rgba(214, 255, 58, 0)');
    g.addColorStop(0.5, 'rgba(214, 255, 58, 0.07)');
    g.addColorStop(1, 'rgba(214, 255, 58, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y - 10, width, 20);
  }

  _drawSectorTint(ctx, width, height) {
    const tint = this.engine.stats.sector?.tint;
    if (!tint) {
      return;
    }
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, width, height);
  }

  _drawGrid(ctx, width, height) {
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(214, 255, 58, 0.045)';
    ctx.beginPath();
    for (let x = 0; x <= width; x += 20) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += 20) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(214, 255, 58, 0.1)';
    ctx.beginPath();
    for (let x = 0; x <= width; x += 80) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += 80) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(214, 255, 58, 0.28)';
    for (let y = 0; y <= height; y += 40) {
      for (let x = 0; x <= width; x += 40) {
        ctx.fillRect(x - 0.5, y - 3, 1, 6);
        ctx.fillRect(x - 3, y - 0.5, 6, 1);
      }
    }
  }

  _drawApproach(ctx, width, height) {
    const depot = this.engine.depot();
    ctx.save();
    ctx.strokeStyle = 'rgba(214, 255, 58, 0.18)';
    ctx.setLineDash([4, 7]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(depot.x, 8);
    ctx.lineTo(depot.x, depot.y - depot.h * 0.5 - 18);
    ctx.stroke();
    ctx.setLineDash([]);
    const chev = Atlas.chevron;
    for (let y = 36; y < depot.y - 28; y += 28) {
      ctx.globalAlpha = 0.28 + 0.12 * Math.sin(this.engine.elapsed * 2.2 + y * 0.04);
      ctx.drawImage(chev, depot.x - 24, y - 12, 48, 24);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  _drawDepot(ctx) {
    const engine = this.engine;
    const depot = engine.depot();
    const pulse = engine.depotPulse > 0 ? engine.depotPulse / 0.45 : 0;
    const x = depot.x - depot.w / 2;
    const y = depot.y - depot.h / 2;
    const zone = engine.stats.depotRadius || 28;

    ctx.save();
    ctx.strokeStyle = `rgba(255, 159, 26, ${0.12 + pulse * 0.35})`;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.arc(depot.x, depot.y, zone, Math.PI, 0);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = `rgba(214, 255, 58, ${0.05 + pulse * 0.2})`;
    ctx.fillRect(x - 14, y - 14, depot.w + 28, depot.h + 28);

    ctx.fillStyle = pattern(ctx, Atlas.hazard);
    ctx.fillRect(x - 4, y - 7, depot.w + 8, 6);

    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(x, y, depot.w, depot.h);
    ctx.fillStyle = pattern(ctx, Atlas.carbon);
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x + 2, y + 2, depot.w - 4, depot.h - 4);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = pulse > 0 ? '#ff9f1a' : '#d6ff3a';
    ctx.lineWidth = 1.8 + pulse * 1.6;
    ctx.strokeRect(x, y, depot.w, depot.h);

    ctx.fillStyle = '#ff9f1a';
    ctx.fillRect(x + 8, y + depot.h - 5, depot.w - 16, 3);
    ctx.fillStyle = pulse > 0 ? '#ff9f1a' : '#d6ff3a';
    ctx.fillRect(x + 6, y + 4, 5, 5);
    ctx.fillRect(x + depot.w - 11, y + 4, 5, 5);

    if (pulse > 0) {
      ctx.globalCompositeOperation = 'lighter';
      stampGlow(ctx, Atlas.payGlow, depot.x, depot.y, 90 + pulse * 40, 70);
      ctx.globalCompositeOperation = 'source-over';
    }

    ctx.fillStyle = '#e8e4d8';
    ctx.font = '800 11px ui-monospace, SFMono-Regular, Menlo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAD', depot.x, depot.y - 1);
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }

  _drawBolts(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const bolt of this.engine.bolts) {
      const nx = Math.cos(bolt.angle);
      const ny = Math.sin(bolt.angle);
      const px = -ny;
      const py = nx;
      const len = 30;
      const tail = 6;
      const x0 = bolt.x - nx * len;
      const y0 = bolt.y - ny * len;
      const crit = Boolean(bolt.payload?.crit);
      const glow = crit ? Atlas.glow : Atlas.hotGlow;
      stampGlow(ctx, glow, bolt.x, bolt.y, 46, 32);
      stampGlow(ctx, glow, (bolt.x + x0) / 2, (bolt.y + y0) / 2, 30, 20);
      ctx.strokeStyle = crit ? 'rgba(180, 255, 90, 0.28)' : 'rgba(255, 110, 50, 0.28)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(bolt.x + nx * 4, bolt.y + ny * 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bolt.x + nx * 3, bolt.y + ny * 3);
      ctx.lineTo(bolt.x + px * 2.4, bolt.y + py * 2.4);
      ctx.lineTo(x0 + px * tail, y0 + py * tail);
      ctx.lineTo(x0 - px * tail, y0 - py * tail);
      ctx.lineTo(bolt.x - px * 2.4, bolt.y - py * 2.4);
      ctx.closePath();
      ctx.fillStyle = crit ? 'rgba(214, 255, 58, 0.35)' : 'rgba(255, 80, 48, 0.38)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bolt.x + nx * 2.2, bolt.y + ny * 2.2);
      ctx.lineTo(x0 + px * 0.8, y0 + py * 0.8);
      ctx.lineTo(x0 - px * 0.8, y0 - py * 0.8);
      ctx.closePath();
      ctx.fillStyle = crit ? '#f5ffc8' : '#fff4e8';
      ctx.fill();
    }
    ctx.restore();
  }

  _drawSparks(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const spark of this.engine.sparks) {
      const t = 1 - spark.age / spark.life;
      const s = Math.max(1.2, spark.r * 2.4 * t);
      stampGlow(ctx, spark.color === '#ff9f1a' ? Atlas.payGlow : Atlas.glow, spark.x, spark.y, s * 6, s * 6);
      ctx.globalAlpha = Math.max(0, t);
      ctx.fillStyle = spark.color;
      ctx.fillRect(spark.x - s * 0.35, spark.y - s * 0.35, s * 0.7, s * 0.7);
    }
    ctx.restore();
  }

  _drawRipples(ctx) {
    for (const ripple of this.engine.ripples) {
      const t = ripple.age / ripple.life;
      const s = 6 + t * 26;
      ctx.strokeStyle = `rgba(214, 255, 58, ${0.55 * (1 - t)})`;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(ripple.x - s, ripple.y - s, s * 2, s * 2);
      ctx.strokeStyle = `rgba(214, 255, 58, ${0.2 * (1 - t)})`;
      ctx.strokeRect(ripple.x - s - 3, ripple.y - s - 3, s * 2 + 6, s * 2 + 6);
    }
  }

  _drawFloating(ctx) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, sans-serif';
    for (const item of this.engine.floatingTexts) {
      ctx.globalAlpha = Math.max(0, 1 - item.age / item.life);
      ctx.fillStyle = item.color;
      ctx.fillText(item.text, item.x, item.y);
    }
    ctx.globalAlpha = 1;
  }
}
