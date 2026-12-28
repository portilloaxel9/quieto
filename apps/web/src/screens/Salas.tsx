import { useEffect, useState } from "react";
import { NOTE_MAX_LENGTH, TOPICS, UI, topicLabel, type TopicId, sortNotesFor } from "@quieto/core";
import { Header } from "../components/ui";
import { useSalas, type Motivo, type NotaMuro, type Respuesta } from "../lib/useSalas";

const T = UI.salas;
const REASONS = UI.cartas.reasons;

/**
 * Salas y muro: notas anónimas de quienes pasan por algo parecido, y respuestas que llegan despacio.
 * Todo lo escrito vive acá. Sin nombres, sin likes, sin contadores. Leer se puede siempre; escribir, con Google.
 */
export function Salas({ onBack, onHelp, linked, isModerator, topics, leaveNote, toast, onNeedAccount }: {
  onBack: () => void; onHelp: () => void; linked: boolean; isModerator: boolean; topics: TopicId[];
  leaveNote: (body: string, topic: string | null) => Promise<string>;
  toast: (m: string) => void;
  onNeedAccount: () => void;
}) {
  // Entra a la sala de lo que te está pasando (si elegiste algo); si no, al muro de todas.
  const [sala, setSala] = useState<TopicId | null>(topics[0] ?? null);
  const s = useSalas(sala, linked, isModerator);
  const [open, setOpen] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [mine, setMine] = useState("");
  const [noteSala, setNoteSala] = useState<string>(sala ?? "");
  const [noteMsg, setNoteMsg] = useState("");
  useEffect(() => { setNoteSala(sala ?? ""); }, [sala]);

  const leave = async () => {
    const m = await leaveNote(mine, noteSala || null);
    if (m) { setNoteMsg(m); if (m.startsWith("Gracias")) setMine(""); }
  };

  return (
    <section className="view salas">
      <Header title={T.title} subtitle={T.sub} onBack={onBack} onHelp={onHelp} />

      {s.fresh.length > 0 && (
        <div className="te-respondieron fade-in">
          <h2 className="part">{T.yours}</h2>
          <p className="small">{T.yoursNote}</p>
          {s.fresh.slice(0, 3).map((r) => (
            <button key={r.note_id} className="carta-row" onClick={() => { setSala(r.topic); setOpen(r.note_id); s.markSeen(); }}>
              <span className="nota-mini">{r.body}</span>
            </button>
          ))}
        </div>
      )}

      <nav className="chips" aria-label={T.title}>
        <button aria-pressed={sala === null} onClick={() => { setSala(null); setOpen(null); }}>{T.all}</button>
        {TOPICS.map((t) => (
          <button key={t.id} aria-pressed={sala === t.id} onClick={() => { setSala(t.id); setOpen(null); }}>{t.label}</button>
        ))}
      </nav>

      {/* Primero se lee: escribir es un botón que abre la caja, así quien llega ve las notas enseguida. */}
      {linked && !writing && (
        <button className="write-note" onClick={() => setWriting(true)} aria-expanded={false} aria-controls="sala-nota">{T.write}</button>
      )}
      {linked ? (writing &&
        <div className="leave sala-leave fade-in">
          <label className="sr-only" htmlFor="sala-nota">{UI.compania.noteLabel}</label>
          <textarea id="sala-nota" value={mine} maxLength={NOTE_MAX_LENGTH} rows={2} placeholder={UI.compania.notePlaceholder}
            spellCheck={false} autoCorrect="off" autoComplete="off" onChange={(e) => { setMine(e.target.value); setNoteMsg(""); }} />
          <div className="leave-row">
            <select aria-label={T.leaveIn} value={noteSala} onChange={(e) => setNoteSala(e.target.value)}>
              <option value="">{T.leaveAnywhere}</option>
              {TOPICS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
            <button onClick={leave} disabled={!mine.trim()}>{T.send}</button>
          </div>
          <p className="small">{noteMsg || UI.compania.noteInfo}</p>
          <button className="link quiet-link" onClick={() => { setWriting(false); setNoteMsg(""); }}>{T.writeClose}</button>
        </div>
      ) : (
        <button className="link quiet-link need-account" onClick={onNeedAccount}>{T.needAccount}</button>
      )}

      {!s.ready && !s.loading && <p className="small">{T.unavailable}</p>}

      <div className="muro" aria-busy={s.loading}>
        {s.ready && !s.loading && s.notes.length === 0 && <p className="small">{T.empty}</p>}
        {/* En "Todas", primero las notas de lo que te está pasando, sin esconder las demás. */}
        {(sala === null ? sortNotesFor(s.notes, topics) : s.notes).map((n) => (
          <Nota key={n.id} n={n} showTopic={sala === null} open={open === n.id} onToggle={() => setOpen(open === n.id ? null : n.id)}
            linked={linked} s={s} toast={toast} onNeedAccount={onNeedAccount} />
        ))}
      </div>

      {isModerator && s.reported.length > 0 && (
        <div className="mod">
          <h2 className="part">{T.modTitle}</h2>
          {s.reported.map((r) => (
            <div className="mod-row" key={r.reply_id}>
              {r.reason && r.reason !== "other" && <p className="small">{REASONS[r.reason]}</p>}
              <p>{r.body}</p>
              <p className="small">↳ {r.note_body}</p>
              <div className="acts">
                <button onClick={() => void s.resolve(r.reply_id, true)}>{T.modRemove}</button>
                <button className="link quiet-link" onClick={() => void s.resolve(r.reply_id, false)}>{T.modKeep}</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function Nota({ n, showTopic, open, onToggle, linked, s, toast, onNeedAccount }: {
  n: NotaMuro; showTopic: boolean; open: boolean; onToggle: () => void; linked: boolean;
  s: ReturnType<typeof useSalas>; toast: (m: string) => void; onNeedAccount: () => void;
}) {
  const [replies, setReplies] = useState<Respuesta[] | null>(null);
  const [text, setText] = useState("");
  const [why, setWhy] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const house = n.id.startsWith("casa-");

  useEffect(() => {
    if (!open) return;
    let alive = true;
    void s.thread(n.id).then((r) => { if (alive) setReplies(r); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, n.id]);

  const send = async () => {
    const m = await s.reply(n.id, text);
    if (m) return toast(m);
    setText("");
    toast(T.sent);
    setReplies(await s.thread(n.id));
  };
  const report = async (id: string, r: Motivo) => {
    const m = await s.report(id, r);
    setWhy(null);
    if (m) return toast(m);
    setDone((d) => [...d, id]);
    toast(r === "self_harm" ? UI.cartas.reportedSelfHarm : T.reported);
  };

  const tag = n.author === "bajar" ? T.house : n.mine ? T.mineTag : showTopic && n.topic ? topicLabel(n.topic) : "";
  return (
    <article className={"nota" + (open ? " open" : "")}>
      <p className="nota-body">{n.body}</p>
      <div className="nota-meta">
        {tag && <span className="small">{tag}</span>}
        {!house && (
          <button className="link quiet-link" onClick={onToggle} aria-expanded={open}>
            {open ? T.close : n.has_replies ? T.replies : T.reply}
          </button>
        )}
      </div>
      {open && (
        <div className="hilo fade-in">
          {replies && replies.length === 0 && <p className="small">{T.noReplies}</p>}
          {replies?.map((r) => (
            <div key={r.id} className={"resp" + (r.mine ? " mine" : "")}>
              <p className="who">{r.mine ? T.you : T.someone}{r.mine && !r.arrived ? ` · ${T.pending}` : ""}</p>
              <p className="body">{r.body}</p>
              {!r.mine && linked && (
                done.includes(r.id) ? <p className="small">{T.reported}</p>
                : why === r.id ? (
                  <div className="why" role="group" aria-label={T.reportWhy}>
                    <p className="small">{T.reportWhy}</p>
                    {(Object.keys(REASONS) as Motivo[]).map((k) => (
                      <button key={k} className="link quiet-link" onClick={() => void report(r.id, k)}>{REASONS[k]}</button>
                    ))}
                    <button className="link quiet-link" onClick={() => setWhy(null)}>{UI.cartas.cancel}</button>
                  </div>
                ) : <button className="link quiet-link" onClick={() => setWhy(r.id)}>{T.report}</button>
              )}
            </div>
          ))}
          {linked ? (
            <div className="leave">
              <label className="sr-only" htmlFor={`r-${n.id}`}>{T.replyLabel}</label>
              <textarea id={`r-${n.id}`} value={text} maxLength={280} rows={2} placeholder={T.replyPlaceholder}
                spellCheck={false} autoCorrect="off" autoComplete="off" onChange={(e) => setText(e.target.value)} />
              <div className="leave-row"><span className="small">{T.replyInfo}</span><button onClick={send} disabled={!text.trim()}>{T.send}</button></div>
            </div>
          ) : (
            <button className="link quiet-link" onClick={onNeedAccount}>{T.needAccountReply}</button>
          )}
          <details className="care">
            <summary className="small">{T.careTitle}</summary>
            <p className="small">{T.care}</p>
          </details>
        </div>
      )}
    </article>
  );
}
