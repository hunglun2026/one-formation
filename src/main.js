// 進入點：建立 Phaser，串起規則、畫面、介面。
import * as S from './sim.js?v=97adb373';
import * as UI from './ui.js?v=97adb373';
import { W, H } from './config.js?v=97adb373';
import { Battle } from './scene.js?v=97adb373';
import { initAudio, music, sfx } from './audio.js?v=97adb373';

const KEY = 'formation-best';
const load = () => { try { return +localStorage.getItem(KEY) || 0; } catch (e) { return 0; } };
const save = (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* 無儲存空間 */ } };
let g = null, scene = null, showing = '';

function start() { initAudio(); music('battle'); g = S.newGame(); showing = ''; scene.setGame(g); scene.paused = false; UI.hide(); UI.clearBan(); UI.buildHud(pause); UI.tip('把白狐拖到光圈，和兩位同伴連成三角'); }
function toHome() { g = null; scene.setGame(S.newGame()); scene.paused = true; scene.g.state = 'home'; UI.clearBan(); UI.home(load(), start); music('home'); }
function resume() { showing = ''; UI.hide(); scene.paused = false; }
function pause() { if (!g || showing || !['play', 'tutorial'].includes(g.state)) return; showing = 'pause'; g.drag = null; scene.paused = true; UI.pause(g, resume, toHome); }

// 每幀檢查規則是不是停在要玩家決定的地方
function frame() {
  if (!g || showing) return;
  UI.hudFrame(g);
  if (['play', 'tutorial'].includes(g.state)) return;
  showing = g.state; g.drag = null; for (const h of g.heroes) { h.tx = h.x; h.ty = h.y; }
  if (g.state === 'pick') UI.pick(g, S.rollCards(g), (c) => { S.takeCard(g, c); resume(); });
  else if (g.state === 'evolve') UI.evolve((id) => { S.evolve(g, id); resume(); });
  else {
    const score = g.state === 'win' ? 11 : g.wave, old = load(), nw = score > old; if (nw) save(score);
    sfx(g.state === 'win' ? 'react' : 'wrong'); const mine = g;
    setTimeout(() => { if (g === mine) UI.over(g, Math.max(old, score), nw, start, toHome); }, 900);
  }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
document.addEventListener('pointerdown', initAudio);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'p') { if (showing === 'pause') resume(); else pause(); } else if ('123'.includes(e.key)) document.querySelectorAll('#ui .card')[e.key - 1]?.click(); });
document.addEventListener('contextmenu', (e) => e.preventDefault());

const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: W, height: H, transparent: true, scene: Battle, audio: { noAudio: true },
  scale: { mode: Phaser.Scale.FIT }, input: { activePointers: 1 }, banner: false,
});
game.hooks = { progress: UI.progress, ready: (s) => { scene = s; toHome(); }, frame, banner: UI.banner, tip: UI.tip, wallHit: UI.wallHit, clearBan: UI.clearBan };
if (new URLSearchParams(location.search).has('debug')) window.__t = { get g() { return g; }, S, get scene() { return scene; }, start };
