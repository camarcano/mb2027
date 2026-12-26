# -*- coding: utf-8 -*-
"""Escribe app/semilla.json: el presupuesto con el que arranca la aplicación.

Las cifras salen de construir_presupuesto.py, el mismo módulo que arma el libro, para que la
aplicación y el libro digan lo mismo. Uso:  python app/herramientas/exportar_semilla.py
También escribe app/pruebas/esperado.json, con el que se comprueba el cálculo de la aplicación.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

APP = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(APP.parent))
import construir_presupuesto as cb          # noqa: E402  (no regenera el libro: main() solo corre si se llama)

ICONOS = {
    "Cuota CCSS de María Antonieta": "salud", "Provisión impuesto sobre la renta": "papel", "Alquiler": "casa",
    "Aporte a familiar": "manos", "Electricidad": "rayo", "Agua": "gota", "Gas y otros servicios de la casa": "fuego",
    "Internet": "wifi", "Teléfonos (líneas y datos)": "telefono", "Supermercado": "carrito",
    "Panadería, mercados y frescos": "pan", "Gasolina": "gasolina",
    "Transporte de Sara (bus, tren, aplicaciones)": "bus", "Taxis y aplicaciones": "auto",
    "Materiales, fotocopias y gastos de la UCR": "libro", "Gastos de colegio de Carlos Alfonso": "mochila",
    "Cursos, deportes y actividades": "balon", "Medicinas y farmacia": "pastilla", "Citas médicas y exámenes": "salud",
    "Limpieza y cuidado personal": "jabon", "Mantenimiento y arreglos de la casa": "llave", "Ropa y calzado": "camisa",
    "Restaurantes y comida rápida": "plato", "Entretenimiento, salidas y pasatiempos": "boleto",
    "Mesada de Sara": "moneda", "Mesada de Carlos Alfonso": "moneda", "Gastos personales de los adultos": "persona",
    "Imprevistos": "paraguas", cb.RESERVA_ANUAL: "calendario", cb.FONDO: "escudo", cb.HIJOS: "mochila",
    cb.SALUD: "salud", cb.PROYECTOS_META: "bandera", cb.PENSION: "arbol", cb.DISFRUTAR: "sol",
}


def codigo(texto):
    t = unicodedata.normalize("NFD", texto.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")[:32].strip("-")


def mes(m):
    return f"{cb.ANIO}-{m:02d}"


PERSONA = {p: "per-" + codigo(p) for p in cb.PERSONAS}


def semilla():
    s = {}
    valores = {"tipo_cambio": cb.TIPO_CAMBIO, "semilla_crc": cb.SEMILLA_EMERGENCIA, "semilla_usd": cb.SEMILLA_EMERGENCIA_USD,
               "porcion": cb.PORCION_FONDO, "inicio": mes(1)}
    s["ajustes"] = [{"id": k, "valor": v} for k, v in valores.items()]
    s["personas"] = [{"id": PERSONA[p], "nombre": p, "corto": cb.NOMBRE_CORTO[p],
                      "rol": "adulto" if p in (cb.CARLOS, cb.MARIA) else "joven", "color": i + 1, "orden": i, "activa": 1}
                     for i, p in enumerate(cb.PERSONAS)]
    s["categorias"], s["presupuestos"] = [], []
    for i, (grupo, nombre, colones, dolares, esencial, parte, *extra) in enumerate(cb.PRESUPUESTO):
        cid = "cat-" + codigo(nombre)
        s["categorias"].append({
            "id": cid, "nombre": nombre, "grupo": grupo, "papel": "reserva" if nombre == cb.RESERVA_ANUAL else "normal",
            "icono": ICONOS[nombre], "colones": colones or 0, "dolares": dolares or 0, "esencial": int(esencial == "Sí"),
            "partes": {PERSONA[cb.CARLOS]: parte, PERSONA[cb.MARIA]: 1 - parte}, "orden": i, "archivada": 0})
        if extra:
            s["presupuestos"].append({"id": f"pre-{codigo(nombre)}-dic", "categoria_id": cid, "mes": mes(12), "modo": "solo",
                                      "colones": colones + extra[0][0], "dolares": dolares + extra[0][1]})
    for i, (nombre, a, b) in enumerate(cb.REPARTO):
        papel = {cb.FONDO: "fondo", cb.PROYECTOS_META: "proyectos"}.get(nombre, "meta")
        s["categorias"].append({"id": "cat-" + codigo(nombre), "nombre": nombre, "grupo": "Metas", "papel": papel,
                                "icono": ICONOS[nombre], "colones": 0, "dolares": 0, "esencial": 0, "pct_a": a, "pct_b": b,
                                "para": cb.PARA_QUE[nombre], "orden": 100 + i, "archivada": 0})
    moneda = {"Colones": "CRC", "Dólares": "USD"}
    s["ingresos_plan"] = [{"id": f"ing-{i}", "nombre": n, "persona_id": PERSONA[p], "moneda": moneda[m], "monto": x,
                           "meses": None, "orden": i, "activo": 1} for i, (n, p, m, x) in enumerate(cb.INGRESOS)]
    for i, (n, p, m, montos) in enumerate(cb.INGRESOS_EXTRA):
        if p is None:
            continue
        por_mes = montos if isinstance(montos, dict) else {montos[1]: montos[0]}
        s["ingresos_plan"].append({"id": f"ing-e{i}", "nombre": n, "persona_id": PERSONA[p], "moneda": moneda[m], "monto": 0,
                                   "meses": {mes(k): v for k, v in por_mes.items()}, "orden": 10 + i, "activo": 1})
    s["anuales"] = [{"id": f"anu-{i}", "concepto": c, "persona_id": PERSONA[p], "meses": {mes(k): v for k, v in m.items()}, "orden": i}
                    for i, (c, p, m) in enumerate(cb.GASTOS_ANUALES) if "escríbalo" not in c]
    auto = round(cb.AUTO["precio_usd"] * cb.TIPO_CAMBIO)
    s["proyectos"] = [{"id": f"pro-{i}", "nombre": n, "prioridad": pr, "monto": auto if x is None else x, "mes": None,
                       "apartado": 0, "orden": i} for i, (n, pr, x, _) in enumerate(cb.PROYECTOS)]
    return s


def esperado():
    """Lo que calcula el generador del libro, mes por mes."""
    meses = {}
    for m in range(1, 13):
        ingreso = cb.ingresos_del_mes(m)
        fijo = {cb.CARLOS: 0, cb.MARIA: 0}
        for fila in cb.PRESUPUESTO:
            monto, parte = cb.monto_mes(fila, m)
            fijo[cb.CARLOS] += round(monto * parte)
            fijo[cb.MARIA] += monto - round(monto * parte)
        total = sum(ingreso.values()) - sum(fijo.values())
        metas = [round(p[1] * total) for p in cb.REPARTO[:-1]]
        meses[mes(m)] = {"ingreso": sum(ingreso.values()), "disponible": total, "metas": metas + [total - sum(metas)],
                         "disponible_persona": [ingreso[p] - fijo[p] for p in (cb.CARLOS, cb.MARIA)]}
    esencial = sum(cb.monto_mes(f, 1)[0] for f in cb.PRESUPUESTO if f[4] == "Sí")
    return {"meses": meses, "reserva": cb.RESERVA_MES, "esencial": esencial,
            "semilla": cb.SEMILLA_EMERGENCIA + cb.SEMILLA_EMERGENCIA_USD * cb.TIPO_CAMBIO}


if __name__ == "__main__":
    for ruta, datos in ((APP / "semilla.json", semilla()), (APP / "pruebas" / "esperado.json", esperado())):
        ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
        print("Escrito", ruta.relative_to(APP.parent))
