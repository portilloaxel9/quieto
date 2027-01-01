import { useEffect, useState } from "react";
import type { Sound } from "../lib/audio";

/**
 * El horizonte de tu lugar, abajo de Descansar: formas planas, un color por forma, sin brillos.
 * Sigue la hora de verdad: de noche hay estrellas chicas (quietas, no titilan); al amanecer,
 * una línea fina de Luz en el horizonte; de día, nada más que el paisaje.
 */
// Lo lejano más oscuro (Refugio) y lo cercano un poco más claro (Profundidad): la distancia se dice con el tono, sin transparencias.
const REFUGIO = "#111522", PROF = "#252B3B", LUZ = "#A9B8FF";
const STARS = [[28, 96, 1.1], [86, 112, 0.9], [150, 100, 1], [250, 108, 1.2], [300, 94, 0.9], [360, 114, 1]] as const;

function momentOf(h: number): "noche" | "alba" | "dia" {
  if (h >= 5 && h < 8) return "alba";
  if (h >= 8 && h < 19) return "dia";
  return "noche";
}

export function Horizon({ place }: { place: Sound }) {
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => { const t = setInterval(() => setHour(new Date().getHours()), 60000); return () => clearInterval(t); }, []);
  if (place === "marron" || place === "silencio") return null;
  const m = momentOf(hour);
  const sky = (
    <>
      {m === "noche" && STARS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={LUZ} />)}
      {m !== "dia" && place !== "lluvia" && place !== "chapa" && <circle cx={334} cy={m === "alba" ? 112 : 100} r={6} fill={LUZ} />}
    </>
  );
  return (
    <>
    {/* El cielo va arriba, detrás del título: lejos de los botones. */}
    <svg className="sky-top" viewBox="0 0 390 120" preserveAspectRatio="xMidYMin meet" aria-hidden="true" key={"s" + place}>{sky}</svg>
    <svg className="horizon" viewBox="0 0 390 150" preserveAspectRatio="xMidYMax meet" aria-hidden="true" key={place}>
      {place === "campo" && (
        <>
          <path d="M0 112 C70 96 130 92 200 100 S330 92 390 104 V150 H0Z" fill={REFUGIO} />
          <path d="M0 124 C90 104 170 104 250 114 S360 112 390 118 V150 H0Z" fill={PROF} />
          {m === "alba" && <path d="M0 112 C70 96 130 92 200 100 S330 92 390 104" fill="none" stroke={LUZ} strokeWidth="1" />}
        </>
      )}
      {place === "mar" && (
        <>
          <path d="M0 96 H390" stroke={m === "alba" ? LUZ : PROF} strokeWidth="1" />
          <path d="M0 112c20 0 20-4 45-4s25 4 45 4 20-4 45-4 25 4 45 4 20-4 45-4 25 4 45 4 20-4 45-4 25 4 35 4" fill="none" stroke={PROF} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M0 132c20 0 20-5 45-5s25 5 45 5 20-5 45-5 25 5 45 5 20-5 45-5 25 5 45 5 20-5 45-5 25 5 35 5" fill="none" stroke={PROF} strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {(place === "lluvia" || place === "chapa") && (
        <g stroke={PROF} strokeWidth="1.5" strokeLinecap="round">
          {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${18 + i * 27} ${40 + (i % 3) * 16} l-6 14`} />)}
        </g>
      )}
      {place === "chapa" && (
        <>
          <path d="M-10 150 L195 78 L400 150 Z" fill={REFUGIO} />
          <g stroke={PROF} strokeWidth="1.5" strokeLinecap="round">
            {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${60 + i * 34} ${150} L${195 + (i - 4) * 6} ${84 + Math.abs(i - 4) * 3}`} />)}
          </g>
          {m === "alba" && <path d="M-10 150 L195 78 L400 150" fill="none" stroke={LUZ} strokeWidth="1" />}
        </>
      )}
    </svg>
    </>
  );
}
