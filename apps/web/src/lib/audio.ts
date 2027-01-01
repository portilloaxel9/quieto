/** Sonidos generados en el momento: sin archivos, sin red. Siempre entran despacio. */
import { rainChannels } from "./rain";
import { brownNoise, seaNoise } from "./noise";
import { campo, chapa } from "./places";

export type Sound = "mar" | "campo" | "chapa" | "lluvia" | "marron" | "silencio";

export class Ambience {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private src: AudioBufferSourceNode | null = null;
  private lfo: OscillatorNode | null = null;
  private volume = 0.35;
  private fadeTimer: number | undefined;
  private rain: AudioBuffer | null = null;

  private ensure() {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.gain = this.ctx.createGain();
      this.gain.connect(this.ctx.destination);
    }
    return { ctx: this.ctx, gain: this.gain! };
  }

  private brown: AudioBuffer | null = null;
  private sea: AudioBuffer | null = null;
  private stereo(ctx: AudioContext, [l, r]: [Float32Array, Float32Array]) {
    const buf = ctx.createBuffer(2, l.length, ctx.sampleRate);
    buf.copyToChannel(l as Float32Array<ArrayBuffer>, 0);
    buf.copyToChannel(r as Float32Array<ArrayBuffer>, 1);
    return buf;
  }
  /** El mar suena igual que siempre; solo se fundió el empalme del bucle (antes saltaba cada 6 s). */
  private seaBuffer(ctx: AudioContext) { return (this.sea ??= this.stereo(ctx, seaNoise(ctx.sampleRate))); }
  /** Ruido marrón cálido (lib/noise.ts): sin retumbe, sin empalme, al volumen del mar. */
  private brownBuffer(ctx: AudioContext) { return (this.brown ??= this.stereo(ctx, brownNoise(ctx.sampleRate))); }
  private places: Partial<Record<"campo" | "chapa", AudioBuffer>> = {};
  /** Los lugares de acá (lib/places.ts): se arman la primera vez que se eligen. */
  private placeBuffer(ctx: AudioContext, p: "campo" | "chapa") {
    if (!this.places[p]) {
      const rain = this.rainBuffer(ctx);
      this.places[p] = this.stereo(ctx, p === "campo" ? campo(ctx.sampleRate) : chapa(ctx.sampleRate, 24, 31, [rain.getChannelData(0), rain.getChannelData(1)]));
    }
    return this.places[p]!;
  }

  /** La lluvia se arma una sola vez: colchón lejano y gotas cercanas. */
  private rainBuffer(ctx: AudioContext) {
    if (!this.rain) {
      const [l, r] = rainChannels(ctx.sampleRate);
      this.rain = ctx.createBuffer(2, l.length, ctx.sampleRate);
      this.rain.copyToChannel(l, 0);
      this.rain.copyToChannel(r, 1);
    }
    return this.rain;
  }

  private stream: MediaStreamAudioDestinationNode | null = null;
  private el: HTMLAudioElement | null = null;

  /**
   * Para dormir: el sonido sale por un elemento de audio con su sesión de medios, así el celular lo trata
   * como música y sigue sonando con la pantalla bloqueada (con Web Audio solo, Android lo puede cortar).
   */
  keepPlaying(on: boolean) {
    const { ctx, gain } = this.ensure();
    if (on && !this.el) {
      try {
        this.stream = ctx.createMediaStreamDestination();
        const el = new Audio();
        el.srcObject = this.stream.stream;
        gain.disconnect();
        gain.connect(this.stream);
        void el.play().catch(() => { /* si no deja, sigue sonando por Web Audio */ gain.disconnect(); gain.connect(ctx.destination); });
        this.el = el;
        const ms = navigator.mediaSession;
        if (ms) {
          ms.metadata = new MediaMetadata({ title: "Dormir", artist: "quieto", artwork: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }] });
          ms.setActionHandler("pause", () => { this.fadeOut(3); });
          ms.playbackState = "playing";
        }
      } catch { /* sin MediaStream: queda Web Audio */ }
    }
    if (!on && this.el) {
      try { this.el.pause(); } catch { /* nada */ }
      this.el.srcObject = null;
      this.el = null;
      gain.disconnect();
      gain.connect(ctx.destination);
      this.stream = null;
      try { if (navigator.mediaSession) { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = "none"; } } catch { /* nada */ }
    }
  }

  stop() {
    try { this.src?.stop(); } catch { /* ya detenido */ }
    try { this.lfo?.stop(); } catch { /* ya detenido */ }
    this.src = null;
    this.lfo = null;
  }

  play(sound: Sound) {
    // Si había un apagado gradual en curso, no tiene que cortar el sonido nuevo.
    window.clearTimeout(this.fadeTimer);
    this.stop();
    if (sound === "silencio") return;
    const { ctx, gain } = this.ensure();
    void ctx.resume();
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(this.volume, ctx.currentTime + 3);

    const src = ctx.createBufferSource();
    src.buffer = sound === "lluvia" ? this.rainBuffer(ctx) : sound === "mar" ? this.seaBuffer(ctx) : sound === "campo" || sound === "chapa" ? this.placeBuffer(ctx, sound) : this.brownBuffer(ctx);
    src.loop = true;
    let node: AudioNode = src;

    if (sound === "mar") {
      const swell = ctx.createGain(); swell.gain.value = 0.55;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
      const depth = ctx.createGain(); depth.gain.value = 0.45;
      lfo.connect(depth); depth.connect(swell.gain); lfo.start();
      const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900;
      node.connect(f); f.connect(swell); node = swell;
      this.lfo = lfo;
    }
    node.connect(gain);
    src.start();
    this.src = src;
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.ctx && this.gain) {
      this.gain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.gain.gain.value = v;
    }
  }

  /** Apagado gradual al terminar una sesión. */
  fadeOut(seconds = 30) {
    if (!this.ctx || !this.gain) return;
    const g = this.gain.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, t + seconds);
    window.clearTimeout(this.fadeTimer);
    this.fadeTimer = window.setTimeout(() => this.stop(), seconds * 1000 + 200);
  }
}
