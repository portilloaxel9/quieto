import { useState } from "react";
import { UI } from "@quieto/core";
import type { useCartas } from "../lib/useCartas";

const T = UI.cartas;

/** El pacto de los chats: se pide una sola vez (18+ y las reglas), justo antes de invitar o aceptar. */
export function Pacto({ k, toast, onDone, onCancel }: {
  k: ReturnType<typeof useCartas>; toast: (t: string) => void; onDone: () => void; onCancel: () => void;
}) {
  const [pactAge, setPactAge] = useState(false);
  return (
      
        <div className="pacto fade-in" role="group" aria-labelledby="pacto-t">
          <h2 className="part" id="pacto-t">{T.pactTitle}</h2>
          <ul>{T.pactLines.map((l) => <li key={l}>{l}</li>)}</ul>
          <label className="check">
            <input type="checkbox" checked={pactAge} onChange={(e) => setPactAge(e.target.checked)} />
            <span>{T.pactAge}</span>
          </label>
          <div className="acts">
            <button disabled={!pactAge} onClick={async () => { const m = await k.acceptPact(); if (m) return toast(m); onDone(); }}>{T.pactOk}</button>
            <button className="link quiet-link" onClick={onCancel}>{T.cancel}</button>
          </div>
        </div>
  );
}
