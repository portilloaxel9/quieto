/**
 * Soltar: el texto se vuelve granos de luz que se van.
 *
 * Cómo se arma (y por qué):
 * - El texto se dibuja fuera de pantalla y se muestrea en granos: así se ve igual que la letra
 *   y después cada grano viaja solo. Se pinta en un canvas: nada de desenfoques ni sombras por
 *   letra, que en un celular traban.
 * - Ola: los granos se sueltan de izquierda a derecha, cada uno a su ritmo (acción superpuesta).
 * - Antes de subir bajan apenas (anticipación) y suben por un arco, no en línea recta.
 * - Aceleran de a poco y frenan largo, como algo que pesa cada vez menos; nada rebota.
 * - Un viento suave (ruido de Perlin) los mece: ningún grano repite el camino de otro.
 * - Al subir pasan de Niebla a Luz y se apagan antes de llegar: no desaparecen de golpe.
 *   Son planos, como la marca: sin brillos ni degradés.
 *
 * Todo es una función del tiempo (sin estado): dibujar un cuadro es preguntar dónde está cada grano.
 */
import { noise1 } from "./soulLight";

export interface Grain {
  /** origen */
  x: number; y: number;
  /** a dónde va, relativo al origen */
  tx: number; ty: number;
  /** cuándo se suelta y cuánto tarda (s) */
  delay: number; dur: number;
  /** lado del arco (-1..1) y semilla del viento */
  bow: number; seed: number;
  /** 0..1: posición en la ola, de izquierda a derecha */
  order: number;
}

export interface GlyphBox { ch: string; x: number; y: number; font: string; }

const NIEBLA = [195, 200, 214], LUZ = [169, 184, 255], CLARO = [226, 231, 255];
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const easeInOutSine = (p: number) => -(Math.cos(Math.PI * p) - 1) / 2;
const rnd = (n: number) => { const x = Math.sin(n * 91.345 + 47.853) * 43758.5453; return x - Math.floor(x); };

export function fontReady(font: string) {
  try { return document.fonts.load(font).then(() => undefined, () => undefined); } catch { return Promise.resolve(); }
}

/**
 * Muestrea letras en granos. `glyphs` dicen dónde va cada letra (x a la izquierda, y en la línea base),
 * en las unidades en que después se dibuja. `px` es cuántos píxeles de muestra hay por unidad.
 * Si salen más de `max`, se espacia el muestreo para no pasarse.
 */
export function sampleGlyphs(glyphs: GlyphBox[], opts: { px: number; step: number; max: number }) {
  if (!glyphs.length) return [] as { x: number; y: number }[];
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const g of glyphs) {
    ctx.font = g.font;
    const m = ctx.measureText(g.ch), size = parseFloat(/(\d+(?:\.\d+)?)px/.exec(g.font)?.[1] ?? "12");
    minX = Math.min(minX, g.x); maxX = Math.max(maxX, g.x + m.width);
    minY = Math.min(minY, g.y - size); maxY = Math.max(maxY, g.y + size * 0.35);
  }
  const W = Math.ceil((maxX - minX + 4) * opts.px), H = Math.ceil((maxY - minY + 4) * opts.px);
  c.width = Math.max(1, Math.min(W, 4096)); c.height = Math.max(1, Math.min(H, 4096));
  ctx.fillStyle = "#fff";
  ctx.textBaseline = "alphabetic";
  for (const g of glyphs) {
    const size = parseFloat(/(\d+(?:\.\d+)?)px/.exec(g.font)?.[1] ?? "12");
    ctx.font = g.font.replace(/\d+(?:\.\d+)?px/, `${size * opts.px}px`);
    ctx.fillText(g.ch, (g.x - minX + 2) * opts.px, (g.y - minY + 2) * opts.px);
  }
  const data = ctx.getImageData(0, 0, c.width, c.height).data;
  const pts: { x: number; y: number }[] = [];
  let step = Math.max(1, Math.round(opts.step * opts.px));
  for (;;) {
    pts.length = 0;
    for (let y = 0; y < c.height; y += step) for (let x = 0; x < c.width; x += step) {
      if (data[(y * c.width + x) * 4 + 3]! > 110) pts.push({ x: x / opts.px + minX - 2, y: y / opts.px + minY - 2 });
    }
    if (pts.length <= opts.max || step > 64) break;
    step = Math.ceil(step * Math.sqrt(pts.length / opts.max));
  }
  return pts;
}

