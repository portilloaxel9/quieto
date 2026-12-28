import { useState } from "react";
import { UI } from "@quieto/core";
import { Header, MiniSoul } from "../components/ui";
import { Pacto } from "../components/Pacto";
import type { useCartas, Conversacion } from "../lib/useCartas";

const T = UI.cartas;

/**
 * Tus chats, en su propia pantalla (menú de abajo, en Inicio). Sin horas, sin visto, sin contadores:
 * cada chat dice solo de quién es el turno. Las invitaciones se aceptan acá (con el pacto la primera vez).
 */
export function Chats({ onBack, onHelp, k, others, onCarta, onCompania, toast }: {
  onBack: () => void; onHelp: () => void;
  k: ReturnType<typeof useCartas>;
  /** Cuántas personas hay ahora en Compañía (sin contar las luces de quieto). */
  others: number;
  onCarta: (id: string) => void; onCompania: () => void; toast: (t: string) => void;
}) {
  const [pactFor, setPactFor] = useState<null | (() => Promise<void> | void)>(null);
  const stateOf = (v: Conversacion) =>
    v.status === "closed" ? T.closed
      : v.status === "invited" ? T.waitingInvite
      : v.letters === 0 ? T.noneYet : v.my_turn ? T.yourTurn : T.theirTurn;

  return (
    <section className="view chats">
      <Header title={UI.chats.title} subtitle={UI.chats.sub} onBack={onBack} onHelp={onHelp} />
      {pactFor && <Pacto k={k} toast={toast} onDone={() => { const go = pactFor; setPactFor(null); void go(); }} onCancel={() => setPactFor(null)} />}
      <div className="cartas-list">
        {k.list.length === 0 && (
          <>
            {/* Sin chats todavía: se cuenta cómo empieza uno, así no parece que no anda. */}
            <p className="small">{others === 0 ? T.sectionAlone : T.sectionNote}</p>
            <button className="ghost-btn" onClick={onCompania}>{UI.chats.toCompania}</button>
          </>
        )}
        {k.list.map((v) => v.status === "invited" && v.invited_me ? (
          <div key={v.id} className="carta-row invite">
            <MiniSoul />
            <p>{T.incoming}</p>
            <div className="acts">
              <button onClick={() => { const go = async () => { const m = await k.answer(v.id, true); if (m) toast(m); else onCarta(v.id); }; if (k.pact) void go(); else setPactFor(() => go); }}>{T.accept}</button>
              <button className="link quiet-link" onClick={async () => { const m = await k.answer(v.id, false); toast(m || T.declined); }}>{T.decline}</button>
            </div>
          </div>
        ) : (
          <button key={v.id} className={"carta-row" + (v.status === "closed" ? " done" : "")} onClick={() => onCarta(v.id)}>
            <MiniSoul lit={v.status === "open" && v.my_turn && v.letters > 0} />
            <span>{T.someone}</span>
            <span className="state">{stateOf(v)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
