import type { CSSProperties } from "react";
import { useEffect, useRef, type ReactNode } from "react";
import { startSoul, type SoulState } from "../lib/soulLight";
import { HELP_LINK, UI } from "@quieto/core";

/**
 * El alma: una luz plana y viva, dibujada en canvas (ver lib/soulLight.ts).
 * `delay` ya no hace falta (la respiración lee el reloj compartido); se acepta para no romper llamadas.
 */
export function Soul({ variant, breathing, dim, lit }: {
  variant?: "home"; breathing?: boolean; dim?: boolean; lit?: boolean; delay?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({ breathing: !!breathing, dim: !!dim, lit: !!lit, home: variant === "home" });
  state.current = { breathing: !!breathing, dim: !!dim, lit: !!lit, home: variant === "home" };
  useEffect(() => (canvas.current ? startSoul(canvas.current, () => state.current) : undefined), []);
  return (
    // El alma de Inicio y la de Descansar son la misma: entre pantallas viaja de un lugar al otro, no hay dos.
    <div className={["soul", variant].filter(Boolean).join(" ")} aria-hidden="true" style={{ viewTransitionName: "alma" } as CSSProperties}>
      <canvas ref={canvas} />
    </div>
  );
}

/** Una luz chica (Compañía, Bienvenida): plana como la marca, respira con el reloj compartido y encendida lleva su anillo. */
export function MiniSoul({ lit, me }: { lit?: boolean; me?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<SoulState>({ breathing: true, dim: false, lit: !!lit, home: false, small: true, me: !!me });
  state.current = { breathing: true, dim: false, lit: !!lit, home: false, small: true, me: !!me };
  useEffect(() => (canvas.current ? startSoul(canvas.current, () => state.current) : undefined), []);
  return <canvas className="mini" ref={canvas} aria-hidden="true" />;
}

/**
 * Nombre para la transición entre pantallas: el nombre del espacio en Inicio (o en el menú de abajo)
 * y el título de su pantalla comparten nombre, así el navegador los lleva de un lugar al otro.
 */
export function vtName(label: string): CSSProperties {
  const slug = label.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return { viewTransitionName: `t-${slug}` } as CSSProperties;
}

export function Header({ title, subtitle, onBack, onHelp }: {
  title: string; subtitle: string; onBack: () => void;
  /** Ayuda a un toque desde cualquier espacio, sin tener que volver a Inicio. */
  onHelp?: () => void;
}) {
  // Al entrar a una pantalla, el foco va a su título: así el lector de pantalla anuncia dónde estás.
  const h1 = useRef<HTMLHeadingElement>(null);
  useEffect(() => { h1.current?.focus({ preventScroll: true }); }, []);
  return (
    <header className="head">
      <button className="back" onClick={onBack} aria-label="Volver">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg>
      </button>
      <div><h1 ref={h1} tabIndex={-1} style={vtName(title)}>{title}</h1><p>{subtitle}</p></div>
      {onHelp ? <button className="back help-top" onClick={onHelp} aria-label={HELP_LINK}>{UI.ayuda.title}</button> : <span />}
    </header>
  );
}

export type ToastAction = { label: string; onClick: () => void };

export function Toast({ text, action, onHold }: { text: string | null; action?: ToastAction | null; onHold?: (held: boolean) => void }) {
  // Mientras el aviso tiene el foco o el puntero encima, no se cierra: hay tiempo para tocar la acción.
  const hold = (h: boolean) => () => onHold?.(h);
  return (
    <div className={"toast" + (text ? " show" : "") + (text && action ? " act" : "")} role="status"
      onFocus={hold(true)} onBlur={hold(false)} onPointerEnter={hold(true)} onPointerLeave={hold(false)}>
      {text}
      {text && action && <button onClick={action.onClick}>{action.label}</button>}
    </div>
  );
}

/**
 * Los íconos siguen la misma regla que la marca: grilla de 24 con 2 de margen, trazo parejo de 1,5 con puntas
 * y esquinas redondas, y lo que es luz va lleno. Nada de transparencias: lo que se aleja se achica.
 */
const s = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
/** La G de Google, tal cual la piden sus pautas de marca (sus colores, sin cambios): ayuda a reconocer el botón. */
export const GoogleG = (
  <svg className="g-mark" width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

export const Icon: Record<string, ReactNode> = {
  /** Descansar: el mar (la misma idea que su escena y que el sonido de mar). */
  apagar: <svg width="26" height="26" viewBox="0 0 24 24" {...s}><path d="M2.5 9.5c2.4 0 2.4-2 4.8-2s2.4 2 4.7 2 2.4-2 4.7-2 2.4 2 4.8 2M2.5 15.5c2.4 0 2.4-2 4.8-2s2.4 2 4.7 2 2.4-2 4.7-2 2.4 2 4.8 2" /></svg>,
  /** Soltar: renglones escritos que se vuelven luz y suben, cada vez más chica. */
  soltar: <svg width="26" height="26" viewBox="0 0 24 24" {...s}><path d="M3 19h11M3 14.5h7" /><g fill="currentColor" stroke="none"><circle cx="15.2" cy="12.6" r="1.4" /><circle cx="18.2" cy="8.6" r="1.05" /><circle cx="20.6" cy="5" r=".75" /></g></svg>,
  /** Compañía: dos luces cerca, una más chica, con aire entre las dos (de la misma familia que la marca). */
  compania: <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><circle cx="9.2" cy="14.4" r="5.4" /><circle cx="17.2" cy="6.8" r="2.8" /></svg>,
  /** Salas: notas apoyadas una sobre otra, sin caras ni nombres. */
  salas: <svg width="26" height="26" viewBox="0 0 24 24" {...s}><rect x="3" y="4.5" width="12.5" height="9" rx="2.2" /><path d="M8.5 16.8a2.2 2.2 0 0 0 2.2 2.2h7.8a2.2 2.2 0 0 0 2.2-2.2v-4.4a2.2 2.2 0 0 0-2.2-2.2h-.5" /></svg>,
  /** Necesito bajar ahora: tu luz que baja hasta el mar. */
  ahora: <svg width="22" height="22" viewBox="0 0 24 24" {...s}><circle cx="12" cy="8" r="3" fill="currentColor" stroke="none" /><path d="M2.5 16.5c2.4 0 2.4-2 4.8-2s2.4 2 4.7 2 2.4-2 4.7-2 2.4 2 4.8 2" /></svg>,
  /** Tu luz: la luz con su anillo, como cuando está encendida. */
  cuenta: <svg width="20" height="20" viewBox="0 0 24 24" {...s}><circle cx="12" cy="12" r="3.6" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="7.6" /></svg>,
  /** El campo: la loma y, arriba, la luna chica, sin tocarla. */
  campo: <svg width="22" height="22" viewBox="0 0 24 24" {...s}><path d="M2.5 18.5c3-4 6.5-5.5 9.5-5.5s6.5 1.5 9.5 5.5" /><circle cx="17" cy="6.5" r="2.2" fill="currentColor" stroke="none" /></svg>,
  /** Lluvia en chapa: el techo a dos aguas y las gotas que caen. */
  chapa: <svg width="22" height="22" viewBox="0 0 24 24" {...s}><path d="M3 12.5 12 6l9 6.5" /><path d="M7 16l-.8 2M12 16l-.8 2M17 16l-.8 2" /></svg>,
  lluvia: <svg width="22" height="22" viewBox="0 0 24 24" {...s}><path d="M7 14a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1.5A3.3 3.3 0 0 1 17 14Z" /><path d="M9 17l-1 2M13 17l-1 2M17 17l-1 2" /></svg>,
  mar: <svg width="22" height="22" viewBox="0 0 24 24" {...s}><path d="M3 10c2 0 2-1.5 4.5-1.5S10 10 12 10s2-1.5 4.5-1.5S19 10 21 10M3 15c2 0 2-1.5 4.5-1.5S10 15 12 15s2-1.5 4.5-1.5S19 15 21 15" /></svg>,
  marron: <svg width="22" height="22" viewBox="0 0 24 24" {...s}><path d="M5 10v4M9 7v10M13 9v6M17 5v14M21 10v4" /></svg>,
  silencio: <svg width="22" height="22" viewBox="0 0 24 24" {...s}><path d="M4 9h3l5-4v14l-5-4H4ZM16 9l5 6M21 9l-5 6" /></svg>,
  enviar: <svg width="18" height="18" viewBox="0 0 24 24" {...s} stroke="#a9b8ff"><path d="M21 3 10 14M21 3l-7 18-4-7-7-4Z" /></svg>,
  contar22: <svg width="22" height="22" viewBox="0 0 24 24" {...s}><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></svg>,
  /** Con los ojos cerrados: un párpado cerrado, con pestañas cortas. */
  ojos: <svg width="20" height="20" viewBox="0 0 24 24" {...s}><path d="M3.5 10.5c2.3 3 5.1 4.5 8.5 4.5s6.2-1.5 8.5-4.5M7 14l-1.2 2.2M12 15.2v2.4M17 14l1.2 2.2" /></svg>,
  /** Chats: una sola burbuja, redonda, con su colita. */
  chats: <svg width="22" height="22" viewBox="0 0 24 24" {...s}><path d="M12 4.5c4.7 0 8.5 3.1 8.5 7s-3.8 7-8.5 7c-1.1 0-2.2-.2-3.2-.5L4.5 19.5l1.3-3.6C4.4 14.7 3.5 13.2 3.5 11.5c0-3.9 3.8-7 8.5-7Z" /></svg>,
  /** Avisos: una luz que llega desde arriba, como la luciérnaga que trae algo. */
  avisos: <svg width="22" height="22" viewBox="0 0 24 24" {...s}><circle cx="11" cy="14" r="5" fill="currentColor" stroke="none" /><circle cx="18.2" cy="5.8" r="1.6" fill="currentColor" stroke="none" /></svg>,
  /** Mi cuenta: tu luz, con su anillo. */
  micuenta: <svg width="22" height="22" viewBox="0 0 24 24" {...s}><circle cx="12" cy="12" r="3.6" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="8" /></svg>,
  contar: <svg width="18" height="18" viewBox="0 0 24 24" {...s}><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></svg>,
  /** La chispa: una luz y dos más chicas detrás, con aire entre ellas. */
  chispa: <svg width="18" height="18" viewBox="0 0 24 24" fill="#a9b8ff"><circle cx="8" cy="16" r="2.2" /><circle cx="14" cy="10" r="1.5" /><circle cx="18.4" cy="5.6" r="1" /></svg>,
};
