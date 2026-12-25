// 特效：貼圖爆點、碎屑、飄字、落劍。用物件池重複使用，避免一直新增。
export class Fx {
  constructor(scene) {
    this.s = scene; this.live = []; this.pool = []; this.nums = []; this.npool = [];
    const g = scene.make.graphics({ add: false }); g.fillStyle(0xffffff); g.fillCircle(8, 8, 8); g.generateTexture('dot', 16, 16); g.destroy();
    const c = scene.textures.createCanvas('slash', 256, 64), x = c.getContext(), q = x.createLinearGradient(0, 0, 256, 0);
    q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = q; x.beginPath(); x.moveTo(0, 36); x.quadraticCurveTo(128, -8, 256, 36); x.quadraticCurveTo(128, 26, 0, 36); x.fill(); c.refresh();
  }
  // o：起訖大小 s0→s1、秒數 t、速度 vx vy、重力 g、轉速 spin、延遲 wait
  add(key, x, y, o) {
    if (this.live.length > 260) return null;
    const i = this.pool.pop() || this.s.add.image(0, 0, key);
    i.setTexture(key).setVisible(!o.wait).setPosition(x, y).setRotation(o.rot || 0).setAlpha(1).setDepth(o.depth ?? 2000).setBlendMode(o.add ? 'ADD' : 'NORMAL');
    if (o.tint != null) i.setTint(o.tint); else i.clearTint();
    const p = { i, k: 0, o, t: o.t, wait: o.wait || 0, vx: o.vx || 0, vy: o.vy || 0, asp: i.height / i.width }; this.live.push(p); this.size(p, o.s0); return p;
  }
  size(p, w) { p.i.setDisplaySize(Math.max(1, w), Math.max(1, w * (p.o.asp ?? p.asp))); }
  bits(x, y, n, col, sp = 220, s = 12) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = sp * (0.4 + Math.random() * 0.8); this.add('dot', x, y, { s0: s * (0.6 + Math.random() * 0.7), s1: 1, t: 0.35 + Math.random() * 0.25, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, g: 620, tint: col }); } }
  ring(x, y, r, col) { this.add('ringfx', x, y, { s0: r * 0.5, s1: r * 2.2, t: 0.35, tint: col }); }
  sword(x, y) {
    this.add('fx_sword', x, y - 150, { s0: 24, s1: 24, t: 0.13, vy: 900, rot: Math.PI });
    this.add('fx_sword', x, y - 34, { s0: 24, s1: 24, t: 0.35, wait: 0.13, rot: Math.PI }); this.add('fx_hit', x, y - 10, { s0: 30, s1: 100, t: 0.2, wait: 0.12, add: true });
  }
  num(x, y, v, col, big) {
    if (this.nums.length > 46) return;
    const t = this.npool.pop() || this.s.add.text(0, 0, '', { fontFamily: '"Noto Sans TC",sans-serif', fontStyle: '900', fontSize: '30px', stroke: '#2b1c10', strokeThickness: 6 }).setOrigin(0.5).setDepth(3000);
    t.setText(v).setColor(col).setPosition(x + (Math.random() - 0.5) * 26, y).setVisible(true).setAlpha(1).setScale(big ? 1.25 : 0.72); this.nums.push({ t, k: 0, big });
  }
  update(dt) {
    for (const p of this.live) {
      if (p.wait > 0) { p.wait -= dt; if (p.wait <= 0) p.i.setVisible(true); continue; }
      p.k += dt / p.t; const o = p.o; p.vy += (o.g || 0) * dt; p.i.x += p.vx * dt; p.i.y += p.vy * dt; if (o.spin) p.i.rotation += o.spin * dt;
      const e = 1 - (1 - Math.min(1, p.k)) ** 3; this.size(p, o.s0 + (o.s1 - o.s0) * e); p.i.setAlpha(p.k < 0.55 ? 1 : Math.max(0, (1 - p.k) / 0.45));
    }
    this.live = this.live.filter((p) => { if (p.k < 1) return true; p.i.setVisible(false); this.pool.push(p.i); return false; });
    for (const n of this.nums) { n.k += dt / 0.6; n.t.y -= 70 * dt * (1 - n.k * 0.6); n.t.setAlpha(n.k > 0.6 ? Math.max(0, (1 - n.k) / 0.4) : 1); }
    this.nums = this.nums.filter((n) => { if (n.k < 1) return true; n.t.setVisible(false); this.npool.push(n.t); return false; });
  }
}
