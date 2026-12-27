"""Genera la marca de quieto a partir de packages/core/src/brand.ts (la única fuente de los trazos).

Arma los SVG (isotipo, logo en tres tintas, logotipo) y, desde ahí, el favicon, los íconos de la app
y la imagen para compartir. Todo plano y de un color: la marca no lleva brillos ni degradés.

Uso: python brand/generar.py   (necesita playwright con chromium y Pillow)
"""
import base64, glob, pathlib, re
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
brand, public = root / "brand", root / "apps/web/public"
src = (root / "packages/core/src/brand.ts").read_text()

def const(name):
    return re.search(rf'{name}:\s*"([^"]+)"', src).group(1)

BIG, SMALL = const("big"), const("small")
WORD = re.search(r'WORD_PATH =\s*"([^"]+)"', src).group(1)
L = re.search(r"export const LOCKUP = \{(.*?)\} as const;", src, re.S).group(1)
num = lambda k, block: float(re.search(rf"{k}:\s*(-?[\d.]+)", block).group(1))
LW, LH = num("width", L), num("height", L)
mk = re.search(r"mark:\s*\{([^}]*)\}", L).group(1)
wd = re.search(r"word:\s*\{([^}]*)\}", L).group(1)
MX, MY, MS = num("x", mk), num("y", mk), num("scale", mk)
WX, WY = num("x", wd), num("y", wd)

NOCHE, LUZ, NIEBLA, TENUE = "#07080C", "#A9B8FF", "#C3C8D6", "#8D93A6"

def mark_svg(color=LUZ, bg=None, rx=22):
    back = f'<rect width="100" height="100" rx="{rx}" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="quieto">'
            f'{back}<path fill="{color}" d="{BIG}{SMALL}"/></svg>\n')

def lockup_svg(color=LUZ, word_color=None):
    pad = 120
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {-pad} {LW + 2 * pad:g} {LH + 2 * pad:g}" role="img" aria-label="quieto">'
            f'<g transform="translate({MX:g} {MY:g}) scale({MS:g})"><path fill="{color}" d="{BIG}{SMALL}"/></g>'
            f'<path fill="{word_color or color}" transform="translate({WX:g} {WY:g})" d="{WORD}"/></svg>\n')

def word_svg(color=LUZ):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3046 910" role="img" aria-label="quieto">'
            f'<path fill="{color}" transform="translate(-45 -2)" d="{WORD}"/></svg>\n')

files = {
    "isotipo.svg": mark_svg(),
    "isotipo-noche.svg": mark_svg(NOCHE),
    "logo.svg": lockup_svg(),
    "logo-claro.svg": lockup_svg(NIEBLA),
    "logo-noche.svg": lockup_svg(NOCHE),
    "logotipo.svg": word_svg(),
    "logotipo-claro.svg": word_svg(NIEBLA),
    "logotipo-noche.svg": word_svg(NOCHE),
}
for name, svg in files.items():
    (brand / name).write_text(svg)

woff = pathlib.Path(glob.glob(str(root / "node_modules/.pnpm/@fontsource+figtree@*/node_modules/@fontsource/figtree/files/figtree-latin-300-normal.woff"))[0])
font = "data:font/woff;base64," + base64.b64encode(woff.read_bytes()).decode()

def page(body, w, h, bg=NOCHE):
    return f"""<html><head><style>@font-face{{font-family:F;src:url({font})}}
    html,body{{margin:0;width:{w}px;height:{h}px;overflow:hidden;background:{bg}}}
    svg{{display:block}}</style></head><body>{body}</body></html>"""

def icon(size, scale):
    """La marca sobre Noche. `scale` es cuánto del cuadro ocupa el cuadro de 100 de la marca (que ya trae 16 de margen)."""
    s = int(size * scale); o = (size - s) // 2
    return page(f'<div style="position:absolute;left:{o}px;top:{o}px">{mark_svg().replace("<svg ", f"<svg width={s} height={s} ")}</div>', size, size)

og = page(f"""
<div style="position:absolute;left:0;right:0;top:170px;display:flex;justify-content:center">{lockup_svg(LUZ, "#DFE3EE").replace('<svg ', '<svg width=640 ')}</div>
<div style="position:absolute;left:0;right:0;top:420px;text-align:center;font:300 34px F;letter-spacing:.02em;color:{TENUE}">No tenés que hacer nada.</div>
""", 1200, 630)

jobs = [
    ("icon-512.png", icon(512, 1.0), 512, 512),
    ("icon-192.png", icon(192, 1.0), 192, 192),
    ("icon-maskable-512.png", icon(512, .74), 512, 512),
    ("apple-touch-icon.png", icon(180, .96), 180, 180),
    ("og.png", og, 1200, 630),
]
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, html, w, h in jobs:
        pg = b.new_page(viewport={"width": w, "height": h})
        pg.set_content(html); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(300)
        pg.screenshot(path=str(public / name))
        pg.close()
    b.close()

# La imagen para compartir va en JPEG: pesa mucho menos.
from PIL import Image
Image.open(public / "og.png").convert("RGB").save(public / "og.jpg", quality=90)
(public / "og.png").unlink()

# Favicon: la marca sobre Noche, en SVG (plano, se ve nítido a 16 px).
(public / "favicon.svg").write_text(mark_svg(LUZ, NOCHE))
# El logo y el logotipo que usan la app y las páginas.
(public / "logo.svg").write_text(lockup_svg(LUZ, "#DFE3EE"))
(public / "logotipo.svg").write_text(word_svg())
print("listo")
