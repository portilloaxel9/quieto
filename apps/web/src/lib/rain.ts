/**
 * Lluvia generada en el momento, sin archivos. Se arma como suena la lluvia de verdad, en capas:
 * - Lejos: un colchón de lluvia que cae en todos lados (ruido rosado, sin graves que retumben ni agudos que piquen).
 * - Cerca: muchísimas gotitas, cada una un chasquido de ruido cortísimo y suave (no un tono: los tonos
 *   suenan a juguete), con su fuerza, su brillo y su lado. Juntas hacen la textura.
 * - Algunas gotas gordas, más graves y redondas, sobre una hoja o el techo.
 * - Abajo, apenas, el agua que corre: un rumor grave que le da cuerpo.
 * Todo sube y baja muy despacio, como cuando el viento mueve la lluvia.
 * Devuelve dos canales que se repiten sin que se note el empalme, al mismo volumen que el mar.
 */
import { level, loopSeam } from "./noise";

export function rainChannels(sampleRate: number, seconds = 24, seed = 7): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] {
  let s = seed >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const fade = Math.round(sampleRate * 2);
  const len = Math.round(sampleRate * seconds);
  const total = len + fade;
  const L = new Float32Array(total), R = new Float32Array(total);
  const onePole = (hz: number) => 1 - Math.exp(-2 * Math.PI * hz / sampleRate);
  const gustAt = (t: number, ph: number) => 0.82 + 0.12 * Math.sin(2 * Math.PI * t / 13 + ph) + 0.06 * Math.sin(2 * Math.PI * t / 5.3 + ph * 2);

  // Lejos y abajo: colchón rosado entre ~450 Hz y ~4,5 kHz, y un rumor grave de agua que corre.
  {
    const lpA = onePole(4500), lpB = onePole(6500), hp = Math.exp(-2 * Math.PI * 450 / sampleRate);
    const lpLow = onePole(320), hpLow = Math.exp(-2 * Math.PI * 110 / sampleRate);
    for (const [ch, ph] of [[L, 0], [R, 1.9]] as const) {
      let b0 = 0, b1 = 0, b2 = 0, a = 0, a2 = 0, hx = 0, hy = 0, gx = 0, gy = 0;
      let br = 0, lo = 0, lhx = 0, lhy = 0, l2x = 0, l2y = 0;
      for (let i = 0; i < total; i++) {
        const w = rnd() * 2 - 1;
        b0 = 0.99765 * b0 + w * 0.099046;
        b1 = 0.963 * b1 + w * 0.2965164;
        b2 = 0.57 * b2 + w * 1.0526913;
        const pink = (b0 + b1 + b2 + w * 0.1848) * 0.11;
        a += lpA * (pink - a); a2 += lpB * (a - a2);
        hy = hp * (hy + a2 - hx); hx = a2;
        gy = hp * (gy + hy - gx); gx = hy;
        br = br * 0.997 + (rnd() * 2 - 1) * 0.05;
        lo += lpLow * (br - lo);
        lhy = hpLow * (lhy + lo - lhx); lhx = lo;
        l2y = hpLow * (l2y + lhy - l2x); l2x = lhy;
        const t = i / sampleRate;
        ch[i] = gy * 0.55 * gustAt(t, ph) + l2y * 0.09;
      }
    }
  }

  // Cerca: gotitas. Cada una es ruido que se apaga en 1 a 4 ms, filtrado con su propio brillo.
  // La fuerza sigue una curva empinada: muchas apenas se oyen y unas pocas se notan.
  const grain = (start: number, tau: number, cutoff: number, amp: number, pan: number) => {
    const dur = Math.min(Math.round(tau * 6 * sampleRate), total - start);
    const k = onePole(cutoff), gl = Math.sqrt(1 - pan), gr = Math.sqrt(pan);
    let f = 0, prev = 0;
    for (let n = 0; n < dur; n++) {
      const env = Math.exp(-n / (tau * sampleRate)) * Math.min(1, n / (sampleRate * 0.0004));
      f += k * ((rnd() * 2 - 1) - f);
      // Le saca lo grave a cada gota (derivada suave): chasquido limpio, sin "pum".
      const v = (f - prev * 0.6) * env * amp; prev = f;
      L[start + n]! += v * gl;
      R[start + n]! += v * gr;
    }
  };
  const small = Math.round(seconds * 420);
  for (let n = 0; n < small; n++) {
    const start = Math.floor(rnd() * len);
    const t = start / sampleRate;
    const amp = 0.5 * Math.pow(rnd(), 3.2) * gustAt(t, 0.7);
    grain(start, 0.0009 + rnd() * 0.0028, 2400 + rnd() * 4200, amp, rnd());
  }
  // Gotas gordas: menos, más graves y un poco más largas, como sobre una hoja.
  const heavy = Math.round(seconds * 9);
  for (let n = 0; n < heavy; n++) {
    const start = Math.floor(rnd() * len);
    grain(start, 0.004 + rnd() * 0.006, 900 + rnd() * 1400, 0.35 * (0.3 + 0.7 * rnd()) ** 2, 0.15 + rnd() * 0.7);
  }

  const l = loopSeam(L, len, fade), r = loopSeam(R, len, fade);
  level(l, r);
  return [l as Float32Array<ArrayBuffer>, r as Float32Array<ArrayBuffer>];
}
