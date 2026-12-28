"""
Páginas temáticas para buscadores (apps/web/public/*.html).

Cada una responde a algo que la gente busca de verdad (respirar con ansiedad, no poder dormir,
sentirse solo, dónde llamar) con contenido útil por sí mismo, en la voz de quieto, y lleva a la app.
Sin promesas de salud: quieto acompaña, no reemplaza a un profesional.

Uso: python scripts/paginas.py   (regenera las páginas y el sitemap)
Las líneas de ayuda tienen que coincidir con packages/core/src/help.ts.
"""
from html import escape
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / "apps" / "web" / "public"
SITE = "https://quieto.ar"
TODAY = "2026-12-26"

HELP = [
    ("0800 345 1435", "08003451435", "Centro de Asistencia al Suicida, todo el país, de 8 a 24 h"),
    ("135", "135", "Centro de Asistencia al Suicida, CABA y GBA, gratis, de 8 a 24 h"),
    ("911", "911", "Si estás en peligro ahora"),
]

PAGES = [
    {
        "slug": "respirar-ansiedad",
        "title": "Respiración para la ansiedad: inhalá 4, exhalá 6",
        "desc": "Un ejercicio simple de respiración para cuando la ansiedad sube: inhalar 4 segundos y exhalar 6. Cómo hacerlo, qué hacer si respirar te incomoda y una luz que respira con vos.",
        "h1": "Respirar cuando la ansiedad sube",
        "lead": "Cuando todo se acelera, alargar la exhalación es una de las formas más simples de bajar un cambio. No hace falta hacerlo perfecto.",
        "cta": ("Respirar ahora", "/?ahora"),
        "howto": ["Sentate o acostate como estés más cómodo.", "Inhalá por la nariz contando hasta 4.", "Exhalá despacio, por la boca o la nariz, contando hasta 6.", "Repetí unas cuantas veces. Si perdés la cuenta, volvé a empezar sin apuro."],
        "body": [
            ("h2", "Por qué exhalar más largo"),
            ("p", "Exhalar un poco más de lo que inhalás le da al cuerpo una señal de que puede aflojar. Por eso en quieto la luz respira así: cuatro segundos para adentro y seis para afuera. No tenés que contar: alcanza con seguirla."),
            ("h2", "Cómo hacerlo"),
            ("howto", None),
            ("h2", "Si respirar te incomoda"),
            ("p", "A algunas personas concentrarse en la respiración les da más ansiedad. Está bien. Probá anclarte en otra cosa: nombrar cinco cosas que ves, apoyar los pies en el piso, escuchar un sonido de afuera. En quieto, el modo Anclar hace eso con frases cortas, una cada tanto."),
            ("h2", "Con quieto"),
            ("p", "En Descansar elegís respirar o anclarte, un sonido (lluvia, mar o ruido marrón) y cuánto tiempo. Con «Necesito bajar ahora» arranca solo, con un toque, sin menús ni cuenta."),
        ],
    },
    {
        "slug": "no-puedo-dormir",
        "title": "No puedo dormir: sonidos y un modo para dormir",
        "desc": "Para las noches en que no podés dormir: lluvia, mar o ruido marrón que siguen sonando con el teléfono bloqueado, frases lentas y una pantalla que se apaga sola. Gratis.",
        "h1": "Cuando no podés dormir",
        "lead": "A veces la cabeza no para justo cuando el cuerpo quiere descansar. No hace falta pelearle al insomnio: alcanza con bajar el volumen un rato.",
        "cta": ("Abrir quieto", "/"),
        "body": [
            ("h2", "Un modo para dormir"),
            ("p", "En quieto, «Para dormir» arranca con un toque: unas pocas frases lentas, y después solo el sonido. A los pocos segundos la pantalla se apaga casi entera y la luz queda como una brasa. Si elegiste «sin fin», queda en 30 minutos y el sonido se va despacio."),
            ("h2", "Sonidos que no cortan"),
            ("p", "Lluvia, mar o ruido marrón, generados en tu teléfono (no son grabaciones en loop, así que no se repiten). Siguen sonando con el teléfono bloqueado."),
            ("h2", "Algunas ideas para esas noches"),
            ("ul", ["Si llevás mucho rato dando vueltas, levantate un momento con luz baja y volvé cuando tengas sueño.", "Bajá el brillo del teléfono, o mejor, dejalo boca abajo con el sonido andando.", "Si algo te da vueltas, escribilo para sacarlo de la cabeza. En quieto, Soltar lo deja ir sin guardarlo."]),
            ("p", "Si el insomnio dura semanas o te cambia el día, vale la pena consultarlo con un profesional."),
        ],
    },
    {
        "slug": "soltar-lo-que-pesa",
        "title": "Escribir lo que te pesa y soltarlo (sin que nadie lo lea)",
        "desc": "Escribí lo que te da vueltas y miralo irse: en quieto, lo que escribís en Soltar no se guarda ni se envía a ningún lado. Una forma simple de sacarte algo de la cabeza.",
        "h1": "Soltar lo que te pesa",
        "lead": "Hay cosas que dan vueltas y vueltas. Escribirlas, aunque nadie las lea, ayuda a que dejen de ocupar todo el lugar.",
        "cta": ("Abrir quieto", "/"),
        "body": [
            ("h2", "Cómo funciona"),
            ("p", "En Soltar escribís lo que te pesa y mantenés apretado el botón: las letras se levantan, se vuelven luz y se van. Es un gesto, no un botón más: soltar algo con la mano ayuda a soltarlo de verdad."),
            ("h2", "Nadie lo lee, tampoco quieto"),
            ("p", "Lo que escribís en Soltar no se guarda ni se envía a ningún lado. Ni siquiera el corrector del teclado lo ve: el campo va sin autocompletar."),
            ("h2", "Si querés mirarlo antes"),
            ("p", "Podés abrir tres preguntas para mirarlo con otra luz antes de soltarlo: qué es lo que más te pesa, qué sabés de verdad y qué estás imaginando, y qué le dirías a alguien que querés si le pasara lo mismo."),
            ("p", "Después de soltar, quieto no te promete que el peso se fue. Si todavía pesa mucho, la ayuda está a un toque."),
        ],
    },
    {
        "slug": "me-siento-solo",
        "title": "Me siento solo: compañía anónima y tranquila",
        "desc": "Cuando te sentís solo o sola: luces de personas que pasan por lo mismo, notas anónimas y un chat tranquilo. Sin nombres, sin perfiles, sin visto. Gratis y de código abierto.",
        "h1": "Cuando te sentís solo o sola",
        "lead": "La soledad pesa más de noche, o cuando parece que a nadie le pasa lo mismo. Le pasa a mucha gente. En quieto podés sentir que hay alguien, sin tener que exponerte.",
        "cta": ("Abrir quieto", "/"),
        "body": [
            ("h2", "Compañía sin nombres"),
            ("p", "En Compañía, cada persona conectada es una luz. Tocás una y le llega tu compañía; a veces te la devuelve. No hay nombres, fotos ni perfiles. Algunas luces son de quieto, para que el cielo nunca esté vacío, y siempre lo dicen."),
            ("h2", "Salas: lo que te pasa, sin exponerte"),
            ("p", "Notas anónimas por tema (no poder dormir, una separación, una pérdida, ansiedad, soledad, algo con la familia). Podés leerlas, dejar la tuya y responder. Las respuestas aparecen despacio, sin likes ni contadores, y todo se lee antes de publicarse."),
            ("h2", "Un chat tranquilo"),
            ("p", "Si dos luces quieren, pueden hablar en un chat sin nombres: sin «escribiendo…», sin visto y sin «en línea», así nadie siente que lo están esperando. Se puede terminar, bloquear o reportar cuando quieras."),
            ("p", "Esta app acompaña, pero no reemplaza a las personas de tu vida ni a un profesional. Si podés, escribile hoy a alguien de confianza, aunque sea un «hola»."),
        ],
    },
    {
        "slug": "lineas-de-ayuda",
        "title": "Líneas de ayuda en Argentina: a quién llamar si la estás pasando mal",
        "desc": "Teléfonos para hablar con alguien si la estás pasando muy mal en Argentina: Centro de Asistencia al Suicida (135 y 0800 345 1435, de 8 a 24 h) y 911 si estás en peligro ahora.",
        "h1": "Si la estás pasando muy mal",
        "lead": "Hablar con alguien ayuda, y no hace falta que sea una emergencia para llamar.",
        "cta": None,
        "body": [
            ("help", None),
            ("p", "Si da ocupado, no es por vos: probá de nuevo en unos minutos."),
            ("p", "De madrugada el Centro de Asistencia al Suicida no atiende (abre a las 8). Si estás en peligro, llamá al 911."),
            ("h2", "Si te preocupa alguien"),
            ("p", "Preguntale cómo está, de forma directa y sin apuro, y escuchá sin juzgar. No hace falta tener las palabras justas. Si creés que está en peligro, no lo dejes solo y llamá al 911."),
            ("h2", "Dentro de quieto"),
            ("p", "La Ayuda está siempre a mano, sin cuenta: desde la bienvenida y desde arriba en cada espacio. También podés armar «Mi plan para cuando todo pesa», que queda solo en tu teléfono."),
        ],
    },
]

