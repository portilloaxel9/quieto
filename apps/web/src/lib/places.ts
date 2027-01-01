/**
 * Lugares de acá, hechos sonido en el momento (sin archivos ni red). Dos canales, bucle sin empalme,
 * al mismo volumen que el mar. Nada que sobresalte: ni perros, ni bocinas, ni golpes fuertes.
 */
import { level, loopSeam } from "./noise";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/**
 * El campo de noche: un coro de grillos, cada uno con su tono y su ritmo, unos cerca y otros lejos;
 * alguna rana de vez en cuando; y debajo, el aire quieto de la noche.
 */
export function campo(sampleRate: number, seconds = 40, seed = 23): [Float32Array, Float32Array] {
  const r = rng(seed);
  const len = Math.round(sampleRate * seconds), fade = Math.round(sampleRate * 3), total = len + fade;
  const L = new Float32Array(total), R = new Float32Array(total);

  // El aire de la noche: ruido muy grave y bajito, que apenas se mueve.
  {
    const lp = 1 - Math.exp(-2 * Math.PI * 500 / sampleRate), hp = Math.exp(-2 * Math.PI * 60 / sampleRate);
    for (const [ch, ph] of [[L, 0], [R, 2.3]] as const) {
      let b = 0, f = 0, hx = 0, hy = 0;
      for (let i = 0; i < total; i++) {
        b = b * 0.998 + (r() * 2 - 1) * 0.05;
        f += lp * (b - f);
        hy = hp * (hy + f - hx); hx = f;
        ch[i] = hy * (0.9 + 0.1 * Math.sin(2 * Math.PI * i / sampleRate / 17 + ph)) * 0.09;
      }
    }
  }

  // Grillos: cada uno canta en trenes de 3 o 4 pulsos cortos, con su propio tono (3,6 a 5,2 kHz) y su pausa.
  const crickets = 9;
  for (let c = 0; c < crickets; c++) {
    const near = c < 3;
    const f0 = 3600 + r() * 1600;
    const pan = r();
    const gl = Math.sqrt(1 - pan), gr = Math.sqrt(pan);
    const amp = near ? 0.05 + r() * 0.03 : 0.012 + r() * 0.015;
    const period = 0.55 + r() * 0.7;
    const pulses = 3 + Math.floor(r() * 2);
    const pulseLen = 0.014 + r() * 0.01, gap = 0.028 + r() * 0.012;
    // Cada grillo calla y vuelve a cantar a su manera: así el coro nunca se vuelve un patrón.
    let t = r() * period;
    while (t < total / sampleRate) {
      const singing = Math.sin(2 * Math.PI * t / (13 + c * 3.7) + c) > -0.55;
      if (singing) {
        for (let p = 0; p < pulses; p++) {
          const s0 = Math.floor((t + p * (pulseLen + gap)) * sampleRate);
          const n = Math.floor(pulseLen * sampleRate);
          for (let k = 0; k < n && s0 + k < total; k++) {
            const x = k / n;
            const env = Math.sin(Math.PI * x) ** 2;
            const v = Math.sin(2 * Math.PI * f0 * (s0 + k) / sampleRate) * env * amp;
            L[s0 + k]! += v * gl; R[s0 + k]! += v * gr;
          }
        }
      }
      t += period * (0.92 + r() * 0.16);
    }
  }

  // Alguna rana lejos: un croar grave, con su temblor, cada tanto.
  const frogs = Math.round(seconds / 7);
  for (let n = 0; n < frogs; n++) {
    const start = Math.floor(r() * len);
    const dur = Math.floor((0.25 + r() * 0.2) * sampleRate);
    const f0 = 280 + r() * 180, trem = 28 + r() * 14, pan = 0.2 + r() * 0.6;
    const gl = Math.sqrt(1 - pan), gr = Math.sqrt(pan);
    let lp = 0; const k = 1 - Math.exp(-2 * Math.PI * 900 / sampleRate);
    for (let i = 0; i < dur && start + i < total; i++) {
      const t = i / sampleRate;
      const env = Math.sin(Math.PI * i / dur) * (0.55 + 0.45 * Math.sin(2 * Math.PI * trem * t));
      // Tono con armónicos (diente suave), filtrado: suena a garganta, no a pitido.
      const saw = ((f0 * t) % 1) * 2 - 1;
      lp += k * (saw - lp);
      const v = lp * env * 0.05;
      L[start + i]! += v * gl; R[start + i]! += v * gr;
    }
  }

  const l = loopSeam(L, len, fade), rr = loopSeam(R, len, fade);
  // Los grillos cantan agudo, donde el oído es más sensible: más bajo que el mar para que se sientan igual.
  level(l, rr, 0.075);
  return [l, rr];
}

