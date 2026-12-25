// 遊戲規則：建局、每步推進、出怪、俠客攻擊、勝負。不碰畫面，發生的事丟進 g.ev 讓畫面去演。
import * as C from './config.js?v=97adb373';
import { detect, dist, inside, center } from './formation.js?v=97adb373';
import { formStep, FORM_SRC } from './formfx.js?v=97adb373';

export function newGame(rng = Math.random) {
  const g = {
    rng, t: 0, state: 'tutorial', wave: 0, waveT: 0, queue: [], en: [], shots: [], eshots: [], waves: [], booms: [], ev: [],
    wall: C.WALL_HP, wallMax: C.WALL_HP, qi: C.QI.max, xp: 0, level: 0, picks: 0, lv: {}, learned: { sancai: true }, evo: null,
    form: null, formT: 0, drag: null, uid: 1, kills: 0, seen: {}, stat: {}, burstCd: 0, healT: 0, taught: 0,
    heroes: C.HEROES.map((h) => ({ ...h, max: h.hp, tx: h.x, ty: h.y, cdT: h.cd * 0.5, down: 0, n: 0, act: 0, face: 1, moving: 0 })),
  };
  return g;
}
export const L = (g, id) => g.lv[id] || 0;
export const qiMax = (g) => C.QI.max + 35 * L(g, 'qi');
const alive = (g) => g.heroes.filter((h) => h.down <= 0);
const heroMul = (g) => (1 + 0.15 * L(g, 'power')) * (g.evo === 'demon' ? 1.7 : g.evo === 'saint' ? 1.25 : 1);

export function moveHero(g, h, x, y) {
  h.tx = Math.max(C.BOUND.x0, Math.min(C.BOUND.x1, x));
  h.ty = Math.max(C.BOUND.y0, Math.min(C.BOUND.y1, y));
}
export const preview = (g) => detect(alive(g).map((h) => ({ x: h.tx, y: h.ty, id: h.id })), g.learned);

// ---- 傷害 ----
export function hit(g, e, d, src, o = {}) {
  if (e.dead) return;
  const form = FORM_SRC.has(src);
  if (e.type === 'ghost' && !form) d *= 0.2;
  if (e.type === 'shielder' && src === 'archer') d *= 0.35;
  const crit = g.rng() < 0.1; if (crit) d *= 2;
  e.hp -= d; e.flash = 0.1; g.stat[src] = (g.stat[src] || 0) + Math.min(d, e.hp + d);
  if (o.slow) { e.slow = Math.max(e.slow, o.slow); e.slowK = o.k ?? 0.5; }
  if (o.kb && !e.boss) { e.vx += o.kb.x; e.vy += o.kb.y; }
  g.ev.push({ t: 'hit', x: e.x, y: e.y - e.h * 0.4, d, crit, src });
  if (e.hp <= 0) { if (src === 'slash') g.qi = Math.min(qiMax(g), g.qi + C.QI.refund); kill(g, e); }   // 斬殺回真氣：掃得準就能一直掃
}
function kill(g, e) {
  e.dead = true; g.kills++;
  g.xp += e.xp;
  g.ev.push({ t: 'kill', x: e.x, y: e.y, type: e.type, h: e.h, boss: e.boss });
  if (e.type === 'splitter') for (const s of [-1, 1]) { const b = spawn(g, 'beetle', e.x + s * 26, e.y); b.hp = b.max *= 0.6; b.xp = 0.5; b.h = 46; }
  if (e.type === 'bomber') g.booms.push({ x: e.x, y: e.y, r: 95, d: 34 * (1 + 0.2 * g.wave), src: 'bomb' });
  else if (g.evo === 'demon' && g.rng() < 0.45) g.booms.push({ x: e.x, y: e.y, r: 78, d: 16 + 4 * g.wave, src: 'demon' });
}
function hurtHero(g, h, d) {
  if (h.down > 0) return;
  h.hp -= d * (g.evo === 'demon' ? 1.5 : 1); h.hurt = 0.25;
  if (h.hp <= 0) { h.hp = 0; h.down = C.REVIVE; g.ev.push({ t: 'down', h }); }
}
function hurtWall(g, d) {
  g.wall -= d; g.ev.push({ t: 'wall', d });
  if (g.wall <= 0) { g.wall = 0; g.state = 'lose'; g.ev.push({ t: 'lose' }); }
}

