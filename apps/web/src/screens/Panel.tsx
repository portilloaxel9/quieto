import { useCallback, useEffect, useState } from "react";
import { TOPICS, UI } from "@quieto/core";
import { Header } from "../components/ui";
import { supabase } from "../lib/supabase";
import type { useCompania } from "../lib/useCompania";
import type { useCartas } from "../lib/useCartas";

const P = UI.panel;

/** Lo que devuelve panel_stats(): solo conteos, nunca quién ni qué. */
type Stats = {
  generado: string;
  personas: { google: number; sin_cuenta: number; nuevas_7d: number; nuevas_sin_cuenta_7d: number; activas_24h: number; activas_7d: number };
  por_dia: { dia: string; google: number; sin_cuenta: number }[];
  notas: { de_personas: number; de_quieto: number; nuevas_7d: number; pendientes: number; ocultas: number; por_sala: Record<string, number> };
  respuestas: { total: number; nuevas_7d: number; ocultas: number };
  cartas: { invitaciones: number; abiertas: number; cerradas: number; cartas_7d: number; avisos_activos: number };
  reportes: { notas: number; respuestas: number; respuestas_hacerse_dano: number; cartas: number };
  personalizar: { con_temas: number };
};

type State = { kind: "loading" } | { kind: "ok"; s: Stats } | { kind: "denied" } | { kind: "missing" } | { kind: "failed" };

const salaName = (id: string) => (id === "todas" ? "Todas" : TOPICS.find((t) => t.id === id)?.label ?? id);
const hour = (iso: string) => new Date(iso).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });

/** Un número con su nombre. Si pide atención (algo para moderar), lleva el borde de Luz. */
function Stat({ label, value, alert = false }: { label: string; value: number; alert?: boolean }) {
  return (
    <div className={"stat" + (alert && value > 0 ? " alert" : "")}>
      <b>{value.toLocaleString("es-AR")}</b>
      <span>{label}</span>
    </div>
  );
}

