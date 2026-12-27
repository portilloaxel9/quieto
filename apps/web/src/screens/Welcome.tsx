import { useEffect, useMemo, useRef, useState } from "react";
import { WELCOME, welcomeCompanyLabel, LEGAL_LINKS } from "@quieto/core";
import { GoogleG, Icon } from "../components/ui";
import { MarkIntro, INTRO } from "../components/MarkIntro";
import { Ambience } from "../lib/audio";

type Stage = "intro" | "final";
type Line = "what" | "none" | "breathe" | "rest";

/**
 * Primera vez: dos momentos, nada más.
 *
 * 1. La marca se arma (la luz chica llega en arco y la grande le deja lugar) y respira una vez con vos:
 *    lo primero que hacés en quieto es lo que quieto hace. Unos 17 segundos, se puede saltear.
 * 2. Una sola pantalla para entrar: lo que hay adentro, en una línea cada cosa, y Google.
 *
 * Todo entra desfasado, uno detrás de otro, y frena largo (nada rebota). "Necesito bajar ahora"
 * y la Ayuda están siempre. Quien vuelve sin cuenta aparece directo en la segunda.
 */
export function Welcome({ returning, onGoogle, onHelp, onNow, onEnter, others, onLegal }: {
  /** "Necesito bajar ahora": desde la primera pantalla, sin esperar ni entrar. */
  onNow?: () => void;
  /** ya vio la Bienvenida (por ejemplo, volvió de Google sin entrar): va directo a entrar */
  returning: boolean;
  /** entra con Google; false si no se pudo (se puede volver a probar) */
  onGoogle: () => Promise<boolean>;
  /** la Ayuda se abre siempre, sin cuenta */
  onHelp: () => void;
  onLegal: (k: "terminos" | "privacidad") => void;
  /** por ahora, mientras se prueba: entrar sin cuenta */
  onEnter?: () => Promise<void>;
  /** semillas de las demás luces conectadas, sin la propia (solo se cuentan) */
  others: number[];
  mySeed?: number;
}) {
  const reduce = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const [stage, setStage] = useState<Stage>(returning ? "final" : "intro");
  const [line, setLine] = useState<Line>("none");
  const [cue, setCue] = useState<"" | "inhale" | "exhale">("");
  const [sea, setSea] = useState(true);
  const seaOn = useRef(true);
  const [leaving, setLeaving] = useState(false);
  const [googleFailed, setGoogleFailed] = useState(false);
  const ambience = useRef<Ambience | null>(null);

  // El recorrido: la marca se arma mientras dice qué es quieto, invita a respirar, una respiración, y la frase de la casa.
  useEffect(() => {
    if (stage !== "intro") return;
    const at: [number, () => void][] = reduce
      ? [[600, () => setLine("what")], [3800, () => setLine("breathe")], [6400, () => setLine("rest")], [9400, () => setStage("final")]]
      : [
          [1200, () => setLine("what")],
          [5000, () => setLine("breathe")],
          [INTRO.inhale, () => setCue("inhale")],
          [INTRO.exhale, () => setCue("exhale")],
          [INTRO.rested, () => { setCue(""); setLine("rest"); }],
          [INTRO.rested + 3400, () => setStage("final")],
        ];
    const timers = at.map(([ms, f]) => setTimeout(f, ms));
    return () => timers.forEach(clearTimeout);
  }, [stage, reduce]);

  // Al entrar (o al irse), el mar se apaga despacio.
  useEffect(() => () => ambience.current?.fadeOut(4), []);

  // El mar viene prendido y entra con el primer toque en cualquier lado (los navegadores
  // no dejan sonar antes). Si ese toque es para apagarlo, no suena.
  const seaStarted = useRef(false);
  useEffect(() => {
    const first = (e: Event) => {
      window.removeEventListener("pointerdown", first);
      window.removeEventListener("keydown", first);
      if ((e.target as Element | null)?.closest?.(".sea-ico")) return;
      if (seaStarted.current || !seaOn.current) return;
      seaStarted.current = true;
      ambience.current ??= new Ambience();
      ambience.current.play("mar");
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

  const enter = async () => {
    if (!onEnter) return;
    setLeaving(true);
    await Promise.all([onEnter(), new Promise((r) => setTimeout(r, 900))]);
  };
  const google = async () => {
    setLeaving(true);
    // Si sale bien, la página se va a Google y vuelve ya adentro.
    if (await onGoogle()) return;
    setLeaving(false);
    setGoogleFailed(true);
  };

  const final = stage === "final";
  // En la segunda pantalla, el foco va al título: el lector de pantalla anuncia dónde estás.
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (final) title.current?.focus({ preventScroll: true }); }, [final]);
  const tab = (on: boolean) => (on ? 0 : -1);

  return (
    <section className={"wv" + (final ? " final" : "") + (leaving ? " leaving" : "")}>
      <button className="sea-ico" aria-pressed={sea} aria-label={WELCOME.sea} title={WELCOME.sea} onClick={toggleSea}>{Icon.mar}</button>

      {/* La marca: grande en el centro mientras respira; en la segunda pantalla sube y se achica. */}
      <div className="wv-mark"><MarkIntro className="wv-canvas" /></div>

      <div className="wv-intro" role="status" aria-hidden={final}>
        <p className={"wv-line" + (line === "what" ? " on" : "")}>{WELCOME.what}</p>
        <p className={"wv-line" + (line === "breathe" ? " on" : "")}>{WELCOME.breathe}</p>
        <p className={"wv-line" + (line === "rest" ? " on" : "")}>{WELCOME.rest}</p>
        <p className="wv-cue" aria-live="off">
          <span className={cue === "inhale" ? "on" : ""}>{WELCOME.inhale}</span>
          <span className={cue === "exhale" ? "on" : ""}>{WELCOME.exhale}</span>
        </p>
      </div>

      <div className="wv-final" aria-hidden={!final}>
        <div className="wv-head st" style={{ ["--i" as string]: 0 }}>
          <h1 ref={title} tabIndex={-1}>{WELCOME.notAlone}</h1>
          <p>{welcomeCompanyLabel(others.length)}</p>
        </div>
        <ul className="wv-spaces">
          {WELCOME.spaces.map((s, i) => (
            <li key={s.id} className="st" style={{ ["--i" as string]: i + 1 }}>
              <span className="wv-ico" aria-hidden="true">{Icon[s.id]}</span>
              <span><b>{s.name}</b><small>{s.line}</small></span>
            </li>
          ))}
        </ul>
        <div className="wv-actions st" style={{ ["--i" as string]: 5 }}>
          <button className="main" onClick={google} disabled={leaving || !final} tabIndex={tab(final)}>{GoogleG}{WELCOME.google}</button>
          {googleFailed && <p className="small">{WELCOME.googleFailed}</p>}
          {onEnter && <button className="main ghost" onClick={enter} disabled={leaving || !final} tabIndex={tab(final)}>{WELCOME.enterDev}</button>}
          <p className="consent small">
            {LEGAL_LINKS.consent} <button className="inline-link" onClick={() => onLegal("terminos")} tabIndex={tab(final)}>{LEGAL_LINKS.terms}</button>{" "}
            {LEGAL_LINKS.and} <button className="inline-link" onClick={() => onLegal("privacidad")} tabIndex={tab(final)}>{LEGAL_LINKS.privacy}</button>.
          </p>
        </div>
      </div>

      <div className="wv-foot">
        {!final && <button className="link quiet-link" onClick={() => setStage("final")} disabled={leaving}>{WELCOME.skip}</button>}
        <div className="welcome-exits">
          {onNow && <button className="help-btn now-quiet" onClick={onNow} disabled={leaving}>{WELCOME.now}</button>}
          <button className="help-btn" onClick={onHelp} disabled={leaving}>{WELCOME.help}</button>
        </div>
      </div>
    </section>
  );
}