// ---- 出怪 ----
function spawn(g, type, x, y) {
  const b = C.ENEMIES[type], w = Math.max(0, g.wave - 1), k = 1 + C.SCALE.hp * w + C.SCALE.hp2 * w * w;
  const e = { ...b, id: g.uid++, type, x: x ?? 60 + g.rng() * 600, y: y ?? (b.boss ? 345 : 205 - g.rng() * 25), hp: b.hp * k, dmg: b.dmg * (1 + C.SCALE.dmg * w), slow: 0, slowK: 1, vx: 0, vy: 0, cd: 0.4, lineCd: 0, flash: 0, ph: g.rng() * 6, sumT: 7 };
  e.max = e.hp; g.en.push(e);
  if (C.TIPS[type] && !g.seen[type]) { g.seen[type] = 1; g.ev.push({ t: 'tip', s: C.TIPS[type] }); }
  if (b.boss) g.ev.push({ t: 'boss', type });
  return e;
}
export function startWave(g) {
  g.wave++; g.waveT = 0; g.state = 'play';
  const w = C.WAVES[g.wave - 1]; g.queue = [];
  for (const [type, n] of Object.entries(w.e)) for (let i = 0; i < n; i++) {
    const boss = C.ENEMIES[type].boss;
    g.queue.push({ type, at: boss ? w.t * 0.45 : ((i + g.rng() * 0.9) / n) * w.t });
  }
  g.queue.sort((a, b) => a.at - b.at);
  g.ev.push({ t: 'wave', n: g.wave });
}

