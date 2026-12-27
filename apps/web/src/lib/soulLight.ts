/**
 * El alma, dibujada en un canvas con la misma regla que la marca: una forma plana, de un solo color (Luz).
 *
 * Es un círculo lleno, con el borde nítido. Respira (crece al inhalar, con el reloj compartido) y vaga
 * apenas con ruido suave (Perlin, de una dimensión), así nunca repite igual ni cambia de golpe.
 * Encendida, crece y aparece a su alrededor un anillo plano, separado por el mismo aire que hay entre
 * las dos luces de la marca. Atenuada, baja su opacidad. Nada de brillos, degradés ni halos difusos.
 */
import { breathAt } from "@quieto/core";

// ---- Ruido de una dimensión (gradiente de Perlin) ----
const PERM = new Uint8Array(512);
{
  const p = Array.from({ length: 256 }, (_, i) => i);
  let s = 1013;
  for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j]!, p[i]!]; }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]!;
}
const grad = (h: number, x: number) => ((h & 1) ? -1 : 1) * (1 + (h & 7)) / 8 * x * 2;
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
export function noise1(x: number) {
  const i = Math.floor(x), f = x - i;
  const a = grad(PERM[i & 255]!, f), b = grad(PERM[(i + 1) & 255]!, f - 1);
  return a + (b - a) * fade(f); // ≈ -1..1
}
/** Ruido fractal: varias octavas, para que el titileo tenga detalle sin nervio. */
export function fbm(x: number, seed: number) {
  return noise1(x + seed) * 0.62 + noise1(x * 2.13 + seed * 1.7) * 0.27 + noise1(x * 4.37 + seed * 2.9) * 0.11;
}

/** Inhalar y exhalar como una curva suave (-1 exhalado, 1 inhalado). */
function breathK(now: number) {
  const b = breathAt(now);
  return b.phase === "inhale" ? -Math.cos(Math.PI * b.progress) : Math.cos(Math.PI * b.progress);
}

export interface SoulState {
  breathing: boolean; dim: boolean; lit: boolean; home: boolean;
  /** Luz chica (Compañía, Bienvenida): las mismas capas, más simples. `me` la hace un poco mayor. */
  small?: boolean; me?: boolean;
}

export function startSoul(canvas: HTMLCanvasElement, get: () => SoulState) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const seed = Math.random() * 100;
  // Valores que se acercan despacio a su objetivo (nunca saltan).
  let amp = get().breathing ? 1 : 0, glow = 0, dimV = get().dim ? 1 : 0;
  let last = performance.now(), raf = 0, onScreen = true, size = 0, dpr = 1;

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    size = Math.max(1, Math.min(r.width, r.height));
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (!onScreen || document.hidden) { last = now; return; }
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const st = get();
    const still = reduced.matches;
    // Respiración, encendido y atenuado entran y salen con una constante de tiempo, sin saltos.
    amp += ((st.breathing ? 1 : 0) - amp) * (1 - Math.exp(-dt / 0.9));
    glow += ((st.lit ? 1 : 0) - glow) * (1 - Math.exp(-dt / (st.lit ? 0.35 : 1.1)));
    dimV += ((st.dim ? 1 : 0) - dimV) * (1 - Math.exp(-dt / 0.8));

    const t = now / 1000;
    const k = breathK(Date.now()) * amp;            // -1..1 respirando, 0 en reposo
    const flick = fbm(t * 0.55, seed);              // titileo lento, nunca igual
    const life = 0.9 + 0.1 * flick;                 // brillo de fondo
    const S = size, c = S / 2;
    const drift = still ? 0 : 1;
    // El centro vaga: ruido en x e y, con ritmos distintos.
    const cx = c + drift * S * 0.035 * fbm(t * 0.07, seed + 11);
    const cy = c + drift * S * 0.035 * fbm(t * 0.06, seed + 23);
    const breathScale = still ? 0 : 1;
    const bright = life * (1 - 0.45 * dimV) * (1 + 0.55 * glow) * (st.home ? 1.06 : 1);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, S, S);

    const grow = st.small ? (1 + 0.35 * glow) * (st.me ? 1.2 : 1) : (st.home ? 1.06 : 1);
    const sk = (st.small ? 0.07 : 0.08) * k * breathScale;
    // El cuerpo: un círculo lleno, de Luz. Respira con el reloj y late apenas con el titileo (solo opacidad).
    const R = S * (st.small ? 0.2 : 0.14) * (1 + sk) * grow;
    const alpha = Math.min(1, (0.94 + 0.06 * flick) * (1 - 0.5 * dimV));
    ctx.fillStyle = `rgba(169,184,255,${alpha.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

    // Encendida: un anillo plano alrededor, con el mismo aire que la marca deja entre sus dos luces.
    if (glow > 0.01) {
      const gap = R * 0.24, w = Math.max(1, R * 0.1);
      ctx.strokeStyle = `rgba(169,184,255,${(0.85 * glow * (1 - 0.5 * dimV)).toFixed(3)})`;
      ctx.lineWidth = w;
      ctx.beginPath(); ctx.arc(cx, cy, R + gap + w / 2 + (1 - glow) * R * 0.15, 0, Math.PI * 2); ctx.stroke();
    }
    void bright;
  };

  // Sin pantalla a la vista, no se dibuja: cuida la batería.
  const io = new IntersectionObserver(([e]) => { onScreen = !!e?.isIntersecting; });
  io.observe(canvas);
  raf = requestAnimationFrame(frame);

  return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
}
