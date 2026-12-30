import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AFTER_RELEASE, AFTER_RELEASE_HELP, LOOK_QUESTIONS, UI, soltarFor, type TopicId } from "@quieto/core";
import { Header, Icon } from "../components/ui";
import { drawGrains, drawLetters, letterTimes, makeGrains, sampleGlyphs, type GlyphBox } from "../lib/dissolve";
import { softWind } from "../lib/guide";

/** Cuánto hay que mantener apretado, y cuánto tarda todo en irse. */
const HOLD_MS = 1100;
const WAVE_S = 1.1;     // la ola que recorre el texto, de la primera a la última letra (más larga si hay mucho)
const FLIGHT_S = 2.9;   // lo que tarda un grano en subir y apagarse
const SETTLE_MS = 1200; // lo que tarda la caja en volver a su lugar

/** Lo escrito se parte en palabras (que nunca se cortan al medio) y cada palabra en letras. */
function Letters({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, l) => (
        <span className="out-line" key={l}>
          {line.split(/(\s+)/).map((w, i) =>
            /^\s+$/.test(w) ? w : (
              <span className="out-word" key={i}>{[...w].map((ch, j) => <span className="out-ch" key={j}>{ch}</span>)}</span>
            ))}
          {line === "" ? " " : null}
        </span>
      ))}
    </>
  );
}