// ---- 俠客自動攻擊 ----
function attack(g, h) {
  const reach = h.range * (h.id === 'fox' ? 1 + 0.25 * L(g, 'leap') : 1);
  let list = g.en.filter((e) => !e.dead && e.y > 200 && dist(h, e) - e.r < reach);
  if (h.id === 'archer') list = list.filter((e) => e.type !== 'ghost').concat(list.filter((e) => e.type === 'ghost'));
  if (!list.length) return false;
  const near = (a, b) => (b.y - a.y) || (a.id - b.id);              // 最靠近城牆的先打
  const m = heroMul(g); let tgt;
  if (h.id === 'archer') {
    const real = list.filter((e) => e.type !== 'ghost'); const s = (real.length ? real : list).sort(near);
    const n = 1 + L(g, 'multi'); tgt = s[0];
    for (let i = 0; i < n; i++) {
      const e = s[i % s.length], a = Math.atan2(e.y - e.h * 0.35 - (h.y - 50), e.x - h.x) + (i >= s.length ? (i - 1) * 0.12 : 0);
      g.shots.push({ k: 'arrow', x: h.x, y: h.y - 50, vx: Math.cos(a) * 1100, vy: Math.sin(a) * 1100, a, d: h.dmg * m * (1 + 0.25 * L(g, 'pierce')), pierce: L(g, 'pierce'), hit: new Set(), life: 0.9 });
    }
  } else if (h.id === 'mage') {
    h.n++; tgt = list[0]; let best = -1;                            // 挑怪最密的地方
    for (const e of list) { let c = 0; for (const o of g.en) if (Math.abs(o.x - e.x) < 85 && Math.abs(o.y - e.y) < 85) c++; if (c > best) { best = c; tgt = e; } }
    const f = L(g, 'frost'), mt = L(g, 'meteor') && h.n % (6 - L(g, 'meteor')) === 0;
    if (mt) g.shots.push({ k: 'meteor', x: tgt.x, y: tgt.y, wait: 0.45, r: 120, d: h.dmg * 3.2 * m });
    else g.shots.push({ k: 'orb', x: h.x, y: h.y - 70, tx: tgt.x, ty: tgt.y - 20, sp: 620, r: 72 * (1 + 0.2 * f), d: h.dmg * m * (1 + 0.35 * f) });
  } else if (h.id === 'druid') {
    const s = list.sort(near), n = 1 + L(g, 'thorn'); tgt = s[0];
    for (const e of s.slice(0, n)) { hit(g, e, h.dmg * m * (1 + 0.3 * L(g, 'thorn')), 'druid', { slow: 1.4, k: e.boss ? 0.75 : 0.25 }); g.ev.push({ t: 'vine', x: e.x, y: e.y }); }
  } else {
    const s = list.sort((a, b) => dist(h, a) - dist(h, b)); tgt = s[0];
    for (const e of s.slice(0, 4)) { const q = dist(h, e) || 1; hit(g, e, h.dmg * m * (1 + 0.45 * L(g, 'claw')), 'fox', { kb: { x: ((e.x - h.x) / q) * 90, y: ((e.y - h.y) / q) * 90 } }); }
    g.ev.push({ t: 'claw', x: tgt.x, y: tgt.y - 20, a: Math.atan2(tgt.y - h.y, tgt.x - h.x) });
  }
  h.face = tgt.x >= h.x ? 1 : -1; h.act = 0.32; g.ev.push({ t: 'atk', id: h.id });
  return true;
}
function heroesStep(g, dt) {
  let moved = 0;
  for (const h of g.heroes) {
    h.act -= dt; h.hurt = (h.hurt || 0) - dt;
    if (h.down > 0) { h.down -= dt; if (h.down <= 0) { h.hp = h.max * 0.6; g.ev.push({ t: 'up', h }); } h.moving = 0; continue; }
    const d = Math.hypot(h.tx - h.x, h.ty - h.y);
    h.dx = 0; h.dy = 0;
    if (d > 1) {
      const s = Math.min(d, C.MOVE_SPEED * dt / (g.drag ? C.FOCUS : 1));      // 凝神時俠客照正常速度跑，跟得上手指
      h.dx = ((h.tx - h.x) / d) * s; h.dy = ((h.ty - h.y) / d) * s; h.x += h.dx; h.y += h.dy; moved += s; h.moving = 0.12;
      if (Math.abs(h.dx) > 0.5) h.face = Math.sign(h.dx);
    } else h.moving -= dt;
    const f = g.form, eye = f && f.eye === h;
    h.cdT -= dt * (eye ? 1.5 : 1);
    if (h.cdT <= 0) h.cdT = attack(g, h) ? h.cd : 0.1;
  }
  if (moved) g.qi = Math.max(0, g.qi - moved * C.QI.perPx);
  else g.qi = Math.min(qiMax(g), g.qi + dt * C.QI.regen * (1 + 0.3 * L(g, 'qi')) * (g.evo === 'saint' ? 2 : 1));
  if (L(g, 'heal') && (g.healT += dt) > 4) {
    g.healT = 0; const n = L(g, 'heal');
    for (const h of alive(g)) h.hp = Math.min(h.max, h.hp + 5 * n);
    g.wall = Math.min(g.wallMax, g.wall + 4 * n); g.ev.push({ t: 'heal' });
  }
}

// ---- 飛行物與爆炸 ----
export function blast(g, x, y, r, d, src, o) { for (const e of g.en) if (!e.dead && Math.hypot(e.x - x, e.y - 15 - y) < r + e.r * 0.6) hit(g, e, d, src, o); }
function shotsStep(g, dt) {
  for (const s of g.shots) {
    if (s.k === 'arrow') {
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      for (const e of g.en) if (!e.dead && !s.dead && !s.hit.has(e.id) && Math.hypot(e.x - s.x, e.y - e.h * 0.35 - s.y) < e.r + 12) {
        s.hit.add(e.id); hit(g, e, s.d, 'archer'); if (s.pierce-- <= 0) s.dead = true;
      }
      if (s.life <= 0) s.dead = true;
    } else if (s.k === 'orb') {
      const d = Math.hypot(s.tx - s.x, s.ty - s.y), m = s.sp * dt;
      if (d <= m) { s.dead = true; blast(g, s.tx, s.ty, s.r, s.d, 'mage', { slow: 0.8, k: 0.6 }); g.ev.push({ t: 'ice', x: s.tx, y: s.ty, r: s.r }); }
      else { s.x += ((s.tx - s.x) / d) * m; s.y += ((s.ty - s.y) / d) * m; }
    } else if ((s.wait -= dt) <= 0) { s.dead = true; blast(g, s.x, s.y, s.r, s.d, 'mage'); g.ev.push({ t: 'meteor', x: s.x, y: s.y, r: s.r }); }
  }
  for (const s of g.eshots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; if (s.life <= 0) s.dead = true;
    if (!s.back && g.form?.type === 'taiji' && inside(s, g.form.pts)) { s.back = true; s.vx *= -1.6; s.vy *= -1.6; s.life = 1.5; g.ev.push({ t: 'reflect', x: s.x, y: s.y }); }
    if (s.back) { for (const e of g.en) if (!e.dead && !s.dead && Math.hypot(e.x - s.x, e.y - 25 - s.y) < e.r + 10) { hit(g, e, 40, 'taiji'); s.dead = true; } }
    else {
      for (const h of alive(g)) if (!s.dead && Math.hypot(h.x - s.x, h.y - 40 - s.y) < 34) { hurtHero(g, h, s.d); s.dead = true; }
      if (!s.dead && s.y > C.WALL_Y && s.wall) { s.dead = true; hurtWall(g, s.d); }
    }
  }
  const bs = g.booms; g.booms = [];                                 // 連鎖爆炸留到下一步，避免一瞬間炸光
  for (const b of bs) { blast(g, b.x, b.y, b.r, b.d, b.src); g.ev.push({ t: 'boom', x: b.x, y: b.y, r: b.r, k: b.src }); }
  g.shots = g.shots.filter((s) => !s.dead); g.eshots = g.eshots.filter((s) => !s.dead);
}

