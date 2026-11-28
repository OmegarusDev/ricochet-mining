const canvases = {};

function make(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function hash(ix, iy, seed = 0) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function fade(t) {
  return t * t * (3 - 2 * t);
}

function valueNoise(x, y, seed) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = fade(x - x0);
  const fy = fade(y - y0);
  const v00 = hash(x0, y0, seed);
  const v10 = hash(x0 + 1, y0, seed);
  const v01 = hash(x0, y0 + 1, seed);
  const v11 = hash(x0 + 1, y0 + 1, seed);
  return v00 + (v10 - v00) * fx + (v01 - v00) * fy + (v00 - v10 - v01 + v11) * fx * fy;
}

function fbm(x, y, seed, oct = 5) {
  let amp = 0.52;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * valueNoise(x * freq, y * freq, seed + i * 19);
    norm += amp;
    amp *= 0.5;
    freq *= 2.07;
  }
  return sum / norm;
}

function pixels(canvas, fn) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const { width: w, height: h } = canvas;
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const [r, g, b, a] = fn(x, y, w, h);
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
      d[i + 3] = a;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function bakeGrain() {
  const c = make(128, 128);
  return pixels(c, (x, y) => {
    const n = fbm(x / 18, y / 18, 3, 4);
    const spec = hash(x, y, 9) > 0.992 ? 70 : 0;
    const v = 18 + n * 38 + spec;
    return [v, v * 0.98, v * 0.86, 255];
  });
}

function bakeDiamond() {
  const c = make(128, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#121210';
  ctx.fillRect(0, 0, 128, 128);
  const cell = 32;
  for (let y = -cell; y < 160; y += cell) {
    for (let x = -cell; x < 160; x += cell) {
      const ox = (Math.floor(y / cell) & 1) * (cell / 2);
      const cx = x + ox + cell / 2;
      const cy = y + cell / 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 11);
      ctx.lineTo(cx + 14, cy);
      ctx.lineTo(cx, cy + 11);
      ctx.lineTo(cx - 14, cy);
      ctx.closePath();
      const g = ctx.createLinearGradient(cx - 14, cy - 11, cx + 14, cy + 11);
      g.addColorStop(0, '#2a2a24');
      g.addColorStop(0.45, '#161612');
      g.addColorStop(1, '#070706');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(214, 255, 58, 0.07)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy);
      ctx.lineTo(cx, cy - 7);
      ctx.strokeStyle = 'rgba(232, 228, 216, 0.14)';
      ctx.stroke();
    }
  }
  return c;
}

function bakeHazard() {
  const c = make(64, 64);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#d6ff3a';
  ctx.beginPath();
  for (let i = -64; i < 128; i += 16) {
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 10, 0);
    ctx.lineTo(i + 74, 64);
    ctx.lineTo(i + 64, 64);
    ctx.closePath();
  }
  ctx.fill();
  return c;
}

function bakeRock() {
  const c = make(128, 128);
  return pixels(c, (x, y) => {
    const n = fbm(x / 22, y / 22, 21, 5);
    const pit = fbm(x / 7, y / 7, 44, 3);
    const v = 40 + n * 90 - pit * 28;
    const r = v * 0.92;
    const g = v * 0.9;
    const b = v * 0.82;
    return [r, g, b, 70 + n * 90];
  });
}

function bakeGlow() {
  const c = make(64, 64);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 255, 240, 0.95)');
  g.addColorStop(0.18, 'rgba(214, 255, 58, 0.55)');
  g.addColorStop(0.45, 'rgba(214, 255, 58, 0.12)');
  g.addColorStop(1, 'rgba(214, 255, 58, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return c;
}

function bakePayGlow() {
  const c = make(64, 64);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 240, 210, 0.95)');
  g.addColorStop(0.2, 'rgba(255, 159, 26, 0.55)');
  g.addColorStop(0.5, 'rgba(255, 159, 26, 0.12)');
  g.addColorStop(1, 'rgba(255, 159, 26, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return c;
}

