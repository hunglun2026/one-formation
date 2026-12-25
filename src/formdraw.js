// 只畫陣法：陣線、陣內底色、太極圖、雷浪。全部疊在地面上、俠客腳下。
import { FORM } from './config.js?v=97adb373';
import { center } from './formation.js?v=97adb373';

const EVO = { saint: 0xfff2b0, demon: 0xff3b3b };
export function makeTaiji(scene) {                                   // 用 canvas 畫一張太極圖
  const S = 512, t = scene.textures.createCanvas('taiji', S, S), c = t.getContext(), r = 236, m = S / 2;
  const half = (col, a, b) => { c.fillStyle = col; c.beginPath(); c.arc(m, m, r, a, b); c.fill(); };
  const dot = (x, y, q, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); };
  half('#eafaff', -Math.PI / 2, Math.PI / 2); half('#1b4b66', Math.PI / 2, Math.PI * 1.5);
  dot(m, m - r / 2, r / 2, '#eafaff'); dot(m, m + r / 2, r / 2, '#1b4b66'); dot(m, m - r / 2, r / 7, '#1b4b66'); dot(m, m + r / 2, r / 7, '#eafaff');
  c.strokeStyle = '#8fe6ff'; c.lineWidth = 12; c.beginPath(); c.arc(m, m, r, 0, 7); c.stroke(); t.refresh();
}
export class FormDraw {
  constructor(scene) {
    this.s = scene; this.t = 0; this.pop = 0; this.trail = [];
    this.ground = scene.add.graphics().setDepth(3); this.glow = scene.add.graphics().setDepth(4).setBlendMode('ADD');
    this.pre = scene.add.graphics().setDepth(5);
    this.tj = scene.add.image(0, 0, 'taiji').setDepth(3).setVisible(false);
    this.swords = Array.from({ length: 12 }, () => scene.add.image(0, 0, 'fx_sword').setDepth(6).setVisible(false));
  }
  poly(g, p) { g.beginPath(); g.moveTo(p[0].x, p[0].y); for (const q of p.slice(1)) g.lineTo(q.x, q.y); g.closePath(); g.fillPath(); }
  seg(g, a, b, w, col, al) { g.lineStyle(w, col, al); g.lineBetween(a.x, a.y, b.x, b.y); }
  zig(g, a, b, w, col, al, amp) {
    const n = Math.max(3, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 34)); g.lineStyle(w, col, al); g.beginPath(); g.moveTo(a.x, a.y);
    for (let i = 1; i < n; i++) g.lineTo(a.x + ((b.x - a.x) * i) / n + (Math.random() - 0.5) * amp, a.y + ((b.y - a.y) * i) / n + (Math.random() - 0.5) * amp);
    g.lineTo(b.x, b.y); g.strokePath();
  }
  update(g, dt, pre) {
    this.t += dt; this.pop = Math.max(0, this.pop - dt * 2);
    const G = this.ground, A = this.glow, f = g.form; G.clear(); A.clear(); this.pre.clear();
    this.tj.setVisible(false); for (const s of this.swords) s.setVisible(false);
    for (const w of g.waves) {
      const a = { x: w.x + w.ax, y: w.y + w.ay }, b = { x: w.x - w.ax, y: w.y - w.ay }, k = Math.min(1, w.life * 1.6);
      this.seg(G, a, b, 26, FORM.snake.color, 0.25 * k); this.zig(G, a, b, 7, 0x7a2be0, 0.9 * k, 26); this.zig(G, a, b, 3, 0xffffff, k, 26);
    }
    if (pre) {                                                       // 拖曳中：用虛線預告放手後的陣
      const col = FORM[pre.type].color;
      for (const [a, b] of pre.segs) { const n = Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 22); this.pre.lineStyle(5, col, 0.95); for (let i = 0; i < n; i += 2) this.pre.lineBetween(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n, a.x + ((b.x - a.x) * (i + 1)) / n, a.y + ((b.y - a.y) * (i + 1)) / n); }
    }
    if (!f) { this.trail.length = 0; return; }
    const col = FORM[f.type].color, hot = EVO[g.evo] || 0xffffff, mv = g.qi > 1 && f.segs.some(([a, b]) => a.moving > 0 || b.moving > 0), p2 = this.pop;
    if (f.type !== 'snake') { G.fillStyle(col, 0.16 + p2 * 0.35); this.poly(G, f.pts); }
    // 拖曳斬擊的殘影
    if (mv) this.trail.push({ s: f.segs.map(([a, b]) => [{ x: a.x, y: a.y }, { x: b.x, y: b.y }]), a: 1 });
    for (const q of this.trail) { q.a -= dt * 4.5; if (q.a > 0) for (const [a, b] of q.s) { this.seg(A, a, b, 16, col, 0.16 * q.a); this.seg(G, a, b, 9, 0xffffff, 0.22 * q.a); } }
    this.trail = this.trail.filter((q) => q.a > 0);
    if (f.type === 'taiji') {
      const c = center(f.pts), r = Math.sqrt(f.size / Math.PI) * 0.98;
      this.tj.setVisible(true).setPosition(c.x, c.y).setDisplaySize(r * 2, r * 2).setRotation(this.t * 1.1).setAlpha(0.42 + p2 * 0.4);
    }
    const w = mv ? 15 : 8;
    for (const [a, b] of f.segs) {
      this.seg(G, a, b, w + 9 + p2 * 22, 0x3a2a1a, 0.22); this.seg(G, a, b, w + p2 * 14, g.evo === 'demon' ? 0xe02828 : col, 0.95);
      if (f.type === 'snake') { this.zig(G, a, b, 5, 0x7a2be0, 0.9, 30); this.zig(G, a, b, 3, 0xffffff, 0.95, 24); }
      this.seg(G, a, b, w * 0.4, hot, 1);
    }
    if (f.type === 'sancai') {                                       // 飛劍沿著陣線繞行
      const n = 6 + Math.min(6, (g.lv.sword || 0) * 2), per = f.segs.length;
      for (let i = 0; i < n; i++) { const u = ((this.t * (mv ? 1.5 : 0.35) + i / n) % 1) * per, k = Math.floor(u), [a, b] = f.segs[k], v = u - k; this.swords[i].setVisible(true).setPosition(a.x + (b.x - a.x) * v, a.y + (b.y - a.y) * v).setRotation(Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2).setDisplaySize(13, 78); }
    }
  }
}