// ---- 怪 ----
function enemiesStep(g, dt) {
  const hs = alive(g).filter((h) => h.y < C.WALL_Y - 5);             // 牆後面的俠客近戰打不到
  const f = g.form, ty = f?.type === 'taiji' ? f : null, c = ty && center(ty.pts);
  for (const e of g.en) {
    if (e.dead) continue;
    e.flash -= dt; e.slow -= dt; e.cd -= dt; e.atk = (e.atk || 0) - dt;
    let k = e.slow > 0 ? e.slowK : 1;
    e.inTaiji = ty && inside(e, ty.pts);
    if (e.inTaiji) { k *= e.boss ? 0.75 : C.FORM.taiji.slow; const q = dist(e, c); if (q > 30 && !e.boss) { e.x += ((c.x - e.x) / q) * 26 * dt; e.y += ((c.y - e.y) / q) * 26 * dt; } }
    e.x += e.vx * dt; e.y += e.vy * dt; const dr = Math.exp(-7 * dt); e.vx *= dr; e.vy *= dr;
    let t = null, best = 62;
    for (const h of hs) { const q = dist(h, e) - e.r; if (q < best) { best = q; t = h; } }
    if (e.shoot && e.cd <= 0 && e.y > 260) {
      const v = alive(g).sort((a, b) => dist(a, e) - dist(b, e))[0], far = !v || dist(v, e) > e.shoot + 160;
      const tx = far ? e.x : v.x, yy = far ? C.WALL_Y + 20 : v.y - 40, q = Math.hypot(tx - e.x, yy - e.y) || 1;
      if (q < e.shoot + 160) { g.eshots.push({ x: e.x, y: e.y - 30, vx: ((tx - e.x) / q) * 330, vy: ((yy - e.y) / q) * 330, d: e.dmg, life: 2, wall: far }); e.cd = 2.2; e.atk = 0.4; }
    }
    if (e.summon && (e.sumT -= dt) <= 0) { e.sumT = 8; for (let i = 0; i < e.summon; i++) spawn(g, i % 2 ? 'runner' : 'beetle', e.x + (i - 2.5) * 42, e.y - 20); g.ev.push({ t: 'roar', x: e.x, y: e.y }); }
    const v = (e.y < 330 && !e.boss ? Math.max(170, e.spd * 2.2) : e.spd) * k * dt;          // 遠處快步進場，進到陣前才放慢
    if (t && best > 26) { const q = dist(t, e) || 1; e.x += ((t.x - e.x) / q) * v; e.y += ((t.y - e.y) / q) * v; }
    else if (t) { if (e.cd <= 0) { e.cd = 1; e.atk = 0.35; hurtHero(g, t, e.dmg); } }
    else if (e.y < C.WALL_Y - 12) { e.y += v; e.x += Math.sin(g.t * 1.3 + e.ph) * 12 * dt; }
    else if (e.cd <= 0) { e.cd = 1; e.atk = 0.35; hurtWall(g, e.dmg * 0.8); if (e.type === 'bomber') { e.hp = 0; kill(g, e); } if (g.state !== 'play') return; }
    e.x = Math.max(e.r, Math.min(C.W - e.r, e.x)); e.y = Math.max(150, Math.min(C.WALL_Y - 8, e.y));
  }
  const a = g.en;                                                    // 互相推開，不要全疊在一起
  for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
    const dx = a[j].x - a[i].x, m = (a[i].r + a[j].r) * 0.72; if (dx > m || dx < -m) continue;
    const dy = a[j].y - a[i].y; if (dy > m || dy < -m) continue;
    const q = Math.hypot(dx, dy) || 0.1; if (q >= m) continue;
    const p = ((m - q) / q) * 0.12, wi = a[i].boss ? 0 : 1, wj = a[j].boss ? 0 : 1;
    a[i].x -= dx * p * wi; a[i].y -= dy * p * wi * 0.6; a[j].x += dx * p * wj; a[j].y += dy * p * wj * 0.6;
  }
}

