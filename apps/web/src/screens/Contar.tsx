import { useState } from "react";
import { MAX_TOPICS, TOPICS, UI, type TopicId } from "@quieto/core";
import { Header } from "../components/ui";

/**
 * Personalizar: ¿Qué te está pasando? — opcional, de una lista cerrada (nunca texto libre), como mucho tres, con Guardar ahí mismo.
 * "Pienso en hacerme daño" no es un tema: va aparte y lleva directo a Ayuda, sin guardarse.
 * La cuenta y "Sobre quieto" están en Mi cuenta (menú de abajo, en Inicio).
 */
export function Contar({ onBack, onHelp, topics, where, save, clear, sharing, setSharing }: {
  onBack: () => void; onHelp: () => void;
  topics: TopicId[]; where: "account" | "device";
  save: (t: TopicId[]) => Promise<boolean>; clear: () => Promise<boolean>;
  sharing: boolean; setSharing: (v: boolean) => void;
}) {
  const C = UI.contar;
  const [picked, setPicked] = useState<TopicId[]>(topics);
  const [status, setStatus] = useState("");
  const full = picked.length >= MAX_TOPICS;
  const changed = picked.join() !== topics.join();

  const toggle = (id: TopicId) => {
    setStatus("");
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < MAX_TOPICS ? [...p, id] : p));
  };
  return (
    <section className="view contar">
      <Header title={C.screen} subtitle={C.screenSub} onBack={onBack} onHelp={onHelp} />

      {/* Lo que te está pasando, con Guardar ahí mismo. */}
      <div className="sec">
        <h2 className="sec-t">{C.title}</h2>
        <p className="small sec-lead">{C.sub} {C.lead}</p>
        <div className="topics" role="group" aria-label={C.title}>
          {TOPICS.map((t) => {
            const on = picked.includes(t.id);
            return (
              <button key={t.id} className="topic" aria-pressed={on} disabled={!on && full} onClick={() => toggle(t.id)}>
                {t.label}
              </button>
            );
          })}
        </div>
        <button className="main save-topics" disabled={!changed}
          onClick={async () => { await save(picked); setStatus(picked.length ? C.saved : C.cleared); }}>
          {C.save}
        </button>
        <p className="small fade-in" key={status} role="status">{status || (where === "account" ? C.privacy : C.privacyLocal)}</p>
        {topics.length > 0 && (
          <div className="rows">
            <button className="row" aria-pressed={sharing} onClick={() => setSharing(!sharing)}>
              <span><b>{C.share}</b><small>{C.shareNote}</small></span>
              <i className={"switch" + (sharing ? " on" : "")} aria-hidden="true" />
            </button>
            <button className="row" onClick={async () => { await clear(); setPicked([]); setStatus(C.cleared); }}>
              <span><b>{C.clear}</b></span>
            </button>
          </div>
        )}
        {/* No es un tema: es pedir ayuda ya, y no se guarda. */}
        <div className="rows">
          <button className="row harm-row" onClick={onHelp}>
            <span><b>{C.harm}</b><small>{C.harmNote}</small></span>
            <i className="arrow" aria-hidden="true">›</i>
          </button>
        </div>
      </div>

    </section>
  );
}
