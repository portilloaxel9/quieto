/**
 * Las escenas de la Bienvenida dibujadas en vivo, con el mismo ruido que mueve las almas.
 * Nada es una figura que se repite: el mar se arma con líneas que se cortan y vuelven,
 * las notas se escriben solas con un pulso que no es de máquina y el hilo de Compañía se mece.
 * Trazo fino (1,2) como los íconos, y lo que es luz va plano: puntos y anillos de un color, como la marca.
 */
import { useEffect, useRef } from "react";
import { noise1, fbm } from "../lib/soulLight";
import { WELCOME } from "@quieto/core";
import { drawGrains, fontReady, makeGrains, sampleGlyphs, type Grain } from "../lib/dissolve";

export type LiveSceneId = "apagar" | "soltar" | "salas" | "compania";

const NIEBLA = "195,200,214", LUZ = "169,184,255";
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
/** Los costados se pierden despacio: nada tiene puntas. */
const edge = (x: number, l = 10, r = 190, w = 46) => smooth(l, l + w, x) * (1 - smooth(r - w, r, x));
/** Azar fijo para cada vuelta (así una vuelta no cambia a mitad de camino). */
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Un punto plano: la misma regla que la marca (formas llenas, un color, sin brillo). */
function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, rgb = LUZ) {
  if (a <= 0.002 || r <= 0) return;
  ctx.fillStyle = `rgba(${rgb},${Math.min(1, a).toFixed(3)})`;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
/** Un anillo plano: así se dice "encendida" (el aire alrededor, como en la marca). */
function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, w = 1.4) {
  if (a <= 0.002) return;
  ctx.strokeStyle = `rgba(${LUZ},${Math.min(1, a).toFixed(3)})`;
  ctx.lineWidth = w;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
}

/** Una línea hecha de tramos chicos, cada uno con su propia luz: así puede cortarse y volver. */
function strand(ctx: CanvasRenderingContext2D, pts: [number, number, number][], rgb: string, width = 1.2) {
  // Tramos con punta plana que se tocan sin encimarse (con punta redonda se ven cuentas de collar).
  // La luz cambia en escalones chicos: los tramos de luz parecida van juntos en un solo trazo.
  ctx.lineWidth = width;
  ctx.lineCap = "butt";
  ctx.lineJoin = "round";
  let run: [number, number][] = [], runA = -1;
  const flush = () => {
    if (run.length > 1 && runA >= 0.01) {
      ctx.strokeStyle = `rgba(${rgb},${runA.toFixed(3)})`;
      ctx.beginPath(); ctx.moveTo(run[0]![0], run[0]![1]);
      for (let i = 1; i < run.length; i++) ctx.lineTo(run[i]![0], run[i]![1]);
      ctx.stroke();
    }
  };
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0, a0] = pts[i - 1]!, [x1, y1, a1] = pts[i]!;
    const a = Math.round(((a0 + a1) / 2) * 40) / 40;
    if (a !== runA) { flush(); run = [[x0, y0]]; runA = a; }
    run.push([x1, y1]);
  }
  flush();
  ctx.lineCap = "round";
}