// ---- 主迴圈：dt 是真實秒數，拖曳時裡面會變慢 ----
export function step(g, real) {
  if (g.state !== 'play' && g.state !== 'tutorial') return;
  const dt = real * (g.drag ? C.FOCUS : 1);
  g.t += dt;
  heroesStep(g, dt);
  const before = g.form?.type;
  g.form = detect(alive(g), g.learned);
  g.burstCd -= dt;
  if (g.form && g.form.type !== before) { g.formT = 0; if (g.burstCd <= 0) { g.burstCd = 3; g.ev.push({ t: 'form', type: g.form.type }); } }
  if (!g.form && before) g.ev.push({ t: 'break' });
  if (g.state === 'tutorial') { if (g.form && !g.drag) startWave(g); return; }
  g.waveT += dt;
  while (g.queue.length && g.queue[0].at <= g.waveT) spawn(g, g.queue.shift().type);
  formStep(g, dt);
  shotsStep(g, dt);
  enemiesStep(g, dt);
  g.en = g.en.filter((e) => !e.dead);
  if (g.state !== 'play') return;
  while (g.xp >= C.xpNeed(g.level)) { g.xp -= C.xpNeed(g.level); g.level++; g.picks++; }
  if (!g.queue.length && !g.en.length) {
    if (g.wave >= C.WAVES.length) { g.state = 'win'; g.ev.push({ t: 'win' }); return; }
    if (g.wave === C.EVOLVE_AFTER && !g.evo) { g.state = 'evolve'; return; }
    g.wall = Math.min(g.wallMax, g.wall + 15); startWave(g);
  } else if (!g.queue.length && g.en.length <= 3 && g.wave < C.WAVES.length && g.wave !== C.EVOLVE_AFTER && !g.en.some((e) => e.boss)) startWave(g);
  if (g.picks > 0) g.state = 'pick';
}

// ---- 三選一 ----
export function rollCards(g) {
  const ok = C.CARDS.filter((c) => L(g, c.id) < c.max && (!c.form || g.learned[c.form]));
  const out = [], learn = ok.filter((c) => c.learn);
  if (learn.length && (g.level === 2 || g.level >= 5)) out.push(learn[Math.floor(g.rng() * learn.length)]);   // 新陣法保證早點拿得到
  const rest = ok.filter((c) => !c.learn);
  while (out.length < 3 && rest.length) out.push(rest.splice(Math.floor(g.rng() * rest.length), 1)[0]);
  return out.sort(() => g.rng() - 0.5);
}
export function takeCard(g, c) {
  g.lv[c.id] = L(g, c.id) + 1;
  if (c.learn) g.learned[c.learn] = true;
  if (c.id === 'wall') { g.wallMax += 70; g.wall = Math.min(g.wallMax, g.wall + 120); }
  if (c.id === 'leap') { const h = g.heroes[3]; h.max += 42; h.hp = Math.min(h.max, h.hp + 60); }
  g.picks--; if (g.picks <= 0) g.state = 'play';
}
export function evolve(g, id) { g.evo = id; for (const h of g.heroes) { h.hp = h.max; h.down = 0; } startWave(g); }
