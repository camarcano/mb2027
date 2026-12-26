# -*- coding: utf-8 -*-
"""Recorre la aplicación en un Chrome sin ventana, como la usaría la familia, contra una instalación DE PRUEBA.

Uso: python3 app/pruebas/prueba_app.py http://gastos.localhost USUARIO CLAVE [carpeta para capturas]
Requiere playwright (pip install playwright) y Google Chrome. La dirección debe ser https o terminar en .localhost.
"""
import asyncio
import os
import sys
import tempfile
import zlib
import struct

from playwright.async_api import async_playwright

URL, USUARIO, CLAVE = sys.argv[1].rstrip("/") + "/", sys.argv[2], sys.argv[3]
FOTOS = sys.argv[4] if len(sys.argv) > 4 else None
VISTAS = ["hoy", "registro", "presupuesto", "presupuesto?mes=2027-04&quien=per-maria-antonieta", "categoria?id=cat-supermercado", "categoria?id=cat-fondo-de-emergencia", "apartar", "plan",
          "anuales?anio=2027", "ingresos?mes=2027-02", "recurrentes", "habitos", "reunion", "mesadas", "informes", "informes?que=anio&mes=2027-01", "informes?que=persona", "mas", "ajustes", "personas",
          "categorias", "usuarios", "datos"]
bien, problemas = 0, []


def igual(nombre, da, espera=True):
    global bien
    if da == espera:
        bien += 1
    else:
        problemas.append(f"{nombre}: da {da!r}, se esperaba {espera!r}")


def png(ancho=2000, alto=1200):
    """Una foto grande para probar que se reduce antes de subir."""
    def trozo(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))
    fila = b"\0" + b"\xc8\xdc\xd2" * ancho
    return b"\x89PNG\r\n\x1a\n" + trozo(b"IHDR", struct.pack(">IIBBBBB", ancho, alto, 8, 2, 0, 0, 0)) + trozo(b"IDAT", zlib.compress(fila * alto)) + trozo(b"IEND", b"")


