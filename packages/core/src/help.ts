/**
 * Líneas de ayuda. Siempre visibles, nunca detrás de pagos ni registro.
 * Revisar con asesoramiento profesional local antes de publicar.
 */
export interface HelpLine {
  label: string;
  detail: string;
  number: string;
  tel: string;
  /** Horario de atención (hora local de Argentina), si no atiende las 24 h. */
  hours?: { open: number; close: number };
}

export const HELP_LINES_AR: readonly HelpLine[] = [
  // Horario: "atendemos de 8:00 a 0:00" (asistenciaalsuicida.org.ar/horarios-de-atencion, consultado 26/12/2026).
  { label: "Centro de Asistencia al Suicida", detail: "CABA y GBA, gratis · de 8 a 24 h", number: "135", tel: "135", hours: { open: 8, close: 24 } },
  { label: "Centro de Asistencia al Suicida", detail: "Todo el país · de 8 a 24 h", number: "0800 345 1435", tel: "08003451435", hours: { open: 8, close: 24 } },
  { label: "Si estás en peligro ahora", detail: "Emergencias", number: "911", tel: "911" },
];

/** ¿La línea atiende a esta hora? Las que no dicen horario atienden siempre. */
export function lineOpen(line: HelpLine, hour: number): boolean {
  return !line.hours || (hour >= line.hours.open && hour < line.hours.close);
}

/**
 * Las líneas en el orden que sirve a esta hora: si alguna está cerrada (de madrugada), primero las que atienden.
 * Nunca se esconde ninguna: solo cambia el orden y se avisa.
 */
export function helpLinesAt(hour: number): { lines: HelpLine[]; closedNote: string } {
  const open = HELP_LINES_AR.filter((l) => lineOpen(l, hour));
  const closed = HELP_LINES_AR.filter((l) => !lineOpen(l, hour));
  return {
    lines: [...open, ...closed],
    closedNote: closed.length ? "A esta hora el Centro de Asistencia al Suicida no atiende: abre a las 8. Si estás en peligro, llamá al 911." : "",
  };
}

/** Las líneas pueden dar ocupado (lo dice el propio Centro): que no se lea como un rechazo. */
export const HELP_BUSY = "Si da ocupado, no es por vos: probá de nuevo en unos minutos.";

/** La hora en Argentina (las líneas son de acá), aunque el teléfono esté en otro huso. */
export function argentinaHour(d: Date = new Date()): number {
  try {
    const h = new Intl.DateTimeFormat("es-AR", { hour: "numeric", hourCycle: "h23", timeZone: "America/Argentina/Buenos_Aires" }).format(d);
    const n = parseInt(h, 10);
    return Number.isFinite(n) ? n % 24 : d.getHours();
  } catch { return d.getHours(); }
}
