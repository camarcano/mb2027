# -*- coding: utf-8 -*-
"""Arma la versión de prueba en un solo archivo, sin servidor y con una familia inventada.
Uso: python app/herramientas/construir_demo.py [salida.html]   (por defecto app/prueba.html)"""
import base64
import re
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
PUB = AQUI.parent / "public"


def dato(ruta, tipo):
    return f"data:{tipo};base64," + base64.b64encode((PUB / ruta).read_bytes()).decode()


css = re.sub(r"\.\./(fuentes/[\w-]+\.woff2)", lambda m: dato(m[1], "font/woff2"), (PUB / "css/app.css").read_text(encoding="utf-8"))
pagina = (PUB / "index.html").read_text(encoding="utf-8")
guiones = re.findall(r'<script src="([^"]+)"></script>', pagina)
codigo = [(PUB / g).read_text(encoding="utf-8").replace('"iconos/icono.svg"', '"' + dato("iconos/icono.svg", "image/svg+xml") + '"') for g in guiones]
codigo.insert(1, (AQUI / "demo_datos.js").read_text(encoding="utf-8"))
if any("</script" in c for c in codigo):
    raise SystemExit("Un guion contiene </script y no se puede incrustar.")
pagina = re.sub(r'<script src="[^"]+"></script>\n?', "", pagina)
pagina = re.sub(r'<link rel="(manifest|apple-touch-icon)"[^>]*>\n', "", pagina)
pagina = pagina.replace('href="iconos/icono.svg"', f'href="{dato("iconos/icono.svg", "image/svg+xml")}"')
pagina = pagina.replace('<link rel="stylesheet" href="css/app.css">', "<style>\n" + css + "</style>")
pagina = pagina.replace("<title>Presupuesto</title>", "<title>Presupuesto de la familia (prueba)</title>\n"
                        '<meta name="claude:search" content="Aplicación de gastos para una familia, pensada para el teléfono. Se anota cada gasto con un teclado grande, se ve cuánto queda por día y por categoría, y se siguen metas, fondo de emergencia, gastos anuales, hábitos y mesadas. Es una prueba con una familia inventada: expense tracker, budget app.">')
pagina = pagina.replace("</body>", "".join(f"<script>\n{c}</script>\n" for c in codigo) + "</body>")
salida = Path(sys.argv[1]) if len(sys.argv) > 1 else AQUI.parent / "prueba.html"
salida.write_text(pagina, encoding="utf-8", newline="\n")
print("Escrito", salida, f"({salida.stat().st_size // 1024} KB)")
