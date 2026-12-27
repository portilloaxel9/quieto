/**
 * Marca oficial de quieto, en un solo lugar para la web y la futura app.
 * La guía completa está en brand/README.md.
 */
export const COLORS = {
  /** fondo principal */
  noche: "#07080C",
  /** superficies y paneles */
  refugio: "#111522",
  /** bordes y capas */
  profundidad: "#252B3B",
  /** la luz: acentos y almas, como mucho el 5% de la pantalla */
  luz: "#A9B8FF",
  /** texto principal */
  niebla: "#C3C8D6",
  /** títulos, frases y lo que se lee primero (un paso más que Niebla, nunca blanco puro) */
  claro: "#DFE3EE",
  /** texto secundario (4,5:1 sobre Noche y Refugio) */
  tenue: "#8D93A6",
  /** pistas y notas, lo más tenue que se lee (4,5:1 sobre Noche) */
  sombra: "#7A8093",
} as const;

export const TYPE = {
  family: "Figtree",
  weights: { light: 300, regular: 400 },
  /** en px */
  size: { titulo: 20, frase: 19, cuerpo: 16, chico: 14, nota: 13 },
  lineHeight: 1.6,
} as const;

export const MOTION = {
  /** lo ambiental (almas, frases, escenas) entra y sale en no menos de esto */
  fadeMs: 1200,
  /** respuesta a un toque: cada pantalla entra con un fundido que sube apenas (más rápido a propósito) */
  viewInMs: 700,
  /** la marca aparece despacio */
  logoInMs: 2400,
  /** respiración: 4 s + 6 s */
  breathMs: 10000,
  /** vagar de las almas, en segundos */
  wanderSeconds: [15, 29] as const,
} as const;

/**
 * La marca: dos luces cerca, con su espacio. La luz chica se acerca y la grande le deja lugar:
 * compañía sin exponerte. Formas planas, un solo color, sobre una grilla de 100 (márgenes de 16).
 * La grande es un círculo (45, 54.5, r 29) al que le falta un círculo de r 19 alrededor de la chica
 * (72, 28.5, r 12): entre las dos queda un aire de 7. Guía: brand/README.md.
 */
export const MARK = {
  viewBox: "0 0 100 100",
  /** la luz grande, con el hueco que le deja a la chica */
  big: "M53.09 26.65A29 29 0 1 0 73.13 47.47A19 19 0 0 1 53.09 26.65Z",
  /** la luz chica */
  small: "M60 28.5a12 12 0 1 0 24 0a12 12 0 1 0 -24 0Z",
  /** centros y radios, para dibujarla en canvas o animarla */
  geometry: { big: { x: 45, y: 54.5, r: 29 }, small: { x: 72, y: 28.5, r: 12 }, gap: 7 },
} as const;

/** Palabras que la marca usa para nombrarse. Siempre en minúsculas. */
export const NAME = "quieto";

/**
 * El logo completo: la marca y, a su derecha, "quieto" en Figtree Light convertido a trazos.
 * Unidades del logotipo: las minúsculas van de 198 a 712; la marca mide un 25% más que ellas
 * (asoma hacia la altura de la t y la i) y se centra en su alto, con 230 de aire hasta la palabra.
 */
export const LOCKUP = {
  width: 3929,
  height: 912,
  /** la marca: escala y posición del cuadro de 100 */
  mark: { x: -153.6, y: -24.9, scale: 9.6 },
  /** dónde arranca la palabra */
  word: { x: 838, y: -2 },
} as const;

/** "quieto" en trazos (Figtree Light, con el espaciado de la marca), en un cuadro de 3046 × 910. */
export const WORD_PATH =
  "M447 912V621Q419 669 373.5 696.5Q328 724 271 724Q205 724 154.0 690.5Q103 657 74.0 597.5Q45 538 45 462Q45 385 74.0 326.0Q103 267 154.0 233.5Q205 200 271 200Q328 200 373.5 227.5Q419 255 447 303L450 212H507V912ZM283 670Q331 670 368.0 643.5Q405 617 426.0 570.0Q447 523 447 462Q447 401 426.0 354.0Q405 307 368.0 280.5Q331 254 282 254Q230 254 190.0 280.5Q150 307 127.5 354.0Q105 401 105 462Q105 523 128.0 570.0Q151 617 191.0 643.5Q231 670 283 670ZM889.0 724Q832.0 724 787.5 700.5Q743.0 677 717.5 625.5Q692.0 574 692.0 491V212H752.0V468Q752.0 551 771.5 594.0Q791.0 637 825.0 652.5Q859.0 668 900.0 668Q971.0 668 1011.0 615.5Q1051.0 563 1051.0 469V212H1111.0V712H1055.0L1052.0 634Q1027.0 677 986.0 700.5Q945.0 724 889.0 724ZM1325.0 712V212H1385.0V712ZM1356.0 82Q1340.0 82 1328.0 70.0Q1316.0 58 1316.0 42Q1316.0 25 1328.0 13.5Q1340.0 2 1356.0 2Q1373.0 2 1384.5 13.5Q1396.0 25 1396.0 42Q1396.0 58 1384.5 70.0Q1373.0 82 1356.0 82ZM1817.0 724Q1745.0 724 1689.5 690.5Q1634.0 657 1602.5 598.0Q1571.0 539 1571.0 462Q1571.0 385 1602.0 326.0Q1633.0 267 1687.5 233.5Q1742.0 200 1812.0 200Q1883.0 200 1932.5 234.5Q1982.0 269 2008.0 329.5Q2034.0 390 2034.0 469H1630.0Q1635.0 564 1685.5 616.5Q1736.0 669 1817.0 669Q1875.0 669 1915.5 640.5Q1956.0 612 1979.0 567L2029.0 598Q2010.0 635 1979.5 663.5Q1949.0 692 1908.0 708.0Q1867.0 724 1817.0 724ZM1636.0 414H1969.0Q1966.0 366 1946.0 330.5Q1926.0 295 1892.0 275.0Q1858.0 255 1812.0 255Q1767.0 255 1728.0 275.0Q1689.0 295 1664.5 331.0Q1640.0 367 1636.0 414ZM2385.0 724Q2316.0 724 2277.0 687.5Q2238.0 651 2238.0 584V267H2149.0V212H2238.0V56H2298.0V212H2457.0V267H2298.0V584Q2298.0 624 2321.0 646.5Q2344.0 669 2385.0 669Q2397.0 669 2408.5 665.5Q2420.0 662 2442.0 647L2467.0 699Q2440.0 715 2422.0 719.5Q2404.0 724 2385.0 724ZM2848.0 724Q2776.0 724 2720.5 690.5Q2665.0 657 2633.5 598.0Q2602.0 539 2602.0 462Q2602.0 385 2633.0 326.0Q2664.0 267 2719.5 233.5Q2775.0 200 2846.0 200Q2918.0 200 2973.5 233.5Q3029.0 267 3060.0 326.0Q3091.0 385 3091.0 462Q3091.0 539 3060.0 598.0Q3029.0 657 2974.0 690.5Q2919.0 724 2848.0 724ZM2848.0 669Q2902.0 669 2943.0 642.5Q2984.0 616 3007.5 569.5Q3031.0 523 3031.0 462Q3031.0 401 3007.5 354.5Q2984.0 308 2942.0 281.5Q2900.0 255 2846.0 255Q2792.0 255 2750.5 281.5Q2709.0 308 2685.5 354.5Q2662.0 401 2662.0 462Q2662.0 523 2686.0 569.5Q2710.0 616 2752.0 642.5Q2794.0 669 2848.0 669Z";
