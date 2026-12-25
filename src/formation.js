// 陣法判斷：只看俠客座標，算出目前組成哪一種陣。純函式。
import { FORM, MAX_LINK } from './config.js?v=97adb373';

export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
export function area(p) {
  let s = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a.x * b.y - b.x * a.y; }
  return Math.abs(s) / 2;
}
export function inside(p, poly) {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) r = !r;
  }
  return r;
}
export function segDist(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1;
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / L, 0, 1);
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}
export const center = (p) => ({ x: p.reduce((s, q) => s + q.x, 0) / p.length, y: p.reduce((s, q) => s + q.y, 0) / p.length });

function snake(h) {
  if (h.length < 4) return null;
  let a = h[0], b = h[1], far = 0;
  for (const p of h) for (const q of h) if (dist(p, q) > far) { far = dist(p, q); a = p; b = q; }
  if (far < 260) return null;
  if (h.some((p) => Math.abs(cross(a, b, p)) / far > 38)) return null;
  const dx = (b.x - a.x) / far, dy = (b.y - a.y) / far;
  const s = [...h].sort((p, q) => (p.x - q.x) * dx + (p.y - q.y) * dy);
  for (let i = 1; i < s.length; i++) if (dist(s[i], s[i - 1]) > 300) return null;
  return { type: 'snake', pts: s, segs: s.slice(1).map((q, i) => [s[i], q]), size: far, mul: clamp(FORM.snake.ref / far, 0.75, 1.5) };
}
function taiji(h) {
  if (h.length < 4) return null;
  const c = center(h);
  const s = [...h].sort((p, q) => Math.atan2(p.y - c.y, p.x - c.x) - Math.atan2(q.y - c.y, q.x - c.x));
  const side = s.map((p, i) => dist(p, s[(i + 1) % 4]));
  if (Math.max(...side) > MAX_LINK || Math.min(...side) < 90 || Math.max(...side) / Math.min(...side) > 1.9) return null;
  for (let i = 0; i < 4; i++) if (cross(s[i], s[(i + 1) % 4], s[(i + 2) % 4]) < 0.3 * side[i] * side[(i + 1) % 4]) return null;   // 要凸、角不能太尖
  const A = area(s);
  return { type: 'taiji', pts: s, segs: s.map((p, i) => [p, s[(i + 1) % 4]]), size: A, mul: clamp(Math.sqrt(FORM.taiji.ref / A), 0.65, 1.5) };
}
function sancai(h) {
  let best = null;
  for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) for (let k = j + 1; k < h.length; k++) {
    const p = [h[i], h[j], h[k]], s = [dist(p[0], p[1]), dist(p[1], p[2]), dist(p[2], p[0])];
    if (Math.max(...s) > MAX_LINK) continue;
    const A = area(p);
    if ((2 * A) / Math.max(...s) < 80) continue;                    // 太扁不算三角
    if (!best || A > best.size) best = { type: 'sancai', pts: p, size: A };
  }
  if (!best) return null;
  best.segs = best.pts.map((p, i) => [p, best.pts[(i + 1) % 3]]);
  best.mul = clamp(Math.sqrt(FORM.sancai.ref / best.size), 0.65, 1.6);
  best.eye = h.find((p) => !best.pts.includes(p) && inside(p, best.pts)) || null;
  return best;
}
export function detect(alive, learned) {
  return (learned.snake && snake(alive)) || (learned.taiji && taiji(alive)) || sancai(alive);
}
