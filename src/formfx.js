// 陣法的效果：陣線傷害、拖曳斬擊、落劍、太極震盪、雷浪。
import * as C from './config.js?v=97adb373';
import { inside, segDist } from './formation.js?v=97adb373';
import { hit, L } from './sim.js?v=97adb373';

export const FORM_SRC = new Set(['sancai', 'taiji', 'snake', 'slash', 'bomb', 'demon']);

export function formMul(g) {
  const f = g.form; if (!f) return 0;
  return f.mul * (g.evo === 'saint' ? 1.9 : 1) * (f.eye ? 1.25 + 0.2 * L(g, 'eye') : 1);
}
function lines(g, f, m) {
  const D = C.FORM[f.type];
  for (const [a, b] of f.segs) {
    const mv = (a.moving > 0 || b.moving > 0) && g.qi > 1;           // 有人在跑而且還有真氣：陣線變成斬擊
    const w = mv ? 42 : 20;
    for (const e of g.en) {
      if (e.dead || (mv ? (e.slashCd || 0) : e.lineCd) > g.t || segDist({ x: e.x, y: e.y - e.h * 0.25 }, a, b) > e.r + w) continue;
      if (mv) e.slashCd = g.t + 0.14; else e.lineCd = g.t + 0.3;
      if (mv) {
        const vx = ((a.dx || 0) + (b.dx || 0)), vy = ((a.dy || 0) + (b.dy || 0)), q = Math.hypot(vx, vy) || 1;
        hit(g, e, D.line * m * C.QI.slash * (1 + 0.45 * L(g, 'slash')), 'slash', { kb: { x: (vx / q) * 170, y: Math.min(0, vy / q) * 170 } });
        g.ev.push({ t: 'slash', x: e.x, y: e.y - e.h * 0.35, a: Math.atan2(b.y - a.y, b.x - a.x) });
      } else hit(g, e, D.line * m, f.type, f.type === 'snake' ? { kb: { x: 0, y: -330 } } : {});
    }
  }
}
export function formStep(g, dt) {
  for (const w of g.waves) {                                         // 長蛇陣放出去的雷浪
    w.x += w.nx * 520 * dt; w.y += w.ny * 520 * dt; w.life -= dt;
    const a = { x: w.x + w.ax, y: w.y + w.ay }, b = { x: w.x - w.ax, y: w.y - w.ay };
    for (const e of g.en) if (!e.dead && !w.hit.has(e.id) && segDist({ x: e.x, y: e.y - 15 }, a, b) < e.r + 16) { w.hit.add(e.id); hit(g, e, w.d, 'snake', { kb: { x: w.nx * 200, y: w.ny * 200 } }); }
  }
  g.waves = g.waves.filter((w) => w.life > 0);
  const f = g.form; if (!f) return;
  const m = formMul(g), D = C.FORM[f.type];
  lines(g, f, m);
  g.formT += dt;
  if (f.type === 'sancai' && g.formT >= D.every) {
    g.formT = 0;
    const list = g.en.filter((e) => !e.dead && inside(e, f.pts));
    const n = D.n + L(g, 'sword') + (g.evo === 'saint' ? 1 : 0);
    for (let i = 0; i < n && list.length; i++) {
      const e = list[Math.floor(g.rng() * list.length)];
      g.ev.push({ t: 'sword', x: e.x, y: e.y }); hit(g, e, D.sword * m, 'sancai');
    }
  } else if (f.type === 'taiji' && g.formT >= D.every) {
    g.formT = 0;
    for (const e of g.en) if (!e.dead && inside(e, f.pts)) hit(g, e, D.pulse * m * (1 + 0.45 * L(g, 'yinyang')), 'taiji');
    for (const h of f.pts) h.hp = Math.min(h.max, h.hp + 4);
    g.ev.push({ t: 'pulse' });
  } else if (f.type === 'snake' && g.formT >= D.every / (1 + 0.15 * L(g, 'tide'))) {
    g.formT = 0;
    const a = f.pts[0], b = f.pts[f.pts.length - 1], len = Math.hypot(b.x - a.x, b.y - a.y);
    let nx = (b.y - a.y) / len, ny = -(b.x - a.x) / len; const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    let side = 0; for (const e of g.en) side += Math.sign((e.x - cx) * nx + (e.y - cy) * ny);   // 往怪多的那一側放
    if (side < 0) { nx = -nx; ny = -ny; }
    g.waves.push({ x: cx, y: cy, nx, ny, ax: (b.x - a.x) / 2, ay: (b.y - a.y) / 2, life: 1, d: D.wave * m * (1 + 0.45 * L(g, 'tide')), hit: new Set() });
    g.ev.push({ t: 'tide' });
  }
}
