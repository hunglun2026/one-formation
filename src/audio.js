// 音效與配樂：沿用符咒守護者的音檔。第一次點畫面後才能出聲（瀏覽器規定）。
const VOL = { hit: 0.16, arrow: 0.14, kill: 0.22, crit: 0.3, water: 0.35, thunder: 0.4, fire: 0.4, earth: 0.5, wind: 0.4, level: 0.6, wave: 0.55, boss: 0.7, merge: 0.6, react: 0.6, hurt: 0.4, heal: 0.35, click: 0.4, right: 0.5, wrong: 0.5 };
const GAP = { hit: 0.09, arrow: 0.12, kill: 0.08, wind: 0.12, water: 0.15, thunder: 0.2, fire: 0.15, hurt: 0.2 };
import { ART_V } from './version.js?v=97adb373';
let ctx = null, out = null, mus = null, cur = '', want = '', muted = false;
const buf = {}, last = {};
try { muted = localStorage.getItem('formation-mute') === '1'; } catch (e) { /* 無儲存空間 */ }
export const isMuted = () => muted;
export function initAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); const comp = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(comp).connect(ctx.destination);
    for (const n of Object.keys(VOL)) for (let i = 0; i < 3; i++) fetch(`assets/sfx/${n}_${i}.mp3?v=${ART_V}`).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((b) => { (buf[n] ||= []).push(b); }).catch(() => {});
  }
  if (ctx.state !== 'running') ctx.resume();
  if (want) music(want);
}
export function sfx(n, rate = 1) {
  if (!ctx || muted || !buf[n]?.length || ctx.currentTime - (last[n] || 0) < (GAP[n] || 0.05)) return;
  last[n] = ctx.currentTime;
  const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = buf[n][Math.floor(Math.random() * buf[n].length)];
  s.playbackRate.value = rate * (0.96 + Math.random() * 0.08); v.gain.value = VOL[n]; s.connect(v).connect(out); s.start();
}
export function music(n) {
  want = n; if (!ctx) return;
  if (cur !== n) { cur = n; if (mus) mus.pause(); mus = new Audio(`assets/music/bgm_${n}.mp3?v=${ART_V}`); mus.loop = true; mus.volume = 0.22; }
  mus.muted = muted; if (mus.paused && !document.hidden) mus.play().catch(() => {});
}
export function setMuted(m) { muted = m; try { localStorage.setItem('formation-mute', m ? '1' : '0'); } catch (e) { /* 略 */ } if (out) out.gain.value = m ? 0 : 0.8; if (mus) mus.muted = m; }
document.addEventListener('visibilitychange', () => { if (!mus) return; if (document.hidden) mus.pause(); else mus.play().catch(() => {}); });
