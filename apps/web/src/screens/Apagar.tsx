import { useEffect, useRef, useState } from "react";
import { UI, ANCHORS, ANCHOR_INTERVAL_MS, SLEEP_LINES, SLEEP_INTERVAL_MS, anchorsFor, type TopicId, BREATH_CUE, SESSION_END, breathAt, breathingWithLabel, syncDelaySeconds } from "@quieto/core";
import { Header, Icon, Soul } from "../components/ui";
import { Ambience, type Sound } from "../lib/audio";
import { canSpeak, canVibrate, hush, speak, startBreathVibration } from "../lib/guide";

const SOUNDS: { id: Sound; label: string }[] = [
  { id: "lluvia", label: "Lluvia" },
  { id: "mar", label: "Mar" },
  { id: "marron", label: "Ruido marrón" },
  { id: "silencio", label: "Silencio" },
];

type Mode = "respirar" | "anclar" | "dormir";
/** Los dos usos de Descansar. Bajar la ansiedad dura 3 minutos y termina solo; Para dormir, lo que elijas. */
type Use = "bajar" | "dormir";
const BAJAR_MIN = 3;

/** Lo último que elegiste queda en este dispositivo, para empezar con un toque la próxima vez. */
const KEY = "quieto.apagar";
interface Remembered { sound: Sound; minutes: number; vibe: boolean; voice: boolean; anclar: boolean }
function remembered(): Remembered {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return {
      sound: SOUNDS.some((s) => s.id === v.sound) ? v.sound : "mar",
      // Duración para dormir (bajar la ansiedad siempre dura 3 minutos).
      minutes: [0, 20, 30, 60].includes(v.minutes) ? v.minutes : 30,
      vibe: v.vibe === true,
      voice: v.voice === true,
      anclar: v.anclar === true,
    };
  } catch { return { sound: "mar", minutes: 30, vibe: false, voice: false, anclar: false }; }
}
function remember(v: Remembered) {
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* sin guardado: no pasa nada */ }
}

/**
 * Descansar tiene dos usos claros, con principio y fin:
 * - Bajar la ansiedad: 3 minutos respirando con la luz (o con frases para anclarte, si lo elegís). Termina solo.
 * - Para dormir: sonido suave y pocas frases lentas; la pantalla se apaga y el sonido se va solo.
 * Los ajustes (sonido, volumen, duración para dormir, vibración, voz) quedan en segundo plano.
 * `now`: se entró con "Necesito bajar ahora": arranca solo bajar la ansiedad, con lo último elegido.
 */
