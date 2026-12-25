// 戰場畫面：把 sim 的狀態畫出來、把 g.ev 演成特效與聲音、處理拖曳。不放規則。
import * as C from './config.js?v=97adb373';
import * as S from './sim.js?v=97adb373';
import { FormDraw, makeTaiji } from './formdraw.js?v=97adb373';
import { Fx } from './fx.js?v=97adb373';
import { sfx, music } from './audio.js?v=97adb373';
import { ART_V } from './version.js?v=97adb373';

const ART = ['bg_0', 'fx_arrow', 'fx_arrow_big', 'fx_sword', 'fx_burst_fire_b', 'fx_burst_water_b', 'fx_burst_wood', 'fx_burst_thunder_b', 'fx_hit', 'fx_meteor_big', 'fx_vine_big',
  'hero', 'hero_idle2', 'hero_shoot_hold', 'hero_release', 'hero_run_c1', 'hero_run_p1', 'hero_run_u1', 'hero_hurt', 'mage_stand', 'mage_blink', 'mage_cast2', 'mage_run1', 'mage_run2', 'mage_hurt',
  'summoner_stand', 'summoner_blink', 'summoner_cast2', 'summoner_run1', 'summoner_run2', 'summoner_hurt', 'beast', 'beast_walk', 'beast_attack'];
for (const e of Object.values(C.ENEMIES)) ART.push(e.art, e.art + '_attack', e.art + '_walk');
const POSE = {
  archer: { idle: ['hero', 'hero_idle2'], run: ['hero_run_c1', 'hero_run_p1', 'hero_run_u1'], atk: ['hero_shoot_hold', 'hero_release'], hurt: 'hero_hurt', h: 122 },
  mage: { idle: ['mage_stand', 'mage_blink'], run: ['mage_run1', 'mage_run2'], atk: ['mage_cast2'], hurt: 'mage_hurt', h: 126 },
  druid: { idle: ['summoner_stand', 'summoner_blink'], run: ['summoner_run1', 'summoner_run2'], atk: ['summoner_cast2'], hurt: 'summoner_hurt', h: 122 },
  fox: { idle: ['beast', 'beast'], run: ['beast_walk', 'beast_attack'], atk: ['beast_attack'], hurt: 'beast', h: 92 },
};
const SRC_COL = { slash: '#fff27a', sancai: '#ffd23d', taiji: '#8fe9ff', snake: '#d9a8ff', bomb: '#ffb05c', demon: '#ff7a6b' };

export class Battle extends Phaser.Scene {
  constructor() { super('battle'); }
  preload() {
    this.load.on('progress', (v) => this.game.hooks.progress(v));
    for (const a of ART) this.load.image(a, `assets/art/${a}.webp?v=${ART_V}`);
  }
  create() {
    this.add.image(C.W / 2, C.H / 2, 'bg_0').setDepth(0);
    makeTaiji(this);
    const r = this.make.graphics({ add: false }); r.lineStyle(9, 0xffffff); r.strokeCircle(64, 64, 58); r.generateTexture('ringfx', 128, 128); r.destroy();
    const s = this.make.graphics({ add: false }); s.fillStyle(0x3a2a1a, 0.3); s.fillEllipse(40, 14, 80, 28); s.generateTexture('shadow', 80, 28); s.destroy();
    this.fd = new FormDraw(this); this.fx = new Fx(this); this.bars = this.add.graphics().setDepth(1900);
    this.guide = this.add.graphics().setDepth(7);
    this.hand = this.add.image(0, 0, 'beast').setAlpha(0.4).setDisplaySize(80, 92).setDepth(8).setVisible(false);
    this.hv = {}; for (const h of C.HEROES) this.hv[h.id] = { sh: this.add.image(0, 0, 'shadow').setDepth(6), im: this.add.image(0, 0, POSE[h.id].idle[0]).setOrigin(0.5, 1) };
    this.ev = new Map(); this.epool = []; this.sv = []; this.stop = 0; this.clock = 0;
    this.input.on('pointerdown', (p) => this.grab(p)); this.input.on('pointermove', (p) => this.pull(p));
    this.input.on('pointerup', () => this.drop()); this.input.on('pointerupoutside', () => this.drop()); this.input.on('gameout', () => this.drop());
    this.game.hooks.ready(this);
  }
  setGame(g) { this.g = g; for (const v of this.ev.values()) this.free(v); this.ev.clear(); this.fd.pop = 0; }

