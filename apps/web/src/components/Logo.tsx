import { LOCKUP, MARK, WORD_PATH, syncDelaySeconds } from "@quieto/core";

const syncStyle = (animated: boolean) => (animated ? { ["--sync" as string]: `${syncDelaySeconds()}s` } : undefined);

/** Las dos luces de la marca, planas y de un color. Con `animated`, la chica se acerca y se aleja apenas, con la respiración. */
function MarkShapes() {
  return (
    <>
      <path className="mark-big" d={MARK.big} />
      <path className="mark-small" d={MARK.small} />
    </>
  );
}

/**
 * La marca sola (pantalla de carga, ícono): dos luces cerca, con su espacio.
 * `animated`: aparece despacio y después la luz chica respira con el reloj compartido,
 * acercándose y alejándose de la grande sin tocarla nunca. Con movimiento reducido, solo aparece.
 */
export function Mark({ size = 40, animated = false, label }: { size?: number; animated?: boolean; label?: string }) {
  return (
    <svg className={"logo" + (animated ? " alive" : "")} width={size} height={size} viewBox={MARK.viewBox}
      role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={syncStyle(animated)}>
      <MarkShapes />
    </svg>
  );
}

/** El logo completo: la marca y "quieto" en Figtree Light. `height` es el alto total (de la i al final de la q). */
export function Lockup({ height = 35, animated = false }: { height?: number; animated?: boolean }) {
  const { mark, word } = LOCKUP;
  return (
    <svg className={"logo lockup-svg" + (animated ? " alive" : "")} height={height} width={(height * LOCKUP.width) / LOCKUP.height}
      viewBox={`0 0 ${LOCKUP.width} ${LOCKUP.height}`} role="img" aria-label="quieto" style={syncStyle(animated)}>
      <g transform={`translate(${mark.x} ${mark.y}) scale(${mark.scale})`}><MarkShapes /></g>
      <path className="logo-word" transform={`translate(${word.x} ${word.y})`} d={WORD_PATH} />
    </svg>
  );
}
