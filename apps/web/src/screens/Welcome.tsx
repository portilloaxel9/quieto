import { Lockup } from "../components/LogoQ";
import { useEffect, useMemo, useRef, useState } from "react";
import { WELCOME, WELCOME_TIMING as T, placeLights, syncDelaySeconds, welcomeCompanyLabel, LEGAL_LINKS } from "@quieto/core";
import { GoogleG, Icon, Soul, MiniSoul } from "../components/ui";
import { Ambience } from "../lib/audio";
import { SceneCanvas, KIN } from "../components/SceneCanvas";

/** Como mucho, cuántas almas se dibujan alrededor (el número del texto sí es el real). */
const MAX_PEERS = 14;
/** Estrellas del fondo: atmósfera, nunca personas. Son fijas, chiquitas y no respiran. */
const STARS = Array.from({ length: 22 }, (_, i) => {
  const x = (i * 0.7548776662 + 0.13) % 1, y = (i * 0.5698402910 + 0.41) % 1;
  return { x, y, d: 6 + ((i * 37) % 9), o: -((i * 13) % 9) };
});

type Stage = "dark" | "feel" | "made" | "scenes" | "souls";
type SceneId = (typeof WELCOME.scenes)[number]["id"];

/**
 * Primera vez: un onboarding muy calmo.
 * Tu alma aparece sola con dos frases, después cuatro escenas cuentan lo que se
 * puede hacer (avanzan cuando la persona quiere), y al final llegan las almas
 * conectadas de verdad y la invitación a entrar con Google (hace falta cuenta;
 * la Ayuda no).
 * Nunca se inventan almas: las de las escenas son dibujos; las del final, reales.
 */
