/**
 * Ruidos para dormir, generados en el momento (sin archivos ni red). Todos devuelven dos canales que se
 * repiten sin que se note el empalme: la cola se funde con el comienzo, así no hay un "toc" cada tantos segundos.
 * Todos salen al mismo volumen percibido que el mar, que es la referencia.
 */

/** Volumen (RMS) de referencia: el del mar. */
export const TARGET_RMS = 0.14;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/** Funde el final con el principio y deja la duración justa del bucle. */
export function loopSeam(ch: Float32Array, len: number, fade: number) {
  for (let i = 0; i < fade; i++) {
    // Curva de igual potencia: el empalme no baja de volumen en el medio.
    const g = Math.sin((i / fade) * Math.PI / 2);
    ch[i] = ch[i]! * g + ch[len + i]! * Math.cos((i / fade) * Math.PI / 2);
  }
  return ch.slice(0, len);
}

/** Lleva los dos canales al volumen de referencia, redondeando picos sin que se note. */
export function level(L: Float32Array, R: Float32Array, target = TARGET_RMS) {
  let sum = 0;
  for (let i = 0; i < L.length; i++) sum += L[i]! * L[i]! + R[i]! * R[i]!;
  const k = target / (Math.sqrt(sum / (2 * L.length)) || 1);
  for (let i = 0; i < L.length; i++) { L[i] = Math.tanh(L[i]! * k); R[i] = Math.tanh(R[i]! * k); }
}

/**
 * El mar, tal como estaba (lo que suena es este ruido con el oleaje del motor de audio), pero con el empalme
 * fundido: antes había un salto cada 6 s.
 */
export function seaNoise(sampleRate: number, seconds = 6): [Float32Array, Float32Array] {
  const len = Math.round(sampleRate * seconds), fade = Math.round(sampleRate * 0.6), total = len + fade;
  const out: Float32Array[] = [];
  for (let c = 0; c < 2; c++) {
    const d = new Float32Array(total);
    let last = 0;
    for (let i = 0; i < total; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    out.push(loopSeam(d, len, fade));
  }
  return [out[0]!, out[1]!];
}

/**
 * Ruido marrón cálido: grave y parejo, como un ventilador lejano o el interior de un avión.
 * - Sin retumbe: se le saca lo más grave (lo que se siente como presión, no se oye).
 * - Sin aire filoso: los agudos bajan un poco más que en el marrón puro.
 * - Respira apenas: el volumen y el color cambian muy despacio (minutos), para que no se sienta máquina.
 * - Cada oído recibe un ruido distinto: se siente amplio, no adentro de la cabeza.
 */
export function brownNoise(sampleRate: number, seconds = 30, seed = 11): [Float32Array, Float32Array] {
  const r = rng(seed);
  const len = Math.round(sampleRate * seconds), fade = Math.round(sampleRate * 3), total = len + fade;
  const hp = Math.exp(-2 * Math.PI * 48 / sampleRate);
  const out: Float32Array[] = [];
  for (let c = 0; c < 2; c++) {
    const d = new Float32Array(total);
    let b = 0, h1x = 0, h1y = 0, h2x = 0, h2y = 0, lp = 0;
    const ph = c * 2.1;
    for (let i = 0; i < total; i++) {
      const t = i / sampleRate;
      // Marrón: blanco integrado con fuga (sin derivar).
      b = b * 0.9985 + (r() * 2 - 1) * 0.06;
      // Dos pasa-altos suaves a 48 Hz: fuera el retumbe (en el celu no se oye, con auriculares es presión) y la deriva.
      h1y = hp * (h1y + b - h1x); h1x = b;
      h2y = hp * (h2y + h1y - h2x); h2x = h1y;
      // El color cambia muy despacio, entre más oscuro y un poco más abierto.
      const cut = 520 + 160 * Math.sin(2 * Math.PI * t / 37 + ph) + 70 * Math.sin(2 * Math.PI * t / 13 + ph * 1.7);
      lp += (1 - Math.exp(-2 * Math.PI * cut / sampleRate)) * (h2y - lp);
      const sway = 0.93 + 0.05 * Math.sin(2 * Math.PI * t / 23 + ph) + 0.02 * Math.sin(2 * Math.PI * t / 7.7 + ph * 3);
      // Un poco del marrón sin filtrar le devuelve cuerpo; el filtrado lo hace suave.
      d[i] = (lp * 0.8 + h2y * 0.2) * sway;
    }
    out.push(loopSeam(d, len, fade));
  }
  const [L, R] = out as [Float32Array, Float32Array];
  level(L, R);
  return [L, R];
}
