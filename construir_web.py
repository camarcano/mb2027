# -*- coding: utf-8 -*-
"""Genera las tres páginas web que acompañan al libro:

    Curso_de_finanzas.html, Presentacion_en_familia.html, Practica_con_simuladores.html

Cada página queda en un solo archivo (hojas de estilo, datos y código incrustados), sin internet
ni librerías externas. Las cifras salen de construir_presupuesto, el mismo módulo que arma el libro,
así los dos dicen siempre lo mismo. Uso:  python construir_web.py
"""
import json
import sys
from pathlib import Path

AQUI = Path(__file__).parent
sys.path.insert(0, str(AQUI))

import construir_presupuesto as cb          # noqa: E402  (no regenera el libro: main() solo corre si se llama)
from web_contenido import lecciones_casa     # noqa: E402
from web_contenido_joven import lecciones_joven_alta, lecciones_joven_baja   # noqa: E402

RUTA_WEB = AQUI / "web"

TITULO_CURSO = "Curso de finanzas en familia"
TITULO_PRESENTACION = "Presentación en familia"
TITULO_SIMULADORES = "Práctica con simuladores"

# Cifras oficiales consultadas en diciembre de 2026. Conviene confirmarlas (CCSS, Ministerio de Hacienda).
PENSION = {"cuotas": 300, "edad": 65, "proporcional_min": 180}
TASA_IVM_2026, TASA_IVM_2029 = "11,66", "12,16"
RENTA = {"libre_mensual": 520_333, "tasa": "10", "alquiler": "15"}
TASAS_AHORRO = {"cuenta_min": "0,3", "cuenta_max": "1,5", "cdp_min": "2,2", "cdp_max": "4,65", "inflacion": "3"}

FRASCOS = ["Gastar", "Ahorrar para mi meta", "Compartir"]