/**
 * Lluvia en la chapa: el techo de una casa vieja. Debajo, la lluvia que cae en el patio; arriba,
 * las gotas que pegan en la chapa, cada una con su "tic" metálico que se apaga enseguida (unas pocas
 * resonancias que no son armónicas, como el metal), y el tamborileo grave del techo.
 */
export function chapa(sampleRate: number, seconds = 24, seed = 31, rainBed?: [Float32Array, Float32Array]): [Float32Array, Float32Array] {
  const r = rng(seed);
  const len = Math.round(sampleRate * seconds), fade = Math.round(sampleRate * 2), total = len + fade;
  const L = new Float32Array(total), R = new Float32Array(total);

  // La lluvia de afuera, más lejos y más oscura (si viene la lluvia ya armada, se usa esa).
  if (rainBed) {
    const [bl, br] = rainBed;
    let fl = 0, fr = 0; const k = 1 - Math.exp(-2 * Math.PI * 2200 / sampleRate);
    for (let i = 0; i < total; i++) {
      fl += k * (bl[i % bl.length]! - fl); fr += k * (br[i % br.length]! - fr);
      L[i] = fl * 0.55; R[i] = fr * 0.55;
    }
  }

  // Tamborileo del techo: golpecitos graves y apagados, muchos, que se funden.
  const thuds = Math.round(seconds * 60);
  for (let n = 0; n < thuds; n++) {
    const start = Math.floor(r() * len);
    const dur = Math.floor(0.03 * sampleRate);
    const amp = 0.18 * Math.pow(r(), 2), pan = r();
    const gl = Math.sqrt(1 - pan), gr = Math.sqrt(pan);
    let f = 0; const k = 1 - Math.exp(-2 * Math.PI * (180 + r() * 160) / sampleRate);
    for (let i = 0; i < dur && start + i < total; i++) {
      f += k * ((r() * 2 - 1) - f);
      const v = f * Math.exp(-i / (0.006 * sampleRate)) * amp;
      L[start + i]! += v * gl; R[start + i]! += v * gr;
    }
  }

  // Gotas en la chapa: un chasquido que hace sonar el metal apenas (resonancias inarmónicas, cortas).
  const ticks = Math.round(seconds * 22);
  for (let n = 0; n < ticks; n++) {
    const start = Math.floor(r() * len);
    const base = 1100 + r() * 900;
    const modes = [1, 2.31, 3.87, 5.12].map((m) => ({ f: base * m * (0.98 + r() * 0.04), a: 1 / (m * 1.6), tau: (0.012 + r() * 0.02) / Math.sqrt(m) }));
    const amp = 0.09 * Math.pow(0.25 + r() * 0.75, 2), pan = r();
    const gl = Math.sqrt(1 - pan), gr = Math.sqrt(pan);
    const dur = Math.min(Math.floor(0.09 * sampleRate), total - start);
    const ph = modes.map(() => r() * Math.PI * 2);
    for (let i = 0; i < dur; i++) {
      const t = i / sampleRate;
      // Arranque con un poquito de ruido (el golpe del agua) y después solo el metal que se apaga.
      let v = (r() * 2 - 1) * Math.exp(-t / 0.0015) * 0.6;
      for (let m = 0; m < modes.length; m++) v += Math.sin(2 * Math.PI * modes[m]!.f * t + ph[m]!) * modes[m]!.a * Math.exp(-t / modes[m]!.tau);
      v *= amp * Math.min(1, i / (sampleRate * 0.0003));
      L[start + i]! += v * gl; R[start + i]! += v * gr;
    }
  }

  const l = loopSeam(L, len, fade), rr = loopSeam(R, len, fade);
  level(l, rr);
  return [l, rr];
}
