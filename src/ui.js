// DOM 介面：首頁、上方資訊、三選一、化境或入魔、暫停、結算。只顯示與回報點擊，不改規則。
import { CARDS, EVOLVE, FORM, WAVES, xpNeed } from './config.js?v=97adb373';
import { qiMax } from './sim.js?v=97adb373';
import { formMul } from './formfx.js?v=97adb373';
import { isMuted, setMuted, sfx } from './audio.js?v=97adb373';
import { ART_V, VERSION } from './version.js?v=97adb373';

const $ = (s) => document.querySelector(s), ui = $('#ui'), hud = $('#hud'), ban = $('#ban');
const img = (n) => `assets/art/${n}.webp?v=${ART_V}`;
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const PTS = { sancai: [[50, 14], [86, 80], [14, 80]], taiji: [[50, 10], [90, 50], [50, 90], [10, 50]], snake: [[10, 62], [37, 54], [63, 46], [90, 38]] };

function diagrams() {                                                // 陣形小圖：用 canvas 畫點與線
  for (const c of ui.querySelectorAll('canvas[data-f]')) {
    const f = c.dataset.f, x = c.getContext('2d'), k = c.width / 100, p = PTS[f];
    x.lineWidth = 7 * k; x.lineJoin = x.lineCap = 'round'; x.strokeStyle = hex(FORM[f].color); x.fillStyle = hex(FORM[f].color) + '44';
    x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a * k, b * k) : x.moveTo(a * k, b * k))); if (f !== 'snake') { x.closePath(); x.fill(); } x.stroke();
    for (const [a, b] of p) { x.beginPath(); x.arc(a * k, b * k, 9 * k, 0, 7); x.fillStyle = '#fffaf0'; x.fill(); x.lineWidth = 4 * k; x.strokeStyle = '#3a2a1a'; x.stroke(); }
  }
}
const diag = (f) => `<canvas data-f="${f}" width="160" height="160"></canvas>`;
const forms = (g) => Object.entries(FORM).map(([k, f]) => `<div class="fm ${g && !g.learned[k] ? 'no' : ''}">${diag(k)}<b>${f.name}</b><span>${f.how}</span></div>`).join('');
function show(html, cls = '') { document.body.classList.toggle('ishome', cls === 'homebg'); ui.className = 'on ' + cls; ui.innerHTML = html; diagrams(); }
export function hide() { document.body.classList.remove('ishome'); ui.className = ''; ui.innerHTML = ''; }
const on = (sel, fn) => ui.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => { sfx('click'); fn(b); }));

export function progress(v) { const e = $('#ld'); if (e) e.style.width = Math.round(v * 100) + '%'; }
export function home(best, start) {
  hud.hidden = true;
  show(`<div class="home"><h1>一人成陣</h1><p class="sub">拖動俠客排陣，陣線掃過去，怪物倒一片</p>
    <div class="fms">${forms()}</div>
    <button class="big" id="go">開始守山門</button>
    <p class="best">${best ? `最佳紀錄：${best >= 11 ? '守住全部 10 波' : `第 ${best} 波`}` : '一局約 5 分鐘，共 10 波'}</p>
    <p class="foot">試玩版 v${VERSION}　Created by Steve (Dec 2026)</p></div>`, 'homebg');
  on('#go', start);
}

let built = false;
export function buildHud(onPause) {
  hud.hidden = false; if (built) return; built = true;
  hud.innerHTML = `<div class="top"><div class="wv"><b id="hw"></b><div class="bar xp"><i id="hx"></i></div></div>
      <button id="mute" aria-label="聲音開關"></button><button id="pz" aria-label="暫停">Ⅱ</button></div>
    <div class="bar wall" id="hwall"><i id="hl"></i><span id="hlt"></span></div>
    <div class="bar boss" id="hboss" hidden><i id="hb"></i><span id="hbt"></span></div>
    <div class="bot"><div class="fchip" id="hf"></div><div class="bar qi"><i id="hq"></i><span id="hqt">真氣</span></div></div>`;
  $('#pz').addEventListener('click', onPause);
  const m = $('#mute'), lab = () => { m.textContent = isMuted() ? '靜音' : '聲音'; m.classList.toggle('off', isMuted()); };
  m.addEventListener('click', () => { setMuted(!isMuted()); lab(); }); lab();
}
const memo = {};
const put = (id, prop, v) => { if (memo[id + prop] === v) return; memo[id + prop] = v; const e = $('#' + id); if (prop === 'w') e.style.width = v + '%'; else if (prop === 'hidden') e.hidden = v; else e[prop] = v; };
const pct = (v) => Math.round(Math.max(0, Math.min(1, v)) * 200) / 2;
export function hudFrame(g) {
  put('hw', 'textContent', g.wave ? `第 ${g.wave}／${WAVES.length} 波` : '先排個陣');
  put('hx', 'w', pct(g.xp / xpNeed(g.level)));
  put('hl', 'w', pct(g.wall / g.wallMax)); put('hlt', 'textContent', `城牆 ${Math.ceil(g.wall)}`);
  const b = g.en.find((e) => e.boss); put('hboss', 'hidden', !b);
  if (b) { put('hb', 'w', pct(b.hp / b.max)); put('hbt', 'textContent', b.type === 'warlord' ? '赤鬼將軍' : '鐵甲巨像'); }
  put('hq', 'w', pct(g.qi / qiMax(g))); put('hqt', 'textContent', g.qi < 2 ? '真氣用完，停下來恢復' : '真氣');
  const f = g.form, s = f ? `${FORM[f.type].name}　威力 ${Math.round(formMul(g) * 20) * 5}%${f.eye ? '　陣眼' : ''}` : '沒有成陣';
  put('hf', 'textContent', s); if (memo.fc !== f?.type) { memo.fc = f?.type; $('#hf').style.background = f ? hex(FORM[f.type].color) : '#d8cfc0'; }
}
let wt = 0;
export function wallHit() { const n = performance.now(); if (n - wt < 300) return; wt = n; const e = $('#hwall'); e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }
export function banner(text, kind, col) {
  const d = document.createElement('div'); d.className = 'bn ' + kind; d.textContent = text; if (col) d.style.setProperty('--c', hex(col));
  for (const o of ban.querySelectorAll('.' + kind)) o.remove();
  ban.append(d); setTimeout(() => d.remove(), kind === 'tip' ? 5200 : 1500);
}
export const tip = (s) => banner(s, 'tip');
export const clearBan = () => { ban.innerHTML = ''; };