/** Entradas por día: barras planas de Luz (con Google) y Profundidad (sin cuenta), apiladas. */
function Days({ days }: { days: Stats["por_dia"] }) {
  const max = Math.max(1, ...days.map((d) => d.google + d.sin_cuenta));
  const total = days.reduce((a, d) => a + d.google + d.sin_cuenta, 0);
  const label = (d: Stats["por_dia"][number]) => {
    const [, m, day] = d.dia.split("-");
    return `${Number(day)}/${Number(m)}: ${d.google} con Google, ${d.sin_cuenta} sin cuenta`;
  };
  return (
    <figure className="days" aria-label={P.byDay}>
      <div className="days-bars" role="list">
        {days.map((d) => (
          <div key={d.dia} className="day" role="listitem" aria-label={label(d)} title={label(d)}>
            <i className="anon" style={{ height: `${(d.sin_cuenta / max) * 100}%` }} />
            <i className="google" style={{ height: `${(d.google / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <figcaption>
        <span><i className="google" /> {P.byDayGoogle}</span>
        <span><i className="anon" /> {P.byDayAnon}</span>
        {total === 0 && <span>{P.none}</span>}
      </figcaption>
    </figure>
  );
}

/** Moderar: notas por revisar, notas reportadas y mensajes de chat reportados. Solo quien modera ve esto. */
function Moderar({ c, k }: { c: ReturnType<typeof useCompania>; k: ReturnType<typeof useCartas> }) {
  const M = UI.panel.mod;
  return (
    <div className="mod">
      <h2>{M.title}</h2>
      <h3>{M.pending}</h3>
      {c.pending.length ? c.pending.map((p) => (
        <div className="mod-row" key={p.id}><p>{p.body}</p>
          <button onClick={() => c.approve(p.id)}>{M.approve}</button>
          <button onClick={() => c.discard(p.id)}>{M.discard}</button>
        </div>
      )) : <p className="small">{M.noPending}</p>}
      <h3>{M.reports}</h3>
      {c.reports.length ? c.reports.map((r) => (
        <div className="mod-row" key={r.id}><p>{r.body}</p>
          <button onClick={() => c.removeNote(r)}>{M.remove}</button>
          <button onClick={() => c.ignoreReport(r.id)}>{M.ignore}</button>
        </div>
      )) : <p className="small">{M.noReports}</p>}
      {k.ready && (<>
        <h3>{M.chats}</h3>
        {k.reported.length ? k.reported.map((r) => (
          <div className="mod-row" key={r.report_id}>{r.reason && r.reason !== "other" && <p className="small">{UI.cartas.reasons[r.reason]}</p>}<p>{r.body}</p>
            <button onClick={() => k.resolve(r.report_id, true)}>{M.endChat}</button>
            <button onClick={() => k.resolve(r.report_id, false)}>{M.ignore}</button>
          </div>
        )) : <p className="small">{M.noChats}</p>}
      </>)}
      <p className="small">{M.replies}</p>
    </div>
  );
}

export function Panel({ onBack, isModerator, inCompania, c, k }: {
  onBack: () => void; isModerator: boolean; inCompania: number;
  c: ReturnType<typeof useCompania>; k: ReturnType<typeof useCartas>;
}) {
  const [st, setSt] = useState<State>({ kind: "loading" });

  const load = useCallback(async () => {
    if (!supabase || !isModerator) { setSt({ kind: "denied" }); return; }
    setSt((x) => (x.kind === "ok" ? x : { kind: "loading" }));
    const { data, error } = await supabase.rpc("panel_stats");
    if (error) setSt({ kind: error.code === "42501" ? "denied" : error.code === "PGRST202" || error.code === "42883" ? "missing" : "failed" });
    else setSt({ kind: "ok", s: data as Stats });
  }, [isModerator]);

  useEffect(() => { void load(); }, [load]);

  const s = st.kind === "ok" ? st.s : null;
  const salas = s ? Object.entries(s.notas.por_sala).sort((a, b) => b[1] - a[1]) : [];

  return (
    <section className="view panel">
      <Header title={P.title} subtitle={P.subtitle} onBack={onBack} />
      {!s && <p className="soft panel-msg" role="status">{st.kind === "loading" ? P.loading : P[st.kind as "denied" | "missing" | "failed"]}</p>}
      {s && (
        <>
          <div className="panel-bar">
            <p className="small">{P.updated} {hour(s.generado)}</p>
            <button className="link quiet-link" onClick={() => void load()}>{P.refresh}</button>
          </div>

          <h2>{P.people}</h2>
          <div className="stats">
            <Stat label={P.google} value={s.personas.google} />
            <Stat label={P.anon} value={s.personas.sin_cuenta} />
            <Stat label={P.new7} value={s.personas.nuevas_7d + s.personas.nuevas_sin_cuenta_7d} />
            <Stat label={P.active24} value={s.personas.activas_24h} />
            <Stat label={P.active7} value={s.personas.activas_7d} />
            <Stat label={P.now} value={inCompania} />
          </div>
          <h3>{P.byDay}</h3>
          <Days days={s.por_dia} />

          <h2>{P.notes}</h2>
          <div className="stats">
            <Stat label={P.pending} value={s.notas.pendientes} alert />
            <Stat label={P.notesPeople} value={s.notas.de_personas} />
            <Stat label={P.notesNew} value={s.notas.nuevas_7d} />
            <Stat label={P.notesHouse} value={s.notas.de_quieto} />
            <Stat label={P.replies} value={s.respuestas.total} />
            <Stat label={P.repliesNew} value={s.respuestas.nuevas_7d} />
            <Stat label={P.hidden} value={s.notas.ocultas + s.respuestas.ocultas} alert />
            <Stat label={P.topics} value={s.personalizar.con_temas} />
          </div>
          <h3>{P.bySala}</h3>
          {salas.length ? (
            <ul className="salas-list">
              {salas.map(([id, n]) => <li key={id}><span>{salaName(id)}</span><b>{n}</b></li>)}
            </ul>
          ) : <p className="small">{P.none}</p>}

          <h2>{P.letters}</h2>
          <div className="stats">
            <Stat label={P.open_} value={s.cartas.abiertas} />
            <Stat label={P.invited} value={s.cartas.invitaciones} />
            <Stat label={P.closed} value={s.cartas.cerradas} />
            <Stat label={P.letters7} value={s.cartas.cartas_7d} />
            <Stat label={P.pushes} value={s.cartas.avisos_activos} />
          </div>

          <h2>{P.reports}</h2>
          <div className="stats">
            <Stat label={P.reportsHarm} value={s.reportes.respuestas_hacerse_dano} alert />
            <Stat label={P.reportsNotes} value={s.reportes.notas} alert />
            <Stat label={P.reportsReplies} value={s.reportes.respuestas} alert />
            <Stat label={P.reportsLetters} value={s.reportes.cartas} alert />
          </div>
          <p className="small panel-foot">{P.privacy}</p>
        </>
      )}
      {isModerator && <Moderar c={c} k={k} />}
    </section>
  );
}
