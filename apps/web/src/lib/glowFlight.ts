/**
 * Una luz que viaja: las chispas de Compañía y la luciérnaga que trae una nota.
 *
 * Se pinta en un canvas encima de todo (nada de mover `left`/`top`, que obliga a recalcular la
 * página en cada cuadro, ni de discos con desenfoque). El camino es una curva de verdad (Bézier),
 * con un vaivén de Perlin que se calma al llegar, una cola corta que se apaga y un brillo con
 * degradé que termina en 0 (nunca un disco duro). Acelera de a poco y frena largo: nada rebota.
 * Con movimiento reducido no vuela: avisa que llegó y listo.
 */
import { noise1 } from "./soulLight";

type P = { x: number; y: number };
export interface FlightOpts {
  from: P; to: P;
  /** puntos de control (si no se dan, un arco suave hacia arriba) */
  c1?: P; c2?: P;
  /** ms */
  duration: number;
  /** radio del brillo, en px */
  size?: number;
  /** cuánto se mece (px); se apaga al llegar */
  wobble?: number;
  /** cola: cuántos rastros detrás */
  tail?: number;
  /** cuándo avisar que llegó (0..1 del viaje) */
  arriveAt?: number;
  onArrive?: () => void;
}

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const ease = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
const cubic = (a: number, b: number, c: number, d: number, t: number) =>
  (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;

let layer: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; dpr: number } | null = null;
const flights = new Set<(now: number, ctx: CanvasRenderingContext2D) => boolean>();
let raf = 0;

function ensureLayer() {
  if (layer && layer.canvas.isConnected) return layer;
  const canvas = document.createElement("canvas");
  canvas.className = "flight";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  layer = { canvas, ctx: canvas.getContext("2d")!, dpr: 1 };
  return layer;
}

function tick(now: number) {
  raf = 0;
  const l = ensureLayer();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
  if (l.canvas.width !== w || l.canvas.height !== h) { l.canvas.width = w; l.canvas.height = h; }
  l.ctx.setTransform(1, 0, 0, 1, 0, 0);
  l.ctx.clearRect(0, 0, w, h);
  l.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  l.ctx.globalCompositeOperation = "lighter";
  for (const f of [...flights]) if (!f(now, l.ctx)) flights.delete(f);
  if (flights.size) raf = requestAnimationFrame(tick);
  else { l.canvas.remove(); layer = null; }
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) {
  if (a <= 0.003) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(235,239,255,${a})`);
  g.addColorStop(0.18, `rgba(200,210,255,${a * 0.85})`);
  g.addColorStop(0.5, `rgba(169,184,255,${a * 0.28})`);
  g.addColorStop(1, "rgba(169,184,255,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

export function flyGlow(o: FlightOpts) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { o.onArrive?.(); return; }
  const { from: a, to: b } = o;
  const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 1;
  // Arco por defecto: sube hacia el costado de la normal que queda arriba.
  let nx = -dy / dist, ny = dx / dist;
  if (ny > 0) { nx = -nx; ny = -ny; }
  const bow = Math.min(90, dist * 0.28);
  const c1 = o.c1 ?? { x: a.x + dx * 0.25 + nx * bow, y: a.y + dy * 0.25 + ny * bow };
  const c2 = o.c2 ?? { x: a.x + dx * 0.75 + nx * bow * 0.7, y: a.y + dy * 0.75 + ny * bow * 0.7 };
  const size = o.size ?? 14, wob = o.wobble ?? 0, tail = o.tail ?? 10, arriveAt = o.arriveAt ?? 0.92;
  const seed = Math.random() * 100;
  const t0 = performance.now();
  let arrived = false;
  const at = (k: number, now: number) => {
    const e = ease(k);
    const sway = wob * (1 - e) * Math.sin(Math.PI * Math.min(1, k * 1.2));
    return {
      x: cubic(a.x, c1.x, c2.x, b.x, e) + noise1(seed + now * 0.0011) * sway,
      y: cubic(a.y, c1.y, c2.y, b.y, e) + noise1(seed * 1.9 + 50 + now * 0.0009) * sway,
    };
  };
  flights.add((now, ctx) => {
    const k = (now - t0) / o.duration;
    if (!arrived && k >= arriveAt) { arrived = true; o.onArrive?.(); }
    if (k >= 1) return false;
    // Nace y se apaga despacio; la cola se queda un poco atrás y se apaga antes.
    const life = smooth(0, 0.12, k) * (1 - smooth(0.86, 1, k));
    for (let i = tail; i >= 1; i--) {
      const kk = k - i * 0.011;
      if (kk <= 0) continue;
      const p = at(kk, now - i * 16);
      glow(ctx, p.x, p.y, size * (0.6 - i * 0.035), 0.16 * life * (1 - i / (tail + 1)));
    }
    const p = at(k, now);
    glow(ctx, p.x, p.y, size, 0.9 * life);
    return true;
  });
  if (!raf) raf = requestAnimationFrame(tick);
}