# Compras del juego "Registro relámpago": (qué se pagó, colones, quién pagó, categoría, forma de pago).
# Las categorías son las mismas de la hoja del mes.
COMPRAS = [
    ("Supermercado de la semana", 78_500, cb.CARLOS, "Supermercado", "Tarjeta"),
    ("Pan y gallos de la mañana", 4_500, cb.MARIA, "Panadería, mercados y frescos", "Efectivo"),
    ("Llenar el tanque", 40_000, cb.CARLOS, "Gasolina", "Tarjeta"),
    ("Bus de Sara a la universidad", 1_200, cb.CARLOS, "Transporte de Sara (bus, tren, aplicaciones)", "Efectivo"),
    ("Viaje de vuelta del correo en aplicación", 6_800, cb.MARIA, "Taxis y aplicaciones", "En línea"),
    ("Fotocopias para un trabajo de la UCR", 3_500, cb.CARLOS, "Materiales, fotocopias y gastos de la UCR", "Efectivo"),
    ("Útiles que pidió el colegio", 9_000, cb.CARLOS, "Gastos de colegio de Carlos Alfonso", "Efectivo"),
    ("Mes del gimnasio del barrio", 18_000, cb.MARIA, "Cursos, deportes y actividades", "Tarjeta"),
    ("Antigripales en la farmacia", 8_700, cb.MARIA, "Medicinas y farmacia", "Efectivo"),
    ("Análisis de sangre", 22_000, cb.MARIA, "Citas médicas y exámenes", "Tarjeta"),
    ("Shampoo, jabón y pasta dental", 6_300, cb.MARIA, "Limpieza y cuidado personal", "Tarjeta"),
    ("Arreglo de la llave del lavabo", 14_000, cb.CARLOS, "Mantenimiento y arreglos de la casa", "Efectivo"),
    ("Un par de tenis nuevos", 28_000, cb.CARLOS, "Ropa y calzado", "Tarjeta"),
    ("Pizza en familia del viernes", 19_500, cb.MARIA, "Restaurantes y comida rápida", "Tarjeta"),
    ("Dos entradas al cine", 9_000, cb.CARLOS, "Entretenimiento, salidas y pasatiempos", "En línea"),
    ("Recarga del paquete de datos", 15_000, cb.CARLOS, "Teléfonos (líneas y datos)", "En línea"),
    ("Factura de electricidad", 31_000, cb.MARIA, "Electricidad", "En línea"),
    ("Agua potable del mes", 30_000, cb.MARIA, "Agua", "En línea"),
    ("Una bombona de gas", 12_500, cb.CARLOS, "Gas y otros servicios de la casa", "Efectivo"),
    ("Internet del mes", 34_000, cb.CARLOS, "Internet", "En línea"),
    ("Aporte del mes a la abuela", 57_200, cb.MARIA, cb.APORTE_FAMILIAR, "Transferencia"),
    ("Seguro voluntario de salud de la CCSS", 29_000, cb.MARIA, "Cuota CCSS de María Antonieta", "En línea"),
    ("Lo apartado para marchamo, matrículas y seguros", 114_000, cb.CARLOS, cb.RESERVA_ANUAL, "Transferencia"),
    ("Alquiler de la casa", 374_000, cb.CARLOS, "Alquiler", "Transferencia"),
    ("Libreta y lapiceros para la UCR", 5_200, cb.CARLOS, "Materiales, fotocopias y gastos de la UCR", "Efectivo"),
    ("Taxi al aeropuerto, ida y vuelta", 32_000, cb.CARLOS, "Taxis y aplicaciones", "En línea"),
    ("Se quebró el parabrisas del auto", 38_000, cb.CARLOS, "Imprevistos", "Tarjeta"),
    ("Helados del paseo", 4_800, cb.CARLOS, "Entretenimiento, salidas y pasatiempos", "Efectivo"),
    ("Corte de cabello", 8_000, cb.CARLOS, "Gastos personales de los adultos", "Efectivo"),
    ("Esmalte y crema", 7_400, cb.MARIA, "Gastos personales de los adultos", "Tarjeta"),
    ("Mesada del mes de Sara", 40_000, cb.CARLOS, "Mesada de Sara", "Transferencia"),
    ("Mesada de la semana de Carlos Alfonso", 3_750, cb.CARLOS, "Mesada de Carlos Alfonso", "Transferencia"),
    ("Detergente y cloro", 9_100, cb.MARIA, "Limpieza y cuidado personal", "Tarjeta"),
    ("Taller de natación del colegio", 25_000, cb.CARLOS, "Cursos, deportes y actividades", "Transferencia"),
    ("Consulta al dentista", 30_000, cb.MARIA, "Citas médicas y exámenes", "Tarjeta"),
    ("Vitaminas", 11_500, cb.MARIA, "Medicinas y farmacia", "Efectivo"),
    ("Dos camisas para el trabajo", 35_000, cb.CARLOS, "Ropa y calzado", "Tarjeta"),
    ("Suscripción mensual de películas", 5_600, cb.CARLOS, "Entretenimiento, salidas y pasatiempos", "En línea"),
    ("Café con las compañeras del trabajo", 6_500, cb.MARIA, "Restaurantes y comida rápida", "Efectivo"),
    ("Tren y bus de Sara, la semana", 4_200, cb.CARLOS, "Transporte de Sara (bus, tren, aplicaciones)", "Efectivo"),
    ("Impresión de dos trabajos", 2_800, cb.CARLOS, "Materiales, fotocopias y gastos de la UCR", "Efectivo"),
    ("Pintura para el cuarto", 16_000, cb.CARLOS, "Mantenimiento y arreglos de la casa", "Tarjeta"),
    ("Verduras y frutas de la feria", 14_300, cb.MARIA, "Panadería, mercados y frescos", "Efectivo"),
    ("Medicina para la presión", 9_800, cb.MARIA, "Medicinas y farmacia", "Tarjeta"),
    ("Entradas al partido", 12_000, cb.CARLOS, "Entretenimiento, salidas y pasatiempos", "En línea"),
    ("Ropa interior y medias", 13_000, cb.MARIA, "Ropa y calzado", "Tarjeta"),
    ("Curso de inglés en línea, el mes", 25_000, cb.MARIA, "Cursos, deportes y actividades", "En línea"),
    ("Galletas y pan dulce", 3_900, cb.CARLOS, "Panadería, mercados y frescos", "Efectivo"),
    ("Arreglo de la lavadora", 55_000, cb.CARLOS, "Imprevistos", "Transferencia"),
    ("Medicina para el colesterol", 13_200, cb.MARIA, "Medicinas y farmacia", "Tarjeta"),
    ("Sandía y piñas de la feria", 5_600, cb.CARLOS, "Panadería, mercados y frescos", "Efectivo"),
    ("Aplicación de transporte al centro", 7_300, cb.CARLOS, "Taxis y aplicaciones", "En línea"),
    ("Sánduches del paseo", 8_900, cb.MARIA, "Restaurantes y comida rápida", "Efectivo"),
    ("Zapatos para Sara", 38_000, cb.CARLOS, "Ropa y calzado", "Tarjeta"),
    ("Compra grande del supermercado", 142_000, cb.MARIA, "Supermercado", "Tarjeta"),
    ("Pago de la línea telefónica", 30_000, cb.MARIA, "Teléfonos (líneas y datos)", "En línea"),
    ("Lo apartado para el impuesto sobre la renta", 15_000, cb.MARIA, "Provisión impuesto sobre la renta", "Transferencia"),
    ("Recarga de gasolina de la semana", 25_000, cb.MARIA, "Gasolina", "Efectivo"),
]


