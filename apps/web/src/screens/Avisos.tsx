import { useEffect, useState } from "react";
import { UI } from "@quieto/core";
import { Header, MiniSoul } from "../components/ui";
import { avisoDisable, avisoEnable, avisoOn, canNotify } from "../lib/aviso";
import type { useCartas } from "../lib/useCartas";

const A = UI.avisos;
const T = UI.cartas;

/**
 * Avisos: lo nuevo de tus notas y tus chats, sin números, sin horas y sin urgencia.
 * Abajo, el único aviso que quieto puede mandar (apagado por defecto): "Te escribieron.", como mucho uno cada 10 minutos por chat.
 */
export function Avisos({ onBack, onHelp, k, replied, onSalas, onChats, toast }: {
  onBack: () => void; onHelp: () => void;
  k: ReturnType<typeof useCartas>;
  /** Hay respuestas nuevas a una nota tuya. */
  replied: boolean;
  onSalas: () => void; onChats: () => void; toast: (t: string) => void;
}) {
  const [aviso, setAviso] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void avisoOn().then(setAviso); }, []);
  const toggle = async () => {
    setBusy(true);
    if (aviso) { await avisoDisable(); setAviso(false); toast(T.notifyOff); }
    else { const m = await avisoEnable(); if (m) toast(m); else { setAviso(true); toast(T.notifyOn); } }
    setBusy(false);
  };
  const invites = k.list.some((v) => v.status === "invited" && v.invited_me);
  const unread = k.list.some((v) => v.status === "open" && v.my_turn && v.letters > 0);
  const items = [
    replied && { key: "r", text: A.replied, go: onSalas },
    invites && { key: "i", text: A.invite, go: onChats },
    unread && { key: "c", text: A.chat, go: onChats },
  ].filter(Boolean) as { key: string; text: string; go: () => void }[];

  return (
    <section className="view contar avisos">
      <Header title={A.title} subtitle={A.sub} onBack={onBack} onHelp={onHelp} />
      <div className="sec">
        <h2 className="sec-t">{A.newTitle}</h2>
        {items.length === 0 ? <p className="small sec-lead">{A.none}</p> : (
          <div className="rows">
            {items.map((it) => (
              <button key={it.key} className="row" onClick={it.go}>
                <span className="row-soul" aria-hidden="true"><MiniSoul lit /></span><span><b>{it.text}</b></span>
                <i className="arrow" aria-hidden="true">›</i>
              </button>
            ))}
          </div>
        )}
      </div>
      {k.ready && (
        <div className="sec">
          <h2 className="sec-t">{A.settingsTitle}</h2>
          {canNotify ? (
            <div className="rows">
              <button className="row" aria-pressed={aviso} disabled={busy} onClick={toggle}>
                <span><b>{T.notify}</b><small>{T.notifyHint}</small></span>
                <i className={"switch" + (aviso ? " on" : "")} aria-hidden="true" />
              </button>
            </div>
          ) : <p className="small sec-lead">{A.noPush}</p>}
        </div>
      )}
    </section>
  );
}