export function Welcome({ returning, onGoogle, onHelp, onNow, onEnter, others, mySeed, onLegal }: {
  /** "Necesito bajar ahora": desde la primera pantalla, sin esperar el recorrido ni entrar. */
  onNow?: () => void;
  /** ya vio el onboarding (por ejemplo, volvió de Google sin entrar): va directo al final */
  returning: boolean;
  /** entra con Google; false si no se pudo (se puede volver a probar) */
  onGoogle: () => Promise<boolean>;
  /** la Ayuda se abre siempre, sin cuenta */
  onHelp: () => void;
  onLegal: (k: "terminos" | "privacidad") => void;
  /** solo sin backend (desarrollo): entrar sin cuenta */
  onEnter?: () => Promise<void>;
  /** semillas de las demás luces conectadas, sin la propia */
  others: number[];
  mySeed: number;
}) {
  const reduce = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const [stage, setStage] = useState<Stage>(returning ? "souls" : reduce ? "feel" : "dark");
  const [scene, setScene] = useState(0);
  const [settled, setSettled] = useState(reduce);
  // El mar viene prendido. Los navegadores no dejan sonar nada antes de que la persona toque
  // algo, así que entra despacio con el primer toque (salvo que ese toque sea para apagarlo).
  const [sea, setSea] = useState(true);
  const seaOn = useRef(true);
  const [leaving, setLeaving] = useState(false);
  const [googleFailed, setGoogleFailed] = useState(false);
  const ambience = useRef<Ambience | null>(null);
  const delay = useMemo(() => `${syncDelaySeconds()}s`, []);

  // Las dos frases del principio, sin apuro. Con movimiento reducido, todo queda a mano.
  useEffect(() => {
    if (returning) return;
    const steps: [Stage, number][] = reduce
      ? [["made", 2500], ["scenes", 5000]]
      : [["feel", T.feel], ["made", T.made], ["scenes", T.scenes]];
    const timers = steps.map(([s, at]) => setTimeout(() => setStage((cur) => (cur === "souls" ? cur : s)), at));
    return () => timers.forEach(clearTimeout);
  }, [reduce, returning]);

  // Cada escena se deja ver un rato antes de ofrecer "Seguir".
  useEffect(() => {
    if (stage !== "scenes" || reduce) return;
    setSettled(false);
    const t = setTimeout(() => setSettled(true), T.sceneSettle);
    return () => clearTimeout(t);
  }, [stage, scene, reduce]);

  // Al entrar (o al irse), el mar se apaga despacio.
  useEffect(() => () => ambience.current?.fadeOut(4), []);

  // El mar viene prendido y entra con el primer toque en cualquier lado (los navegadores
  // no dejan sonar antes). Si ese toque es para apagarlo, no suena.
  const seaStarted = useRef(false);
  const startSea = () => {
    if (seaStarted.current || !seaOn.current) return;
    seaStarted.current = true;
    ambience.current ??= new Ambience();
    ambience.current.play("mar");
  };
  useEffect(() => {
    const first = (e: Event) => {
      window.removeEventListener("pointerdown", first);
      window.removeEventListener("keydown", first);
      if ((e.target as Element | null)?.closest?.(".sea-ico")) return;
      startSea();
    };
    window.addEventListener("pointerdown", first);
    window.addEventListener("keydown", first);
    return () => { window.removeEventListener("pointerdown", first); window.removeEventListener("keydown", first); };
  }, []);

  const toggleSea = () => {
    ambience.current ??= new Ambience();
    if (sea) ambience.current.fadeOut(3);
    else { ambience.current.play("mar"); seaStarted.current = true; }
    seaOn.current = !sea;
    setSea(!sea);
  };

  const next = () => {
    if (!reduce) setSettled(false);
    if (scene < WELCOME.scenes.length - 1) setScene(scene + 1);
    else setStage("souls");
  };

  const enter = async () => {
    if (!onEnter) return;
    setLeaving(true);
    await Promise.all([onEnter(), new Promise((r) => setTimeout(r, 1100))]);
  };

  const google = async () => {
    setLeaving(true);
    // Si sale bien, la página se va a Google y vuelve ya adentro.
    if (await onGoogle()) return;
    setLeaving(false);
    setGoogleFailed(true);
  };

  // Las almas de ahora, en un anillo suelto alrededor de la tuya.
  const peers = placeLights(others, mySeed).filter((l) => !l.isMe).slice(0, MAX_PEERS);
  const soulsIn = stage === "souls";
  // Tu alma vuelve al centro antes de que lleguen las demás (1,6 s).
  const enterAt = reduce ? 0 : 1600 + peers.length * T.soulStagger + T.enterAfter;
  const current = WELCOME.scenes[scene]!;

  return (
    <section className={"welcome-v" + (leaving ? " leaving" : "")} data-step={stage === "scenes" ? `s${scene}` : stage}>
      <div className="stars" aria-hidden="true">
        {STARS.map((s, i) => (
          <i key={i} style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, animationDuration: `${s.d}s`, animationDelay: `${s.o}s` }} />
        ))}
      </div>

      <h1 className={"logo-h lockup small me-mark" + (stage === "dark" ? "" : " on")}><Lockup height={21} /></h1>
      <button className="sea-ico" aria-pressed={sea} aria-label={WELCOME.sea} title={WELCOME.sea} onClick={toggleSea}>{Icon.mar}</button>

      {/* Un solo escenario: tu alma es el hilo y viaja de una escena a otra; las escenas se superponen al cambiar. */}
      <div className="stage">
        <div className="stage-art" aria-hidden="true">
        {WELCOME.scenes.map((s, i) => (
          <div key={s.id} className={"layer" + (stage === "scenes" && scene === i ? " on" : "")}>
            <SceneArt id={s.id} on={stage === "scenes" && scene === i} />
          </div>
        ))}
        <div className={"me" + (stage === "dark" ? "" : " on")} data-at={stage === "scenes" ? current.id : stage}>
          <div className="me-y"><Soul breathing delay={delay} /></div>
        </div>
        {soulsIn && peers.map((l, k) => {
          // Ángulos parejos alrededor, con un poco de variación para que no sea una figura.
          const angle = ((k + 0.5) / peers.length + mySeed + (l.y - 0.5) * 0.35 / Math.max(peers.length, 1)) * Math.PI * 2, r = 36 + l.y * 12;
          return (
            <span key={l.seed} className="peer"
              style={{
                left: `${50 + Math.cos(angle) * r}%`, top: `${50 + Math.sin(angle) * r}%`,
                ["--in" as string]: `${reduce ? 0 : 1.6 + (k * T.soulStagger) / 1000}s`,
                ["--d" as string]: `${l.wanderSeconds.toFixed(1)}s`, ["--o" as string]: `${l.wanderOffset.toFixed(1)}s`, ["--r" as string]: l.reverse ? "reverse" : "normal",
              }}>
              <MiniSoul />
            </span>
          );
        })}
        </div>
      </div>

      <div className="words" role="status">
        <p className={"w1" + (stage === "feel" ? " on" : "")}>{WELCOME.feel}<span className="w2">{WELCOME.feelSoft}</span></p>
        <p className={"w1" + (stage === "made" ? " on" : "")}>{WELCOME.made}<span className="w2">{WELCOME.madeSoft}</span></p>
        {WELCOME.scenes.map((s, i) => (
          <p key={s.id} className={"w1" + (stage === "scenes" && scene === i ? " on" : "")}>
            {s.name}<span className="w2">{s.line}</span>
          </p>
        ))}
        <p className={"w1" + (soulsIn ? " on" : "")}>{WELCOME.notAlone}<span className="w2">{welcomeCompanyLabel(others.length)}</span></p>
      </div>

      <div className="foot">
        {/* "Seguir" y Google comparten un lugar de alto fijo y se cruzan: nada de arriba salta. */}
        <div className="foot-slot">
          <button className={"main ghost slot-item" + (stage === "scenes" && settled ? " on" : "")} onClick={next}
            disabled={stage !== "scenes" || !settled} tabIndex={stage === "scenes" && settled ? 0 : -1} aria-hidden={!(stage === "scenes" && settled)}>{WELCOME.next}</button>
          <div className={"invite slot-item" + (soulsIn ? " on" : "")} style={{ ["--at" as string]: `${enterAt}ms` }} aria-hidden={!soulsIn}>
            <button className="main" onClick={google} disabled={leaving || !soulsIn} tabIndex={soulsIn ? 0 : -1}>{GoogleG}{WELCOME.google}</button>
            {googleFailed && <p className="small">{WELCOME.googleFailed}</p>}
          </div>
        </div>
        {/* "Saltear" y "Entrar sin cuenta" se cruzan en el mismo lugar. */}
        <div className="skip-slot">
          <button className={"link quiet-link skip" + (soulsIn ? " gone" : "")} onClick={() => setStage("souls")}
            disabled={leaving || soulsIn} tabIndex={soulsIn ? -1 : 0} aria-hidden={soulsIn}>{WELCOME.skip}</button>
          {onEnter && (
            <button className={"main ghost enter slot-item" + (soulsIn ? " on" : "")} style={{ ["--at" as string]: `${enterAt + 600}ms` }}
              onClick={enter} disabled={leaving || !soulsIn} tabIndex={soulsIn ? 0 : -1} aria-hidden={!soulsIn}>{WELCOME.enterDev}</button>
          )}
        </div>
        {/* Aparece junto con Google: entrar es aceptar, y los textos están a un toque. */}
        <p className={"consent small" + (soulsIn ? " on" : "")} style={{ ["--at" as string]: `${enterAt + 900}ms` }}>
          {LEGAL_LINKS.consent} <button className="inline-link" onClick={() => onLegal("terminos")} tabIndex={soulsIn ? 0 : -1}>{LEGAL_LINKS.terms}</button>{" "}
          {LEGAL_LINKS.and} <button className="inline-link" onClick={() => onLegal("privacidad")} tabIndex={soulsIn ? 0 : -1}>{LEGAL_LINKS.privacy}</button>.
        </p>
        <div className="welcome-exits">
          {onNow && <button className="help-btn now-quiet" onClick={onNow} disabled={leaving}>{WELCOME.now}</button>}
          <button className="help-btn" onClick={onHelp} disabled={leaving}>{WELCOME.help}</button>
        </div>
      </div>
    </section>
  );
}