function bakeHotGlow() {
  const c = make(64, 64);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 248, 240, 0.95)');
  g.addColorStop(0.18, 'rgba(255, 80, 60, 0.55)');
  g.addColorStop(0.48, 'rgba(255, 59, 48, 0.12)');
  g.addColorStop(1, 'rgba(255, 59, 48, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return c;
}

function bakeChevron() {
  const c = make(48, 24);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 48, 24);
  ctx.strokeStyle = 'rgba(255, 159, 26, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(6, 4);
  ctx.lineTo(24, 12);
  ctx.lineTo(6, 20);
  ctx.moveTo(22, 4);
  ctx.lineTo(40, 12);
  ctx.lineTo(22, 20);
  ctx.stroke();
  return c;
}

function bakeCarbon() {
  const c = make(64, 64);
  return pixels(c, (x, y) => {
    const weave = ((x >> 2) + (y >> 2)) & 1;
    const n = hash(x, y, 5) * 18;
    const v = (weave ? 22 : 14) + n;
    return [v, v, v * 0.92, 255];
  });
}

function bakeWave() {
  const c = make(256, 256);
  return pixels(c, (x, y, w, h) => {
    const n = fbm(x / 48, y / 48, 11, 4);
    const u = x / w + n * 0.18;
    const v = y / h + n * 0.14;
    const w1 = Math.sin(u * Math.PI * 18);
    const w2 = Math.sin(v * Math.PI * 14);
    const w3 = Math.sin((u + v) * Math.PI * 22 + n * 6);
    const m = (w1 * w2 * 0.65 + w3 * 0.35) * 0.5 + 0.5;
    const a = 10 + m * 70;
    return [214, 255, 58, a];
  });
}

function bakeIso() {
  const s = 64;
  const c = make(s, s);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, s, s);
  ctx.strokeStyle = 'rgba(214, 255, 58, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, s / 2);
  ctx.lineTo(s / 2, 0);
  ctx.lineTo(s, s / 2);
  ctx.lineTo(s / 2, s);
  ctx.closePath();
  ctx.moveTo(0, 0);
  ctx.lineTo(s, s);
  ctx.moveTo(s, 0);
  ctx.lineTo(0, s);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(232, 228, 216, 0.08)';
  ctx.strokeRect(0.5, 0.5, s - 1, s - 1);
  return c;
}

export const Atlas = {
  grain: bakeGrain(),
  diamond: bakeDiamond(),
  hazard: bakeHazard(),
  rock: bakeRock(),
  glow: bakeGlow(),
  payGlow: bakePayGlow(),
  hotGlow: bakeHotGlow(),
  chevron: bakeChevron(),
  carbon: bakeCarbon(),
  wave: bakeWave(),
  iso: bakeIso()
};

const patternCache = new WeakMap();

export function pattern(ctx, canvas, repeat = 'repeat') {
  let bag = patternCache.get(ctx);
  if (!bag) {
    bag = new Map();
    patternCache.set(ctx, bag);
  }
  let pat = bag.get(canvas);
  if (!pat) {
    pat = ctx.createPattern(canvas, repeat);
    bag.set(canvas, pat);
  }
  return pat;
}

export function stampGlow(ctx, img, x, y, w, h) {
  ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
}

export function installCssTextures(root = document.documentElement) {
  try {
    root.style.setProperty('--tex-grain', `url(${Atlas.grain.toDataURL('image/png')})`);
    root.style.setProperty('--tex-diamond', `url(${Atlas.diamond.toDataURL('image/png')})`);
    root.style.setProperty('--tex-hazard', `url(${Atlas.hazard.toDataURL('image/png')})`);
    root.style.setProperty('--tex-carbon', `url(${Atlas.carbon.toDataURL('image/png')})`);
  } catch {
    /* data-URL paint is optional */
  }
}
