import { useEffect, useRef } from "react";
import { MARK } from "@quieto/core";

/**
 * La marca se arma y respira una vez con vos (Bienvenida). Plana y de un color, como la marca.
 *
 * - La luz grande aparece desde un punto y frena largo (nada rebota).
 * - La chica llega en arco desde abajo a la derecha, acelerando de a poco y frenando largo.
 *   El hueco de la grande no se anima aparte: está siempre centrado en la chica, así se abre solo
 *   a medida que se acerca (la grande le deja lugar).
 * - Después, una respiración: la grande crece al inhalar (4 s) y vuelve al exhalar (6 s); la chica
 *   se corre lo mismo, así el aire entre las dos no cambia nunca.
 * Con movimiento reducido se dibuja armada, quieta.
 */
export const INTRO = {
  /** cuándo empieza a inhalar y a exhalar, y cuándo termina la respiración (ms desde que aparece) */
  inhale: 5800, exhale: 9800, rested: 15800,
} as const;

const { big: B, small: S, gap } = MARK.geometry;
const CUT = S.r + gap; // el hueco que la grande le deja a la chica
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);
/** acelera de a poco y frena largo */
const glide = (p: number) => (p < 0.35 ? 0.35 * Math.pow(p / 0.35, 2) * 0.6 : 0.21 + 0.79 * easeOut((p - 0.35) / 0.65));
const sine = (p: number) => -(Math.cos(Math.PI * clamp(p)) - 1) / 2;
const bez = (a: number, b: number, c: number, d: number, t: number) =>
  (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;

export function MarkIntro({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now();
    let raf = 0;
    const draw = (now: number) => {
      const w = canvas.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2);
      if (w && canvas.width !== Math.round(w * dpr)) { canvas.width = canvas.height = Math.round(w * dpr); }
      const ms = reduce ? 99999 : now - t0, t = ms / 1000;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // El lienzo tiene aire alrededor de la marca (140 unidades, la marca en el medio): así la chica entra desde afuera sin cortarse.
      const k = canvas.width / 140;
      ctx.setTransform(k, 0, 0, k, 20 * k, 20 * k);

      // Respiración: 1 → 1,12 al inhalar, de vuelta al exhalar; después, apenas.
      let b = 1;
      if (ms >= INTRO.inhale && ms < INTRO.exhale) b = 1 + 0.12 * sine((ms - INTRO.inhale) / 4000);
      else if (ms >= INTRO.exhale && ms < INTRO.rested) b = 1 + 0.12 * (1 - sine((ms - INTRO.exhale) / 6000));
      else if (ms >= INTRO.rested && !reduce) b = 1 + 0.015 * Math.sin(((ms - INTRO.rested) / 10000) * Math.PI * 2);

      const R = B.r * easeOut(clamp(t / 1.3)) * b;
      // La chica: llega en arco y frena largo; crece mientras viene.
      const p = glide(clamp((t - 0.6) / 2.6));
      const sr = S.r * easeOut(clamp((t - 0.6) / 1.1));
      let sx = bez(108, 116, 98, S.x, p), sy = bez(112, 68, 24, S.y, p);
      // Al respirar se corre junto con el borde de la grande: el aire no cambia.
      const ux = S.x - B.x, uy = S.y - B.y, ul = Math.hypot(ux, uy), push = B.r * (b - 1);
      sx += (ux / ul) * push * p; sy += (uy / ul) * push * p;

      ctx.fillStyle = "#A9B8FF";
      if (R > 0.2) {
        ctx.beginPath(); ctx.arc(B.x, B.y, R, 0, Math.PI * 2); ctx.fill();
        // El hueco, siempre alrededor de la chica: se abre solo cuando se acerca.
        if (sr > 0.2) {
          ctx.globalCompositeOperation = "destination-out";
          ctx.beginPath(); ctx.arc(sx, sy, sr * (CUT / S.r), 0, Math.PI * 2); ctx.fill();
          ctx.globalCompositeOperation = "source-over";
        }
      }
      if (sr > 0.2) { ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill(); }
      if (!reduce && !document.hidden) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    const vis = () => { if (!document.hidden && !reduce) { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); } };
    document.addEventListener("visibilitychange", vis);
    return () => { cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", vis); };
  }, []);
  return <canvas ref={ref} className={className} role="img" aria-label="quieto" />;
}
