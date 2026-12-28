import { flushSync } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { UI, TERMS, PRIVACY, LEGAL_LINKS } from "@quieto/core";
import { Toast, type ToastAction } from "./components/ui";
import { Mark } from "./components/Logo";
import { accountRequired, useSession } from "./lib/session";
import { checkModerator, useCompania } from "./lib/useCompania";
import { useCartas } from "./lib/useCartas";
import { Welcome } from "./screens/Welcome";
import { Home } from "./screens/Home";
import { Apagar } from "./screens/Apagar";
import { Salas } from "./screens/Salas";
import { useFreshReplies } from "./lib/useFreshReplies";
import { Soltar } from "./screens/Soltar";
import { Compania } from "./screens/Compania";
import { Carta } from "./screens/Carta";
import { Ayuda } from "./screens/Ayuda";
import { Chats } from "./screens/Chats";
import { Avisos } from "./screens/Avisos";
import { Cuenta } from "./screens/Cuenta";
import { Contar } from "./screens/Contar";
import { ConCuenta } from "./screens/ConCuenta";
import { Legal } from "./screens/Legal";
import { Plan } from "./screens/Plan";
import { Panel } from "./screens/Panel";
import { readPref, writePref, SHARE_KEY } from "./lib/prefs";
import { useSituation } from "./lib/useSituation";

/**
 * Pasar de una pantalla a otra con View Transitions, donde el navegador las tiene: el nombre del espacio
 * viaja hasta el título y lo demás se funde, lento y en un solo movimiento. Con movimiento reducido, o sin
 * soporte, se cambia como siempre.
 */
function morph(update: () => void) {
  const d = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };
  if (!d.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return update();
  // Desde la primera transición, las pantallas ya no hacen su propio fundido: lo hace la transición.
  // (Sacar la clase al terminar volvía a disparar el fundido: la pantalla parpadeaba.)
  document.documentElement.classList.add("vt");
  const t = d.startViewTransition(() => flushSync(update)) as unknown as { ready?: Promise<void>; finished?: Promise<void>; updateCallbackDone?: Promise<void> };
  // Si el navegador corta la transición (por ejemplo, cuando aparece o se va la barra del celu), la pantalla
  // igual cambia: no es un error para nadie.
  [t.ready, t.finished, t.updateCallbackDone].forEach((x) => x?.catch(() => {}));
}

export type Screen = "home" | "apagar" | "soltar" | "salas" | "compania" | "cartas" | "chats" | "avisos" | "cuenta" | "ayuda" | "contar" | "plan" | "terminos" | "privacidad" | "panel";

/**
 * Solo en desarrollo (?almas=6) o en una demo armada con VITE_DEMO=1: simula almas
 * conectadas para mostrar la Bienvenida. Nunca llega a producción.
 */
const isDemo = import.meta.env.VITE_DEMO === "1";
const demoSouls: number[] | null = (() => {
  if (!import.meta.env.DEV && !isDemo) return null;
  const n = Number(new URLSearchParams(location.search).get("almas")) || (isDemo ? 7 : 0);
  return n > 0 ? Array.from({ length: Math.min(n, 40) }, (_, i) => (i + 0.37) / (n + 0.5)) : null;
})();