/** Todo vive en memoria del componente: nada se guarda ni se envía. */
export function Soltar({ onBack, onHelp, onBreathe, topics = [] }: { onBack: () => void; onHelp: () => void; onBreathe: () => void; topics?: TopicId[] }) {
  // El disparador y las preguntas, a medida de lo que le pasa (si lo contó).
  const own = soltarFor(topics, { placeholder: UI.soltar.placeholder, questions: LOOK_QUESTIONS });
  const [text, setText] = useState("");
  const [answers, setAnswers] = useState(["", "", ""]);
  const [look, setLook] = useState(false);
  const [releasing, setReleasing] = useState<string | null>(null);
  const [after, setAfter] = useState("");
  // "¿Pesa un poco menos?": solo para vos, nunca se guarda.
  const [felt, setFelt] = useState<"" | "si" | "no">("");
  const out = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const released = useRef(false);
  const hold = useRef<{ start: number; raf: number } | null>(null);
  const timers = useRef<number[]>([]);

  const hasText = [text, ...answers].some((t) => t.trim());
  const busy = releasing !== null;

  const setHold = (p: number) => view.current?.style.setProperty("--hold", p.toFixed(3));
  /** La caja vuelve a su lugar despacio (nunca de golpe). */
  const settle = () => {
    view.current?.classList.remove("holding");
    setHold(0);
  };

  const release = () => {
    if (!hasText || busy) return;
    view.current?.classList.remove("holding");
    setHold(1); // con teclado no hubo gesto: la caja se levanta igual, suave
    setAfter("");
    released.current = true;
    setReleasing(text.trim());
    setText("");
  };

  // Lo escrito se vuelve granos de luz (lib/dissolve.ts): una ola que recorre el texto, cada grano
  // baja apenas, sube en arco mecido por un viento suave, se enciende lavanda y se apaga.
  // Se pinta en un canvas encima: nada de desenfoques ni sombras por letra, que en un celular traban.
  useLayoutEffect(() => {
    if (releasing === null) return;
    const box = out.current;
    const chars = [...(box?.querySelectorAll<HTMLElement>(".out-ch") ?? [])];
    let done = false, raf = 0;
    const canvas = document.createElement("canvas");
    // Cuando se apagó el último grano, la caja vuelve. (Las respuestas, si las hubo,
    // se desdibujan en su lugar al mismo tiempo.)
    const finish = () => {
      if (done) return; done = true;
      cancelAnimationFrame(raf);
      canvas.remove();
      setReleasing(null);
      setAnswers(["", "", ""]); // las preguntas quedan abiertas y vacías: cerrarlas haría saltar todo
      settle();
      timers.current.push(window.setTimeout(() => setAfter(AFTER_RELEASE[Math.floor(Math.random() * AFTER_RELEASE.length)]!), SETTLE_MS * 0.6));
    };
    if (!box || !chars.length) { timers.current.push(window.setTimeout(finish, 1800)); return; }

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cs = getComputedStyle(box);
    const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = canvas.getContext("2d")!;
    m.font = font;
    // Cada letra donde está en pantalla, con su línea base real.
    const glyphs: GlyphBox[] = chars.map((el) => {
      const r = el.getBoundingClientRect(), ch = el.textContent ?? "";
      const asc = m.measureText(ch).fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.95;
      return { ch, x: r.left, y: r.top + asc, font };
    }).filter((g) => g.ch.trim());
    const dpr = Math.min(devicePixelRatio || 1, 2);
    // Granos más finos y más juntos: arena, no puntitos.
    const pts = sampleGlyphs(glyphs, { px: dpr, step: 0.9, max: 5200 });
    const wave = Math.min(2.4, WAVE_S + glyphs.length * 0.004);
    // Los granos de cada letra salen un poquito después de que la ola la alcanza: primero la letra empieza a deshacerse.
    const grains = makeGrains(pts, { start: 0.08, wave, dur: FLIGHT_S, rise: { min: 110, max: 230, drift: 70 } });
    const letters = letterTimes(glyphs, { start: 0.02, wave });

    canvas.className = "dissolve";
    canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d")!;
    const t0 = performance.now();
    const frame = (now: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const age = (now - t0) / 1000;
      const left = drawLetters(ctx, letters, age, { reduced });
      // Con movimiento reducido no hay granos: cada letra se apaga en su lugar, en ola.
      const { alive } = reduced ? { alive: 0 } : drawGrains(ctx, grains, age, { size: 1.05, alpha: 0.95, wind: 1.6, hideStill: true });
      if (!alive && !left) { finish(); return; }
      raf = requestAnimationFrame(frame);
    };
    frame(t0);
    // El texto de verdad se apaga en el mismo cuadro en que el canvas lo dibuja igual, en el mismo lugar: no hay salto.
    box.style.opacity = "0";
    // Un viento muy bajito acompaña la ola (sin movimiento reducido, que también pide calma de sonido).
    const stopWind = reduced ? () => {} : softWind(wave + FLIGHT_S);
    return () => { cancelAnimationFrame(raf); canvas.remove(); stopWind(); };
  }, [releasing]);

  // Soltar es un gesto: se mantiene apretado (~1 s) y lo escrito se va levantando.
  // Tirar lo escrito, y no solo tocar un botón, es lo que ayuda a soltarlo.
  const stopHold = () => { if (hold.current) cancelAnimationFrame(hold.current.raf); hold.current = null; };
  const startHold = () => {
    if (busy || !hasText) return;
    stopHold();
    view.current?.classList.add("holding");
    const h = { start: performance.now(), raf: 0 };
    hold.current = h;
    const step = (t: number) => {
      // Se levanta desacelerando, como algo que pesa cada vez menos.
      const p = Math.min(1, (t - h.start) / HOLD_MS);
      setHold(1 - (1 - p) * (1 - p));
      if (p >= 1) { stopHold(); try { navigator.vibrate?.(20); } catch { /* sin vibración */ } release(); return; }
      h.raf = requestAnimationFrame(step);
    };
    h.raf = requestAnimationFrame(step);
  };
  const endHold = () => { if (!hold.current) return; stopHold(); settle(); };

  useEffect(() => () => { stopHold(); timers.current.forEach(clearTimeout); }, []);
  // Después de soltar, el foco vuelve al campo vacío: si querés, podés soltar otra cosa.
  useEffect(() => {
    if (releasing === null && released.current) { released.current = false; field.current?.focus({ preventScroll: true }); }
  }, [releasing]);

  const noAssist = { spellCheck: false, autoCorrect: "off", autoCapitalize: "sentences", autoComplete: "off" } as const;

  return (
    <section className={"view soltar" + (busy ? " releasing" : "")} ref={view}>
      <Header title={UI.soltar.title} subtitle={UI.soltar.sub} onBack={onBack} onHelp={onHelp} />
      <div className="write">
        <div className="box main-box">
          {releasing === null ? (
            <textarea className="main-text" ref={field} aria-label={UI.soltar.label} {...noAssist} value={text}
              onChange={(e) => { setText(e.target.value); if (after) setAfter(""); if (felt) setFelt(""); }} placeholder={own.placeholder} />
          ) : (
            <div className="out" ref={out} aria-hidden="true"><Letters text={releasing} /></div>
          )}
        </div>
        {/* Lo que tranquiliza va pegado a donde escribís. */}
        <p className="small under-box">{UI.soltar.privacy}</p>
        {/* Mientras se suelta, nada se saca del lugar: solo se apaga. Así nada salta. */}
        <button className="link look-toggle calm-hide" aria-expanded={look} onClick={() => setLook(!look)} disabled={busy}>
          {look ? UI.soltar.lookHide : UI.soltar.look}
        </button>
        {look && (
          <div className="look box calm-hide">
            {own.questions.map((q, i) => (
              <label key={q}>{q}
                <textarea rows={2} {...noAssist} value={answers[i]} readOnly={busy}
                  onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))} />
              </label>
            ))}
          </div>
        )}
        <button className="main hold" disabled={busy || !hasText} aria-describedby="hold-hint"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); startHold(); }}
          onPointerUp={endHold} onPointerCancel={endHold} onLostPointerCapture={endHold}
          onContextMenu={(e) => e.preventDefault()}
          onClick={(e) => { if (e.detail === 0) release(); /* con teclado, alcanza con Enter */ }}>
          {Icon.chispa}Soltar
        </button>
        <p className={"small hold-hint" + (hasText && !busy ? " on" : "")} id="hold-hint">{UI.soltar.hold}</p>
        <p key={after} className="after fade-in">{after}</p>
        {/* Un cierre que se siente: una pregunta solo para vos. La respuesta no se guarda en ningún lado. */}
        {after && !felt && (
          <div className="felt fade-in" role="group" aria-label={UI.soltar.felt}>
            <p className="small">{UI.soltar.felt}</p>
            <div className="quiet-row">
              <button className="link" onClick={() => setFelt("si")}>{UI.soltar.feltYes}</button>
              <button className="link" onClick={() => setFelt("no")}>{UI.soltar.feltNo}</button>
            </div>
          </div>
        )}
        {felt && (
          <div className="felt fade-in" role="status">
            <p className="small">{felt === "si" ? UI.soltar.feltYesLine : UI.soltar.feltNoLine}</p>
            {felt === "no" && <button className="link" onClick={onBreathe}>{UI.soltar.breathe}</button>}
          </div>
        )}
        {after && <button className="link quiet-link after-help fade-in" onClick={onHelp}>{AFTER_RELEASE_HELP}</button>}
      </div>
    </section>
  );
}
