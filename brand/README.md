# Marca de quieto

La marca no explica: acompaña. Cada pieza tiene que bajar el volumen, no subirlo.

**Esencia:** una app para bajar el volumen del mundo.
**Frase:** no tenés que hacer nada.

## Método

Toda la marca sale de la misma regla, que vale para el logo, los íconos, las almas y las ilustraciones:

1. **Formas planas.** Círculos llenos y trazos de punta redonda. Sin brillos, degradés, sombras ni halos difusos.
2. **Un solo color por forma.** Luz sobre Noche. Si algo funciona solo por el color, la forma está mal.
3. **Sobre una grilla.** La marca en un cuadro de 100; los íconos en uno de 24 con 2 de margen y trazo de 1,5.
4. **El espacio también dice.** Cuando dos luces están cerca, nunca se tocan: queda un aire entre ellas. Es la idea de quieto: compañía sin exponerte.
5. **Lo que se aleja se achica, no se apaga.** En vez de transparencias, puntos más chicos.
6. **Se prueba en chico y a una tinta.** Todo tiene que leerse a 16 px y en negro sobre blanco.

## La marca: dos luces cerca, con su espacio

`isotipo.svg` son dos luces: la grande y la chica. La chica se acerca y la grande le deja lugar; entre las dos queda un aire. Dice lo que es quieto: compañía, sin exponerte.

Construcción, en un cuadro de 100 (márgenes de 16):

- Luz grande: círculo en (45, 54,5), radio 29.
- Luz chica: círculo en (72, 28,5), radio 12.
- Aire: a la grande le falta un círculo de radio 19 alrededor de la chica, así entre las dos quedan 7.

Los trazos viven en `MARK` (`packages/core/src/brand.ts`), que es la única fuente: la app y `generar.py` los leen de ahí.

| Archivo | Uso |
| --- | --- |
| `isotipo.svg` | La marca en Luz. Ícono de app, favicon, avatar. |
| `isotipo-noche.svg` | A una tinta, en Noche, para impresiones sobre claro. |
| `logo.svg` | El logo completo: la marca y "quieto". |
| `logo-claro.svg`, `logo-noche.svg` | A una tinta: Niebla sobre oscuro, Noche sobre claro. |
| `logotipo.svg` (y `-claro`, `-noche`) | La palabra sola, cuando la marca ya está cerca. |

- Tamaño mínimo de la marca: 16 px (el favicon). Del logo completo: 20 px de alto.
- Alrededor, libre, al menos el diámetro de la luz chica.
- No la estires, no la gires, no le agregues contorno, brillo ni degradé, y no cambies el aire entre las luces.
- En la app (`Mark` y `Lockup`, en `components/Logo.tsx`) aparece despacio y después la luz chica respira: se acerca y se aleja de la grande, sin tocarla nunca.

## Logotipo

**quieto** en Figtree Light, siempre en minúsculas, con el espaciado de la marca y convertido a trazos. En el logo completo, la marca va a la izquierda, un 25% más alta que las minúsculas y centrada en su alto, con un aire de 230 unidades hasta la palabra (`LOCKUP`). La marca va en Luz y la palabra en Claro; a una tinta, todo del mismo color.

- Nunca va en mayúsculas ni con otra tipografía.

## El alma

En la app, cada persona es una luz plana: un círculo lleno de Luz, con el borde nítido. Respira (crece apenas al inhalar, con el reloj compartido) y vaga un poco con ruido suave. Encendida, crece y aparece a su alrededor un anillo, separado por el mismo aire que hay entre las dos luces de la marca. Atenuada, baja su opacidad. La chispa que viaja entre dos luces es un punto con dos más chicos detrás.

## Color

| Nombre | Hex | Uso |
| --- | --- | --- |
| Noche | `#07080C` | Fondo. Entre el 70% y el 80% de cada pantalla. |
| Refugio | `#111522` | Superficies y paneles. |
| Profundidad | `#252B3B` | Bordes y capas. |
| Luz | `#A9B8FF` | La marca, las almas, el foco y una sola acción por pantalla (en Inicio, "Necesito bajar ahora"). Como mucho, el 5%. |
| Niebla | `#C3C8D6` | Texto principal. |
| Claro | `#DFE3EE` | Títulos, frases y lo que se lee primero. Un paso más que Niebla, nunca blanco puro. |
| Tenue | `#8D93A6` | Texto secundario (4,5:1 sobre Noche y Refugio). |
| Sombra | `#7A8093` | Pistas y notas: lo más tenue que todavía se lee. |

