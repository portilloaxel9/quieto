import { useEffect, useState } from "react";
import { TAGLINE, UI, WELCOME, momentLine, OTHERS_NOW, REPLIED_NOW, type TopicId } from "@quieto/core";
import { Motes } from "../components/Motes";
import { Lockup } from "../components/Logo";
import { Icon, Soul } from "../components/ui";
import type { Screen } from "../App";

export function Home({ go, lit, topics, onNow, others = 0, replied = false }: { go: (s: Screen) => void; lit: boolean; topics: TopicId[]; onNow: () => void; others?: number; replied?: boolean }) {
  // Tocar el alma la enciende un momento: responde, como algo vivo, sin hacer nada más.
  const [touched, setTouched] = useState(false);
  const touch = () => { setTouched(true); try { navigator.vibrate?.(12); } catch { /* sin vibración */ } window.setTimeout(() => setTouched(false), 2400); };
  // La línea del momento del día se actualiza sola (cada diez minutos alcanza).
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => { const t = setInterval(() => setHour(new Date().getHours()), 600000); return () => clearInterval(t); }, []);
  // Cada espacio dice qué hace por vos, no solo su nombre.
  const spaces = WELCOME.spaces as readonly { id: Screen & keyof typeof Icon; name: string; line: string }[];
  return (
    <section className="view home-view">
      <Motes />
      <div style={{ width: "100%", display: "grid", gridTemplateColumns: "88px 1fr 88px", alignItems: "center" }}>
        <span />
        <h1 className="logo-h lockup"><Lockup height={35} animated /></h1>
        <button className="back your-light" onClick={() => go("contar")}>{Icon.contar}<span>{UI.contar.entryShort}</span></button>
      </div>
      <div className="soul-touch" onClick={touch} role="presentation"><Soul variant="home" lit={lit || touched} /></div>
      <div className="tag-pair">
        <p className="tag">{TAGLINE}</p>
        <p className="moment" key={hour}>{momentLine(hour)}</p>
      </div>
      {/* Para el peor momento: un toque y ya está respirando, sin menús. */}
      <button className="main now-btn" onClick={onNow}>{Icon.ahora}{UI.ahora.button}</button>
      <nav className="spaces">
        {spaces.map((s) => (
          <button className="sp" key={s.id} onClick={() => go(s.id)}>
            <span className="sp-ico" aria-hidden="true">{Icon[s.id]}</span>
            <b>{s.name}</b>
            <span className="sp-line">{s.line}</span>
          </button>
        ))}
      </nav>
      {/* Solo personas de verdad: las luces de quieto no cuentan acá. */}
      {replied && <button className="link others-now fade-in" onClick={() => go("salas")}>{REPLIED_NOW}</button>}
      {!replied && others > 0 && <button className="link others-now fade-in" onClick={() => go("compania")}>{OTHERS_NOW}</button>}
      {/* La Ayuda no está en Inicio: se abre desde arriba en cada espacio y desde Personalizar. */}
    </section>
  );
}
