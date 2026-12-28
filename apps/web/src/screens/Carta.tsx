import { useEffect, useRef, useState } from "react";
import { UI } from "@quieto/core";
import { Header, Icon } from "../components/ui";
import { supabase } from "../lib/supabase";
import type { useCartas, Carta as CartaT, Motivo } from "../lib/useCartas";

type K = ReturnType<typeof useCartas>;
const T = UI.cartas;

/**
 * Un chat tranquilo: los mensajes llegan al instante y se pueden mandar varios seguidos (con un tope suave, en la base).
 * Sin "escribiendo…", sin visto, sin "en línea" y sin horas. Se puede terminar, bloquear y reportar.
 * Lo nuevo se avisa con un toque sin contenido por un canal del chat; el texto siempre se lee de la base, con permiso.
 */
export function Carta({ id, k, onBack, onHelp }: { id: string; k: K; onBack: () => void; onHelp: () => void }) {
  const conv = k.list.find((c) => c.id === id);
  const [cartas, setCartas] = useState<CartaT[]>([]);
  const [mine, setMine] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState<"" | "end" | "block">("");
  const [reported, setReported] = useState<string[]>([]);
  const [why, setWhy] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [worry, setWorry] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  const refresh = async () => setCartas(await k.letters(id));
  const ping = useRef<ReturnType<NonNullable<typeof supabase>["channel"]> | null>(null);
  useEffect(() => {
    void refresh();
    // Cuando la otra luz escribe, llega un toque sin contenido y se lee de nuevo. Por las dudas, también se mira cada tanto.
    const ch = supabase?.channel(`chat-${id}`, { config: { broadcast: { self: false } } });
    ch?.on("broadcast", { event: "nuevo" }, () => { void refresh(); }).subscribe();
    ping.current = ch ?? null;
    const t = setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, 12000);
    const v = () => { if (document.visibilityState === "visible") void refresh(); };
    document.addEventListener("visibilitychange", v);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", v); if (ch) void supabase?.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [cartas.length]);

  const open = conv?.status === "open";

  const send = async () => {
    const text = mine.trim();
    if (!text || busy) return;
    setBusy(true);
    const m = await k.send(id, text);
    setBusy(false);
    if (m) return setNote(m);
    setMine(""); setNote("");
    void refresh();
    void ping.current?.send({ type: "broadcast", event: "nuevo", payload: {} });
  };
  // En la compu, Enter manda y Shift+Enter baja de renglón. En el celular, el botón.
  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !matchMedia("(pointer: coarse)").matches) { e.preventDefault(); void send(); }
  };

  const sendReport = async (letter: string, r: Motivo) => {
    const m = await k.report(letter, r);
    setWhy(null);
    if (m) return setNote(m);
    setReported((x) => [...x, letter]);
    if (r === "self_harm") setWorry(true);
    setNote(r === "minor" ? T.reportedMinor : r === "self_harm" ? T.reportedSelfHarm : T.reported);
  };

  const confirm = async () => {
    if (ask === "end") { await k.close(id); setNote(T.ended); }
    if (ask === "block") { await k.block(id); setNote(T.blocked); }
    setAsk("");
  };

  return (
    <section className="view carta">
      <Header title={T.title} subtitle={T.sub} onBack={onBack} onHelp={onHelp} />
      <p className="small chat-quiet">{T.quiet}{cartas.some((c) => !c.mine) ? ` ${T.tapToReport}` : ""}</p>
      <div className="chat" aria-live="polite">
        {cartas.length === 0 && <p className="soft">{T.empty}</p>}
        {cartas.map((c, i) => (
          <article key={c.id} className={"burbuja" + (c.mine ? " mine" : "") + (cartas[i - 1]?.mine === c.mine ? " seguida" : "")}>
            <p className="sr-only">{c.mine ? T.mine : T.theirs}:</p>
            {c.mine ? <p className="body">{c.body}</p> : (
              // Reportar no se muestra en cada mensaje: se toca el mensaje y aparece.
              <button className="body-btn" aria-expanded={picked === c.id} onClick={() => setPicked(picked === c.id ? null : c.id)}>
                <span className="body">{c.body}</span>
              </button>
            )}
            {!c.mine && (picked === c.id || why === c.id || reported.includes(c.id)) && (
              reported.includes(c.id) ? <p className="small">{T.reported}</p>
              : why === c.id ? (
                <div className="why" role="group" aria-label={T.reportWhy}>
                  <p className="small">{T.reportWhy}</p>
                  {(Object.keys(T.reasons) as Motivo[]).map((r) => (
                    <button key={r} className="link quiet-link" onClick={() => void sendReport(c.id, r)}>{T.reasons[r]}</button>
                  ))}
                  <button className="link quiet-link" onClick={() => setWhy(null)}>{T.cancel}</button>
                </div>
              ) : (
                <button className="link quiet-link" onClick={() => setWhy(c.id)}>{T.report}</button>
              )
            )}
          </article>
        ))}
        <div ref={end} />
      </div>

      {cartas.some((c) => !c.mine) && (
        worry ? (
          <div className="worry fade-in">
            {T.worryLines.map((l) => <p key={l} className="small">{l}</p>)}
            <button className="ghost-btn" onClick={onHelp}>{T.worryHelp}</button>
          </div>
        ) : (
          <button className="link quiet-link worry-link" onClick={() => setWorry(true)}>{T.worry}</button>
        )
      )}

      {open ? (
        <>
          <div className="leave chat-leave">
            <textarea rows={1} aria-label={T.label} maxLength={500} value={mine} placeholder={T.placeholder}
              autoComplete="off" autoCorrect="on" spellCheck onKeyDown={onKey} onChange={(e) => { setMine(e.target.value); if (note) setNote(""); }} />
            <button onClick={send} disabled={busy || !mine.trim()} aria-label={T.send}>{Icon.enviar}</button>
          </div>
          <p className="small">{T.rules}</p>
        </>
      ) : (
        <p className="soft">{conv?.status === "invited" ? T.waitingInvite : T.ended}</p>
      )}
      <p className="after fade-in" key={note} role="status">{note}</p>

      {conv && conv.status !== "closed" && (
        ask ? (
          <div className="ask">
            <p className="small">{ask === "end" ? T.endConfirm : T.blockConfirm}</p>
            <div className="acts">
              <button onClick={confirm}>{ask === "end" ? T.end : T.block}</button>
              <button className="link quiet-link" onClick={() => setAsk("")}>{T.cancel}</button>
            </div>
          </div>
        ) : (
          <p className="small legal-links">
            <button className="inline-link" onClick={() => setAsk("end")}>{T.end}</button>
            {" · "}
            <button className="inline-link" onClick={() => setAsk("block")}>{T.block}</button>
          </p>
        )
      )}
    </section>
  );
}