/** Las otras almas de Compañía: lugar, tamaño y vagar propio de cada una (respiran con el reloj compartido, como todas). */
/** Ancho del canvas de una luz chica por cada unidad de radio: su cuerpo ocupa cerca del 19% del canvas. */
const KIN_SCALE = 2.24;

/**
 * Las ilustraciones de cada escena. Tu alma (la del escenario) viaja a su lugar en cada una;
 * las otras almas de acá son dibujo, no personas: nunca se cuentan.
 * Todo respira a su propio ritmo y nada empieza ni termina de golpe.
 */
function SceneArt({ id, on }: { id: SceneId; on: boolean }) {
  return (
    <>
    <SceneCanvas id={id} on={on} />
    {/* Las otras almas son la misma luz viva que la tuya (canvas), no un dibujo aparte. Van encima del hilo. */}
    {id === "compania" && (
      <div className="kin">
        {KIN.map((k, i) => {
          const size = k.r * KIN_SCALE; // % del escenario: el cuerpo de la luz mide como el círculo que había antes
          return (
            <span key={i} className="kin-soul" style={{ left: `${k.x / 2}%`, top: `${k.y / 2}%`, width: `${size}%`,
              marginLeft: `${-size / 2}%`, marginTop: `${-size / 2}%`, animationDuration: `${k.wander}s`, animationDelay: `${k.w}s` }}>
              <MiniSoul />
            </span>
          );
        })}
      </div>
    )}
    </>
  );
}
