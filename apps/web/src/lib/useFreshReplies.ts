import { useEffect, useState } from "react";
import { supabase } from "./supabase";

/** ¿Alguien respondió una nota tuya desde la última vez que entraste a Salas? Se mira al abrir, sin avisos. */
export function useFreshReplies(linked: boolean, screen: string): boolean {
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    if (!supabase || !linked || screen !== "home") return;
    let alive = true;
    void supabase.rpc("replies_to_my_notes").then(({ data, error }) => {
      if (!alive || error || !data?.length) return;
      let seen = "";
      try { seen = localStorage.getItem("quieto.vistoRespuestas") ?? ""; } catch { /* nada */ }
      setFresh((data as { last_reply: string }[]).some((r) => r.last_reply > seen));
    });
    return () => { alive = false; };
  }, [linked, screen]);
  return fresh;
}