/** Arma la ola: a dónde va cada grano y cuándo sale. */
export function makeGrains(pts: { x: number; y: number }[], o: {
  start: number; wave: number; dur: number;
  /** destino: un punto (todos van hacia ahí, abiertos en abanico) o una subida libre */
  toward?: { x: number; y: number; spread: number };
  rise?: { min: number; max: number; drift: number };
}): Grain[] {
  if (!pts.length) return [];
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
  return pts.map((p, i) => {
    const r1 = rnd(i + 1), r2 = rnd(i * 3.7 + 11), r3 = rnd(i * 7.1 + 5);
    // La ola baja también un poco por renglón, como se lee.
    const order = clamp(((p.x - x0) / w) * 0.85 + ((p.y - y0) / h) * 0.15);
    let tx: number, ty: number;
    if (o.toward) {
      tx = o.toward.x - p.x + (r1 - 0.5) * o.toward.spread;
      ty = o.toward.y - p.y + (r2 - 0.5) * o.toward.spread * 0.6;
    } else {
      const rise = o.rise ?? { min: 90, max: 200, drift: 60 };
      tx = (r1 - 0.5) * rise.drift + rise.drift * 0.15;
      ty = -(rise.min + r2 * (rise.max - rise.min));
    }
    return {
      x: p.x, y: p.y, tx, ty,
      delay: o.start + order * o.wave + r3 * o.wave * 0.18,
      dur: o.dur * (0.82 + r2 * 0.36),
      bow: (r3 - 0.5) * 2, seed: r1 * 1000, order,
    };
  });
}

const mix = (a: number[], b: number[], k: number) => a.map((v, i) => Math.round(v + (b[i]! - v) * k));

/**
 * Dibuja la ola en el instante `age` (s). `size` es el lado de cada grano en las unidades del dibujo.
 * `reveal`: si se da, los granos aparecen antes en ola (la frase "se escribe"), desde `reveal.at` durante `reveal.len`.
 * Devuelve cuántos granos siguen vivos y cuántos están llegando (para encender el destino).
 */
