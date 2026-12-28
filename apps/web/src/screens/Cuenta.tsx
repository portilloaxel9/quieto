import { useState } from "react";
import { LEGAL_LINKS, SOURCE, UI, WELCOME, SHARE } from "@quieto/core";
import { GoogleG, Header, MiniSoul } from "../components/ui";
import type { Session } from "../lib/session";

/**
 * Mi cuenta (menú de abajo, en Inicio), en dos partes:
 * 1. Tu cuenta: con qué entraste (o Continuar con Google), Cerrar sesión y Borrar mi cuenta.
 * 2. Sobre quieto: compartir, Términos, Privacidad, código abierto (y el Panel, para quien modera).
 * Se abre con o sin cuenta.
 */
export function Cuenta({ onBack, onHelp, session, onLegal, onPanel }: {
  onBack: () => void; onHelp: () => void;
  session: Session;
  onLegal: (k: "terminos" | "privacidad") => void;
  /** Solo para quien modera: el panel con los números de quieto. */
  onPanel?: () => void;
}) {
  const C = UI.contar;
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const share = async () => {
    const url = location.origin;
    try {
      if (navigator.share) { await navigator.share({ title: SHARE.title, text: SHARE.text, url }); return; }
      await navigator.clipboard.writeText(`${SHARE.text} ${url}`);
      setMsg(SHARE.copied);
    } catch { /* si cancela, no pasa nada */ }
  };
  const google = async () => {
    setBusy(true);
    const r = await session.linkProvider("google");
    if (r.message) setMsg(r.message);
    setBusy(false);
  };
  const remove = async () => {
    setDeleting(true);
    const m = await session.deleteAccount();
    if (m) { setMsg(m); setDeleting(false); setConfirmDelete(false); }
  };

  return (
    <section className="view contar">
      <Header title={UI.cuenta.title} subtitle={UI.cuenta.screenSub} onBack={onBack} onHelp={onHelp} />
      {/* Con qué entraste, salir o borrarla con todo lo suyo. */}
      <div className="sec">
        <h2 className="sec-t">{UI.cuenta.yourLight}</h2>
        <div className="rows">
          <div className="row static">
            <span className="row-soul" aria-hidden="true"><MiniSoul me /></span>
            <span><b>{session.isLinked ? UI.cuenta.linked : UI.cuenta.unlinked}</b>{!session.isLinked && <small>{UI.cuenta.privacy}</small>}</span>
          </div>
          {!session.isLinked && (
            <button className="row" onClick={google} disabled={busy}><span className="with-g-row">{GoogleG}<b>{WELCOME.google}</b></span></button>
          )}
          {session.isLinked && !confirmDelete && (
            <>
              <button className="row" onClick={() => void session.signOut()}><span><b>{UI.cuenta.signOut}</b></span></button>
              <button className="row" onClick={() => setConfirmDelete(true)}><span><b>{UI.cuenta.delete}</b></span></button>
            </>
          )}
          {confirmDelete && (
            <div className="row static confirm-delete" role="alertdialog" aria-labelledby="borrar-t" aria-describedby="borrar-d">
              <span>
                <b id="borrar-t">{UI.cuenta.deleteTitle}</b>
                <small id="borrar-d">{UI.cuenta.deleteBody}</small>
                <span className="quiet-row">
                  <button className="link" disabled={deleting} onClick={() => void remove()}>{deleting ? UI.cuenta.deleting : UI.cuenta.deleteYes}</button>
                  <button className="link" disabled={deleting} onClick={() => setConfirmDelete(false)}>{UI.cuenta.deleteNo}</button>
                </span>
              </span>
            </div>
          )}
        </div>
        {msg && <p className="small" role="status">{msg}</p>}
      </div>

      {/* Sobre quieto. */}
      <div className="sec">
        <h2 className="sec-t">{C.about}</h2>
        <div className="rows">
          <button className="row" onClick={share}><span><b>{SHARE.button}</b></span><i className="arrow" aria-hidden="true">›</i></button>
          <button className="row" onClick={() => onLegal("terminos")}><span><b>{LEGAL_LINKS.terms}</b></span><i className="arrow" aria-hidden="true">›</i></button>
          <button className="row" onClick={() => onLegal("privacidad")}><span><b>{LEGAL_LINKS.privacy}</b></span><i className="arrow" aria-hidden="true">›</i></button>
          <a className="row" href={SOURCE.url} target="_blank" rel="noopener noreferrer"><span><b>{SOURCE.short}</b></span><i className="arrow" aria-hidden="true">↗</i></a>
          {onPanel && <button className="row" onClick={onPanel}><span><b>{UI.panel.open}</b></span><i className="arrow" aria-hidden="true">›</i></button>}
        </div>
      </div>
    </section>
  );
}
