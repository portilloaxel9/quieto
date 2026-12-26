import { useCallback, useEffect, useState } from "react";
import { HOUSE_NOTES, type TopicId } from "@quieto/core";
import { supabase } from "./supabase";

/** Una nota del muro. Sin nombres ni contadores: solo si tiene respuestas, y si es tuya (eso solo lo ves vos). */
export interface NotaMuro { id: string; body: string; author: "bajar" | "alguien"; topic: TopicId | null; created_at: string; has_replies: boolean; mine: boolean }
export interface Respuesta { id: string; body: string; mine: boolean; created_at: string; arrived: boolean }
export interface RespuestasAMis { note_id: string; body: string; topic: TopicId | null; last_reply: string }
export interface RespuestaReportada { reply_id: string; body: string; note_body: string; reason: Motivo | null; reports: number }
export type Motivo = "hurts" | "minor" | "self_harm" | "other";

const SEEN_KEY = "quieto.vistoRespuestas";
const said = (e: { message?: string; code?: string } | null, fallback: string) =>
  !e ? "" : e.code === "P0001" && e.message ? e.message : fallback;

/** Sin backend o sin la migración: el muro muestra las notas de quieto y nada más. */
const houseOnly = (): NotaMuro[] =>
  HOUSE_NOTES.map((body, i) => ({ id: `casa-${i}`, body, author: "bajar", topic: null, created_at: "", has_replies: false, mine: false }));

export function useSalas(sala: TopicId | null, linked: boolean, isModerator: boolean) {
  const [ready, setReady] = useState(false);
  const [notes, setNotes] = useState<NotaMuro[]>([]);
  const [loading, setLoading] = useState(true);
  const [toMine, setToMine] = useState<RespuestasAMis[]>([]);
  const [reported, setReported] = useState<RespuestaReportada[]>([]);

  const load = useCallback(async () => {
    if (!supabase) { setNotes(houseOnly()); setLoading(false); return; }
    setLoading(true);
    const { data, error } = await supabase.rpc("wall", { sala });
    setLoading(false);
    if (error) { setReady(false); setNotes(sala ? [] : houseOnly()); return; }
    setReady(true);
    setNotes((data ?? []) as NotaMuro[]);
  }, [sala]);

  const loadMine = useCallback(async () => {
    if (!supabase || !linked) return;
    const { data, error } = await supabase.rpc("replies_to_my_notes");
    if (!error) setToMine((data ?? []) as RespuestasAMis[]);
    if (isModerator) {
      const r = await supabase.rpc("reported_replies");
      if (!r.error) setReported((r.data ?? []) as RespuestaReportada[]);
    }
  }, [linked, isModerator]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { void loadMine(); }, [loadMine]);

  const thread = async (note: string): Promise<Respuesta[]> => {
    if (!supabase || note.startsWith("casa-")) return [];
    const { data, error } = await supabase.rpc("note_thread", { note });
    return error ? [] : ((data ?? []) as Respuesta[]);
  };

  const reply = async (note: string, body: string): Promise<string> => {
    if (!supabase) return "No se pudo ahora.";
    const { error } = await supabase.rpc("reply_to_note", { note, body });
    return said(error, "No se pudo responder ahora. Probá más tarde.");
  };

  const report = async (reply: string, reason: Motivo): Promise<string> => {
    if (!supabase) return "No se pudo reportar ahora.";
    const { error } = await supabase.rpc("report_reply", { reply, reason });
    return said(error, "No se pudo reportar ahora.");
  };

  const resolve = async (reply: string, remove: boolean) => {
    if (!supabase) return;
    await supabase.rpc("resolve_reply", { reply, remove });
    void loadMine();
  };

  /** Lo que todavía no viste de las respuestas a tus notas (se guarda solo en el dispositivo). */
  const seenAt = (() => { try { return localStorage.getItem(SEEN_KEY) ?? ""; } catch { return ""; } })();
  const fresh = toMine.filter((r) => r.last_reply > seenAt);
  const markSeen = () => { try { localStorage.setItem(SEEN_KEY, new Date().toISOString()); } catch { /* nada */ } };

  return { ready, notes, loading, load, thread, reply, report, resolve, toMine, fresh, markSeen, reported, loadMine };
}