TOP = '''<!doctype html>
<html lang="es-AR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>{title} · quieto</title>
<meta name="description" content="{desc}" />
<link rel="canonical" href="{url}" />
<meta name="theme-color" content="#07080c" />
<meta name="color-scheme" content="dark" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="quieto" />
<meta property="og:title" content="{title}" />
<meta property="og:description" content="{desc}" />
<meta property="og:url" content="{url}" />
<meta property="og:image" content="{site}/og.jpg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:locale" content="es_AR" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="preload" href="/fonts/figtree-latin-300-normal.woff2" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="/paginas.css" />
<script type="application/ld+json">
{ld}
</script>
</head>
<body>
<div class="wrap">
  <header class="top">
    <a href="/conoce" aria-label="quieto"><img src="/logo.svg" alt="quieto" width="109" height="30" /></a>
    <a class="small" href="/">Abrir la app</a>
  </header>
  <main class="page">
    <p class="crumbs"><a href="/conoce">quieto</a> · {crumb}</p>
'''

FOOT = '''  </main>
  <footer>
    <span>quieto · gratis, sin publicidad y de código abierto · hecho en Argentina</span>
    <nav aria-label="Más">
      <a href="/conoce">Qué es quieto</a>
      <a href="/lineas-de-ayuda">Líneas de ayuda</a>
      <a href="/privacidad">Privacidad</a>
      <a href="https://github.com/portilloaxel9/quieto" rel="noopener">Código abierto</a>
    </nav>
  </footer>
</div>
</body>
</html>
'''