async def principal():
    async with async_playwright() as p:
        nav = await p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox", "--no-proxy-server"])

        async def telefono(**k):
            c = await nav.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, locale="es-CR", timezone_id="America/Costa_Rica", **k)
            pg = await c.new_page()
            pg.on("pageerror", lambda e: problemas.append("error de JavaScript: " + str(e)[:300]))
            pg.on("console", lambda m: problemas.append("consola: " + m.text[:300]) if m.type == "error" and "ERR_INTERNET" not in m.text and "Failed to load resource" not in m.text else None)
            await pg.goto(URL)
            await pg.fill("#e-u", USUARIO)
            await pg.fill("#e-c", CLAVE)
            await pg.click("text=Entrar")
            await pg.wait_for_selector(".portada")
            return c, pg

        async def ir(pg, r):
            await pg.evaluate(f"location.hash = '#/{r}'")
            await pg.wait_for_timeout(120)

        async def al_dia(pg):
            await pg.evaluate("MB.A.sincronizar().then(() => MB.A.sincronizar())")

        c1, a = await telefono()
        c2, b = await telefono(color_scheme="dark")
        await a.evaluate("navigator.serviceWorker.ready.then(() => 1)")

        # --- Antes del primer mes no se pide nada; para el resto, el plan empieza este mes
        if await a.evaluate("MB.hoy().slice(0, 7) < MB.A.C().inicio()"):
            igual("antes de empezar", [await a.locator("text=El plan empieza en").count(), await a.locator("text=Por pagar").count()], [1, 0])
        await a.evaluate("MB.A.guardar('ajustes', {id: 'inicio', valor: MB.hoy().slice(0, 7)})")
        await al_dia(a)
        await al_dia(b)

        # --- Todas las pantallas, en claro y en oscuro
        for pg, tema in ((a, "claro"), (b, "oscuro")):
            for r in VISTAS:
                for ancho, alto in ((360, 640), (390, 844), (1280, 800)):
                    await pg.set_viewport_size({"width": ancho, "height": alto})
                    await ir(pg, r)
                    sobra = await pg.evaluate("""[...document.querySelectorAll('#cuerpo *, .nav *, .cabeza *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.tabla-caja, .sr, svg'))
                        .slice(0, 2).map(e => e.className + ' ' + e.textContent.slice(0, 40))""")
                    igual(f"desborde en {r} a {ancho}", sobra, [])
                    igual(f"pantalla {r}", await pg.locator("text=no se pudo mostrar").count(), 0)
                    if FOTOS and ancho == 390:
                        await pg.screenshot(path=f"{FOTOS}/{tema}-{r.split('&')[0].replace('?', '_')}.png", full_page=True)
            await pg.set_viewport_size({"width": 390, "height": 844})

        # --- Anotar con el teclado de la pantalla
        await ir(a, "hoy")
        await a.click(".nav__mas")
        for t in ("1", "2", ",", "5"):
            await a.click(f".tecla:text-is('{t}')")
        igual("decimales", await a.inner_text(".monto__cifra"), "12,5")
        await a.keyboard.press("Escape")
        await a.wait_for_selector("dialog", state="detached")
        await a.click(".nav__mas")
        await a.fill("#g-desc", "super 25 mil ayer con tarjeta")
        await a.press("#g-desc", "Enter")
        igual("lee la frase", await a.inner_text(".monto__cifra"), "25.000")
        igual("escoge la categoría", await a.inner_text(".cat[aria-pressed=true]"), "Supermercado")
        await a.click(".tecla:text-is('+')")
        await a.click(".tecla:text-is('5')")
        await a.click(".tecla:text-is('000')")
        await a.click(".dato:has-text('Más')")
        await a.set_input_files(".recibo input", {"name": "recibo.png", "mimeType": "image/png", "buffer": png()})
        await a.wait_for_selector(".recibo__foto img")
        await a.click(".anotar__pie >> text=Guardar")
        await a.wait_for_selector("dialog", state="detached")
        igual("aviso al guardar", "Anotado" in await a.inner_text(".aviso-flota"))
        g = await a.evaluate("MB.A.C().t('gastos').find(g => g.descripcion === 'Super')")
        igual("lo que quedó", (g["monto"], g["categoria_id"], g["forma_pago"]), (30000, "cat-supermercado", "Tarjeta"))
        await al_dia(a)
        igual("cola vacía", await a.evaluate("MB.A.pendientes()"), 0)

        # --- Llega al otro teléfono con su recibo
        await al_dia(b)
        igual("llega al otro teléfono", await b.evaluate("(MB.A.C().t('gastos').find(g => g.descripcion === 'Super') || {}).monto"), 30000)
        igual("el recibo también, ya reducido", await b.evaluate("""(async () => { const g = MB.A.C().t('gastos').find(g => g.descripcion === 'Super'), i = new Image(); i.src = await MB.A.urlFoto(g.recibo_id); await i.decode(); return i.width; })()"""), 1600)

        # --- El botón Atrás cierra la hoja sin salir
        await ir(b, "presupuesto")
        await b.click(".nav__mas")
        await b.go_back()
        await b.wait_for_selector("dialog", state="detached")
        igual("Atrás cierra la hoja", await b.evaluate("location.hash"), "#/presupuesto")

        # --- Sin conexión: abre, anota y envía al volver
        await c1.set_offline(True)
        await a.reload()
        await a.wait_for_selector(".portada")
        await a.click(".nav__mas")
        await a.fill("#g-desc", "pan 1500")
        await a.click(".anotar__pie >> text=Guardar")
        await a.wait_for_selector("dialog", state="detached")
        await a.wait_for_timeout(900)
        igual("en cola sin conexión", await a.evaluate("[MB.A.pendientes(), MB.A.estado.conexion]"), [1, False])
        await a.reload()
        await a.wait_for_selector(".portada")
        igual("la cola sobrevive a cerrar", await a.evaluate("[MB.A.pendientes(), MB.A.C().t('gastos').some(g => g.descripcion === 'Pan')]"), [1, True])
        await c1.set_offline(False)
        await al_dia(a)
        await al_dia(b)
        igual("se envió al volver", [await a.evaluate("MB.A.pendientes()"), await b.evaluate("MB.A.C().t('gastos').some(g => g.descripcion === 'Pan')")], [0, True])

        # --- Dos teléfonos cambian la misma línea: queda igual en los dos
        await c1.set_offline(True)
        await a.evaluate("MB.A.guardar('gastos', {id: MB.A.C().t('gastos').find(g => g.descripcion === 'Pan').id, monto: 1600})")
        await b.wait_for_timeout(30)
        await b.evaluate("MB.A.guardar('gastos', {id: MB.A.C().t('gastos').find(g => g.descripcion === 'Pan').id, monto: 1700})")
        await al_dia(b)
        await c1.set_offline(False)
        await al_dia(a)
        await al_dia(b)
        leer = "MB.A.C().t('gastos').find(g => g.descripcion === 'Pan').monto"
        igual("gana el último cambio", [await a.evaluate(leer), await b.evaluate(leer)], [1700, 1700])

        # --- Borrar, deshacer, papelera
        n = await a.evaluate("MB.A.C().t('gastos').length")
        await ir(a, "registro")
        await a.fill(".buscador input", "Pan")
        await a.click(".gasto:has-text('1.700')")
        await a.click("[aria-label='Borrar gasto']")
        await a.wait_for_function(f"MB.A.C().t('gastos').length === {n - 1}")
        await a.click(".aviso-flota >> text=Deshacer")
        igual("deshacer", await a.evaluate("MB.A.C().t('gastos').length"), n)

        # --- Entre los dos: con la parte de cada quien
        await ir(a, "hoy")
        await a.evaluate("MB.anotar({categoria_id: 'cat-alquiler', monto: 850, moneda: 'USD', persona_id: '*', descripcion: 'Casa'})")
        await a.click(".anotar__pie >> text=Guardar")
        await a.wait_for_selector("dialog", state="detached")
        igual("entre los dos", await a.evaluate("MB.A.C().t('gastos').filter(g => g.descripcion === 'Casa').map(g => g.monto).sort()"), [297.5, 552.5])

        # --- Dividir un recibo en categorías
        await a.evaluate("MB.anotar({categoria_id: 'cat-supermercado', monto: 20000, descripcion: 'Mixto', nota: 'x'})")
        await a.click("text=Dividir en categorías")
        await a.click(".parte__cat")
        await a.click(".opcion:has-text('Medicinas')")
        await a.fill(".parte input", "4500")
        await a.click(".anotar__pie >> text=Guardar")
        await a.wait_for_selector("dialog", state="detached")
        igual("dividir", await a.evaluate("MB.A.C().t('gastos').filter(g => g.descripcion === 'Mixto').map(g => g.monto).sort((x, y) => x - y)"), [4500, 15500])

        # --- Cambiar el plan desde un mes
        await ir(a, "categoria?id=cat-supermercado&mes=2027-05")
        await a.click("text=Cambiar el plan")
        await a.fill("#c-colones", "300.000")
        await a.click("dialog >> text=Guardar")
        await a.wait_for_selector("dialog", state="detached")
        igual("plan desde mayo", await a.evaluate("['2027-04', '2027-05', '2027-06'].map(m => MB.A.C().mes(m).filas.find(f => f.cat.id === 'cat-supermercado').plan)"), [320000, 300000, 300000])

        # --- Un porcentaje de reparto que no suma 100 no se guarda
        await ir(a, "plan")
        await a.click(".seccion:has-text('Reparto del dinero') >> text=Cambiar")
        await a.fill("#c-acat-fondo-de-emergencia", "50")
        await a.click("dialog >> text=Guardar")
        igual("reparto mal sumado", "debe sumar 100" in await a.inner_text("dialog .error"))
        await a.keyboard.press("Escape")
        await a.wait_for_selector("dialog", state="detached")

        # --- Apartar deja los hábitos marcados
        await ir(a, "apartar?quien=per-maria-antonieta")
        await a.click("text=Anotar lo apartado")
        await a.wait_for_selector(".portada")
        igual("apartar cierra las metas del mes", await a.evaluate("MB.A.C().porApartar(MB.hoy().slice(0, 7), 'per-maria-antonieta').reduce((s, x) => s + x.falta, 0)"), 0)

        # --- El libro: ida y vuelta
        r = await a.evaluate("""(() => { const t = "05/01/2027\\tCompra\\tSupermercado\\tCarlos Augusto\\t12.500\\t\\tTarjeta\\t\\n06/01/2027\\tAlquiler\\tAlquiler\\tMaría Antonieta\\t\\t297,5\\tTransferencia\\t\\n99/01/2027\\tMala\\tSupermercado\\tCarlos Augusto\\t1";
            const x = MB.leerDelLibro(t); return [x.buenas.map(g => [g.fecha, g.monto, g.moneda]), x.malas]; })()""")
        igual("traer del libro", r, [[["2027-01-05", 12500, "CRC"], ["2027-01-06", 297.5, "USD"]], [3]])

        # --- Datos hostiles se ven como texto
        await a.evaluate("MB.A.guardar('gastos', {fecha: MB.hoy(), monto: 1, moneda: 'CRC', persona_id: 'per-carlos-augusto', descripcion: '<img src=x onerror=alert(1)>'})")
        await ir(a, "registro")
        igual("el texto no se vuelve código", await a.locator("#cuerpo .lista img").count(), 0)

        # --- Salir limpia el teléfono
        await al_dia(a)
        await ir(a, "ajustes")
        await a.click(".gasto:has-text('Salir')")
        await a.wait_for_selector(".entrar")
        igual("salir borra los datos del teléfono", await a.evaluate("""new Promise(r => { const p = indexedDB.open('mb2027'); p.onsuccess = () => { const q = p.result.transaction('filas').objectStore('filas').count(); q.onsuccess = () => r(q.result); }; })"""), 0)
        await nav.close()


asyncio.run(principal())
for x in dict.fromkeys(problemas):
    print("FALLO", x)
print(f"RESULTADO: {len(problemas)} problemas" if problemas else f"RESULTADO: todo correcto ({bien} comprobaciones)")
sys.exit(1 if problemas else 0)