def _texto_decimal(x, cifras):
    """Decimal con coma, como se escribe en Costa Rica: 32,24"""
    return f"{x:.{cifras}f}".replace(".", ",")


def _tasa_mensual(monto, cuota, plazo):
    """Tasa mensual que hace que `plazo` cuotas de `cuota` paguen `monto` (lo mismo que RATE de Excel)."""
    def cuota_de(tasa):
        return monto * tasa / (1 - (1 + tasa) ** -plazo) if tasa else monto / plazo
    bajo, alto = 0.0, 1.0
    for _ in range(200):
        medio = (bajo + alto) / 2
        if cuota_de(medio) > cuota:
            alto = medio
        else:
            bajo = medio
    return (bajo + alto) / 2


def cifras():
    """Todo lo que las páginas muestran con números. Sale del libro."""
    cb.verificar_balance()
    mes_normal = cb.MES_NORMAL + 1                         # abril
    ingreso = cb.ingresos_del_mes(mes_normal)
    ingreso_total = sum(ingreso.values())
    obligaciones = {cb.CARLOS: 0, cb.MARIA: 0}
    esencial = 0
    for fila in cb.PRESUPUESTO:
        monto, parte = cb.monto_mes(fila, mes_normal)
        if fila[1] != cb.RESERVA_ANUAL:          # como en las clases: obligaciones y reserva de gastos anuales van aparte
            obligaciones[cb.CARLOS] += round(monto * parte)
            obligaciones[cb.MARIA] += monto - round(monto * parte)
        if fila[4] == "Sí":
            esencial += monto
    disponible = ingreso_total - sum(obligaciones.values()) - cb.RESERVA_MES
    metas = [round(r[1] * disponible) for r in cb.REPARTO[:-1]]
    metas.append(disponible - sum(metas))
    metas_normal = {nombre: m for (nombre, _, _), m in zip(cb.REPARTO, metas)}

    def disponible_de(mes):
        ing = cb.ingresos_del_mes(mes)
        fijo = {cb.CARLOS: 0, cb.MARIA: 0}
        for fila in cb.PRESUPUESTO:
            monto, parte = cb.monto_mes(fila, mes)
            fijo[cb.CARLOS] += round(monto * parte)
            fijo[cb.MARIA] += monto - round(monto * parte)
        return sum(ing.values()) - sum(fijo.values())

    corriente = sum(cb.ingresos_del_mes(mes_normal).values())
    extraordinario = sum(sum(cb.ingresos_del_mes(m).values()) for m in range(1, 13)) - 12 * corriente
    disp_propiedad = disponible_de(cb.MES_PROPIEDAD + 1)
    disp_freelance = max(disponible_de(m) for m in range(1, 13))
    meta1 = esencial
    meta3 = esencial * 3
    semilla = cb.SEMILLA_EMERGENCIA + cb.SEMILLA_EMERGENCIA_USD * cb.TIPO_CAMBIO

    a = cb.AUTO
    monto_usd = a["precio_usd"] - a["prima_colones"] / cb.TIPO_CAMBIO
    cuotas_total = a["cuota_usd"] * a["plazo_meses"]
    intereses = cuotas_total - monto_usd
    tasa_mensual = _tasa_mensual(monto_usd, a["cuota_usd"], a["plazo_meses"])
    tasa_anual = (1 + tasa_mensual) ** 12 - 1
    monto_colones = monto_usd * cb.TIPO_CAMBIO

    def ahorro(aporte, anios, tasa):
        meses = anios * 12
        i = tasa / 100 / 12
        return {"aporte": aporte, "anios": anios, "meses": meses, "tasa": tasa,
                "final": round(aporte * ((1 + i) ** meses - 1) / i), "aportado": aporte * meses}

    edad_jubilacion = PENSION["edad"]
    cuotas = {p: (edad_jubilacion - cb.EDADES[p]) * 12 for p in (cb.CARLOS, cb.MARIA)}

    oblig = sum(obligaciones.values())
    d = {
        "ingreso_normal": ingreso_total,
        "carlos_ingreso": ingreso[cb.CARLOS],
        "maria_ingreso": ingreso[cb.MARIA],
        "obligaciones": oblig,
        "carlos_obligaciones": obligaciones[cb.CARLOS],
        "maria_obligaciones": obligaciones[cb.MARIA],
        "disponible": disponible,
        "disponible_febrero": disp_propiedad,
        "fondo_febrero": round(disp_propiedad * cb.REPARTO[0][1]),
        "disponible_freelance": disp_freelance,
        "fondo_freelance": round(disp_freelance * cb.REPARTO[0][1]),
        "extraordinario_ano": extraordinario,
        "gasto_anual": cb.GASTO_ANUAL_TOTAL,
        "reserva": cb.RESERVA_MES,
        "esencial": esencial,
        "metas_normal": metas_normal,
        "reparto": [{"nombre": n, "pct1": round(p1 * 100), "pct2": round(p2 * 100)} for n, p1, p2 in cb.REPARTO],
        "meta1": meta1, "meta3": meta3, "meta6": esencial * 6,
        "etapa3": round(meta3 * cb.PORCION_FONDO),
        "semilla": semilla, "semilla_meses": semilla / esencial,
        "auto": {"precio": a["precio_usd"], "cuota": a["cuota_usd"],
                 "plazo": a["plazo_meses"], "cuotas_total": cuotas_total,
                 "total": round(a["prima_colones"] / cb.TIPO_CAMBIO + cuotas_total), "intereses": round(intereses),
                 "prima": round(a["prima_colones"] / cb.TIPO_CAMBIO),
                 "tasa_anual": _texto_decimal(tasa_anual * 100, 2),
                 # para el simulador
                 "monto_colones": round(monto_colones), "cuota_colones": a["cuota_usd"] * cb.TIPO_CAMBIO,
                 "tasa_mensual": tasa_mensual * 100},
        "pension": {"cuotas": PENSION["cuotas"], "edad": edad_jubilacion, "proporcional_min": PENSION["proporcional_min"],
                    "cuotas_carlos": cuotas[cb.CARLOS], "cuotas_maria": cuotas[cb.MARIA],
                    "pct_carlos": round(cuotas[cb.CARLOS] / PENSION["cuotas"] * 100),
                    "pct_maria": round(cuotas[cb.MARIA] / PENSION["cuotas"] * 100),
                    "tasa_ivm": TASA_IVM_2026, "tasa_2029": TASA_IVM_2029},
        "renta": RENTA,
        "tasas_ahorro": TASAS_AHORRO,
        "ahorro_ejemplo": ahorro(100_000, 10, 3),
        "ahorro_joven": ahorro(5_000, 3, 3),
        "mesada_ejemplo_alta": 40_000,
        "mesada_ejemplo_baja": 10_000,
        # solo para los simuladores
        "aporte_fondo": metas_normal[cb.FONDO],
        "tipo_cambio": cb.TIPO_CAMBIO,
        "frascos": FRASCOS,
        "meses_cortos": cb.MESES,
        "meses_nombre": cb.NOMBRE_MES,
        "escenarios": [
            {"id": "normal", "texto": "Mes normal", "disponible": disponible,
             "nota": f"Un mes sin ingresos extraordinarios: ingreso de {_c(ingreso_total)} menos obligaciones de {_c(oblig)} "
                     f"y la reserva de gastos anuales de {_c(cb.RESERVA_MES)}."},
            {"id": "propiedad", "texto": "Mes con alquiler", "disponible": disp_propiedad,
             "nota": "Febrero o agosto: además del ingreso de siempre llegan los dos alquileres de la propiedad."},
            {"id": "freelance", "texto": "Mes con freelance", "disponible": disp_freelance,
             "nota": "Marzo: además del ingreso de siempre llega el pago del trabajo freelance."},
        ],
        "anuales": [],
        "categorias": [p[1] for p in cb.PRESUPUESTO],
        "compras": [],
    }
    for concepto, _, meses in cb.GASTOS_ANUALES:
        con_monto = {m: v for m, v in meses.items() if v}
        if not con_monto:
            continue
        mes = min(con_monto)
        d["anuales"].append({"concepto": concepto, "mes": mes, "monto": sum(con_monto.values())})
    for que, monto, persona, categoria, forma in COMPRAS:
        if categoria not in d["categorias"]:
            raise SystemExit(f"La categoría del juego no existe en el libro: {categoria}")
        if forma not in cb.FORMAS_DE_PAGO:
            raise SystemExit(f"Forma de pago desconocida: {forma}")
        d["compras"].append({"que": que, "monto": monto, "persona": persona, "categoria": categoria,
                             "cuando": {"Efectivo": "en efectivo", "Tarjeta": "con tarjeta",
                                        "Transferencia": "por transferencia", "En línea": "en línea"}[forma]})
    return d