La Luz nunca se usa de fondo (como mucho, un tinte parejo del 8% en la acción principal). No usamos colores de alerta, pasteles, neones, degradés ni resplandores: el fondo es Noche, plano. Estos valores también viven en `packages/core/src/brand.ts`.

## Tipografía

Usamos **Figtree**, servida desde el propio sitio, en dos pesos: Light (300) para titulares y frases, y Regular (400) para controles. La única excepción es Medium (500) para los teléfonos de Ayuda, que tienen que leerse de un vistazo en un mal momento.

| Rol | Tamaño |
| --- | --- |
| Título | 20 px |
| Frase | 19 px |
| Cuerpo | 16 px |
| Chico | 14 px |
| Nota | 13 px (nunca menos) |

## Movimiento

- **Lento:** lo ambiental (almas, frases, escenas, avisos que aparecen solos) entra y sale en no menos de 1,2 s, y los ciclos duran entre 4 y 10 s.
- **Respuesta al toque:** lo que contesta a un gesto (el fundido corto al entrar a una pantalla, 0,7 s; un botón que se ilumina, 0,4 s) va más rápido, para que se sienta que la app te escuchó. Nunca menos de 0,3 s.
- **Orgánico:** cada alma vaga por un recorrido irregular y a su propio ritmo, pero todas respiran juntas.
- **Nada brusco:** nada parpadea, rebota ni sacude la pantalla.
- **Accesible:** con `prefers-reduced-motion`, todo queda quieto y visible.

## Íconos

Grilla de 24 con 2 de margen, trazo parejo de 1,5 con puntas y esquinas redondas, y lo que es luz va lleno. Sin emojis ni transparencias. Cada ícono dice una sola cosa:

- **Mar (≈):** Descansar, el sonido de mar y el mar de fondo de la Bienvenida.
- **Luz que baja al mar:** "Necesito bajar ahora".
- **Renglones que se vuelven luz:** Soltar (tres puntos que se achican al subir).
- **Dos luces cerca:** Compañía (de la misma familia que la marca, sin el hueco).
- **Notas apoyadas:** Salas.
- **Luz con su anillo:** tu luz (la cuenta).

## Ilustraciones

Las escenas de la Bienvenida y lo que se mueve en la app siguen el método: trazo fino de punta redonda para el mar, el horizonte y los renglones; luces planas (puntos y círculos llenos) y anillos para lo que se enciende. Se dibujan en vivo en canvas, con ruido suave, así nada se repite igual.

## Voz

Hablamos en español rioplatense, con voseo, de forma cálida y sin solemnidad.

- **Menos es más:** una idea por línea, y solo las líneas que hacen falta. Si la pantalla se entiende sin un texto, el texto se va.
- **Así sí:** "Respirá. Todo baja.", "Podés quedarte un rato.", "Este lugar es para vos.", "No se guarda."
- **Así no:** "¡Superá tus límites!", "Tu progreso de hoy", "No te rindas", ni nada con signos de exclamación.
- **Sin** promesas, urgencia ni lenguaje clínico, y sin culpar a nadie por irse o no volver.
- **Honestidad:** nunca decimos que hay alguien si no lo hay.
- **Sin género:** cuando hablamos con quien usa la app, sin "solo" ni "sola" (por ejemplo, "sin nadie" en vez de "solo").

Todos los textos de la app viven en `packages/core/src/copy.ts`.

## Piezas

| Archivo (en `apps/web/public`) | Para qué |
| --- | --- |
| `favicon.svg` | Pestaña del navegador. |
| `apple-touch-icon.png` | Ícono al agregar la app en iPhone. |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | Ícono de la app instalada (PWA). |
| `og.jpg` | Vista previa al compartir el link. |
| `logo.svg` | El logo completo en la landing y las páginas. |
| `logotipo.svg` | La palabra sola. |

Para regenerarlas, corré `python brand/generar.py` (necesita Playwright con Chromium y Pillow): arma todos los SVG y las imágenes desde `brand.ts`. No edites los SVG a mano.

## Regla final

Si un elemento no ayuda a bajar el volumen del mundo, no necesita estar.
