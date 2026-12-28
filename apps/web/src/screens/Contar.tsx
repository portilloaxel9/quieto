import { useState } from "react";
import { LEGAL_LINKS, MAX_TOPICS, SOURCE, TOPICS, UI, WELCOME, type TopicId, SHARE } from "@quieto/core";
import { GoogleG, Header, MiniSoul } from "../components/ui";
import type { Session } from "../lib/session";

/**
 * Personalizar, en tres partes que se leen de arriba abajo, cada una con su título:
 * 1. ¿Qué te está pasando? — opcional, de una lista cerrada (nunca texto libre), como mucho tres, con Guardar ahí mismo.
 *    "Pienso en hacerme daño" no es un tema: va aparte y lleva directo a Ayuda, sin guardarse.
 * 2. Tu cuenta — con qué entraste, Cerrar sesión y Borrar mi cuenta.
 * 3. Sobre quieto — compartir, Términos, Privacidad, código abierto (y el Panel, para quien modera).
 */
export function Contar({ onBack, onHelp, topics, where, save, clear, sharing, setSharing, session, onLegal, onPanel }: {
  onBack: () => void; onHelp: () => void;
  topics: TopicId[]; where: "account" | "device";
  save: (t: TopicId[]) => Promise<boolean>; clear: () => Promise<boolean>;
  sharing: boolean; setSharing: (v: boolean) => void;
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
  const [picked, setPicked] = useState<TopicId[]>(topics);
  const [status, setStatus] = useState("");
  const full = picked.length >= MAX_TOPICS;
  const changed = picked.join() !== topics.join();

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
  const toggle = (id: TopicId) => {
    setStatus("");
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < MAX_TOPICS ? [...p, id] : p));
  };
  const remove = async () => {
    setDeleting(true);
    const m = await session.deleteAccount();
    if (m) { setMsg(m); setDeleting(false); setConfirmDelete(false); }
  };

  return (
    <section className="view contar">
      <Header title={C.screen} subtitle={C.screenSub} onBack={onBack} onHelp={onHelp} />

      {/* 1. Lo que te está pasando, con Guardar ahí mismo. */}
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

      {/* 2. Tu cuenta: con qué entraste, salir o borrarla con todo lo suyo. */}
      <div className="sec">
        <h2 className="sec-t">{UI.cuenta.title}</h2>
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

      {/* 3. Sobre quieto. */}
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