def _c(n):
    """₡2.018.000"""
    return "₡" + f"{n:,}".replace(",", ".")


def datos_curso(c):
    personas = [
        {"id": "carlos", "nombre": cb.CARLOS, "ruta": "casa"},
        {"id": "maria", "nombre": cb.MARIA, "ruta": "casa"},
        {"id": "sara", "nombre": cb.SARA, "ruta": "joven18"},
        {"id": "carlos-alfonso", "nombre": cb.CARLOS_ALFONSO, "ruta": "joven13"},
    ]
    rutas = [
        {"id": "casa", "nombre": "Ruta de la casa", "para": "los dos adultos",
         "descripcion": "Las diez lecciones del libro, con las cifras de la familia. Cada quien avanza a su ritmo "
                        "y hace la tarea en su hoja Mi mes.",
         "lecciones": lecciones_casa(c)},
        {"id": "joven18", "nombre": "Ruta joven 16 a 18 años", "para": "Sara",
         "descripcion": "Seis lecciones para llevar la mesada del mes: un plan a cero, una meta y un registro.",
         "lecciones": lecciones_joven_alta(c)},
        {"id": "joven13", "nombre": "Ruta joven 13 a 15 años", "para": "Carlos Alfonso",
         "descripcion": "Seis lecciones cortas para llevar la mesada de cada semana: gastar, ahorrar y compartir.",
         "lecciones": lecciones_joven_baja(c)},
    ]
    for r in rutas:
        for i, l in enumerate(r["lecciones"], 1):
            l["numero"] = i
    return {
        "titulo": TITULO_CURSO,
        "portada": "Veintidós lecciones cortas para aprender a manejar el dinero en casa: primero las ideas, "
                   "después los ejercicios corregidos al momento y al final una tarea en el libro.",
        "nota_guardado": "El avance se guarda en este navegador y en este aparato. Para seguir en otro, se abre "
                         "la página allá y se vuelve a elegir el nombre.",
        "en_casa": cb.EN_CASA,
        "personas": personas,
        "rutas": rutas,
        "cifras": c,
    }