// ---- Descansar: tu alma sobre el horizonte y su camino de luz en el agua ----
const SOUL_SEA = { x: 100, y: 92 };
function drawSea(ctx: CanvasRenderingContext2D, t: number) {
  // El horizonte no es una regla: respira y se apaga hacia los costados.
  const hz: [number, number, number][] = [];
  for (let x = 6; x <= 194; x += 2) hz.push([x, 122 + noise1(x * 0.02 + t * 0.03) * 0.35, 0.3 * edge(x) * (0.7 + 0.3 * noise1(x * 0.04 - t * 0.06 + 9))]);
  strand(ctx, hz, NIEBLA);


  // El agua: líneas que se abren con la distancia, cada una con su corriente y sus cortes.
  const N = 8;
  for (let k = 0; k < N; k++) {
    const d = k / (N - 1);
    const y0 = 128 + 50 * Math.pow(d, 1.35), amp = 0.5 + 2.8 * d, f = 0.045 - d * 0.018, sp = 0.1 + 0.035 * k;
    const pts: [number, number, number][] = [];
    for (let x = 4; x <= 196; x += 2.5) {
      const y = y0 + amp * fbm(x * f - t * sp, k * 13.7);
      const shimmer = clamp(0.25 + 1.1 * noise1(x * 0.06 + t * (0.16 + k * 0.02) + k * 5.3));
      pts.push([x, y, 0.36 * (1 - d * 0.4) * edge(x, 6, 194, 40 + d * 20) * shimmer]);
    }
    strand(ctx, pts, NIEBLA);

    // El camino de luz: destellos cortos sobre la línea, más abiertos cuanto más cerca.
    const spread = 3 + 16 * d, n = 2 + Math.round(d * 3);
    for (let j = 0; j < n; j++) {
      const cx = SOUL_SEA.x + noise1(k * 3.1 + j * 7.7 + t * 0.25) * spread;
      const len = (1.5 + 5 * d) * (0.6 + 0.4 * noise1(t * 0.4 + j * 2.2 + k));
      const a = 0.62 * (1 - d * 0.35) * clamp(0.35 + 1.3 * noise1(t * (0.7 + j * 0.13) + k * 2.3 + j * 4.1));
      if (a < 0.02) continue;
      const y = y0 + amp * fbm(cx * f - t * sp, k * 13.7);
      ctx.strokeStyle = `rgba(${LUZ},${a.toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(cx - len / 2, y); ctx.lineTo(cx + len / 2, y); ctx.stroke();
    }
  }
}

// ---- Salas: notas escritas a mano que flotan; a una le llega despacio una respuesta ----
type Note = { x: number; y: number; lines: number[]; seed: number };
const NOTES: Note[] = [
  { x: 44, y: 64, lines: [62, 46], seed: 1 },
  { x: 86, y: 98, lines: [70, 60, 38], seed: 2 },
  { x: 36, y: 154, lines: [42, 28], seed: 3 },
];
/** Un renglón con pulso de mano: no es recto ni parejo, y se escribe hasta `upTo` (0..1). */
function handLine(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, seed: number, t: number, upTo: number, rgb: string, alpha: number) {
  const pts: [number, number, number][] = [];
  const end = len * upTo;
  for (let s = 0; s <= end; s += 2) {
    const yy = y + noise1(s * 0.09 + seed * 7.1) * 0.45 + noise1(t * 0.15 + seed) * 0.25;
    const ink = 0.78 + 0.22 * noise1(s * 0.13 + seed * 3.3);
    const tip = smooth(0, 3, s) * (1 - smooth(len - 3, len, s));
    pts.push([x + s, yy, alpha * ink * (0.45 + 0.55 * tip)]);
  }
  if (pts.length === 1) pts.push([x + 0.5, pts[0]![1], pts[0]![2]]);
  strand(ctx, pts, rgb);
  return pts[pts.length - 1];
}
const REPLY_PERIOD = 14;
function drawWall(ctx: CanvasRenderingContext2D, t: number) {
  const offs = NOTES.map((n) => [fbm(t * 0.035, n.seed * 11) * 2.4, fbm(t * 0.03, n.seed * 17 + 4) * 2.2] as const);
  NOTES.forEach((n, i) => {
    const [dx, dy] = offs[i]!;
    const breath = 0.88 + 0.12 * noise1(t * 0.12 + n.seed * 5);
    n.lines.forEach((len, k) => handLine(ctx, n.x + dx, n.y + dy + k * 9, len, n.seed * 10 + k, t, 1, NIEBLA, 0.5 * breath * (k === n.lines.length - 1 ? 0.55 : 1)));
  });

  // La respuesta: cada vuelta es distinta (largo y ritmo), y nunca aparece de golpe.
  const cycle = Math.floor(t / REPLY_PERIOD), u = (t % REPLY_PERIOD) / REPLY_PERIOD;
  const [dx, dy] = offs[1]!;
  const fadeOut = 1 - smooth(0.82, 0.97, u);
  const thread = smooth(0.16, 0.3, u) * fadeOut;
  const ox = 90 + dx, oy = 122 + dy;
  if (thread > 0) {
    // El hilo es de puntos, como en Compañía: alguien llega, no se conecta un cable.
    for (let s = 0; s <= 1.0001; s += 0.07) {
      if (s > thread * 1.0001) break;
      const bx = (1 - s) * (1 - s) * ox + 2 * (1 - s) * s * ox + s * s * (ox + 14);
      const by = (1 - s) * (1 - s) * oy + 2 * (1 - s) * s * (oy + 13) + s * s * (oy + 16);
      dot(ctx, bx, by, 0.85, 0.7 * fadeOut);
    }
  }
  const l1 = 26 + rnd(cycle) * 20, l2 = 12 + rnd(cycle + 0.5) * 16;
  const w1 = smooth(0.3, 0.44 + rnd(cycle + 0.2) * 0.04, u), w2 = smooth(0.45, 0.55, u);
  const a = 0.62 * fadeOut;
  let tip: [number, number, number] | undefined;
  if (w1 > 0) tip = handLine(ctx, 110 + dx, 138 + dy, l1, 40 + cycle, t, w1, LUZ, a);
  if (w2 > 0) tip = handLine(ctx, 110 + dx, 147 + dy, l2, 60 + cycle, t, w2, LUZ, a);
  // La punta que escribe brilla un poco mientras avanza.
  const writing = (w1 > 0 && w1 < 1) || (w2 > 0 && w2 < 1);
  if (tip && writing) dot(ctx, tip[0], tip[1], 1.3, 0.95);
}

// ---- Compañía: un hilo que se mece y una chispa que viaja ----
const ME = { x: 62, y: 82 };
export const KIN = [
  { x: 138, y: 72, r: 18, wander: 23, w: -5 },
  { x: 116, y: 138, r: 20, wander: 29, w: -17 },
  { x: 66, y: 142, r: 16, wander: 26, w: -9 },
];
const SPARK_PERIOD = 8;
function bez(a: { x: number; y: number }, c: { x: number; y: number }, b: { x: number; y: number }, s: number) {
  return { x: (1 - s) * (1 - s) * a.x + 2 * (1 - s) * s * c.x + s * s * b.x, y: (1 - s) * (1 - s) * a.y + 2 * (1 - s) * s * c.y + s * s * b.y };
}
function drawCompany(ctx: CanvasRenderingContext2D, t: number) {
  const cycle = Math.floor(t / SPARK_PERIOD), u = (t % SPARK_PERIOD) / SPARK_PERIOD;
  // A quién va la luz cambia en cada vuelta, sin repetir a la misma dos veces seguidas.
  const pick = (c: number) => Math.floor(rnd(c) * 3);
  let target = pick(cycle);
  if (target === pick(cycle - 1)) target = (target + 1) % 3;
  const to = KIN[target]!;
  const mid = { x: (ME.x + to.x) / 2, y: (ME.y + to.y) / 2 };
  const nx = -(to.y - ME.y), ny = to.x - ME.x, nl = Math.hypot(nx, ny);
  const bow = 16 + 6 * noise1(t * 0.08 + target);
  const c = { x: mid.x + (nx / nl) * bow + noise1(t * 0.11) * 3, y: mid.y + (ny / nl) * bow + noise1(t * 0.09 + 4) * 3 };
  if (c.y > mid.y) { c.x = mid.x - (nx / nl) * bow; c.y = mid.y - (ny / nl) * bow; }

  const show = smooth(0.02, 0.16, u) * (1 - smooth(0.84, 0.98, u));
  // El hilo: puntos que se encienden como una corriente suave que va hacia la otra luz.
  for (let s = 0.08; s <= 0.92; s += 0.035) {
    const p = bez(ME, c, to, s);
    const flow = 0.5 + 0.5 * Math.sin(s * 18 - t * 2.1);
    dot(ctx, p.x, p.y, 0.8, (0.25 + 0.35 * flow) * show * edge(s * 200, 0, 200, 30));
  }
  // La chispa: sale de tu luz, viaja con un poco de cola y la otra luz se enciende al recibirla.
  const go = smooth(0.18, 0.62, u);
  if (u > 0.16 && u < 0.66) {
    // La chispa: un punto de Luz y dos más chicos detrás, con aire entre ellos (como en la marca).
    const vis = smooth(0.16, 0.22, u) * (1 - smooth(0.6, 0.66, u));
    for (let k = 2; k >= 0; k--) {
      const p = bez(ME, c, to, clamp(go - k * 0.06));
      dot(ctx, p.x, p.y, 2.3 - k * 0.7, vis * (1 - k * 0.25));
    }
  }
  // La que la recibe se enciende: aparece su anillo, como en la app.
  const arrive = smooth(0.6, 0.68, u) * (1 - smooth(0.74, 0.96, u));
  ring(ctx, to.x, to.y, to.r * 0.62 + 4 * (1 - arrive), 0.8 * arrive);
}

// ---- Soltar: una frase se escribe, se queda y se vuelve granos de luz que suben hasta tu alma ----
const SOUL_UP = { x: 150, y: 46 };
const PHRASE_FONT = "300 10px Figtree";
const PHRASE_PERIOD = 8.4;
let phraseGrains: Grain[][] | null = null, phraseLoading = false;
function buildPhrases() {
  if (phraseLoading) return;
  phraseLoading = true;
  void fontReady(PHRASE_FONT).then(() => {
    const m = document.createElement("canvas").getContext("2d")!;
    m.font = PHRASE_FONT;
    phraseGrains = WELCOME.released.map((phrase) => {
      // Cada letra con su ancho real y un poco de aire, centrada.
      const track = 0.35, chars = [...phrase];
      const ws = chars.map((ch) => m.measureText(ch).width + track);
      let x = 100 - (ws.reduce((a, b) => a + b, 0) - track) / 2;
      const glyphs = chars.map((ch, i) => { const g = { ch, x, y: 124, font: PHRASE_FONT }; x += ws[i]!; return g; }).filter((g) => g.ch !== " ");
      const pts = sampleGlyphs(glyphs, { px: 8, step: 0.55, max: 900 });
      return makeGrains(pts, { start: 3.6, wave: 1.5, dur: 3.1, toward: { x: SOUL_UP.x, y: SOUL_UP.y, spread: 16 } });
    });
  });
}
function drawRelease(ctx: CanvasRenderingContext2D, t: number) {
  if (!phraseGrains) { buildPhrases(); return; }
  const cur = Math.floor(t / PHRASE_PERIOD);
  let arriving = 0;
  // La frase anterior puede seguir subiendo mientras la nueva se escribe: nunca se cruzan (una sube, la otra está abajo).
  for (const k of [cur - 1, cur]) {
    const grains = phraseGrains[((k % 3) + 3) % 3]!;
    const r = drawGrains(ctx, grains, t - k * PHRASE_PERIOD, { size: 0.62, reveal: { at: 0.3, len: 1.5 } });
    arriving += r.arriving;
  }
  // Tu alma recibe la luz: se enciende apenas mientras llegan.
  // Tu alma recibe la luz: aparece su anillo mientras llegan.
  ring(ctx, SOUL_UP.x, SOUL_UP.y, 13, Math.min(0.85, arriving / 120));
}

const DRAW: Record<LiveSceneId, (ctx: CanvasRenderingContext2D, t: number) => void> = { apagar: drawSea, soltar: drawRelease, salas: drawWall, compania: drawCompany };

export function SceneCanvas({ id, on }: { id: LiveSceneId; on: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const onRef = useRef(on);
  onRef.current = on;
  const kick = useRef<() => void>(() => {});
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Arranca ya andando: el tiempo no empieza en cero.
    const t0 = performance.now() / 1000 - 37 - Math.random() * 20;
    let raf = 0, lastOn = performance.now(), size = 0;
    const fit = () => {
      const w = canvas.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2);
      if (!w) return;
      if (w * dpr !== size) { size = w * dpr; canvas.width = canvas.height = Math.round(size); }
    };
    const frame = (now: number) => {
      fit();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(canvas.width / 200, 0, 0, canvas.width / 200, 0, 0);
      ctx.lineCap = "round";
      DRAW[id](ctx, reduce ? 40 : now / 1000 - t0);
    };
    const loop = (now: number) => {
      raf = 0;
      if (onRef.current) lastOn = now;
      // Sigue un rato después de apagarse: la escena se va con el fundido, no congelada.
      if (document.hidden || now - lastOn > 3500) return;
      frame(now);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (reduce) { frame(performance.now()); return; }
      if (!raf) raf = requestAnimationFrame(loop);
    };
    kick.current = start;
    const ro = new ResizeObserver(() => { size = 0; start(); });
    ro.observe(canvas);
    const vis = () => { if (!document.hidden) start(); };
    document.addEventListener("visibilitychange", vis);
    start();
    return () => { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, [id]);
  useEffect(() => { if (on) kick.current(); }, [on]);
  return <canvas ref={ref} className="scene-canvas" aria-hidden="true" />;
}