  // ---- 拖曳 ----
  grab(p) {
    const g = this.g; if (!g || this.paused || !['play', 'tutorial'].includes(g.state)) return;
    let best = 100, t = null;
    for (const h of g.heroes) { if (h.down > 0) continue; const d = Math.hypot(p.worldX - h.x, p.worldY - (h.y - 45)); if (d < best) { best = d; t = h; } }
    if (!t) return;
    g.drag = t; this.off = { x: t.x - p.worldX, y: t.y - p.worldY }; sfx('click');
  }
  pull(p) { const g = this.g; if (g?.drag && p.isDown) S.moveHero(g, g.drag, p.worldX + this.off.x, p.worldY + this.off.y); }
  drop() { if (this.g) this.g.drag = null; }

  // ---- 每幀 ----
  update(_, ms) {
    const g = this.g; if (!g) return;
    const dt = Math.min(0.05, ms / 1000); this.clock += dt;
    if (!this.paused) {
      if (this.stop > 0) this.stop -= dt; else { S.step(g, dt / 2); S.step(g, dt / 2); }
      if (g.drag?.down > 0) g.drag = null;
    }
    this.play(g); this.fd.update(g, this.paused ? 0 : dt, g.drag && !this.paused ? S.preview(g) : null);
    this.drawHeroes(g); this.drawEnemies(g, dt); this.drawShots(g); this.drawBars(g); this.drawGuide(g); this.fx.update(this.paused ? 0 : dt);
    this.game.hooks.frame(g, dt);
  }
  fit(im, h) { im.setScale(h / im.height); }
  drawHeroes(g) {
    for (const h of g.heroes) {
      const v = this.hv[h.id], P = POSE[h.id], c = this.clock; let k, y = h.y, rot = 0, hh = P.h;
      if (h.down > 0) { k = P.hurt; rot = 1.35; }
      else if (h.moving > 0) { k = P.run[Math.floor(c * 11) % P.run.length]; y -= Math.abs(Math.sin(c * 17)) * 7; }
      else if (h.hurt > 0) k = P.hurt;
      else if (h.act > 0) k = P.atk[h.act > 0.16 || P.atk.length < 2 ? 0 : 1];
      else { k = P.idle[c % 3.2 < 0.16 ? 1 : 0]; hh *= 1 + Math.sin(c * 3.4 + h.x) * 0.018; }
      if (v.k !== k) { v.im.setTexture(k); v.k = k; }
      this.fit(v.im, hh); v.im.setPosition(h.x, y + 8).setFlipX(h.face < 0).setRotation(rot).setDepth(100 + h.y).setAlpha(h.down > 0 ? 0.5 : 1);
      if (h.hurt > 0.15) v.im.setTint(0xff9a8a); else v.im.clearTint();
      v.sh.setPosition(h.x, h.y + 4).setDisplaySize(g.drag === h ? 104 : 78, g.drag === h ? 36 : 26).setAlpha(0.8);
    }
  }
  free(v) { v.im.setVisible(false); v.sh.setVisible(false); this.epool.push(v); }
  drawEnemies(g, dt) {
    const seen = new Set();
    for (const e of g.en) {
      seen.add(e.id); let v = this.ev.get(e.id);
      if (!v) { v = this.epool.pop() || { im: this.add.image(0, 0, e.art).setOrigin(0.5, 1), sh: this.add.image(0, 0, 'shadow').setDepth(2) }; v.im.setVisible(true).setAlpha(0); v.sh.setVisible(true); v.k = ''; v.a = 0; this.ev.set(e.id, v); }
      const k = e.atk > 0 ? e.art + '_attack' : Math.sin(this.clock * (4 + e.spd * 0.07) + e.ph) > 0 ? e.art + '_walk' : e.art;
      if (v.k !== k) { v.im.setTexture(k); v.k = k; }
      v.a = Math.min(1, v.a + dt * 4);
      const hop = Math.abs(Math.sin(this.clock * (4 + e.spd * 0.07) + e.ph)) * (e.boss ? 3 : 6), sq = e.flash > 0 ? 0.9 : 1;
      this.fit(v.im, e.h * (k.endsWith('_attack') ? 1.06 : 1)); v.im.scaleY *= sq; v.im.scaleX *= 2 - sq;
      v.im.setPosition(e.x, e.y + 8 - hop).setDepth(100 + e.y).setAlpha(v.a * (e.type === 'ghost' ? 0.8 : 1));
      v.sh.setPosition(e.x, e.y + 5).setDisplaySize(e.r * 2.1, e.r * 0.7).setAlpha(v.a * 0.7);
      if (e.flash > 0.04) v.im.setTintFill(0xffffff); else if (e.inTaiji) v.im.setTint(0x9adfff); else if (e.slow > 0) v.im.setTint(0xb8f0b0); else v.im.clearTint();
    }
    for (const [id, v] of this.ev) if (!seen.has(id)) { this.free(v); this.ev.delete(id); }
  }
  drawShots(g) {
    let n = 0; const get = (k, d) => { const i = this.sv[n] || (this.sv[n] = this.add.image(0, 0, k)); n++; return i.setTexture(k).setVisible(true).clearTint().setAlpha(1).setRotation(0).setDepth(d); };
    for (const s of g.shots) {
      if (s.k === 'arrow') get(g.lv.pierce ? 'fx_arrow_big' : 'fx_arrow', 1800).setPosition(s.x, s.y).setRotation(s.a).setDisplaySize(g.lv.pierce ? 110 : 66, g.lv.pierce ? 110 : 9);
      else if (s.k === 'orb') get('fx_burst_water_b', 1800).setPosition(s.x, s.y).setRotation(this.clock * 9).setDisplaySize(66, 66);
      else { const q = Math.max(0, s.wait / 0.45); get('fx_meteor_big', 1850).setPosition(s.x + 240 * q, s.y - 560 * q).setDisplaySize(190, 190); }
    }
    for (const s of g.eshots) { const i = get('fx_arrow', 1800).setPosition(s.x, s.y).setRotation(Math.atan2(s.vy, s.vx)).setDisplaySize(52, 9); i.setTint(s.back ? 0x66e0ff : 0xff6a5a); }
    for (let i = n; i < this.sv.length; i++) this.sv[i].setVisible(false);
  }
  drawBars(g) {
    const b = this.bars; b.clear(); const bar = (x, y, w, h, k, col) => { b.fillStyle(0x2b1c10, 0.85); b.fillRoundedRect(x - w / 2 - 2, y - 2, w + 4, h + 4, 4); b.fillStyle(col); b.fillRect(x - w / 2, y, w * Math.max(0, k), h); };
    for (const e of g.en) if (!e.boss && e.hp < e.max && e.max > 40) bar(e.x, e.y - e.h - 4, e.r * 1.6, 5, e.hp / e.max, 0xe8503a);
    for (const h of g.heroes) { if (h.down > 0) bar(h.x, h.y - 70, 66, 8, 1 - h.down / C.REVIVE, 0x9a9a9a); else bar(h.x, h.y + 16, 66, 7, h.hp / h.max, h.hp < h.max * 0.35 ? 0xf0452e : 0x54c04a); }
  }
  drawGuide(g) {                                                     // 開場教學：請把白狐拖到光圈
    const d = this.guide; d.clear(); this.hand.setVisible(false); if (g.state !== 'tutorial') return;
    const f = g.heroes[3], tx = 360, ty = 600, k = (Math.sin(this.clock * 5) + 1) / 2, u = Math.min(1, (this.clock % 1.8) / 1.2);
    d.lineStyle(7, 0xf0452e, 0.9); d.strokeCircle(tx, ty, 52 + k * 10); d.fillStyle(0xffd23d, 0.35); d.fillCircle(tx, ty, 48);
    if (!g.drag) { d.lineStyle(6, 0xf0452e, 0.8); d.strokeCircle(f.x, f.y - 40, 58 + k * 6); this.hand.setVisible(true).setPosition(f.x + (tx - f.x) * u, f.y - 40 + (ty - f.y) * u); }
  }