def datos_presentacion(rutas, personas):
    return {
        "titulo": TITULO_PRESENTACION,
        "portada_presentacion": "Las mismas lecciones del curso, para verlas los cuatro juntos. Cada una termina "
                                "con una pregunta para conversar y con la tarea en el libro.",
        "en_casa": cb.EN_CASA,
        # sin nombres: aquí solo sirve para abrir directo con ?persona=N
        "personas": [{"ruta": p["ruta"]} for p in personas],
        "rutas": rutas,
        "cifras": None,
    }


def datos_simuladores(c):
    return {
        "titulo": TITULO_SIMULADORES,
        "portada": "Cinco juegos para practicar lo de las clases con las cifras de la familia. Equivocarse aquí "
                   "no cuesta nada; por eso conviene hacerlo antes que en la vida real.",
        "en_casa": cb.EN_CASA,
        "cifras": c,
    }


# ---------------------------------------------------------------- Armazón de la página

TEMA = """(function () {
  var r = document.documentElement, b = document.getElementById('tema'), orden = ['auto', 'claro', 'oscuro'], memo = null;
  function actual() { if (memo) { return memo; } try { return localStorage.getItem('mb.tema') || 'auto'; } catch (e) { return 'auto'; } }
  function pintar() {
    var t = actual(), nombre = t === 'auto' ? 'automático' : t;
    if (t === 'auto') { r.removeAttribute('data-tema'); } else { r.setAttribute('data-tema', t); }
    b.textContent = 'Tema: ' + nombre;
    b.title = 'Cambiar el tema (ahora: ' + nombre + ')';
  }
  b.addEventListener('click', function () {
    var t = orden[(orden.indexOf(actual()) + 1) % orden.length];
    memo = t;
    try { if (t === 'auto') { localStorage.removeItem('mb.tema'); } else { localStorage.setItem('mb.tema', t); } } catch (e) {}
    pintar();
  });
  pintar();
})();"""