export function App() {
  const session = useSession();
  const [screen, setScreen] = useState<Screen>("home");
  const [isModerator, setModerator] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);
  const [toastAction, setToastAction] = useState<ToastAction | null>(null);
  const [caller, setCaller] = useState<number | null>(null);
  const callerTimer = useRef<number>();
  const [lit, setLit] = useState(false);
  const toastTimer = useRef<number>();
  const lastPulse = useRef(0);
  // Sin cuenta no hay Compañía: tu luz solo aparece en el cielo si entraste con Google.
  const c = useCompania(session.isLinked ? session.userId : null, isModerator);
  // Si alguien respondió una nota tuya, Inicio lo dice bajito (se mira al volver, sin avisos).
  const replied = useFreshReplies(session.isLinked, screen);
  // Chats: un chat tranquilo entre dos luces que aceptaron (solo con cuenta).
  const k = useCartas(session.isLinked ? session.userId : null, isModerator);
  const [cartaId, setCartaId] = useState<string | null>(null);
  // Lo que a la persona le está pasando, si lo contó: personaliza Apagar, Soltar y Compañía.
  const sit = useSituation(session.userId);
  // "Que quien pasa por lo mismo sepa que vos también": opcional, solo en este dispositivo.
  const [sharing, setSharing] = useState(() => readPref(SHARE_KEY, false));
  const changeSharing = (v: boolean) => { setSharing(v); writePref(SHARE_KEY, v || null); };
  c.share(sharing ? sit.topics : []);
  // Se entró con "Necesito bajar ahora": Descansar arranca solo.
  const [now, setNow] = useState(false);
  // Inicio sugirió algo (dormir o volver a respirar): Descansar arranca solo con eso.
  const [startWith, setStartWith] = useState<"bajar" | "dormir" | null>(null);
  const readLegal = useRef(false);
  useEffect(() => { if (screen !== "apagar") { setNow(false); setStartWith(null); } }, [screen]);
  // Atajo del ícono instalado ("Necesito bajar ahora", /?ahora): entra directo a Descansar.
  const shortcut = useRef(new URLSearchParams(location.search).has("ahora"));
  // Los otros atajos del ícono: "Para dormir" (/?dormir) y "Soltar" (/?soltar).
  const toSleep = useRef(new URLSearchParams(location.search).has("dormir"));
  const toSoltar = useRef(new URLSearchParams(location.search).has("soltar"));
  // Tocar el aviso de carta (/?cartas): entra a Compañía, donde están las cartas.
  const toCartas = useRef(new URLSearchParams(location.search).has("cartas"));
  // Panel (/?panel): cómo anda quieto, solo para quien modera.
  // Volviendo de borrar la cuenta: una sola línea de despedida, y la dirección queda limpia.
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("borrada")) return;
    history.replaceState(null, "", location.pathname);
    setTimeout(() => toast(UI.cuenta.deleted), 600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const toPanel = useRef(new URLSearchParams(location.search).has("panel"));

  useEffect(() => { void checkModerator(session.userId).then(setModerator); }, [session.userId]);

  const toast = (t: string, action: ToastAction | null = null) => {
    setToastText(t);
    setToastAction(action);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => { setToastText(null); setToastAction(null); }, action ? 8000 : 3800);
  };

  /** Devolver la luz a quien te acompañó: un solo toque, sin saber quién es. */
  const giveBack = (to: number) => {
    c.sendPulse(to, true);
    setCaller(null);
    toast(UI.compania.givenBack);
  };

  // Alguien te acompaña, o te llega una nota que viajó hasta vos.
  c.on.onPulse = (from, back, topics) => {
    const same = !back && topics.some((t) => (sit.topics as readonly string[]).includes(t));
    if (Date.now() - lastPulse.current < 3000) return;
    lastPulse.current = Date.now();
    setLit(true); setTimeout(() => setLit(false), 2500);
    if (back) toast(UI.compania.returned);
    else if (from !== null) {
      // Su luz queda encendida un rato en Compañía, para devolvérsela también desde ahí.
      setCaller(from);
      window.clearTimeout(callerTimer.current);
      callerTimer.current = window.setTimeout(() => setCaller(null), 8000);
      toast(same ? UI.compania.same : UI.compania.accompanied, { label: UI.compania.giveBack, onClick: () => giveBack(from) });
    } else toast(same ? UI.compania.same : UI.compania.accompanied);
    try { navigator.vibrate?.(40); } catch { /* sin vibración */ }
  };
  c.on.onInvite = () => { void k.load(); toast(UI.cartas.incoming, { label: UI.menu.chats, onClick: () => go("chats") }); };
  // Una nota recién aprobada que viajó hasta vos: se lee en Salas, donde vive todo lo escrito.
  c.on.onNote = () => { toast(UI.compania.noteArrived, { label: UI.compania.readNote, onClick: () => go("salas") }); };

  // Cada pantalla queda en el historial: el Atrás del celular vuelve, en vez de cerrar quieto.
  const go = (s: Screen) => {
    if (s === "home") return back();
    history.pushState({ quieto: s }, "");
    morph(() => { setScreen(s); window.scrollTo(0, 0); });
  };
  const back = () => {
    if (history.state?.quieto) history.back();
    else morph(() => { setScreen("home"); window.scrollTo(0, 0); });
  };
  const home = back;
  const help = () => go("ayuda");
  useEffect(() => {
    const pop = (e: PopStateEvent) => morph(() => { setScreen((e.state?.quieto as Screen | undefined) ?? "home"); window.scrollTo(0, 0); });
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  useEffect(() => {
    document.title = screen === "home" ? "quieto" : `${screen === "contar" ? UI.contar.screen : screen === "cuenta" ? UI.cuenta.title : screen === "terminos" ? TERMS.title : screen === "privacidad" ? PRIVACY.title : UI[screen].title} · quieto`;
  }, [screen]);

  // Hasta saber si hay una sesión guardada, solo la noche (sin flash de la Bienvenida).
  // Mientras se sabe si hay sesión: la q se enciende despacio, sola, en la noche.
  // Al entrar (después de la Bienvenida), Inicio arranca desde arriba, no a mitad de pantalla.
  const isGated = accountRequired ? !session.isLinked : !session.welcomed;
  useEffect(() => { if (!isGated) window.scrollTo(0, 0); }, [isGated]);

  if (!session.ready) return <main className="app loading"><Mark size={72} animated label="quieto" /></main>;

  // Para usar quieto hace falta cuenta de Google. La Ayuda nunca: se puede abrir sin cuenta.
  const gated = accountRequired ? !session.isLinked : !session.welcomed;
  // Quien volvió de leer los Términos desde la Bienvenida vuelve al final, no al principio del recorrido.
  // Términos y Privacidad: se abren con o sin cuenta, y se pasa de uno al otro.
  const legal = screen === "terminos"
    ? <Legal doc={TERMS} onBack={home} onOther={() => go("privacidad")} otherLabel={LEGAL_LINKS.readPrivacy} />
    : <Legal doc={PRIVACY} onBack={home} onOther={() => go("terminos")} otherLabel={LEGAL_LINKS.readTerms} />;
  if (shortcut.current && !gated) {
    shortcut.current = false;
    history.replaceState(null, "", location.pathname);
    queueMicrotask(() => { setNow(true); go("apagar"); });
  }
  if (toSleep.current && !gated) {
    toSleep.current = false;
    history.replaceState(null, "", location.pathname);
    queueMicrotask(() => { setStartWith("dormir"); go("apagar"); });
  }
  if (toSoltar.current && !gated) {
    toSoltar.current = false;
    history.replaceState(null, "", location.pathname);
    queueMicrotask(() => go("soltar"));
  }
  if (toPanel.current && !gated && session.isLinked && isModerator) {
    toPanel.current = false;
    history.replaceState(null, "", location.pathname);
    queueMicrotask(() => go("panel"));
  }
  if (toCartas.current && !gated && session.isLinked) {
    toCartas.current = false;
    history.replaceState(null, "", location.pathname);
    queueMicrotask(() => go("chats"));
  }
  const toastEl = (
    <Toast text={toastText} action={toastAction} onHold={(h) => {
      window.clearTimeout(toastTimer.current);
      if (!h) toastTimer.current = window.setTimeout(() => { setToastText(null); setToastAction(null); }, 4000);
    }} />
  );
  if (gated) {
    // La Ayuda y Mi plan se abren siempre, sin cuenta y sin pasar por la Bienvenida.
    if (screen === "ayuda") return <main className="app"><Ayuda onBack={home} onPlan={() => go("plan")} /></main>;
    if (screen === "plan") return <main className="app"><Plan onBack={home} /></main>;
    // Para quien llega en el peor momento: respirar enseguida, sin recorrido ni cuenta.
    if (screen === "apagar") return <main className="app"><Apagar onBack={home} onHelp={() => go("ayuda")} lit={false} peers={0} topics={[]} now /></main>;
    if (screen === "terminos" || screen === "privacidad") return <main className="app">{legal}</main>;
    return (
      <main className="app">
        <Welcome returning={session.welcomed || readLegal.current} onGoogle={session.enterWithGoogle} onHelp={() => go("ayuda")} onNow={() => go("apagar")} onLegal={(k) => { readLegal.current = true; go(k); }}
          onEnter={accountRequired ? undefined : session.enter} others={demoSouls ?? c.others} mySeed={c.mySeed} />
        {toastEl}
      </main>
    );
  }

  return (
    <main className="app">
      {screen === "home" && <Home go={go} notes={c.notes} onSuggest={(u) => { setStartWith(u); go("apagar"); }} lit={lit} topics={sit.topics} others={session.isLinked ? c.others.length : 0} replied={replied} />}
      {screen === "apagar" && <Apagar onBack={home} onHelp={help} lit={lit} peers={c.seeds.length} topics={sit.topics} now={now} startWith={startWith} />}
      {screen === "soltar" && <Soltar onBack={home} onHelp={help} onBreathe={() => { setNow(true); go("apagar"); }} topics={sit.topics} />}
      {screen === "salas" && <Salas onBack={home} onHelp={help} linked={session.isLinked} isModerator={isModerator} topics={sit.topics} leaveNote={c.leaveNote} toast={toast} onNeedAccount={() => go("cuenta")} />}
      {(screen === "compania" || screen === "contar" || screen === "chats" || screen === "avisos") && !session.isLinked && (
        <ConCuenta what={screen} onBack={home} session={session} onLegal={(k) => go(k)} />
      )}
      {screen === "cartas" && session.isLinked && cartaId && <Carta id={cartaId} k={k} onBack={back} onHelp={help} />}
      {(screen === "chats" || (screen === "cartas" && !cartaId)) && session.isLinked && <Chats onBack={home} onHelp={help} k={k} others={c.others.length} onCarta={(id) => { setCartaId(id); go("cartas"); }} onCompania={() => go("compania")} toast={toast} />}
      {screen === "avisos" && session.isLinked && <Avisos onBack={home} onHelp={help} k={k} replied={replied} onSalas={() => go("salas")} onChats={() => go("chats")} toast={toast} />}
      {screen === "cuenta" && <Cuenta onBack={home} onHelp={help} session={session} onLegal={(k) => go(k)} onPanel={isModerator && session.isLinked ? () => go("panel") : undefined} />}
      {screen === "compania" && session.isLinked && <Compania onBack={home} onHelp={help} c={c} k={k} onChats={() => go("chats")} toast={toast} litSelf={lit} caller={caller} onGiveBack={giveBack}
        onHouseLight={(text) => { setLit(true); setTimeout(() => setLit(false), 2500); toast(text); try { navigator.vibrate?.(40); } catch { /* nada */ } }} />}
      {screen === "ayuda" && <Ayuda onBack={home} onPlan={() => go("plan")} />}
      {screen === "plan" && <Plan onBack={home} />}
      {screen === "panel" && session.isLinked && <Panel onBack={home} isModerator={isModerator} inCompania={c.others.length + 1} c={c} k={k} />}
      {(screen === "terminos" || screen === "privacidad") && legal}
      {screen === "contar" && session.isLinked && <Contar onBack={home} onHelp={help} topics={sit.topics} where={sit.where} save={sit.save} clear={sit.clear} sharing={sharing} setSharing={changeSharing} />}
      {toastEl}
    </main>
  );
}
