import { useEffect, useRef } from "react";

/**
 * Polvo de luz: unas pocas motas muy tenues que suben despacio por el fondo, como en un cuarto con poca luz.
 * Hace que la pantalla se sienta habitada sin pedir atención. Nunca parpadean: aparecen y se apagan en segundos.
 * Con movimiento reducido no se dibujan. Se pausan con la pestaña oculta.
 */
export function Motes({ count = 14 }: { count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    let w = 0, h = 0;
    const size = () => { w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size();
    addEventListener("resize", size);
    // Cada mota: posición, velocidad lenta hacia arriba, vaivén, y una vida de 14 a 30 s (entra y sale en ~4 s).
    const born = (m?: { t0: number }) => ({
      x: Math.random(), y: 0.15 + Math.random() * 0.9, r: 0.6 + Math.random() * 1.4,
      vy: 0.004 + Math.random() * 0.006, sway: 6 + Math.random() * 14, ph: Math.random() * 6.28,
      life: 14000 + Math.random() * 16000, t0: performance.now() - (m ? 0 : Math.random() * 14000), a: 0.12 + Math.random() * 0.16,
    });
    const motes = Array.from({ length: count }, () => born());
    let raf = 0, last = performance.now();
    const draw = (t: number) => {
      const dt = Math.min(64, t - last); last = t;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < motes.length; i++) {
        let m = motes[i]!;
        const age = t - m.t0;
        if (age > m.life || m.y < -0.05) { m = motes[i] = born(m); continue; }
        m.y -= (m.vy * dt) / 1000;
        const fade = Math.min(1, age / 4000, (m.life - age) / 4000);
        const x = m.x * w + Math.sin(t / 3200 + m.ph) * m.sway;
        const y = m.y * h;
        const g = ctx.createRadialGradient(x, y, 0, x, y, m.r * 5);
        g.addColorStop(0, `rgba(223,227,238,${(m.a * fade).toFixed(3)})`);
        g.addColorStop(0.35, `rgba(169,184,255,${(m.a * fade * 0.45).toFixed(3)})`);
        g.addColorStop(1, "rgba(169,184,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, m.r * 5, 0, 6.2832); ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    const vis = () => { cancelAnimationFrame(raf); if (document.visibilityState === "visible") { last = performance.now(); raf = requestAnimationFrame(draw); } };
    document.addEventListener("visibilitychange", vis);
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", size); document.removeEventListener("visibilitychange", vis); };
  }, [count]);
  return <canvas className="motes" ref={ref} aria-hidden="true" />;
}