TEMA_INICIAL = "try{var t=localStorage.getItem('mb.tema');if(t==='claro'||t==='oscuro'){document.documentElement.setAttribute('data-tema',t);}}catch(e){}"


def _json(d):
    """Datos como código JavaScript. `</` se rompe si aparece dentro de un <script>."""
    return json.dumps(d, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def _leer(nombre):
    return (RUTA_WEB / nombre).read_text(encoding="utf-8")


def pagina(titulo, descripcion, hojas, datos, scripts):
    css = "\n".join(_leer(n) for n in hojas)
    js = "\n".join(_leer(n) for n in scripts)
    plantilla = """<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="__DESC__">
<title>__TITULO__</title>
<script>__TEMA0__</script>
<style>
__CSS__
</style>
</head>
<body>
<header class="barra">
  <span class="barra__titulo">__TITULO__</span>
  <span class="barra__persona" id="barra-persona"></span>
  <button class="boton boton--fantasma" id="tema" type="button">Tema</button>
</header>
<div class="contenedor" id="app">
  <noscript><p>Esta página necesita JavaScript, que está apagado en este navegador.</p></noscript>
</div>
<script>
var DATOS = __DATOS__;
</script>
<script>
__JS__
</script>
<script>__TEMA__</script>
</body>
</html>
"""
    for nombre in ("__TITULO__", "__DESC__", "__TEMA0__", "__CSS__", "__DATOS__", "__JS__", "__TEMA__"):
        if nombre == "__TITULO__":
            valor = _html(titulo)
        elif nombre == "__DESC__":
            valor = _html(descripcion)
        elif nombre == "__TEMA0__":
            valor = TEMA_INICIAL
        elif nombre == "__CSS__":
            valor = css
        elif nombre == "__DATOS__":
            valor = _json(datos)
        elif nombre == "__JS__":
            valor = js
        else:
            valor = TEMA
        plantilla = plantilla.replace(nombre, valor)
    return plantilla


def _html(texto):
    return texto.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def main():
    c = cifras()
    curso = datos_curso(c)
    rutas = curso["rutas"]
    paginas = [
        ("Curso_de_finanzas.html", TITULO_CURSO, "El curso de finanzas de la familia: lecciones y ejercicios.",
         ["comun.css", "curso.css"], curso, ["comun.js", "diapositivas.js", "curso.js"]),
        ("Presentacion_en_familia.html", TITULO_PRESENTACION, "Las lecciones del curso para verlas en familia.",
         ["comun.css", "presentacion.css"], datos_presentacion(rutas, curso["personas"]),
         ["comun.js", "diapositivas.js", "presentacion.js"]),
        ("Practica_con_simuladores.html", TITULO_SIMULADORES, "Simuladores para practicar lo de las clases.",
         ["comun.css", "simuladores.css"], datos_simuladores(c),
         ["comun.js", "graficas.js", "simuladores.js", "simuladores2.js"]),
    ]
    esperadas = [p[0] for p in cb.PAGINAS_WEB]
    if [p[0] for p in paginas] != esperadas:
        raise SystemExit("Los nombres de las páginas no coinciden con los enlaces de la hoja Inicio del libro.")
    for archivo, titulo, descripcion, hojas, datos, scripts in paginas:
        html = pagina(titulo, descripcion, hojas, datos, scripts)
        (AQUI / archivo).write_text(html, encoding="utf-8")
        print(f"{archivo}: {len(html) / 1024:,.0f} KB")
    total = sum(len(r["lecciones"]) for r in rutas)
    ejercicios = sum(len(l["ejercicios"]) for r in rutas for l in r["lecciones"])
    print(f"Lecciones: {total}   ejercicios: {ejercicios}   compras del juego: {len(c['compras'])}")


if __name__ == "__main__":
    main()