export function drawGrains(ctx: CanvasRenderingContext2D, grains: Grain[], age: number, o: {
  size: number; alpha?: number; reduced?: boolean; wind?: number;
  reveal?: { at: number; len: number };
  /** Si la letra de verdad se dibuja aparte (Soltar), los granos no se ven quietos: nacen cuando la letra se deshace. */
  hideStill?: boolean;
}) {
  const base = o.alpha ?? 0.85, wind = o.wind ?? 1;
  let alive = 0, arriving = 0;
  const prev = ctx.globalCompositeOperation;
  for (let i = 0; i < grains.length; i++) {
    const g = grains[i]!;
    const p = (age - g.delay) / g.dur;
    if (p >= 1) continue;
    alive++;
    let a = base;
    if (o.reveal) {
      const at = o.reveal.at + g.order * o.reveal.len;
      a *= smooth(at, at + 0.55, age);
      if (a <= 0.003) continue;
    }
    if (p <= 0 && o.hideStill) continue;
    if (p <= 0) {
      // Todavía es letra.
      ctx.fillStyle = `rgba(${NIEBLA.join(",")},${a.toFixed(3)})`;
      ctx.fillRect(g.x - o.size / 2, g.y - o.size / 2, o.size, o.size);
      continue;
    }
    if (o.reduced) {
      // Sin movimiento: se apaga en su lugar, igual en ola.
      ctx.fillStyle = `rgba(${NIEBLA.join(",")},${(a * (1 - smooth(0, 0.7, p))).toFixed(3)})`;
      ctx.fillRect(g.x - o.size / 2, g.y - o.size / 2, o.size, o.size);
      continue;
    }
    // Anticipación: baja apenas antes de irse.
    const dip = p < 0.14 ? Math.sin((p / 0.14) * Math.PI) * o.size * 0.9 : 0;
    const e = easeInOutSine(clamp((p - 0.06) / 0.94));
    // Arco: el punto de control se corre hacia un costado y sube antes que el grano.
    const cx = g.tx * 0.2 + g.bow * Math.abs(g.ty) * 0.18, cy = g.ty * 0.62;
    const bx = 2 * (1 - e) * e * cx + e * e * g.tx, by = 2 * (1 - e) * e * cy + e * e * g.ty;
    const sway = Math.sin(Math.PI * e);
    const wx = noise1(g.seed + age * 0.45) * 9 * o.size * sway * wind;
    const wy = noise1(g.seed * 1.7 + 30 + age * 0.38) * 3 * o.size * sway * wind;
    const x = g.x + bx + wx, y = g.y + by + wy + dip;
    const light = smooth(0.04, 0.42, p);
    const fade = 1 - smooth(0.5, 0.97, p);
    // Al nacer de una letra, el grano aparece de a poco mientras la letra se deshace (nunca hay una letra de puntitos).
    const born = o.hideStill ? smooth(0, 0.09, p) : 1;
    const alpha = a * fade * born * (1 + light * 0.25);
    if (alpha < 0.004) continue;
    if (p > 0.78) arriving++;
    const s = o.size * (1 - 0.45 * e);
    const col = light < 0.5 ? mix(NIEBLA, CLARO, light * 2) : mix(CLARO, LUZ, (light - 0.5) * 2);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = `rgba(${col.join(",")},${Math.min(1, alpha).toFixed(3)})`;
    ctx.fillRect(x - s / 2, y - s / 2, s, s);
  }
  ctx.globalCompositeOperation = prev;
  return { alive, arriving };
}

/**
 * Las letras de verdad, mientras la ola no las alcanza: nítidas, en Niebla. Cuando la ola llega a cada una,
 * se deshace en un instante corto (sube apenas y se apaga) y sus granos siguen el viaje. Así se lee como
 * arena que se desarma, no como una letra que primero se vuelve puntitos.
 */
export function drawLetters(ctx: CanvasRenderingContext2D, glyphs: (GlyphBox & { at: number })[], age: number, o: { reduced?: boolean; color?: number[] }) {
  const col = (o.color ?? NIEBLA).join(",");
  ctx.textBaseline = "alphabetic";
  let left = 0;
  for (const g of glyphs) {
    // Con movimiento reducido, la letra se apaga en su lugar, en ola, un poco más despacio.
    const len = o.reduced ? 0.7 : 0.24;
    const k = smooth(g.at - 0.02, g.at + len, age);
    if (k >= 1) continue;
    left++;
    const lift = o.reduced ? 0 : k * 1.5;
    ctx.font = g.font;
    ctx.fillStyle = `rgba(${col},${(1 - k).toFixed(3)})`;
    ctx.fillText(g.ch, g.x, g.y - lift);
  }
  return left;
}

/** Cuándo le llega la ola a cada letra: la misma cuenta que usan los granos (izquierda a derecha, y un poco por renglón). */
export function letterTimes(glyphs: GlyphBox[], o: { start: number; wave: number }) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const g of glyphs) { x0 = Math.min(x0, g.x); x1 = Math.max(x1, g.x); y0 = Math.min(y0, g.y); y1 = Math.max(y1, g.y); }
  const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
  return glyphs.map((g) => ({ ...g, at: o.start + clamp(((g.x - x0) / w) * 0.85 + ((g.y - y0) / h) * 0.15) * o.wave }));
}