const cardHtml = (c, n, i) => `<button class="card ${c.learn ? 'new' : ''}" data-i="${i}">${c.learn ? diag(c.learn) : `<img src="${img(c.icon)}" alt="">`}
  <div><span class="tag">${c.tag}</span><b>${c.name}${c.max > 1 ? `<em>${n} 級</em>` : ''}</b><p>${c.d(n)}</p></div></button>`;
export function pick(g, cards, done) {
  show(`<div class="pick"><h2>領悟武功</h2>${cards.map((c, i) => cardHtml(c, (g.lv[c.id] || 0) + 1, i)).join('')}</div>`, 'dim'); sfx('level');
  const t0 = performance.now();                                      // 剛跳出來 0.35 秒內不收點擊，避免拖曳中誤選
  on('.card', (b) => { if (performance.now() - t0 > 350) done(cards[+b.dataset.i]); });
}
export function evolve(done) {
  show(`<div class="pick"><h2>突破關頭，只能選一條路</h2>${EVOLVE.map((c, i) => `<button class="card evo ${c.id}" data-i="${i}"><img src="${img(c.icon)}" alt=""><div><b>${c.name}</b><p>${c.d}</p></div></button>`).join('')}</div>`, 'dim'); sfx('react');
  const t0 = performance.now(); on('.card', (b) => { if (performance.now() - t0 > 350) done(EVOLVE[+b.dataset.i].id); });
}
export function pause(g, resume, quit) {
  const own = CARDS.filter((c) => g.lv[c.id]).map((c) => `<span>${c.name}${c.max > 1 ? ' ' + g.lv[c.id] : ''}</span>`).join('');
  show(`<div class="pick panel"><h2>暫停</h2><div class="fms">${forms(g)}</div>
    <p class="how">拖動俠客時，陣線會變成斬擊，靠真氣供應。陣越小威力越高。第四人站進三角裡就是陣眼。</p>
    <div class="own">${own || '<span>還沒領悟武功</span>'}</div>
    <button class="big" id="res">繼續</button><button class="sub2" id="quit">放棄這局</button></div>`, 'dim');
  on('#res', resume); on('#quit', quit);
}
const SRC = { archer: '追風的箭', mage: '寒月的冰', druid: '青木的藤', fox: '白焰的爪', slash: '拖曳斬擊', sancai: '三才劍陣', taiji: '太極陣', snake: '長蛇陣', bomb: '炸彈蟲', demon: '入魔爆炸' };
export function over(g, best, isNew, again, toHome) {
  const s = Object.entries(g.stat).sort((a, b) => b[1] - a[1]).slice(0, 5), top = s[0]?.[1] || 1, win = g.state === 'win';
  show(`<div class="pick panel"><h2>${win ? '山門守住了' : '山門失守'}</h2>
    <p class="how">${win ? '10 波全部守住' : `守到第 ${g.wave} 波`}，打倒 ${g.kills} 隻${isNew ? '，新紀錄' : ''}</p>
    <div class="st">${s.map(([k, v]) => `<div><span>${SRC[k]}</span><i style="width:${(v / top) * 52}%"></i><em>${Math.round(v)}</em></div>`).join('')}</div>
    ${!win && !(g.stat.slash > top * 0.4) ? '<p class="how hint">試試看：多拖動俠客，讓陣線掃過怪群</p>' : ''}
    <button class="big" id="ag">再來一局</button><button class="sub2" id="hm">回首頁</button></div>`, 'dim');
  on('#ag', again); on('#hm', toHome);
}
