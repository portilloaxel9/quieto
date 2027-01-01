import { useEffect, useMemo, useState } from "react";
import { TAGLINE, UI, WELCOME, momentLine, sortNotesFor, OTHERS_NOW, REPLIED_NOW, type TopicId } from "@quieto/core";
import { Motes } from "../components/Motes";
import { Lockup } from "../components/Logo";
import { Icon, Soul, vtName } from "../components/ui";
import { LAST_KEY, sleepPlace } from "./Apagar";
import type { Screen } from "../App";
import type { Note } from "../lib/useCompania";

/**
 * Una sola sugerencia según el momento, que nunca insiste: de noche, dormir; si lo último que hiciste
 * (en los últimos 3 días) fue respirar, volver a respirar. Si no, nada.
 */
function suggestionFor(hour: number): "dormir" | "bajar" | null {
  if (hour >= 22 || hour < 5) return "dormir";
  try {
    const v = JSON.parse(localStorage.getItem(LAST_KEY) ?? "null");
    if (v?.u === "bajar" && typeof v.t === "number" && Date.now() - v.t < 3 * 86400000) return "bajar";
  } catch { /* nada */ }
  return null;
}

/** Última visita a Inicio (solo en el dispositivo). Si pasaron 4 días o más, se dice "Qué bueno que volviste." una vez. */
const SEEN_KEY = "quieto.visto";
function readReturning(): boolean {
  try {
    const last = Number(localStorage.getItem(SEEN_KEY) ?? "0");
    localStorage.setItem(SEEN_KEY, String(Date.now()));
    return last > 0 && Date.now() - last > 4 * 86400000;
  } catch { return false; }
}
// Se lee una sola vez por apertura de la app: volver a Inicio desde un espacio no lo repite.
let returningOnce: boolean | null = null;

/** Lucecitas cerca del alma: una por persona real en Compañía (hasta cinco), chicas, planas y sin tocarla. */
const PRESENCE_SPOTS = [[-118, -18, 7], [112, -44, 6], [-86, 70, 5], [124, 52, 6], [-30, -112, 5]] as const;

export function Home({ go, onSuggest, lit, topics, notes = [], others = 0, replied = false }: { go: (s: Screen) => void; onSuggest: (u: "bajar" | "dormir") => void; lit: boolean; topics: TopicId[]; notes?: Note[]; others?: number; replied?: boolean }) {
  if (returningOnce === null) returningOnce = readReturning();
  const returning = returningOnce;
  // Una sola nota de Salas, primero de tus temas si elegiste alguno. Cambia en cada visita, no mientras la mirás.
  const note = useMemo(() => {
    const pool = sortNotesFor(notes, topics).slice(0, 12);
    return pool.length ? pool[Math.floor(Math.random() * pool.length)]! : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notes.length > 0 ? notes[0]?.id : "", topics.join()]);
  // Tocar el alma la enciende un momento: responde, como algo vivo, sin hacer nada más.
  const [touched, setTouched] = useState(false);
  const touch = () => { setTouched(true); try { navigator.vibrate?.(12); } catch { /* sin vibración */ } window.setTimeout(() => setTouched(false), 2400); };
  // La línea del momento del día se actualiza sola (cada diez minutos alcanza).
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => { const t = setInterval(() => setHour(new Date().getHours()), 600000); return () => clearInterval(t); }, []);
  // Cada espacio dice qué hace por vos, no solo su nombre.
  const suggestion = suggestionFor(hour);
  const S = UI.sugerencia;
  const spaces = WELCOME.spaces as readonly { id: Screen & keyof typeof Icon; name: string; line: string }[];
  return (
    <>
    <section className="view home-view">
      <Motes />
      <h1 className="logo-h lockup home-logo"><Lockup height={35} animated /></h1>
      <div className="soul-touch" onClick={touch} role="presentation">
        <Soul variant="home" lit={lit || touched} />
        {/* Solo personas de verdad (nunca las luces de quieto): se ven de reojo, sin pedir atención. */}
        {others > 0 && (
          <div className="presence" aria-hidden="true">
            {PRESENCE_SPOTS.slice(0, Math.min(others, PRESENCE_SPOTS.length)).map(([x, y, r], i) => (
              <i key={i} style={{ ["--x" as string]: `${x}px`, ["--y" as string]: `${y}px`, ["--r" as string]: `${r}px`, ["--d" as string]: `${9 + i * 2.3}s`, ["--o" as string]: `${-i * 3.1}s` }} />
            ))}
          </div>
        )}
      </div>
      <div className="tag-pair">
        <p className="tag">{TAGLINE}</p>
        <p className="moment" key={hour + (suggestion ?? "")}>{suggestion === "dormir" ? (S.lateLinePlace[sleepPlace()] ?? S.lateLine) : suggestion === "bajar" ? S.againLine : returning ? S.welcomeBack : momentLine(hour)}</p>
      </div>
      {suggestion && (
        <div className="suggest fade-in">
          {/* La sugerencia toma el lugar de la línea del momento: una sola cosa, nunca dos. */}
          <button className="ghost-btn" onClick={() => onSuggest(suggestion)}>
            <span aria-hidden="true">{Icon.apagar}</span>{suggestion === "dormir" ? S.late : S.again}
          </button>
        </div>
      )}
      <nav className="spaces">
        {spaces.map((s) => (
          <button className="sp" key={s.id} onClick={() => go(s.id)}>
            <span className="sp-ico" aria-hidden="true">{Icon[s.id]}</span>
            <b style={vtName(s.name)}>{s.name}</b>
            <span className="sp-line">{s.line}</span>
          </button>
        ))}
      </nav>
      {/* Una nota de Salas: algo humano y distinto en cada visita, sin scroll infinito ni contadores. */}
      {note && (
        <button className="home-note fade-in" onClick={() => go("salas")}>
          <span className="home-note-k">{S.noteLabel}</span>
          <span className="home-note-b">{note.body}</span>
          <span className="home-note-f">{note.author === "bajar" ? UI.compania.fromHouse : UI.compania.fromSomeone}<i aria-hidden="true"> ›</i></span>
        </button>
      )}
      {/* Solo personas de verdad: las luces de quieto no cuentan acá. */}
      {replied && <button className="link others-now fade-in" onClick={() => go("salas")}>{REPLIED_NOW}</button>}
      {!replied && others > 0 && <button className="link others-now fade-in" onClick={() => go("compania")}>{OTHERS_NOW}</button>}
      {/* La Ayuda no está en Inicio: se abre desde arriba en cada espacio y desde Mi cuenta. */}
    </section>
    {/* Lo tuyo va abajo, a mano y tenue, sin competir con los cuatro espacios. Sin números ni puntos: nada que te apure.
        Va fuera de la sección, porque su fundido de entrada movería un elemento fijo. */}
    <nav className="bottom-menu" aria-label={UI.menu.label}>
      {(["contar", "chats", "avisos", "cuenta"] as const).map((id) => (
        <button key={id} onClick={() => go(id)}>
          <span aria-hidden="true">{Icon[id === "contar" ? "contar22" : id === "cuenta" ? "micuenta" : id]}</span>
          <span style={vtName(UI.menu[id])}>{UI.menu[id]}</span>
        </button>
      ))}
    </nav>
    </>
  );
}