export function Apagar({ onBack, onHelp, lit, peers, topics = [], now = false }: { onBack: () => void; onHelp: () => void; lit: boolean; peers: number; topics?: TopicId[]; now?: boolean }) {
  const ambience = useRef(new Ambience()).current;
  const last = useRef(remembered()).current;
  const [use, setUse] = useState<Use>("bajar");
  const [anclar, setAnclar] = useState(last.anclar);
  const mode: Mode = use === "dormir" ? "dormir" : anclar ? "anclar" : "respirar";
  const [ended, setEnded] = useState(false);
  const [sound, setSound] = useState<Sound | null>(null);
  const [chosen, setChosen] = useState<Sound>(last.sound);
  const [minutes, setMinutes] = useState(last.minutes);
  const [vibe, setVibe] = useState(last.vibe);
  const [voice, setVoice] = useState(last.voice);
  const [volume, setVolume] = useState(0.35);
  const [cue, setCue] = useState("");
  const [quiet, setQuiet] = useState(false);
  const [adjust, setAdjust] = useState(false);
  // El reloj de respiración se fija una vez: el alma ya respira en fase cuando empieza a hacerlo.
  const [delay] = useState(() => `${syncDelaySeconds()}s`);
  const running = sound !== null;

  // Texto de la respiración o del anclaje
  useEffect(() => {
    if (!running) return;
    if (mode === "respirar") {
      const t = setInterval(() => setCue(BREATH_CUE[breathAt().phase]), 250);
      return () => clearInterval(t);
    }
    if (mode === "dormir") {
      // Pocas frases, lentas; cuando se terminan, queda solo el sonido.
      let i = 0;
      setCue(SLEEP_LINES[0]!);
      const t = setInterval(() => { i++; setCue(i < SLEEP_LINES.length ? SLEEP_LINES[i]! : ""); if (i >= SLEEP_LINES.length) clearInterval(t); }, SLEEP_INTERVAL_MS);
      return () => clearInterval(t);
    }
    let i = 0;
    // Anclar habla también de lo que le pasa, si lo contó (una frase del tema, una de siempre).
    const anchors = anchorsFor(topics, ANCHORS);
    setCue(anchors[0]!);
    const t = setInterval(() => { i++; setCue(anchors[i % anchors.length]!); }, ANCHOR_INTERVAL_MS);
    return () => clearInterval(t);
  }, [running, mode, topics]);

  // Duración y apagado gradual: bajar la ansiedad termina a los 3 minutos; dormir, a lo que elegiste.
  const length = use === "bajar" ? BAJAR_MIN : minutes;
  useEffect(() => {
    if (!running || !length) return;
    const t = setTimeout(() => {
      // Para dormir, el sonido se va más despacio: un minuto.
      ambience.fadeOut(use === "dormir" ? 60 : 8);
      setSound(null);
      setQuiet(false);
      setCue(SESSION_END);
      setEnded(true);
    }, length * 60000);
    return () => clearTimeout(t);
  }, [running, length, ambience, use]);

  // La interfaz desaparece si no la tocás
  useEffect(() => {
    if (!running || mode === "anclar") return;
    const after = mode === "dormir" ? 12000 : 9000;
    let t = setTimeout(() => setQuiet(true), after);
    const wake = () => { setQuiet(false); clearTimeout(t); t = setTimeout(() => setQuiet(true), after); };
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    return () => { clearTimeout(t); window.removeEventListener("pointerdown", wake); window.removeEventListener("keydown", wake); };
  }, [running, mode]);

  useEffect(() => () => { ambience.keepPlaying(false); ambience.stop(); hush(); }, [ambience]);

  // Dormir: el sonido sigue con el teléfono bloqueado.
  useEffect(() => {
    ambience.keepPlaying(running && mode === "dormir");
  }, [running, mode, ambience]);


  // Vibración que marca la respiración (si el dispositivo la tiene y la elegiste).
  useEffect(() => {
    if (!running || mode !== "respirar" || !vibe) return;
    return startBreathVibration();
  }, [running, mode, vibe]);

  // Voz suave para cada frase de Anclar.
  useEffect(() => {
    if (!running || mode !== "anclar" || !voice) { hush(); return; }
    speak(cue, Math.min(1, 0.5 + volume));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cue, running, mode, voice]);

  // Terminar: el sonido se va despacio y queda la frase de cierre.
  const stop = () => { ambience.fadeOut(3); setSound(null); setQuiet(false); setAdjust(false); setCue(SESSION_END); setEnded(true); };
  const save = (v: Partial<Remembered>) => remember({ sound: chosen, minutes, vibe, voice, anclar, ...v });
  /** Cambia el sonido (y si no estaba sonando, arranca). */
  const pick = (s: Sound) => { ambience.play(s); setSound(s); setChosen(s); setEnded(false); save({ sound: s }); };
  const begin = (u: Use) => { setUse(u); setAdjust(false); setCue(""); pick(chosen); };
  const toggleAnclar = () => { const v = !anclar; setAnclar(v); save({ anclar: v }); };
  const pickMinutes = (m: number) => { setMinutes(m); save({ minutes: m }); };
  const toggleVibe = () => { const v = !vibe; setVibe(v); save({ vibe: v }); if (v) try { navigator.vibrate(60); } catch { /* nada */ } };
  const toggleVoice = () => { const v = !voice; setVoice(v); save({ voice: v }); if (!v) hush(); };

  // "Necesito bajar ahora": arranca solo, sin pedir nada.
  const started = useRef(false);
  useEffect(() => {
    if (!now || started.current) return;
    started.current = true;
    begin("bajar");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);

  const A = UI.apagar;
  const subtitle = now ? A.nowSub : running && use === "dormir" ? A.sleepSub : A.sub;
  return (
    <section className={"view apagar" + (quiet ? " quiet" : "") + (use === "dormir" && running ? " night" : "")}>
      <Header title={A.title} subtitle={subtitle} onBack={onBack} onHelp={onHelp} />
      <Soul breathing={running && mode !== "anclar"} dim={mode === "anclar"} lit={lit} delay={delay} />
      {/* La frase ocupa el lugar de las dos opciones: al arrancar, nada salta. */}
      <div className={"lead" + (mode === "anclar" ? " long" : "")}>
        {running
          ? <div key={cue} className={"cue" + (mode === "anclar" ? " long" : "")}>{cue}</div>
          : ended
            ? <p className="cue fade-in">{cue}</p>
            : (
              <div className="usos">
                <button className="uso primary" onClick={() => begin("bajar")}>
                  <b>{A.bajar}</b><span>{anclar ? A.bajarAnclar : A.bajarLine}</span>
                </button>
                <button className="uso" onClick={() => begin("dormir")}>
                  <b>{A.dormir}</b><span>{A.dormirLine}</span>
                </button>
              </div>
            )}
      </div>
      {ended && !running && (
        <div className="quiet-row fade-in">
          <button className="link" onClick={() => begin(use)}>{use === "bajar" ? A.again : A.againSleep}</button>
          <button className="link" onClick={() => { setEnded(false); setCue(""); }}>{A.other}</button>
        </div>
      )}
      {running && <p className="pres ctrl">{breathingWithLabel(peers)}</p>}
      {/* Una fila tranquila, siempre en el mismo lugar: "Ajustar", y mientras suena, "Terminar". */}
      {!ended && (
        <div className="quiet-row ctrl">
          <button className="link" aria-expanded={adjust} aria-controls="ajustes" onClick={() => setAdjust(!adjust)}>
            {adjust ? A.hideAdjust : A.adjust}
          </button>
          {running && <button className="link" onClick={stop}>{A.stop}</button>}
        </div>
      )}
      <div id="ajustes" className={"adjust" + (adjust ? " open" : "")} hidden={!adjust}>
        <p className="small adjust-t">{A.sound}</p>
        <div className="ctrl sounds">
          {SOUNDS.map((s) => (
            <button key={s.id} aria-pressed={(sound ?? chosen) === s.id} onClick={() => (running ? pick(s.id) : (setChosen(s.id), save({ sound: s.id })))}>{Icon[s.id]}{s.label}</button>
          ))}
        </div>
        <div className="ctrl under">
          <input className="vol" type="range" min={0} max={1} step={0.01} value={volume} aria-label={A.volume}
            onChange={(e) => { setVolume(+e.target.value); ambience.setVolume(+e.target.value); }} />
        </div>
        <p className="small adjust-t">{A.sleepLength}</p>
        <div className="ctrl under">
          <select aria-label={A.sleepLength} value={minutes} onChange={(e) => pickMinutes(+e.target.value)}>
            <option value={20}>20 min</option><option value={30}>30 min</option><option value={60}>1 hora</option><option value={0}>{A.noEnd}</option>
          </select>
        </div>
        <div className="ctrl modes guides">
          <button aria-pressed={anclar} onClick={toggleAnclar}>{A.anclarToggle}</button>
          {canVibrate && <button aria-pressed={vibe} onClick={toggleVibe}>{A.vibe}</button>}
          {canSpeak && <button aria-pressed={voice} onClick={toggleVoice}>{A.voice}</button>}
        </div>
        <p className="hint">{A.hint}</p>
      </div>
      {running && use === "dormir" && <p className="hint ctrl">{A.sleepHint}</p>}
    </section>
  );
}