def help_list():
    items = "".join(f'<li><a href="tel:{tel}"><b>{escape(n)}</b></a> · {escape(d)}</li>' for n, tel, d in HELP)
    return f'<div class="card help"><ul>{items}</ul></div>'


def render(page):
    url = f"{SITE}/{page['slug']}"
    graph = [
        {"@type": "WebPage", "@id": url, "url": url, "name": page["title"], "description": page["desc"], "inLanguage": "es-AR",
         "isPartOf": {"@type": "WebSite", "name": "quieto", "url": SITE + "/"}, "about": {"@id": SITE + "/#app"}, "dateModified": TODAY},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "quieto", "item": SITE + "/conoce"},
            {"@type": "ListItem", "position": 2, "name": page["h1"], "item": url}]},
    ]
    if page.get("howto"):
        graph.append({"@type": "HowTo", "name": page["h1"], "totalTime": "PT2M",
                      "step": [{"@type": "HowToStep", "position": i + 1, "text": t} for i, t in enumerate(page["howto"])]})
    if page["slug"] == "lineas-de-ayuda":
        graph.append({"@type": "ItemList", "name": "Líneas de ayuda en Argentina", "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": f"{n} · {d}"} for i, (n, _, d) in enumerate(HELP)]})
    ld = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, indent=1)
    out = [TOP.format(title=escape(page["title"]), desc=escape(page["desc"], quote=True), url=url, site=SITE, ld=ld, crumb=escape(page["h1"]))]
    out.append(f'    <h1>{escape(page["h1"])}</h1>\n    <p class="lead">{escape(page["lead"])}</p>\n')
    if page.get("cta"):
        label, href = page["cta"]
        out.append(f'    <div class="cta"><a class="btn" href="{href}">{escape(label)}</a><a class="btn ghost" href="/conoce">Qué es quieto</a></div>\n')
    for kind, val in page["body"]:
        if kind == "h2": out.append(f"    <h2>{escape(val)}</h2>\n")
        elif kind == "p": out.append(f"    <p>{escape(val)}</p>\n")
        elif kind == "ul": out.append("    <ul>" + "".join(f"<li>{escape(x)}</li>" for x in val) + "</ul>\n")
        elif kind == "howto": out.append("    <ol>" + "".join(f"<li>{escape(x)}</li>" for x in page["howto"]) + "</ol>\n")
        elif kind == "help": out.append("    " + help_list() + "\n")
    if page["slug"] != "lineas-de-ayuda":
        out.append('    <p class="note">Esta app acompaña, pero no es un servicio de salud ni reemplaza a un profesional. '
                   'Si la estás pasando muy mal, mirá las <a href="/lineas-de-ayuda">líneas de ayuda</a>.</p>\n')
    others = [p for p in PAGES if p is not page]
    out.append('    <h2>También en quieto</h2>\n    <ul class="more">' + "".join(
        f'<li><a href="/{p["slug"]}">{escape(p["h1"])}<small>{escape(p["desc"][:96].rsplit(" ", 1)[0])}…</small></a></li>' for p in others) + "</ul>\n")
    out.append(FOOT)
    return "".join(out)


def main():
    for page in PAGES:
        (PUB / f"{page['slug']}.html").write_text(render(page), encoding="utf-8")
    urls = [("/", "weekly", "1.0"), ("/conoce", "monthly", "0.9")] + [(f"/{p['slug']}", "monthly", "0.8") for p in PAGES] + [("/privacidad", "yearly", "0.3")]
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sm += [f"  <url><loc>{SITE}{u}</loc><lastmod>{TODAY}</lastmod><changefreq>{c}</changefreq><priority>{pr}</priority></url>" for u, c, pr in urls]
    sm.append("</urlset>")
    (PUB / "sitemap.xml").write_text("\n".join(sm) + "\n", encoding="utf-8")
    print("listo:", ", ".join(p["slug"] for p in PAGES))


if __name__ == "__main__":
    main()
