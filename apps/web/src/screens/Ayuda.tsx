import { argentinaHour, HELP_BUSY, helpLinesAt, lineOpen, UI } from "@quieto/core";
import { Header, MiniSoul } from "../components/ui";

/** Siempre accesible: sin pago, sin registro, nunca oscurecida. */
export function Ayuda({ onBack, onPlan }: { onBack: () => void; onPlan?: () => void }) {
  // De madrugada el Centro de Asistencia al Suicida no atiende: primero lo que atiende, y se avisa.
  const hour = argentinaHour();
  const help = helpLinesAt(hour);
  return (
    <section className="view centered">
      <Header title={UI.ayuda.title} subtitle={UI.ayuda.sub} onBack={onBack} />
      <div className="two" aria-hidden="true"><span><MiniSoul me /></span><span><MiniSoul /></span></div>
      <p className="soft">{UI.ayuda.body}</p>
      <div className="lines">
        {help.lines.map((l) => (
          <a className={"line" + (lineOpen(l, hour) ? "" : " closed")} key={l.tel} href={`tel:${l.tel}`} aria-label={`${l.label}, ${l.detail}. ${UI.ayuda.call} ${l.number}`}>
            <span>{l.label}<br />{l.detail}</span><b>{l.number}</b>
          </a>
        ))}
      </div>
      {help.closedNote && <p className="soft night-note" role="note">{help.closedNote}</p>}
      <p className="small">{HELP_BUSY}</p>
      {onPlan && <button className="contar-btn" onClick={onPlan}><span>{UI.plan.entry}</span></button>}
      <p className="small">{UI.ayuda.foot}</p>
    </section>
  );
}