  // ---- 把事件演出來 ----
  play(g) {
    const F = this.fx, cam = this.cameras.main;
    for (const e of g.ev) {
      switch (e.t) {
        case 'hit': if (e.d >= 1 && (e.crit || SRC_COL[e.src] || Math.random() < 0.35)) F.num(e.x, e.y, Math.round(e.d), e.crit ? '#ff9d2e' : SRC_COL[e.src] || '#ffffff', e.crit); sfx(e.crit ? 'crit' : 'hit'); break;
        case 'kill': F.bits(e.x, e.y - e.h * 0.4, e.boss ? 40 : 6, 0xfff1c4, e.boss ? 480 : 210); F.add('fx_hit', e.x, e.y - e.h * 0.4, { s0: e.h * 0.5, s1: e.h * 1.5, t: 0.2, add: true }); sfx('kill'); if (e.boss) { cam.shake(500, 0.014); this.stop = 0.12; sfx('boss'); } break;
        case 'slash': F.add('slash', e.x, e.y, { s0: 60, s1: 150, t: 0.2, rot: e.a + (Math.random() - 0.5) * 0.7, tint: g.evo === 'demon' ? 0xff5a4a : 0xffffff }); sfx('wind', 1.25); this.cut = (this.cut || 0) + 1; break;
        case 'sword': F.sword(e.x, e.y); sfx('hit', 1.3); break;
        case 'pulse': if (g.form?.type === 'taiji') { this.fd.pop = 0.5; sfx('water', 0.85); } break;
        case 'tide': sfx('thunder', 1.1); break;
        case 'claw': F.add('slash', e.x, e.y, { s0: 50, s1: 120, t: 0.18, rot: e.a + 1.2, tint: 0xffb066 }); F.add('slash', e.x, e.y, { s0: 50, s1: 110, t: 0.18, rot: e.a + 1.7, tint: 0xffe0b0 }); break;
        case 'atk': if (e.id === 'archer') sfx('arrow'); break;
        case 'ice': F.add('fx_burst_water_b', e.x, e.y, { s0: e.r * 0.8, s1: e.r * 2.6, t: 0.3 }); sfx('water', 1.2); break;
        case 'vine': F.add('fx_burst_wood', e.x, e.y - 6, { s0: 34, s1: 86, t: 0.35, spin: 3, asp: 0.6 }); break;
        case 'meteor': F.add('fx_burst_fire_b', e.x, e.y - 20, { s0: 100, s1: e.r * 3, t: 0.4 }); F.bits(e.x, e.y, 14, 0xffa040, 420, 16); cam.shake(160, 0.007); sfx('earth'); break;
        case 'boom': F.add('fx_burst_fire_b', e.x, e.y - 15, { s0: 40, s1: e.r * 2.5, t: 0.32, tint: e.k === 'demon' ? 0xff8080 : null }); sfx('fire'); break;
        case 'reflect': F.ring(e.x, e.y, 30, 0x66e0ff); sfx('right', 1.3); break;
        case 'form': this.fd.pop = 1; for (const h of g.form?.pts || []) F.ring(h.x, h.y, 60, C.FORM[e.type].color); cam.shake(110, 0.005); sfx('merge'); this.game.hooks.banner(C.FORM[e.type].name, 'form', C.FORM[e.type].color); break;
        case 'down': F.bits(e.h.x, e.h.y - 40, 14, 0xf0452e); sfx('wrong'); this.game.hooks.banner(`${e.h.name}倒下，陣形缺一角`, 'bad'); break;
        case 'up': F.ring(e.h.x, e.h.y - 30, 70, 0x54c04a); sfx('heal'); break;
        case 'heal': for (const h of g.heroes) if (h.down <= 0) F.bits(h.x, h.y - 40, 4, 0x7be06a, 120, 10); sfx('heal'); break;
        case 'wall': if (Math.random() < 0.3) { F.bits(60 + Math.random() * 600, C.WALL_Y + 8, 4, 0xa89a86, 180, 14); sfx('hurt'); } this.game.hooks.wallHit(); break;
        case 'wave': sfx('wave'); if (e.n === 1) this.game.hooks.clearBan(); music(e.n === C.EVOLVE_AFTER || e.n === C.WAVES.length ? 'boss' : 'battle'); this.game.hooks.banner(e.n === C.WAVES.length ? '最後一波' : `第 ${e.n} 波`, 'wave'); break;
        case 'boss': sfx('boss'); cam.shake(420, 0.01); this.game.hooks.banner(e.type === 'warlord' ? '赤鬼將軍來了' : '鐵甲巨像來了', 'boss'); break;
        case 'roar': F.ring(e.x, e.y - 60, 150, 0xf0452e); cam.shake(220, 0.008); sfx('boss', 1.2); break;
        case 'tip': this.game.hooks.tip(e.s); break;
      }
    }
    if (this.cut >= 9) { this.stop = 0.045; cam.shake(90, 0.005); }   // 一刀掃到很多隻：短暫停格
    this.cut = 0; g.ev.length = 0;
  }
}
