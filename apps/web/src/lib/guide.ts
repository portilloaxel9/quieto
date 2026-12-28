import { breathAt, type BreathPhase } from "@quieto/core";

/** Vibración que marca la respiración. Solo donde el navegador la permite (Android). */
export const canVibrate = typeof navigator !== "undefined" && typeof navigator.vibrate === "function"
  && typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches; // en la compu no vibra nada

/** Un toque largo y suave al inhalar, dos cortos al exhalar. Sigue el reloj compartido. */
export function startBreathVibration(): () => void {
  if (!canVibrate) return () => {};
  let last: BreathPhase | null = null;
  const t = setInterval(() => {
    const { phase } = breathAt();
    if (phase === last) return;
    last = phase;
    try { navigator.vibrate(phase === "inhale" ? 60 : [25, 120, 25]); } catch { /* sin vibración */ }
  }, 100);
  return () => { clearInterval(t); try { navigator.vibrate(0); } catch { /* nada */ } };
}

/** Voz suave para las frases de Anclar, con la voz en español que tenga el dispositivo. */
export const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

function spanishVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang === "es-AR")
    ?? voices.find((v) => /^es-(419|US|MX|UY|CL|CO)/.test(v.lang))
    ?? voices.find((v) => v.lang.startsWith("es"));
}

export function speak(text: string, volume = 0.8) {
  if (!canSpeak || !text) return;
  const s = window.speechSynthesis;
  s.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = spanishVoice();
  if (v) u.voice = v;
  u.lang = v?.lang ?? "es-AR";
  u.rate = 0.82;
  u.pitch = 0.9;
  u.volume = volume;
  s.speak(u);
}

export function hush() {
  if (canSpeak) window.speechSynthesis.cancel();
}

/**
 * Un tono que respira, para respirar con los ojos cerrados: sube despacio al inhalar y baja al exhalar,
 * siguiendo el reloj compartido. Dos senos graves casi iguales (sin brillo), muy bajitos, que entran y salen despacio.
 */
export function startBreathTone(volume = 0.35): () => void {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return () => {};
  const ctx = new AC();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.gain.linearRampToValueAtTime(1, ctx.currentTime + 2);
  master.connect(ctx.destination);
  const swell = ctx.createGain();
  swell.gain.value = 0.0001;
  swell.connect(master);
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass"; lp.frequency.value = 600;
  lp.connect(swell);
  const oscs = [174.6, 175.4].map((f) => { const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f; o.connect(lp); o.start(); return o; });
  const peak = 0.05 + 0.1 * volume;
  let last: BreathPhase | null = null;
  const tick = () => {
    const { phase, progress } = breathAt();
    if (phase === last) return;
    last = phase;
    const now = ctx.currentTime;
    const left = (phase === "inhale" ? 4 : 6) * (1 - progress);
    swell.gain.cancelScheduledValues(now);
    swell.gain.setValueAtTime(Math.max(0.0001, swell.gain.value), now);
    // Sube al inhalar, baja al exhalar: curvas suaves, nada de golpes.
    swell.gain.linearRampToValueAtTime(phase === "inhale" ? peak : 0.004, now + Math.max(0.3, left));
  };
  tick();
  const t = setInterval(tick, 100);
  void ctx.resume?.();
  return () => {
    clearInterval(t);
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + 2.5);
    setTimeout(() => { oscs.forEach((o) => o.stop()); void ctx.close(); }, 2800);
  };
}

/** Un aviso suave por vibración, para el final de una sesión con los ojos cerrados. */
export function softEndBuzz() {
  if (!canVibrate) return;
  try { navigator.vibrate([40, 260, 40]); } catch { /* nada */ }
}
