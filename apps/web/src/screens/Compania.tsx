import { useEffect, useRef, useState } from "react";
import { flyGlow } from "../lib/glowFlight";
import { avisoDisable, avisoEnable, avisoOn, canNotify } from "../lib/aviso";
import { UI, houseLights, isHouseLight, placeLights, presenceLabel } from "@quieto/core";
import { Header, MiniSoul } from "../components/ui";
import type { useCompania } from "../lib/useCompania";
import type { useCartas, Conversacion } from "../lib/useCartas";

type C = ReturnType<typeof useCompania>;
type K = ReturnType<typeof useCartas>;
const T = UI.cartas;

/**
 * Compañía, sin palabras: ves cuánta gente hay ahora y le mandás luz a alguien (o te llega luz).
 * Todo lo escrito vive en Salas; acá, además, están tus chats con las luces que aceptaron hablar.
 */
export function Compania({ onBack, onHelp, c, k, onCarta, toast, litSelf, caller, onGiveBack, onHouseLight }: {
  onBack: () => void; onHelp: () => void; c: C; toast: (t: string) => void; litSelf: boolean;
  /** Chats: invitar a una luz a hablar y abrir un chat. */
  k: K; onCarta: (id: string) => void;
  /** La luz de quien te acaba de acompañar: tocarla le devuelve la luz. */
  caller: number | null; onGiveBack: (to: number) => void;
  /** Una luz de quieto te acompaña o te devuelve la luz: se enciende la tuya y se avisa qué fue. */
  onHouseLight: (text: string) => void;
}) {
  const [lit, setLit] = useState<number | null>(null);
  // La luz que acabás de acompañar: por un rato, se la puede invitar a escribirse.
  const [writeTo, setWriteTo] = useState<number | null>(null);
  // El pacto se pide una sola vez, justo antes de invitar o aceptar; después sigue lo que se quería hacer.
  const [pactFor, setPactFor] = useState<null | (() => Promise<void> | void)>(null);
  const [pactAge, setPactAge] = useState(false);
  // Aviso de carta: apagado por defecto; solo se prende si la persona lo pide.
  const [aviso, setAviso] = useState(false);
  const [avisoBusy, setAvisoBusy] = useState(false);
  useEffect(() => { void avisoOn().then(setAviso); }, []);
  const toggleAviso = async () => {
    setAvisoBusy(true);
    if (aviso) { await avisoDisable(); setAviso(false); toast(T.notifyOff); }
    else { const m = await avisoEnable(); if (m) toast(m); else { setAviso(true); toast(T.notifyOn); } }
    setAvisoBusy(false);
  };
  const writeTimer = useRef(0);
  const lastSent = useRef(0);
  // Las luces de quieto van y vienen solas; se recalculan cada medio minuto.
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setClock(Date.now()), 30000); return () => clearInterval(t); }, []);
  const house = houseLights(clock, c.others.length);
  const lights = placeLights([...c.seeds, ...house], c.mySeed);
  const people = lights.length - house.length; // los conteos son solo de personas

  // Las luces que se van no desaparecen de golpe: se apagan despacio en su lugar.
  const prevLights = useRef(lights);
  const [leaving, setLeaving] = useState<typeof lights>([]);
  const lightKey = lights.map((l) => l.seed).join(",");
  useEffect(() => {
    const now = new Set(lights.map((l) => l.seed));
    const gone = prevLights.current.filter((l) => !now.has(l.seed));
    prevLights.current = lights;
    if (!gone.length) return;
    setLeaving((x) => [...x.filter((g) => !now.has(g.seed)), ...gone]);
    const t = setTimeout(() => setLeaving((x) => x.filter((g) => !gone.includes(g))), 3200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lightKey]);

  // Entre las luces de quieto también viaja compañía: una chispa lenta de una a otra, y la que la recibe se enciende.
  // Son luces de quieto acompañándose entre ellas (nunca se presentan como personas).
  const skyRef = useRef<HTMLDivElement>(null);
  /** Dónde está una luz del cielo, en la pantalla. */
  const at = (l: { x: number; y: number }) => {
    const r = skyRef.current?.getBoundingClientRect();
    return r ? { x: r.left + r.width * (0.06 + l.x * 0.86), y: r.top + r.height * (0.08 + l.y * 0.78) } : null;
  };
  const [glow, setGlow] = useState<number | null>(null);
  const lightsRef = useRef(lights);
  lightsRef.current = lights;
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t: number;
    const schedule = () => {
      t = window.setTimeout(() => {
        const hs = lightsRef.current.filter((l) => isHouseLight(l.seed));
        if (hs.length >= 2 && document.visibilityState === "visible") {
          const a = hs[Math.floor(Math.random() * hs.length)]!;
          const others = hs.filter((l) => l !== a);
          const b = others[Math.floor(Math.random() * others.length)]!;
          const pa = at(a), pb = at(b);
          // Entre luces de quieto la chispa va lenta, y la que la recibe se enciende al llegar.
          if (pa && pb) flyGlow({ from: pa, to: pb, duration: 3200, size: 10, wobble: 6, onArrive: () => { setGlow(b.seed); window.setTimeout(() => setGlow(null), 2600); } });
        }
        schedule();
      }, 16000 + Math.random() * 26000);
    };
    t = window.setTimeout(schedule, 5000 + Math.random() * 6000);
    return () => clearTimeout(t);
  }, []);

  // De vez en cuando, una luz de quieto te acompaña (y dice que es de quieto).
  const houseRef = useRef(house);
  houseRef.current = house;
  const callerRef = useRef(caller);
  callerRef.current = caller;
  useEffect(() => {
    let t: number;
    const schedule = () => {
      t = window.setTimeout(() => {
        const h = houseRef.current;
        if (h.length && document.visibilityState === "visible") {
          const seed = h[Math.floor(Math.random() * h.length)]!;
          setLit(seed); setTimeout(() => setLit(null), 2200);
          onHouseLight(UI.compania.houseCame);
        }
        schedule();
      }, 45000 + Math.random() * 75000);
    };
    t = window.setTimeout(() => schedule(), 8000 + Math.random() * 10000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  // La primera vez: una luz de quieto se enciende y espera, con una línea que invita a tocarla.
  // Siempre devuelve la luz, y si el primer toque va a una persona que no responde, una luz de quieto acompaña igual.
  const [invited, setInvited] = useState<number | null>(null);
  const firstTime = useRef(false);
  useEffect(() => {
    try { firstTime.current = !localStorage.getItem("quieto.companiaVista"); } catch { firstTime.current = false; }
    if (!firstTime.current) return;
    const t = window.setTimeout(() => {
      const me = lightsRef.current.find((l) => l.isMe);
      const hs = lightsRef.current.filter((l) => isHouseLight(l.seed));
      if (!hs.length) return;
      // La más cercana a tu luz, para que se lea como una invitación y no como algo al azar.
      const near = me ? [...hs].sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0]! : hs[0]!;
      setInvited(near.seed);
    }, 2400);
    return () => clearTimeout(t);
  }, []);
  const seenFirst = () => {
    if (!firstTime.current) return false;
    firstTime.current = false;
    setInvited(null);
    try { localStorage.setItem("quieto.companiaVista", "1"); } catch { /* sin almacenamiento, vuelve a invitar: no pasa nada */ }
    return true;
  };

  // Tu compañía se ve viajar: una chispa sale de tu luz y llega a la que tocaste.
  const sparkTo = (seed: number) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const me = lights.find((l) => l.isMe), to = lights.find((l) => l.seed === seed);
    if (!me || !to) return;
    const pa = at(me), pb = at(to);
    // Responde a un toque: va rápido, pero igual arranca y frena suave.
    if (pa && pb) flyGlow({ from: pa, to: pb, duration: 1150, size: 12, tail: 8 });
  };
  const tap = (seed: number) => {
    if (seed === c.mySeed) return toast("Esta es tu luz");
    if (Date.now() - lastSent.current < 4000) return toast("Ya le llegó tu compañía");
    lastSent.current = Date.now();
    sparkTo(seed);
    const first = seenFirst();
    // Primer toque a una persona: si no devuelve la luz en un rato, te acompaña una luz de quieto (nunca te quedás sin respuesta).
    if (first && !isHouseLight(seed) && seed !== caller && houseRef.current.length) {
      window.setTimeout(() => { if (callerRef.current === null) onHouseLight(UI.compania.houseCame); }, 7000 + Math.random() * 3000);
    }
    if (seed === caller) { setLit(seed); setTimeout(() => setLit(null), 2200); return onGiveBack(seed); }
    if (isHouseLight(seed)) {
      // Una luz de quieto siempre te devuelve la luz, un ratito después.
      setLit(seed); setTimeout(() => setLit(null), 2200);
      toast(UI.compania.sent);
      setTimeout(() => onHouseLight(UI.compania.houseBack), 2500 + Math.random() * 2500);
      return;
    }
    c.sendPulse(seed);
    setLit(seed); setTimeout(() => setLit(null), 2200);
    toast(UI.compania.sent);
    // Si esa luz tiene puerta (entró con Google y los chats están listos), se la puede invitar a hablar.
    if (k.ready && c.doors.has(seed)) {
      setWriteTo(seed); clearTimeout(writeTimer.current);
      writeTimer.current = window.setTimeout(() => setWriteTo(null), 12000);
    }
  };

  const invite = async () => {
    if (!k.pact) return setPactFor(() => invite);
    const seed = writeTo, door = seed === null ? undefined : c.doors.get(seed);
    setWriteTo(null);
    if (seed === null || !door) return;
    const m = await k.invite(door);
    if (m) return toast(m);
    c.nudgeInvite(seed);
    toast(T.invited);
  };
  const stateOf = (v: Conversacion) =>
    v.status === "closed" ? T.closed
      : v.status === "invited" ? T.waitingInvite
      : v.letters === 0 ? T.noneYet : v.my_turn ? T.yourTurn : T.theirTurn;


  return (
    <section className="view">
      <Header title={UI.compania.title} subtitle={UI.compania.sub} onBack={onBack} onHelp={onHelp} />
      <div className="sky" ref={skyRef}>
        {lights.map((l) => (
          <button key={l.seed}
            className={[l.isMe && "me", (lit === l.seed || glow === l.seed || invited === l.seed || l.seed === caller || (l.isMe && litSelf)) && "lit"].filter(Boolean).join(" ")}
            style={{ left: `${6 + l.x * 86}%`, top: `${8 + l.y * 78}%`, ["--d" as string]: `${l.wanderSeconds.toFixed(1)}s`, ["--o" as string]: `${l.wanderOffset.toFixed(1)}s`, ["--r" as string]: l.reverse ? "reverse" : "normal" }}
            aria-label={l.isMe ? "Tu luz" : l.seed === caller ? UI.compania.giveBack : isHouseLight(l.seed) ? UI.compania.houseLabel : "Acompañar esta luz"} onClick={() => tap(l.seed)}>
            <MiniSoul me={l.isMe} lit={lit === l.seed || glow === l.seed || invited === l.seed || l.seed === caller || (l.isMe && litSelf)} />
          </button>
        ))}
        {leaving.map((l) => (
          <span key={"g" + l.seed} className="leaving" aria-hidden="true"
            style={{ left: `${6 + l.x * 86}%`, top: `${8 + l.y * 78}%`, ["--d" as string]: `${l.wanderSeconds.toFixed(1)}s`, ["--o" as string]: `${l.wanderOffset.toFixed(1)}s`, ["--r" as string]: l.reverse ? "reverse" : "normal" }}>
            <MiniSoul />
          </span>
        ))}
      </div>
      <div className="sky-notes">
        <p className="pres">{!c.live ? UI.compania.offline : people <= 1 && house.length ? UI.compania.onlyHouse : presenceLabel(people)}</p>
        {invited !== null ? <p className="small first-try fade-in" role="status">{UI.compania.firstTry}</p>
          : lights.length > 1 && <p className="small">{UI.compania.tap}</p>}
        {house.length > 0 && <p className="small">{UI.compania.house}</p>}
      </div>
      {writeTo !== null && (
        <div className="write-to fade-in">
          <p className="small">{T.writeHint}</p>
          <button className="ghost-btn" onClick={invite}>{T.write}</button>
        </div>
      )}
      {pactFor && (
        <div className="pacto fade-in" role="group" aria-labelledby="pacto-t">
          <h2 className="part" id="pacto-t">{T.pactTitle}</h2>
          <ul>{T.pactLines.map((l) => <li key={l}>{l}</li>)}</ul>
          <label className="check">
            <input type="checkbox" checked={pactAge} onChange={(e) => setPactAge(e.target.checked)} />
            <span>{T.pactAge}</span>
          </label>
          <div className="acts">
            <button disabled={!pactAge} onClick={async () => { const m = await k.acceptPact(); if (m) return toast(m); const go = pactFor; setPactFor(null); void go(); }}>{T.pactOk}</button>
            <button className="link quiet-link" onClick={() => setPactFor(null)}>{T.cancel}</button>
          </div>
        </div>
      )}
      {k.ready && (
        <div className="cartas-list">
          <h2 className="part">{T.section}</h2>
          {/* Sin chats todavía: si no hay otras personas (solo luces de quieto), se dice, así no parece que no anda. */}
          {k.list.length === 0 && <p className="small">{c.others.length === 0 ? T.sectionAlone : T.sectionNote}</p>}
          {canNotify && (
            <label className="check notify">
              <input type="checkbox" checked={aviso} disabled={avisoBusy} onChange={toggleAviso} />
              <span>{T.notify}<small>{T.notifyHint}</small></span>
            </label>
          )}
          {k.list.map((v) => v.status === "invited" && v.invited_me ? (
            <div key={v.id} className="carta-row invite">
              <MiniSoul />
              <p>{T.incoming}</p>
              <div className="acts">
                <button onClick={() => { const go = async () => { const m = await k.answer(v.id, true); if (m) toast(m); else onCarta(v.id); }; if (k.pact) void go(); else setPactFor(() => go); }}>{T.accept}</button>
                <button className="link quiet-link" onClick={async () => { const m = await k.answer(v.id, false); toast(m || T.declined); }}>{T.decline}</button>
              </div>
            </div>
          ) : (
            <button key={v.id} className={"carta-row" + (v.status === "closed" ? " done" : "")} onClick={() => onCarta(v.id)}>
              <MiniSoul lit={v.status === "open" && v.my_turn && v.letters > 0} />
              <span>{T.someone}</span>
              <span className="state">{stateOf(v)}</span>
            </button>
          ))}
        </div>
      )}

    </section>
  );
}
