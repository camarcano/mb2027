# -*- coding: utf-8 -*-
"""Genera Presupuesto_Familiar_2027.xlsx: clases de finanzas, plan por etapas,
hábitos, presupuesto 2027, balance por persona, registro mensual y metas.

Uso: python construir_presupuesto.py
"""

import sys
import json
import math
from datetime import date
from pathlib import Path

from openpyxl import Workbook
from openpyxl.formatting.rule import CellIsRule, FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.worksheet.properties import PageSetupProperties

RUTA_SALIDA = Path(__file__).with_name("Presupuesto_Familiar_2027.xlsx")

CARLOS = "Carlos Augusto"
MARIA = "María Antonieta"
ANIO = 2027
MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
NOMBRE_MES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto",
              "Septiembre", "Octubre", "Noviembre", "Diciembre"]
ETIQUETAS_MESES = [f"{m} {ANIO}" for m in MESES]
TIPO_CAMBIO = 440
MES_NORMAL, MES_PROPIEDAD = 3, 1          # abril (sin extras) y febrero (con pago de la propiedad)

# Ingresos de todos los meses: (nombre, persona, moneda, monto)
INGRESOS = [
    ("Salario neto de maestro", CARLOS, "Colones", 1_050_000),
    ("Servicios profesionales", MARIA, "Dólares", 1_500),
    ("Ingreso extra", CARLOS, "Dólares", 700),
]
# Ingresos que no llegan todos los meses: (nombre, persona, moneda, montos)
# montos = {mes: monto} para lo que se anota directamente en su mes,
# o (monto, mes previsto) para un pago único cuyo mes se escoge de una lista.
INGRESOS_EXTRA = [
    ("Alquiler de la propiedad", CARLOS, "Dólares", {2: 1_140, 8: 1_140}),
    ("Alquiler de la propiedad", MARIA, "Dólares", {2: 1_140, 8: 1_140}),
    ("Trabajo freelance (pago pendiente)", CARLOS, "Dólares", (4_500, 3)),
    ("Otro ingreso extraordinario", None, "Colones", {}),
    ("Otro ingreso extraordinario", None, "Colones", {}),
]

RESERVA_ANUAL = "Fondo de gastos anuales"
APORTE_FAMILIAR = "Aporte a familiar"
FONDO = "Fondo de emergencia"
HIJOS = "Necesidades de los hijos"
SALUD = "Fondo de salud"
PROYECTOS_META = "Bienestar y proyectos"
PENSION = "Pensión"
DISFRUTAR = "Disfrutar en familia"

# Presupuesto: (grupo, categoría, colones al mes, dólares al mes, esencial, parte de Carlos
#               [, extra de diciembre en (colones, dólares)])
# "Parte de Carlos" es la fracción del gasto que cubre él; el resto lo cubre María Antonieta.
# Los montos vienen del esbozo que hizo la familia en diciembre de 2026.
PRESUPUESTO = [
    ("Deducciones", "Cuota CCSS de María Antonieta", 29_000, 0, "Sí", 0),
    ("Deducciones", "Provisión impuesto sobre la renta", 15_000, 0, "Sí", 0),
    ("Fijos", "Alquiler", 0, 850, "Sí", 0.65),
    ("Fijos", APORTE_FAMILIAR, 0, 130, "Sí", 0.5, (0, 130)),
    ("Fijos", "Electricidad", 31_000, 0, "Sí", 0),
    ("Fijos", "Agua", 30_000, 0, "Sí", 0),
    ("Fijos", "Gas y otros servicios de la casa", 19_000, 0, "Sí", 1),
    ("Fijos", "Internet", 34_000, 0, "Sí", 1),
    ("Fijos", "Teléfonos (líneas y datos)", 30_000, 0, "Sí", 0.5),
    ("Variables", "Supermercado", 320_000, 0, "Sí", 0.6),
    ("Variables", "Panadería, mercados y frescos", 30_000, 0, "Sí", 1),
    ("Variables", "Gasolina", 100_000, 0, "Sí", 1),
    ("Variables", "Transporte de Sara (bus, tren, aplicaciones)", 42_000, 0, "Sí", 1),
    ("Variables", "Taxis y aplicaciones", 65_000, 0, "Sí", 1),
    ("Variables", "Materiales, fotocopias y gastos de la UCR", 25_000, 0, "Sí", 1),
    ("Variables", "Gastos de colegio de Carlos Alfonso", 35_000, 0, "Sí", 1),
    ("Variables", "Cursos, deportes y actividades", 25_000, 0, "Sí", 1),
    ("Variables", "Medicinas y farmacia", 40_000, 0, "Sí", 0),
    ("Variables", "Citas médicas y exámenes", 30_000, 0, "Sí", 0),
    ("Variables", "Limpieza y cuidado personal", 25_000, 0, "No", 0.7),
    ("Variables", "Mantenimiento y arreglos de la casa", 25_000, 0, "No", 0.7),
    ("Variables", "Ropa y calzado", 55_000, 0, "No", 1),
    ("Variables", "Restaurantes y comida rápida", 40_000, 0, "No", 45 / 70),
    ("Variables", "Entretenimiento, salidas y pasatiempos", 30_000, 0, "No", 45 / 70),
    ("Variables", "Mesada de Sara", 40_000, 0, "No", 0.6),
    ("Variables", "Mesada de Carlos Alfonso", 15_000, 0, "No", 0.6),
    ("Variables", "Gastos personales de los adultos", 25_000, 0, "No", 0.6),
    ("Variables", "Imprevistos", 106_800, 0, "No", 79_500 / 106_800),
    ("Reservas", RESERVA_ANUAL, None, None, "No", 1),   # se calcula con la hoja Gastos anuales
]
GRUPOS = ["Deducciones", "Fijos", "Variables", "Reservas", "Metas"]

# Metas que se reparten: (nombre, % en las etapas 1 a 3, % desde la etapa 4).
# La última recibe el ajuste de redondeo, para que cada mes cierre exacto.
REPARTO = [
    (FONDO, 0.60, 0.40),
    (HIJOS, 0.15, 0.10),
    (SALUD, 0.10, 0.10),
    (PROYECTOS_META, 0.10, 0.15),
    (PENSION, 0.00, 0.15),
    (DISFRUTAR, 0.05, 0.10),
]
NOMBRE_REPARTO = [r[0] for r in REPARTO]

# Gastos anuales: (concepto, pagado por, {mes de 1 a 12: colones})
# Los conceptos sin montos son espacio para que la familia anote los suyos.
GASTOS_ANUALES = [
    ("Marchamo, RTV y revisión técnica", CARLOS, {1: 90_000}),
    ("Mantenimiento del auto", CARLOS, {6: 120_000, 11: 120_000}),
    ("Seguro de todo riesgo del auto (renovación)", CARLOS, {12: 300_000}),
    ("Útiles, uniformes y matrícula de colegio", CARLOS, {2: 100_000}),
    ("Universidad de Sara (un semestre en mayo, otro en noviembre)", CARLOS, {5: 230_000, 11: 230_000}),
    ("Regalos y celebraciones", CARLOS, {6: 40_000, 8: 40_000, 12: 40_000}),
    ("Citas médicas y odontología", MARIA, {3: 25_000, 9: 25_000}),
    ("Chequeos médicos de la familia", CARLOS, {}),
    ("Deportes, cursos y actividades de los hijos", CARLOS, {}),
    ("Viajes y paseos en familia", CARLOS, {}),
    ("Trámites y documentos", CARLOS, {}),
    ("Reparaciones de electrodomésticos y equipo", CARLOS, {}),
    ("Otro gasto anual (escríbalo aquí)", CARLOS, {}),
    ("Otro gasto anual (escríbalo aquí)", CARLOS, {}),
    ("Otro gasto anual (escríbalo aquí)", CARLOS, {}),
]
GASTO_ANUAL_TOTAL = sum(sum(m.values()) for _, _, m in GASTOS_ANUALES)
RESERVA_MES = math.ceil(GASTO_ANUAL_TOTAL / 12 / 1000) * 1000

# Metas de bienestar y proyectos: (proyecto, prioridad, monto estimado o None para calcularlo, mes objetivo)
SIN_FECHA = "Más adelante"
PROYECTOS = [
    ("Chequeos médicos de la familia", "Alta", 300_000, SIN_FECHA),
    ("Aire acondicionado", "Media", 450_000, SIN_FECHA),
    ("Muebles para la casa", "Media", 600_000, SIN_FECHA),
    ("Vacaciones en familia", "Baja", 500_000, SIN_FECHA),
    ("Cambio del auto", "Alta", None, SIN_FECHA),
]
AUTO = {"precio_usd": 10_900, "prima_colones": 1_000_000, "cuota_usd": 250, "plazo_meses": 72}
SEMILLA_EMERGENCIA = 1_000_000
SEMILLA_EMERGENCIA_USD = 2_500
# Porción de la meta de tres meses de gasto esencial que se quiere cubrir en la etapa 3
PORCION_FONDO = 0.70
EDADES = {CARLOS: 48, MARIA: 46}
SARA = "Sara"
CARLOS_ALFONSO = "Carlos Alfonso"
PERSONAS = [CARLOS, MARIA, SARA, CARLOS_ALFONSO]
NOMBRE_CORTO = {CARLOS: "Carlos A.", MARIA: "María A.", SARA: "Sara", CARLOS_ALFONSO: "Carlos Al."}

# Renglones extra del registro de cada mes, para anotar cada gasto del día
FILAS_REGISTRO = 300
FORMAS_DE_PAGO = ["Efectivo", "Tarjeta", "Transferencia", "En línea"]

# ---------------------------------------------------------------- Posiciones

PRESUPUESTO_TODO = PRESUPUESTO + [("Metas", nombre, None, None, "No", None) for nombre in NOMBRE_REPARTO]

# Hoja Ingresos: los meses van en D:O. Hojas Presupuesto 2027 y Gastos anuales: los meses van en K:V y D:O.
COL_MES = [get_column_letter(4 + i) for i in range(12)]
COL_PRES_MES = [get_column_letter(11 + i) for i in range(12)]
P = "'Presupuesto 2027'!"

FILA_ING_MES_INI, FILA_ING_MES_FIN = 6, 6 + len(INGRESOS) - 1
FILA_EXTRA_ENC = FILA_ING_MES_FIN + 2
FILA_EXTRA_INI = FILA_EXTRA_ENC + 1
FILA_EXTRA_FIN = FILA_EXTRA_INI + len(INGRESOS_EXTRA) - 1
FILA_ING_ENC2 = FILA_EXTRA_FIN + 2
(FILA_ING_CORRIENTE, FILA_ING_EXTRA, FILA_INGRESO_TOTAL, FILA_INGRESO_CARLOS,
 FILA_INGRESO_MARIA) = range(FILA_ING_ENC2 + 1, FILA_ING_ENC2 + 6)

FILA_PRES_INI = 6
FILA_PRES_FIJOS_FIN = FILA_PRES_INI + len(PRESUPUESTO) - 1
FILA_PRES_META_INI = FILA_PRES_FIJOS_FIN + 1
FILA_PRES_META_FIN = FILA_PRES_META_INI + len(REPARTO) - 1
FILA_PRES_FIN = FILA_PRES_META_FIN
FILA_PRES_DISP_CARLOS = FILA_PRES_FIN + 1
FILA_PRES_DISP_MARIA = FILA_PRES_FIN + 2
FILA_PRES_DISP = FILA_PRES_FIN + 3
FILA_PRES_TOTAL = FILA_PRES_DISP + 1
FILA_PRES_COMPROBACION = FILA_PRES_TOTAL + 3

FILA_MES_INI = 5
FILA_MES_FIN = FILA_MES_INI + len(PRESUPUESTO_TODO) - 1
FILA_MES_TOTAL = FILA_MES_FIN + 1
FILA_MES_GRUPO_INI = FILA_MES_FIN + 4          # encabezado del resumen por grupo; grupos desde la siguiente
FILA_MES_GRUPO_FIN = FILA_MES_GRUPO_INI + len(GRUPOS)
REG_INI = FILA_MES_GRUPO_FIN + 5               # sección, nota y encabezado del registro quedan arriba
REG_FIN = REG_INI + FILAS_REGISTRO - 1
FILA_REG_ENCABEZADO = REG_INI - 1
FILA_REG_SECCION = REG_INI - 3
FILA_REG_DIAS = REG_INI - 2                    # celdas de ayuda, en la columna K (oculta)
FILA_REG_TRANSCURRIDOS = REG_INI - 1

FILA_PRES = {p[1]: FILA_PRES_INI + i for i, p in enumerate(PRESUPUESTO_TODO)}
FILA_MES = {p[1]: FILA_MES_INI + i for i, p in enumerate(PRESUPUESTO_TODO)}

FILA_ANUALES_INI = 6
FILA_ANUALES_FIN = FILA_ANUALES_INI + len(GASTOS_ANUALES) - 1
FILA_ANUALES_TOTAL = FILA_ANUALES_FIN + 1
FILA_ANUALES_SALDO = FILA_ANUALES_TOTAL + 6

# Hoja Metas
(M_SEMILLA, M_SEMILLA_USD, M_SEMILLA_TOTAL, M_ESENCIAL, M_META1, M_META3, M_PORCION, M_META_ETAPA3,
 M_META6, M_APORTE, M_FONDO_HOY) = range(5, 16)
M_PROY_ENC = 18
M_PROY_INI = M_PROY_ENC + 1
M_PROY_FIN = M_PROY_INI + 11
M_AUTO_SEC = M_PROY_FIN + 2
M_PRECIO = M_AUTO_SEC + 2
M_PRIMA, M_PRIMA_USD, M_MONTO, M_CUOTA, M_PLAZO = range(M_PRECIO + 1, M_PRECIO + 6)
M_CUOTAS, M_COSTO, M_INTERESES, M_PARTE, M_TASA, M_TASA_ANUAL = range(M_PRECIO + 6, M_PRECIO + 12)
M_SIM1_INI = M_TASA_ANUAL + 4
M_SIM2_INI = M_SIM1_INI + 7
M_TABLA_ENC = M_SIM2_INI + 6
M_TABLA_INI = M_TABLA_ENC + 1
M_TABLA_FIN = M_TABLA_INI + 11
M_REAL_ENC = M_TABLA_FIN + 3
M_REAL_INI = M_REAL_ENC + 1
M_REAL_FIN = M_REAL_INI + 11
M_PENSION_SEC = M_REAL_FIN + 2
COL_ACUM = [get_column_letter(8 + i) for i in range(len(REPARTO))]     # acumulados: H a M

# Hoja Plan
PL_ETAPA_NUM, PL_ETAPA_NOMBRE, PL_TOCA, PL_FONDO = 4, 4, 5, 6
PL_ETAPA_ENC = 8
PL_ETAPA_INI = PL_ETAPA_ENC + 1
PL_ETAPA_FIN = PL_ETAPA_INI + 4
PL_KPI_ENC = PL_ETAPA_FIN + 3
PL_KPI_INI = PL_KPI_ENC + 1
PL_KPI_FIN = PL_KPI_INI + 2
PL_REPARTO_ENC = PL_KPI_FIN + 3
PL_REPARTO_INI = PL_REPARTO_ENC + 1
PL_REPARTO_FIN = PL_REPARTO_INI + len(REPARTO) - 1
PL_REPARTO_SUMA = PL_REPARTO_FIN + 1
PL_REPARTO_AVISO1, PL_REPARTO_AVISO2 = PL_REPARTO_SUMA + 2, PL_REPARTO_SUMA + 3
PL_METAS_ENC = PL_REPARTO_AVISO2 + 3
PL_METAS_INI = PL_METAS_ENC + 1
PL_METAS_FIN = PL_METAS_INI + len(PROYECTOS) - 1
PL_PASOS_ENC = PL_METAS_FIN + 3
PL_PASOS_INI = PL_PASOS_ENC + 1
PL_PASOS_FIN = PL_PASOS_INI + 5

# Hoja Hábitos
H_ENC = 5
H_INI = H_ENC + 1
H_FIN = H_INI + 11
H_COMPLETADOS, H_RACHA, H_CON_DATOS, H_AVISO = H_FIN + 2, H_FIN + 3, H_FIN + 4, H_FIN + 5

# Hoja Clases
C_ENC = 5
C_INI = C_ENC + 1

# ---------------------------------------------------------------- Estilos y ayudas

AZUL = "1F4E79"
AMARILLO = "FFF2CC"
GRIS = "F2F2F2"
ROJO = "F8CBAD"
VERDE = "C6E0B4"
AMBAR = "FFE699"
BLANCO = "FFFFFF"
# Relleno de los avisos del formato condicional. En las reglas Excel pinta con el color de fondo (bgColor);
# con start_color el aviso se guarda, pero no se ve.
RELLENO_ROJO = PatternFill(bgColor=ROJO)
RELLENO_VERDE = PatternFill(bgColor=VERDE)
RELLENO_AMBAR = PatternFill(bgColor=AMBAR)
COLONES = '"₡"#,##0;[Red]-"₡"#,##0'
DOLARES = '"$"#,##0;[Red]-"$"#,##0'
PORCENTAJE = "0.0%"
TASA = "0.00%"
DELGADO = Side(style="thin", color="BFBFBF")
BORDE = Border(left=DELGADO, right=DELGADO, top=DELGADO, bottom=DELGADO)


def celda(ws, fila, col, valor=None, *, negrita=False, relleno=None, formato=None, alineacion="left",
          tam=11, color=None, cursiva=False):
    c = ws.cell(row=fila, column=col, value=valor)
    c.font = Font(name="Calibri", size=tam, bold=negrita, italic=cursiva, color=color)
    if relleno:
        c.fill = PatternFill("solid", start_color=relleno)
    if formato:
        c.number_format = formato
    c.alignment = Alignment(horizontal=alineacion, vertical="center", wrap_text=True)
    return c


def entrada(c):
    """Marca una celda como escribible por la familia."""
    c.fill = PatternFill("solid", start_color=AMARILLO)
    return c


def calculada(c):
    """Marca una celda que el libro llena solo."""
    c.fill = PatternFill("solid", start_color=GRIS)
    return c


def titulo(ws, texto, subtitulo=None, col_fin=4):
    """Título y subtítulo fusionados a lo ancho de la tabla, sin ajuste de texto."""
    for fila, valor, tam, estilo in ((1, texto, 18, {"negrita": True}),
                                     (2, subtitulo, 11, {"cursiva": True})):
        if valor is None:
            continue
        c = celda(ws, fila, 1, valor, tam=tam, color=AZUL if fila == 1 else "595959", **estilo)
        c.alignment = Alignment(horizontal="left", vertical="center")
        if col_fin > 1:
            ws.merge_cells(start_row=fila, start_column=1, end_row=fila, end_column=col_fin)
    ws.row_dimensions[1].height = 26


def encabezado(ws, fila, valores, col_inicio=1):
    for i, v in enumerate(valores):
        c = celda(ws, fila, col_inicio + i, v, negrita=True, color=BLANCO,
                  alineacion="center" if i else "left")
        c.fill = PatternFill("solid", start_color=AZUL)
        c.border = BORDE
    ws.row_dimensions[fila].height = 32


def seccion(ws, fila, texto, col_fin):
    celda(ws, fila, 1, texto, negrita=True, tam=12, color=AZUL)
    if col_fin > 1:
        ws.merge_cells(start_row=fila, start_column=1, end_row=fila, end_column=col_fin)
    ws.row_dimensions[fila].height = 22


def parrafo(ws, fila, texto, col_fin, alto=30):
    c = celda(ws, fila, 1, texto)
    ws.merge_cells(start_row=fila, start_column=1, end_row=fila, end_column=col_fin)
    c.alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)
    ws.row_dimensions[fila].height = alto


def alto_texto(texto, ancho_chars, alto_linea=14.5):
    """Alto aproximado de una celda con texto que se ajusta."""
    lineas = sum(max(1, -(-len(p) // ancho_chars)) for p in str(texto).split("\n"))
    return alto_linea * lineas + 8


def fila_meses(ws, fila, formula, col_inicio=4, formato=COLONES, negrita=False, relleno=None,
               total=True):
    """Escribe una fórmula por mes. `formula` recibe la letra del mes en Ingresos y en el Presupuesto."""
    for i in range(12):
        c = celda(ws, fila, col_inicio + i, formula(COL_MES[i], COL_PRES_MES[i]), formato=formato,
                  negrita=negrita, alineacion="right")
        c.border = BORDE
        if relleno:
            c.fill = PatternFill("solid", start_color=relleno)
    if total:
        primera, ultima = get_column_letter(col_inicio), get_column_letter(col_inicio + 11)
        c = celda(ws, fila, col_inicio + 12, f"=SUM({primera}{fila}:{ultima}{fila})",
                  formato=formato, negrita=True, alineacion="right")
        c.border = BORDE
        if relleno:
            c.fill = PatternFill("solid", start_color=relleno)


def borde_fila(ws, fila, col_ini, col_fin, relleno=None):
    for col in range(col_ini, col_fin + 1):
        c = ws.cell(row=fila, column=col)
        c.border = BORDE
        if relleno:
            c.fill = PatternFill("solid", start_color=relleno)


def nota_al_lado(ws, fila, texto, col_fin=7):
    celda(ws, fila, 4, texto, cursiva=True, color="595959")
    ws.merge_cells(start_row=fila, start_column=4, end_row=fila, end_column=col_fin)


def configurar_pagina(ws, horizontal=True, una_pagina=False):
    """Ajusta al ancho de una página. Con `una_pagina` se ajusta también al alto."""
    ws.page_setup.orientation = "landscape" if horizontal else "portrait"
    ws.sheet_properties.pageSetUpPr = PageSetupProperties(fitToPage=True)
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 1 if una_pagina else 0
    ws.page_margins.left = ws.page_margins.right = 0.4
    ws.page_margins.top = ws.page_margins.bottom = 0.5


def ancho(ws, columnas):
    for col, w in columnas.items():
        ws.column_dimensions[col].width = w


def filas_de_grupo(grupo):
    return [FILA_MES_INI + i for i, p in enumerate(PRESUPUESTO_TODO) if p[0] == grupo]


def agregar_lista(ws, rango, opciones):
    """Lista desplegable en un rango."""
    dv = DataValidation(type="list", allow_blank=True, formula1='"' + ",".join(opciones) + '"')
    ws.add_data_validation(dv)
    dv.add(rango)


class Formula(str):
    """Fórmula TEXT(...) que va dentro de una frase sin entrecomillar."""
    pass


def frase(*partes):
    """Fórmula que une texto fijo con celdas. Las cadenas van entre comillas; el resto son fórmulas TEXT."""
    trozos = []
    for p in partes:
        if isinstance(p, Formula):
            trozos.append(str(p))
        elif isinstance(p, str):
            trozos.append("&CHAR(10)&".join(f'"{t}"' for t in p.split("\n")))
        else:
            trozos.append(str(p))
    return "=" + "&".join(trozos)


def texto_celda(referencia, formato="#,##0"):
    return Formula(f'TEXT({referencia},"{formato}")')


def hoy_mes():
    """Mes (1 a 12) que se usa para 'lo acumulado hasta hoy'."""
    return "MAX(1,MIN(12,MONTH(TODAY())))"


# ---------------------------------------------------------------- Verificación en Python

def monto_mes(fila, mes):
    """Monto en colones de una categoría del presupuesto en un mes (1 a 12)."""
    _, _, colones, dolares, _, parte, *extra = fila
    if colones is None:                      # reserva de gastos anuales
        return RESERVA_MES, 1
    monto = colones + dolares * TIPO_CAMBIO
    if extra and mes == 12:
        monto += extra[0][0] + extra[0][1] * TIPO_CAMBIO
    return monto, parte


def ingresos_del_mes(mes):
    """Ingreso en colones de cada persona, para un mes (1 a 12)."""
    ingreso = {CARLOS: 0, MARIA: 0}
    for _, persona, moneda, monto in INGRESOS:
        ingreso[persona] += monto if moneda == "Colones" else monto * TIPO_CAMBIO
    for _, persona, moneda, montos in INGRESOS_EXTRA:
        if persona is None:
            continue
        valor = montos.get(mes, 0) if isinstance(montos, dict) else (montos[0] if montos[1] == mes else 0)
        ingreso[persona] += valor if moneda == "Colones" else valor * TIPO_CAMBIO
    return ingreso


def verificar_balance():
    """Comprueba en Python lo que el libro debe mostrar: cada mes cierra y nadie queda en negativo."""
    for columna in (1, 2):
        if abs(sum(p[columna] for p in REPARTO) - 1) > 1e-9:
            raise SystemExit("Los porcentajes del reparto deben sumar 100%.")
    for mes in range(1, 13):
        ingreso = ingresos_del_mes(mes)
        fijo = {CARLOS: 0, MARIA: 0}
        for fila in PRESUPUESTO:
            monto, parte = monto_mes(fila, mes)
            fijo[CARLOS] += round(monto * parte)
            fijo[MARIA] += monto - round(monto * parte)
        disponible = {p: ingreso[p] - fijo[p] for p in (CARLOS, MARIA)}
        if min(disponible.values()) < 0:
            raise SystemExit(f"En el mes {mes} a alguien no le alcanza para su parte fija: {disponible}")
        total = sum(disponible.values())
        for columna in (1, 2):
            if total - sum(round(p[columna] * total) for p in REPARTO[:-1]) < 0:
                raise SystemExit(f"En el mes {mes} la meta de ajuste quedaría en negativo (columna {columna}).")


def plan_python():
    """Resumen en texto del plan, para comprobar cifras al generar."""
    lineas = [f"Reserva de gastos anuales: {RESERVA_MES:,} (gasto anual {GASTO_ANUAL_TOTAL:,})"]
    for mes in range(1, 13):
        ingreso = ingresos_del_mes(mes)
        fijo = {CARLOS: 0, MARIA: 0}
        for fila in PRESUPUESTO:
            monto, parte = monto_mes(fila, mes)
            fijo[CARLOS] += round(monto * parte)
            fijo[MARIA] += monto - round(monto * parte)
        total = sum(ingreso.values()) - sum(fijo.values())
        metas = [round(p[1] * total) for p in REPARTO[:-1]] + [total - sum(round(p[1] * total) for p in REPARTO[:-1])]
        lineas.append(f"  {MESES[mes - 1]}: ingreso {sum(ingreso.values()):>10,.0f}  disponible {total:>10,.0f}  "
                      + "  ".join(f"{n.split()[0]} {m:,.0f}" for (n, _, _), m in zip(REPARTO, metas)))
    return "\n".join(lineas)


# ---------------------------------------------------------------- Textos de las clases

TEXTO_CLASE_PENSION = (
    "Pensión: el ingreso de cuando se deje de trabajar",
    ["La pensión es el ingreso que llega cuando se deja de trabajar. En Costa Rica la construye la Caja "
     "Costarricense de Seguro Social (CCSS) con las cuotas que se pagan durante la vida laboral.",
     "Los ₡29.000 que se pagan cada mes a la CCSS son seguro de salud voluntario: dan atención médica, "
     "pero no construyen pensión.",
     "Reglas vigentes (diciembre de 2026): la pensión de vejez se pide a los 65 años con 300 cuotas pagadas. "
     "Con 180 a 299 cuotas hay pensión proporcional; con menos de 180, no hay pensión de vejez.",
     "Cotizar sin falta desde ahora marca la diferencia. A los 48 y los 46 años, cotizando todos los meses "
     "desde 2027, llegarían a los 65 con 204 y 228 cuotas: el 68% y el 76% de una pensión completa.",
     "Quien trabaja por cuenta propia cotiza como trabajador independiente: 11,66% del ingreso en 2026 "
     "(12,16% desde 2029)."],
    None,
    "Primer paso, este año: entren a la plataforma en línea de la CCSS o vayan a una oficina y anoten en "
    "Metas las cuotas registradas de cada quien.")


# Cómo se maneja el dinero en casa. El libro y las páginas web dicen lo mismo.
EN_CASA = [
    "El libro dice la parte de cada quien",
    "Cada uno sabe cuánto le toca cubrir y cuánto apartar en el mes.",
    "El registro manda",
    "Para saber en qué se fue el dinero se mira la hoja del mes, que trae cada gasto con su categoría. Lo "
    "anotado es lo que cuenta.",
    "Ahorro primero",
    "El día de pago, los dos padres sirven cada lugar: lo de la casa, el fondo, las metas y lo "
    "propio de cada quien. Cada parte queda en su lugar, sin mezclar. En la reunión se mira "
    "cuánto fue a cada lugar.",
]

# Cómo se aplica cada lección en casa (una por lección, en el mismo orden)
EN_CASA_CLASE = [
    "cada quien abre su hoja Mi mes y revisa su ingreso y lo que le toca cubrir.",
    "cada quien cierra su saldo en ₡0. Se ve en la hoja Mi mes y en Balance por persona.",
    "el domingo se pasan al registro los recibos de la semana. Ahí queda cada gasto con su categoría.",
    "el día que llega un ingreso extraordinario, quien lo recibe lo anota en Ingresos y se reparte ese mismo día.",
    "quien se sorprende con un gasto lo anota ese mismo día en Gastos anuales: la próxima vez ya está reservado.",
    "el fondo se llena el día de pago, cuando los dos padres sirven cada lugar por separado.",
    "ninguna deuda nueva sin pasar por la reunión del mes.",
    "las metas de bienestar se deciden en la reunión; el monto y el mes se escriben en Plan.",
    "cada quien averigua sus cuotas en la CCSS y las anota en Metas.",
    "en la reunión se miran el Resumen y el Balance por persona. Cada quien cuenta cómo le fue en el mes.",
]

# Páginas web que acompañan al libro (en la misma carpeta). Se generan con construir_web.py.
PAGINAS_WEB = [
    ("Curso_de_finanzas.html", "Curso de finanzas",
     "las diez lecciones en diapositivas, con ejercicios corregidos al momento. Cada quien avanza a su "
     "ritmo; Sara y Carlos Alfonso tienen su propia ruta con la mesada."),
    ("Presentacion_en_familia.html", "Presentación en familia",
     "las mismas lecciones para verlas los cuatro juntos y conversar cada una."),
    ("Practica_con_simuladores.html", "Práctica con simuladores",
     "juegos para repartir a cero, llenar el colchón, ver el interés compuesto y clasificar gastos rápido."),
]


def clases():
    """(título, ideas, ejemplo, ejercicio) de cada lección."""
    disponible = f"{P}${COL_PRES_MES[MES_NORMAL]}${FILA_PRES_DISP}"
    disponible_prop = f"{P}${COL_PRES_MES[MES_PROPIEDAD]}${FILA_PRES_DISP}"
    grupos = f"{P}$A${FILA_PRES_INI}:$A${FILA_PRES_FIJOS_FIN}"
    montos = f"{P}$F${FILA_PRES_INI}:$F${FILA_PRES_FIJOS_FIN}"
    obligaciones = (f'SUMIF({grupos},"Deducciones",{montos})+SUMIF({grupos},"Fijos",{montos})'
                    f'+SUMIF({grupos},"Variables",{montos})')
    fila = {n: FILA_PRES[n] for n in NOMBRE_REPARTO}
    fondo_antes = texto_celda(f"{P}${COL_PRES_MES[MES_NORMAL]}${fila[FONDO]}")
    fondo_prop = texto_celda(f"{P}${COL_PRES_MES[MES_PROPIEDAD]}${fila[FONDO]}")
    acum_proyectos = texto_celda(f"SUM({P}${COL_PRES_MES[0]}${fila[PROYECTOS_META]}:"
                                 f"${COL_PRES_MES[11]}${fila[PROYECTOS_META]})")
    # El formato de TEXT no lleva comillas (por ejemplo "$"#,##0): dentro de una fórmula la rompería.
    # El signo de dólares va en el texto fijo.
    dll = "#,##0"
    ejemplo_pension = frase("Con la regla de la etapa 4, 'Pensión' recibiría ₡",
                            texto_celda(f"Plan!$E${PL_REPARTO_INI + NOMBRE_REPARTO.index(PENSION)}"),
                            " en un mes normal.")
    lecciones = [
        ("Lo que entra y lo que sale",
         ["Todo empieza con dos preguntas: ¿cuánto dinero entra de verdad y en qué se va?",
          "Lo que entra de verdad es lo que llega a las manos, no lo que dice el papel. Por eso el libro usa "
          "el salario neto y lo que queda de los servicios profesionales.",
          "Lo que se va se divide en tres: obligaciones (hay que pagarlas sí o sí), reservas (gastos que ya "
          "sabemos que van a llegar, aunque no sea este mes) y metas (el dinero que se queda en la familia)."],
         frase("En un mes normal entran ", texto_celda(f"Ingresos!{COL_MES[MES_NORMAL]}{FILA_INGRESO_TOTAL}"),
               ". Obligaciones: ", texto_celda(f"{obligaciones}"), ". Reserva para gastos anuales: ",
               texto_celda(f"{P}$F${FILA_PRES[RESERVA_ANUAL]}"), ". Queda para las metas: ",
               texto_celda(disponible), "."),
         "Abran Presupuesto 2027 y cambien una cifra, por ejemplo el supermercado. Vuelvan a la fila "
         "'Dinero disponible para repartir'. ¿Subió o bajó?"),
        ("Presupuesto a cero: cada colón con nombre",
         ["Presupuesto a cero no significa gastarse todo. Significa que cada colón tiene un trabajo antes "
          "de que empiece el mes, y que el mes cierra en ₡0: ni sobra dinero sin nombre ni falta.",
          "El dinero sin nombre es el que se pierde. Por eso lo que sobra se reparte el mismo día con una "
          "regla fija.",
          "La regla está en la hoja Plan: porcentajes que se deciden una vez y el libro aplica todos los meses.",
          "En cada gasto está anotada la parte que cubre cada persona. En Balance por persona el saldo de "
          "cada quien debe dar ₡0."],
         frase("Mes normal: ", texto_celda(disponible), " para repartir. Con la regla de hoy, el fondo de "
               "emergencia recibe ", fondo_antes, ". En febrero, con el pago de la propiedad, hay ",
               texto_celda(disponible_prop), " y el fondo recibe ", fondo_prop, ": en un solo mes avanza "
               "lo de varios."),
         "Vayan a Plan y muevan un porcentaje, sin pasar de 100%. Vuelvan a Presupuesto 2027 y miren cómo "
         "cambian las filas de Metas."),
        ("El registro sin esfuerzo",
         ["El control no se logra con fuerza de voluntad. Se logra con un método tan corto que no cuesta.",
          "Paso 1, al momento: foto del recibo o del cobro con el celular. Todavía no se anota nada.",
          "Paso 2, el domingo, 15 minutos: pasar las fotos a la hoja del mes. Cada línea lleva fecha, qué "
          "fue, categoría, quién pagó y monto.",
          "Paso 3: una línea incompleta se pinta en rojo. Es un aviso amable, no un castigo: se completa y listo.",
          "Una semana fallida no reinicia nada. Se retoma el domingo siguiente."],
         frase("Cada hoja mensual cuenta arriba las líneas completas y, junto al registro, los días con "
               "gastos anotados. La meta es anotar 9 de cada 10 días."),
         "Anoten hoy tres gastos de esta semana en la hoja del mes en curso. Vean cómo cambia la columna "
         "'Real' de su categoría."),
        ("Ingresos que no llegan todos los meses",
         ["Hay dos clases de ingreso: el corriente, que llega todos los meses, y el extraordinario: el "
          "trabajo freelance, el alquiler de la propiedad, los bonos.",
          "El error más común es contar el extraordinario como si llegara siempre, y gastarlo antes de que "
          "llegue.",
          "Regla: un ingreso extraordinario no se incluye en el gasto del mes hasta que llega. Cuando llega, "
          "se reparte ese mismo día con la regla de la hoja Plan.",
          "Los servicios profesionales y los alquileres también tienen obligaciones con Hacienda. Por eso "
          "cada mes se aparta una provisión de impuesto: para que la declaración no sea una sorpresa.",
          "Tabla 2026 para quien factura servicios profesionales: no se paga impuesto hasta ₡520.333 al mes; "
          "del excedente se paga 10% (15%, 20% y 25% en los tramos siguientes). Los alquileres pagan un 15%.",
          "También se puede crecer por el lado de lo que entra. Un ingreso extra constante, como un trabajo "
          "freelance, rinde mucho más cuando lo que sale ya está controlado."],
         frase("En ", ANIO, " lo corriente suma ", texto_celda(f"Ingresos!$R${FILA_ING_CORRIENTE}"),
               " y lo extraordinario (propiedad y freelance) ", texto_celda(f"Ingresos!$R${FILA_ING_EXTRA}"),
               "."),
         "Cuando sepan el mes del pago freelance, escríbanlo en Ingresos, en la celda amarilla 'Mes en que "
         "llega'. Miren cómo cambia ese mes."),
        ("Los gastos que sorprenden",
         ["No existen gastos sorpresa: existen gastos anuales que no se reservaron.",
          "Método: se suma todo lo que se paga una o dos veces al año, se divide entre 12 y se aparta esa "
          "cifra cada mes. Es como pagar el seguro poco a poco, aunque venza en diciembre.",
          "Cada vez que algo sorprenda, se anota en Gastos anuales. La reserva del mes se recalcula sola.",
          "Los imprevisos de verdad, los que no tienen fecha posible, se pagan del fondo de emergencia y el "
          "retiro se anota en Metas."],
         frase("Gastos anuales de ", ANIO, ": ", texto_celda(f"'Gastos anuales'!$C${FILA_ANUALES_TOTAL}"),
               ", es decir ", texto_celda(f"{P}$F${FILA_PRES[RESERVA_ANUAL]}"),
               " apartados cada mes. Sin esa reserva, mayo y diciembre romperían el mes."),
         "Piensen en los últimos tres gastos que los tomaron por sorpresa y anótenlos en los renglones libres "
         "de Gastos anuales, con su mes."),
        ("El fondo de emergencia",
         ["El fondo de emergencia es dinero guardado para lo que no se puede prever: perder un ingreso, una "
          "emergencia médica, una reparación urgente de la casa o del auto.",
          "¿De cuánto? Se mide en meses de gasto esencial, no en un monto fijo. Primera meta: 1 mes. "
          "Segunda: 3 meses. Tercera: 6 meses.",
          "¿Dónde? En un lugar seguro, que se pueda usar en uno o dos días y apartado del dinero del gasto "
          "diario. No es dinero para invertir: su trabajo es estar disponible.",
          "Se construye por etapas y cada etapa se celebra."],
         frase("El gasto esencial de la familia es de ", texto_celda(f"Metas!$B${M_ESENCIAL}"),
               " al mes. Un mes: ", texto_celda(f"Metas!$B${M_META1}"), ". Tres meses: ",
               texto_celda(f"Metas!$B${M_META3}"), ". Seis meses: ", texto_celda(f"Metas!$B${M_META6}"),
               ". La semilla de ", texto_celda(f"Metas!$B${M_SEMILLA_TOTAL}"), " ya cubre más de un mes."),
         "Lean la lista 'Qué es una emergencia' en la hoja Plan y agreguen o quiten una situación propia."),
        ("Intereses e interés compuesto",
         ["Interés es el precio del dinero. Cuando se pide prestado, se paga; cuando se guarda, se recibe.",
          "Interés compuesto quiere decir que los intereses también ganan intereses. Con las deudas juega en "
          "contra; con el ahorro, a favor. Lo que más pesa es el tiempo.",
          "Una cuota pequeña puede esconder un costo grande. Siempre se pregunta: ¿cuánto pago en total?",
          "Por eso el orden es primero el colchón y después invertir: el dinero invertido no debe ser el que "
          "se necesita para una emergencia.",
          "Referencia de diciembre de 2026: las cuentas de ahorro pagan entre 0,3% y 1,5% al año y los "
          "certificados a plazo en colones, entre 2,2% y 4,65%. La meta de inflación del Banco Central es 3%: "
          "ahorrar por debajo de eso pierde poder de compra."],
         frase("Ejemplo de deuda: un auto de $", texto_celda(f"Metas!$B${M_PRECIO}", dll), ", con una prima de ",
               texto_celda(f"Metas!$B${M_PRIMA}", "₡#,##0"), " y en "
               f"{AUTO['plazo_meses']} cuotas de $", texto_celda(f"Metas!$B${M_CUOTA}", dll),
               " (todo pasado a dólares), cuesta en total $", texto_celda(f"Metas!$B${M_COSTO}", dll),
               ", o sea $",
               texto_celda(f"Metas!$B${M_INTERESES}", dll), " de intereses.\nEjemplo de ahorro: ₡100.000 al "
               "mes durante 10 años, a un 3% anual (dentro del rango de los certificados a plazo de los "
               "bancos estatales en diciembre de 2026): se aportan "
               "₡1.200.000 y hay ", texto_celda("FV(0.03/12,120,-100000)"), "."),
         "En Metas, en la calculadora del auto, cambien el plazo de 72 a 48 meses y comparen los intereses."),
        ("Metas con monto y fecha",
         ["Una meta sin monto ni fecha es un deseo. Con monto y fecha es un plan.",
          "Fórmula: (lo que cuesta, menos lo que ya se tiene) dividido entre los meses que faltan. Ese es "
          "el dinero que hay que apartar cada mes.",
          "Se ordenan por prioridad: primero lo que protege (salud, chequeos), después lo que mejora la vida "
          "(muebles, aire acondicionado), luego lo que se disfruta (vacaciones).",
          "Una compra grande, como el auto, se decide cuando el colchón de tres meses está completo. Nunca "
          "se paga con el fondo de emergencia."],
         frase("Con la regla de hoy, 'Bienestar y proyectos' recibe ",
               texto_celda(f"{P}${COL_PRES_MES[MES_NORMAL]}${fila[PROYECTOS_META]}"),
               " en un mes normal y ", acum_proyectos, " en todo el año."),
         "En Plan, llenen el monto y el mes de una de las metas de bienestar y miren su 'Estado'. Si dice "
         "'Falta': ¿más tiempo, un monto menor o más prioridad?"),
        (TEXTO_CLASE_PENSION[0], TEXTO_CLASE_PENSION[1],
         TEXTO_CLASE_PENSION[2] or ejemplo_pension, TEXTO_CLASE_PENSION[3]),
        ("La reunión familiar y la racha",
         ["El presupuesto se decide una vez y se cuida cada mes. La reunión es ese momento: 20 minutos, el "
          "último domingo del mes. En los cinco minutos de cifras se mira cuánto fue a cada lugar.",
          "Primero se mira lo que sí salió. Después lo que se pasó. Al final se toma una sola decisión para "
          "el mes que viene.",
          "La racha cuenta los meses seguidos en que se cumplieron los cuatro hábitos. Si se rompe, lo "
          "andado no se borra.",
          "Dos meses seguidos sin completar no es un fracaso. Es la señal de que el método pesa demasiado "
          "para la vida real: se simplifica."],
         frase("Una reunión de 20 minutos al mes son cuatro horas al año. Es todo el tiempo que pide este "
               "plan."),
         "Agenden la primera reunión y síganla con el guion de la hoja Hábitos."),
    ]
    # Cada lección cierra con la forma de aplicarla en casa
    return [(n, ideas + ["En casa: " + EN_CASA_CLASE[i]], e, ej)
            for i, (n, ideas, e, ej) in enumerate(lecciones)]


# ---------------------------------------------------------------- Inicio

def hoja_inicio(wb):
    ws = wb.active
    ws.title = "Inicio"
    ws.sheet_view.showGridLines = False
    ancho(ws, {c: 14 for c in "ABCDEFGH"})
    titulo(ws, f"Presupuesto familiar {ANIO}",
           "Carlos Augusto, María Antonieta, Sara y Carlos Alfonso", col_fin=8)
    etapa = (f'=IF(Plan!$B${PL_ETAPA_NUM}=0,"¡Las cinco etapas están cumplidas!",'
             f'INDEX(Plan!$A${PL_ETAPA_INI}:$A${PL_ETAPA_FIN},Plan!$B${PL_ETAPA_NUM}))')
    fondo_hoy = f"Metas!$B${M_FONDO_HOY}"

    fila = 4
    seccion(ws, fila, "Dónde estamos hoy (se llena solo)", 8)
    tarjetas = [
        ("Etapa actual", etapa, None, None),
        ("Fondo de emergencia", f"={fondo_hoy}", COLONES,
         f'="Cubre la meta de la etapa 3 en un "&TEXT({fondo_hoy}/Metas!$B${M_META_ETAPA3},"0%")'),
        ("Meses seguidos con los hábitos en verde", f"=Hábitos!$D${H_RACHA}", "0",
         "Se cuentan en la hoja Hábitos"),
        # El total en la cifra; en la nota, cuántas lleva cada quien
        ("Lecciones terminadas, de " + str(len(clases())),
         f'=COUNTIF(Clases!${get_column_letter(6)}${C_INI}:${get_column_letter(5 + len(PERSONAS))}${C_FIN},"Sí")',
         "0", "=" + "&\"  ·  \"&".join(
             f'"{NOMBRE_CORTO[p]}: "&COUNTIF(Clases!${get_column_letter(6 + k)}${C_INI}:'
             f'${get_column_letter(6 + k)}${C_FIN},"Sí")' for k, p in enumerate(PERSONAS))),
    ]
    for nombre, valor, formato, nota in tarjetas:
        fila += 1
        celda(ws, fila, 1, nombre)
        ws.merge_cells(start_row=fila, start_column=1, end_row=fila, end_column=4)
        es_dinero = formato == COLONES
        celda(ws, fila, 5, valor, formato=formato, negrita=True,
              alineacion="right" if es_dinero else "left").border = BORDE
        celda(ws, fila, 6, nota, cursiva=True, color="595959")
        ws.merge_cells(start_row=fila, start_column=6, end_row=fila, end_column=8)
        # Con cuatro nombres la nota necesita dos renglones
        ws.row_dimensions[fila].height = 40 if "Lecciones" in nombre else 22

    fila += 2
    seccion(ws, fila, "Las seis metas: porcentaje y dinero apartado hasta hoy", 8)
    fila += 1
    encabezado(ws, fila, ["Meta", "", "", "", "% que se aplica", "Apartado hasta hoy", "Meta", "Avance"])
    ws.merge_cells(start_row=fila, start_column=1, end_row=fila, end_column=4)
    fila += 1
    primera = fila
    for i, (nombre, _, _) in enumerate(REPARTO):
        f = fila + i
        celda(ws, f, 1, nombre)
        ws.merge_cells(start_row=f, start_column=1, end_row=f, end_column=4)
        celda(ws, f, 5, f"=Plan!$D${PL_REPARTO_INI + i}", formato="0%", negrita=True,
              alineacion="right").border = BORDE
        acum = f"INDEX(Metas!$H${M_REAL_INI}:$M${M_REAL_FIN},{hoy_mes()},{i + 1})"
        celda(ws, f, 6, f"={acum}", formato=COLONES, negrita=True, alineacion="right").border = BORDE
        meta = f"=Metas!$B${M_META_ETAPA3}" if nombre == FONDO else None
        celda(ws, f, 7, meta, formato=COLONES, alineacion="right").border = BORDE
        celda(ws, f, 8, f'=IF(G{f}="","",F{f}/G{f})', formato="0%", negrita=nombre == FONDO,
              alineacion="right").border = BORDE
    ws.conditional_formatting.add(f"H{primera}:H{primera}",
                                  CellIsRule(operator="greaterThanOrEqual", formula=["1"], fill=RELLENO_VERDE))

    fila += len(REPARTO) + 2
    seccion(ws, fila, f"Un mes normal, en resumen ({NOMBRE_MES[MES_NORMAL]})", 8)
    grupos = f"{P}$A${FILA_PRES_INI}:$A${FILA_PRES_FIJOS_FIN}"
    montos = f"{P}$F${FILA_PRES_INI}:$F${FILA_PRES_FIJOS_FIN}"
    resumen = [
        ("Ingreso total", f"=Ingresos!{COL_MES[MES_NORMAL]}{FILA_INGRESO_TOTAL}", True),
        ("Obligaciones (deducciones, gastos fijos y variables)",
         f'=SUMIF({grupos},"Deducciones",{montos})+SUMIF({grupos},"Fijos",{montos})'
         f'+SUMIF({grupos},"Variables",{montos})', False),
        ("Reserva para gastos anuales", f'=SUMIF({grupos},"Reservas",{montos})', False),
        ("Dinero disponible para repartir entre las metas", f"={P}$F${FILA_PRES_DISP}", True),
    ]
    for nombre, formula, negrita in resumen:
        fila += 1
        celda(ws, fila, 1, nombre)
        ws.merge_cells(start_row=fila, start_column=1, end_row=fila, end_column=4)
        celda(ws, fila, 5, formula, formato=COLONES, negrita=negrita, alineacion="right").border = BORDE

    fila += 2
    seccion(ws, fila, "Los pasos de esta etapa", 8)
    columnas_paso = "BDF"
    for col in columnas_paso:
        fila += 1
        formula = (f'=IF(Plan!$B${PL_ETAPA_NUM}=0,Plan!${col}${PL_PASOS_FIN},'
                   f'INDEX(Plan!${col}${PL_PASOS_INI}:${col}${PL_PASOS_FIN - 1},Plan!$B${PL_ETAPA_NUM}))')
        parrafo(ws, fila, formula, 8, alto=22)

    fila += 2
    seccion(ws, fila, "Leyenda", 8)
    fila += 1
    celda(ws, fila, 1, "Aquí se escribe", relleno=AMARILLO, negrita=True).border = BORDE
    celda(ws, fila, 3, "Se calcula solo: no escribir", relleno=GRIS, negrita=True).border = BORDE
    ws.merge_cells(start_row=fila, start_column=3, end_row=fila, end_column=4)
    ws.row_dimensions[fila].height = 22

    bloques = [
        ("Cómo funciona el libro", [
            "1. Clases: diez lecciones cortas, en orden. Cada una trae un ejemplo con el dinero de la familia "
            "y un ejercicio de cinco minutos.",
            "2. Plan: las etapas del camino, la regla para repartir el dinero disponible, las metas con monto "
            "y fecha y la lista de qué es una emergencia.",
            "3. Ingresos: lo que llega todos los meses y lo que no (alquiler de la propiedad, trabajo "
            "freelance), por persona y moneda. El tipo de cambio está en una sola celda.",
            f"4. Presupuesto 2027: cada categoría tiene su monto y la parte que cubre cada persona. Lo que "
            f"sobra después de las obligaciones y de la reserva se reparte entre las metas.",
            "5. Balance por persona: ingreso menos lo asignado, en cada mes y en el año. Los saldos deben dar ₡0.",
            f"6. Cada mes tiene su hoja (Ene-{ANIO} a Dic-{ANIO}), con {len(PRESUPUESTO_TODO)} categorías y un "
            f"registro de {FILAS_REGISTRO} líneas. Ahí se anota cada gasto con su categoría, quién lo pagó y "
            "el monto. La columna Real menos plan se llena sola.",
            "7. Hábitos: los cuatro hábitos del mes, la racha y el guion de la reunión.",
            "8. Metas, Gastos anuales y Resumen muestran el avance del año.",
            "9. Mi mes: cada quien elige su nombre y ve su parte del mes: lo que le toca cubrir, lo que ha "
            "anotado y lo que le toca apartar.",
            "10. Mesadas: el plan y el registro de la mesada de cada hijo, con el mismo método.",
        ] + [(f"{11 + k}. {titulo} (archivo {archivo}): {desc}", archivo)
             for k, (archivo, titulo, desc) in enumerate(PAGINAS_WEB)]),
        ("Supuestos que puede corregir (celdas amarillas)", [
            f"Tipo de cambio: ₡{TIPO_CAMBIO:,} por dólar (celda B3 de Ingresos).",
            "Gastos: son los del esbozo que hizo la familia. Siguen siendo provisionales hasta tener el "
            "registro real de enero.",
            "Provisión de impuesto sobre la renta de María Antonieta: ₡15.000 al mes. Referencia 2026: con "
            "₡660.000 al mes no se paga hasta ₡520.333 y del excedente se paga 10% (unos ₡14.000 antes de "
            "restar gastos). El alquiler de la propiedad paga además un 15%: confírmelo con un contador.",
            "Alquiler de la propiedad y trabajo freelance están anotados como montos que llegan completos a "
            "las manos. Si tienen algún descuento, pónganlos netos.",
            "El mes del pago freelance está puesto en marzo por ser el último del primer trimestre. Se "
            "cambia en Ingresos.",
            "Los montos de las metas de bienestar (chequeos, aire acondicionado, muebles, vacaciones) son "
            "estimaciones para arrancar: faltan cotizaciones reales.",
        ]),
        ("Reglas de dinero de la familia", [
            f"1. {EN_CASA[0]}. Cada uno sabe cuánto le toca cubrir y cuánto apartar en el mes.",
            f"2. {EN_CASA[2]}. Para saber en qué se fue el dinero se mira la hoja del mes, que trae cada gasto "
            "con su categoría.",
            "3. Ahorro primero: el día de pago, los dos padres sirven cada lugar, sin mezclar, y cada "
            "quien aparta lo de sus metas y marca su casilla en Hábitos.",
            "4. Todo ingreso que no es de todos los meses (freelance, alquiler de la propiedad, bonos) se "
            "reparte el mismo día que llega, con la regla de la hoja Plan: cada parte directa a su "
            "lugar.",
            "5. El fondo de emergencia solo se usa para lo que está en la lista 'Qué es una emergencia'. "
            "Cada retiro se anota en Metas.",
            "6. Los gastos en dólares se pagan con ingresos en dólares.",
            "7. Ninguna deuda nueva hasta tener el colchón de tres meses. Una compra grande se decide en la "
            "reunión del mes.",
            "8. Toda compra mayor a ₡50.000 espera 48 horas y necesita el acuerdo de ambos.",
            "9. Reunión de 20 minutos el último domingo de cada mes, con el guion de la hoja Hábitos. Se miran "
            "las cifras del libro: cuánto fue a cada lugar, el Resumen y el Balance por persona.",
            f"10. {SARA} recibe su mesada cada mes y {CARLOS_ALFONSO} cada semana, ligada a sus "
            "responsabilidades. El plan y el registro de los dos van en la hoja Mesadas.",
            "11. Si un mes sale en déficit, el ajuste sale de salidas y ropa, nunca del fondo de emergencia.",
            "12. Cada gasto que sorprende se anota en Gastos anuales, para que la próxima vez esté reservado.",
        ]),
        ("Primer mes", [
            "1. Leer las clases 1 a 3 y hacer sus ejercicios. También están en la página web Curso de "
            "finanzas, para hacerlas en el celular.",
            "2. Anotar los gastos con el método de la Clase 3: foto al momento y, el domingo, al registro.",
            "3. Confirmar que la semilla del fondo de emergencia está apartada y anotada en Metas.",
            "4. Abrir la hoja Mi mes, elegir el nombre y comprobar que el saldo da ₡0.",
            "5. Último domingo: primera reunión familiar, con el guion de Hábitos.",
            f"6. El 1 de febrero: ajustar el presupuesto con el gasto real de enero.",
        ]),
    ]
    for nombre, textos in bloques:
        fila += 2
        seccion(ws, fila, nombre, 8)
        for item in textos:
            # Un elemento (texto, archivo) lleva un enlace a una página web que está en la misma carpeta
            texto, archivo = item if isinstance(item, tuple) else (item, None)
            fila += 1
            parrafo(ws, fila, texto, 8, alto=alto_texto(texto, 118))
            if archivo:
                c = ws.cell(row=fila, column=1)
                c.hyperlink = archivo
                c.font = Font(name="Calibri", size=11, color="0563C1", underline="single")
    configurar_pagina(ws, horizontal=False)
    return ws


# ---------------------------------------------------------------- Ingresos

def hoja_ingresos(wb):
    ws = wb.create_sheet("Ingresos")
    ancho(ws, {"A": 36, "B": 20, "C": 12, "P": 17, "Q": 18, "R": 14})
    for i in range(4, 16):
        ws.column_dimensions[get_column_letter(i)].width = 12.5
    titulo(ws, f"Ingresos {ANIO}", "Celdas amarillas: aquí se cambian los montos y el tipo de cambio",
           col_fin=18)
    celda(ws, 3, 1, "Tipo de cambio (colones por dólar)", negrita=True)
    entrada(celda(ws, 3, 2, TIPO_CAMBIO, formato="#,##0.00", alineacion="right", negrita=True))

    def fila_ingreso(f, por_mes, total):
        for j in range(12):
            c = celda(ws, f, 4 + j, por_mes(j), formato="#,##0", alineacion="right")
            c.border = BORDE
        celda(ws, f, 18, total, formato="#,##0", negrita=True, alineacion="right").border = BORDE

    encabezado(ws, 5, ["Ingreso de todos los meses", "Persona", "Moneda"] + ETIQUETAS_MESES + ["", "", "Total 2027"])
    for i, (nombre, persona, moneda, monto) in enumerate(INGRESOS):
        f = FILA_ING_MES_INI + i
        for col, valor in ((1, nombre), (2, persona), (3, moneda)):
            celda(ws, f, col, valor).border = BORDE
        fila_ingreso(f, lambda j: monto, f"=SUM(D{f}:O{f})")
        for j in range(12):
            entrada(ws.cell(row=f, column=4 + j))

    seccion(ws, FILA_EXTRA_ENC - 1, "Ingresos que no llegan todos los meses", 18)
    encabezado(ws, FILA_EXTRA_ENC,
               ["Ingreso extraordinario", "Persona", "Moneda"] + ETIQUETAS_MESES
               + ["Mes en que llega", "Monto (una sola vez)", "Total 2027"])
    for i, (nombre, persona, moneda, montos) in enumerate(INGRESOS_EXTRA):
        f = FILA_EXTRA_INI + i
        for col, valor in ((1, nombre), (2, persona), (3, moneda)):
            c = celda(ws, f, col, valor, alineacion="left" if col == 1 else "center")
            (entrada if col > 1 else lambda c: c)(c).border = BORDE
        if isinstance(montos, dict):
            fila_ingreso(f, lambda j: montos.get(j + 1), f"=SUM(D{f}:O{f})")
            for j in range(12):
                entrada(ws.cell(row=f, column=4 + j))
        else:
            monto, mes = montos
            # El mes se escoge una sola vez, en la columna P; los demás meses quedan vacíos
            fila_ingreso(f, lambda j, f=f: f'=IF($P{f}={COL_MES[j]}${FILA_EXTRA_ENC},$Q{f},"")',
                         f"=SUM(D{f}:O{f})")
            for j in range(12):
                calculada(ws.cell(row=f, column=4 + j))
            # La celda del mes trae la misma etiqueta que el encabezado del mes, porque se comparan
            entrada(celda(ws, f, 16, ETIQUETAS_MESES[mes - 1], alineacion="center"))
            ws.cell(row=f, column=16).border = BORDE
            entrada(celda(ws, f, 17, monto, formato="#,##0", alineacion="right")).border = BORDE
    agregar_lista(ws, f"B{FILA_EXTRA_INI}:B{FILA_EXTRA_FIN}", [CARLOS, MARIA])
    agregar_lista(ws, f"C{FILA_EXTRA_INI}:C{FILA_EXTRA_FIN}", ["Colones", "Dólares"])
    agregar_lista(ws, f"P{FILA_EXTRA_INI}:P{FILA_EXTRA_FIN}", ETIQUETAS_MESES)
    parrafo(ws, FILA_EXTRA_FIN + 1,
            "El alquiler de la propiedad va en dos renglones, mitad y mitad: si cambia el monto, cámbielo en "
            "los dos. El pago freelance tiene una sola casilla para el mes: escoja de la lista el mes en que "
            "se espera. Los renglones libres son para cualquier otro ingreso: escriba el monto en el mes en "
            "que llega y escoja la persona.", 18, alto=44)

    encabezado(ws, FILA_ING_ENC2, ["Ingreso en colones", "", ""] + ETIQUETAS_MESES + ["Total 2027"])
    tablas = ((FILA_ING_MES_INI, FILA_ING_MES_FIN), (FILA_EXTRA_INI, FILA_EXTRA_FIN))

    def suma(moneda, primera, fin, c):
        return f'SUMIF($C${primera}:$C${fin},"{moneda}",{c}${primera}:{c}${fin})'

    def por_persona(persona, c):
        trozos = []
        for primera, fin in tablas:
            rango_persona, rango_moneda, rango = (f"$B${primera}:$B${fin}", f"$C${primera}:$C${fin}",
                                                  f"{c}${primera}:{c}${fin}")
            trozos.append(f'SUMIFS({rango},{rango_persona},"{persona}",{rango_moneda},"Colones")')
            trozos.append(f'SUMIFS({rango},{rango_persona},"{persona}",{rango_moneda},"Dólares")*$B$3')
        return "+".join(trozos)

    filas = [
        (FILA_ING_CORRIENTE, "De todos los meses", lambda c, pc: "=" + "+".join(
            f"{suma('Colones', a, b, c)}+{suma('Dólares', a, b, c)}*$B$3" for a, b in tablas[:1])),
        (FILA_ING_EXTRA, "Extraordinarios", lambda c, pc: "=" + "+".join(
            f"{suma('Colones', a, b, c)}+{suma('Dólares', a, b, c)}*$B$3" for a, b in tablas[1:])),
        (FILA_INGRESO_TOTAL, "Ingreso total", lambda c, pc: f"={c}{FILA_ING_CORRIENTE}+{c}{FILA_ING_EXTRA}"),
        (FILA_INGRESO_CARLOS, f"Ingreso de {CARLOS}", lambda c, pc: "=" + por_persona(CARLOS, c)),
        (FILA_INGRESO_MARIA, f"Ingreso de {MARIA}", lambda c, pc: "=" + por_persona(MARIA, c)),
    ]
    for f, nombre, formula in filas:
        resaltado = f >= FILA_INGRESO_TOTAL
        celda(ws, f, 1, nombre, negrita=resaltado)
        relleno = GRIS if resaltado else None
        fila_meses(ws, f, formula, negrita=resaltado, relleno=relleno, total=False)
        # El total del año va debajo de los totales de las tablas de arriba (columna R)
        celda(ws, f, 18, f"=SUM(D{f}:O{f})", formato=COLONES, negrita=True, alineacion="right",
              relleno=relleno).border = BORDE
    ws.freeze_panes = "D6"
    configurar_pagina(ws)
    return ws


# ---------------------------------------------------------------- Presupuesto 2027

def hoja_presupuesto(wb):
    ws = wb.create_sheet("Presupuesto 2027")
    ancho(ws, {"A": 14, "B": 34, "C": 15, "D": 14, "E": 10, "F": 15, "G": 12, "H": 15, "I": 16, "J": 11,
               "W": 16, "X": 17, "Y": 14, "Z": 14})
    for i in range(11, 23):
        ws.column_dimensions[get_column_letter(i)].width = 12.5
    titulo(ws, f"Presupuesto {ANIO}",
           "Celdas amarillas: aquí se cambian los montos y la parte que cubre cada persona", col_fin=22)
    encabezado(ws, 5, ["Grupo", "Categoría", "Gasto en colones (₡)", "Gasto en dólares ($)",
                       "Esencial", "Total al mes (₡)", "Parte de Carlos", "Aporte de Carlos (₡)",
                       "Aporte de María Antonieta (₡)", "% del ingreso"] + MESES
               + ["Aporte de Carlos en 2027", "Aporte de María Antonieta en 2027",
                  "Extra de diciembre (₡)", "Extra de diciembre ($)"])
    ingreso_mes = f"Ingresos!${COL_MES[0]}${FILA_INGRESO_TOTAL}"
    fijos = f"$G${FILA_PRES_INI}:$G${FILA_PRES_FIJOS_FIN}"

    def año_por_persona(f):
        # Mes por mes, con la misma cuenta de la hoja de cada mes: así el balance del año cierra en ₡0 exacto
        parte = "+".join(f"{c}{f}*$G{f}" for c in COL_PRES_MES)
        return (f"={parte}", f"=SUM(K{f}:V{f})-W{f}")

    for fila_datos in PRESUPUESTO:
        grupo, cat, colones, dolares, esencial, parte, *extra = fila_datos
        f = FILA_PRES[cat]
        es_reserva = colones is None
        celda(ws, f, 1, grupo)
        celda(ws, f, 2, cat)
        for col, valor, formato in ((3, colones, COLONES), (4, dolares, DOLARES), (7, parte, PORCENTAJE),
                                    (25, extra[0][0] if extra else None, COLONES),
                                    (26, extra[0][1] if extra else None, DOLARES)):
            c = celda(ws, f, col, valor or None, formato=formato, alineacion="right")
            (calculada if es_reserva else entrada)(c)
        celda(ws, f, 5, esencial, alineacion="center")
        celda(ws, f, 6, f"=ROUNDUP('Gastos anuales'!$C${FILA_ANUALES_TOTAL}/12,-3)" if es_reserva
              else f"=C{f}+D{f}*Ingresos!$B$3", formato=COLONES, negrita=True, alineacion="right")
        celda(ws, f, 8, f"=ROUND(F{f}*G{f},0)", formato=COLONES, alineacion="right")
        celda(ws, f, 9, f"=F{f}-H{f}", formato=COLONES, alineacion="right")

        def mensual(c, pc, f=f, extra=bool(extra)):
            return f"=$F{f}" + (f"+$Y{f}+$Z{f}*Ingresos!$B$3" if extra and pc == COL_PRES_MES[11] else "")

        fila_meses(ws, f, mensual, col_inicio=11, total=False)
        for col, formula in zip((23, 24), año_por_persona(f)):
            celda(ws, f, col, formula, formato=COLONES, alineacion="right")
        borde_fila(ws, f, 1, 24)

    # Metas: cada una recibe su porcentaje del dinero disponible. La última recibe el ajuste para cerrar el mes.
    for i, (cat, _, _) in enumerate(REPARTO):
        f, regla, es_ajuste = FILA_PRES[cat], PL_REPARTO_INI + i, i == len(REPARTO) - 1
        celda(ws, f, 1, "Metas")
        celda(ws, f, 2, cat)
        for col in (3, 4, 7, 25, 26):
            calculada(celda(ws, f, col, None))
        celda(ws, f, 5, "No", alineacion="center")
        celda(ws, f, 6, f"=K{f}", formato=COLONES, negrita=True, alineacion="right")
        celda(ws, f, 7, f"=IF(F{f}=0,0,H{f}/F{f})", formato=PORCENTAJE, alineacion="right")
        carlos = (f"=F{f}-SUM($H${FILA_PRES_META_INI}:H{f - 1})" if es_ajuste
                  else f"=ROUND(Plan!$D${regla}*$F${FILA_PRES_DISP_CARLOS},0)")
        celda(ws, f, 8, carlos, formato=COLONES, alineacion="right")
        celda(ws, f, 9, f"=F{f}-H{f}", formato=COLONES, alineacion="right")

        def meta_mes(c, pc, f=f, regla=regla, es_ajuste=es_ajuste):
            if es_ajuste:
                return f"={pc}{FILA_PRES_DISP}-SUM({pc}${FILA_PRES_META_INI}:{pc}{f - 1})"
            return f"=ROUND(Plan!$D${regla}*{pc}{FILA_PRES_DISP},0)"

        fila_meses(ws, f, meta_mes, col_inicio=11, total=False)
        celda(ws, f, 23, "=" + "+".join(f"'{m}-{ANIO}'!C{FILA_MES[cat]}" for m in MESES),
              formato=COLONES, alineacion="right")
        celda(ws, f, 24, f"=SUM(K{f}:V{f})-W{f}", formato=COLONES, alineacion="right")
        borde_fila(ws, f, 1, 24)

    # Dinero que sobra después de las obligaciones y de la reserva: es lo que se reparte
    for f, persona, fila_ing, es_carlos in ((FILA_PRES_DISP_CARLOS, CARLOS, FILA_INGRESO_CARLOS, True),
                                            (FILA_PRES_DISP_MARIA, MARIA, FILA_INGRESO_MARIA, False)):
        celda(ws, f, 1, "Sobrante", negrita=True)
        celda(ws, f, 2, f"Dinero disponible para repartir: {persona}", negrita=True)

        def disponible(c, pc, fi=fila_ing, es_carlos=es_carlos):
            rango = f"{pc}${FILA_PRES_INI}:{pc}${FILA_PRES_FIJOS_FIN}"
            parte_carlos = f"SUMPRODUCT({fijos},{rango})"
            # Él cubre la parte anotada en la columna G; ella, el resto del gasto del mes
            parte = parte_carlos if es_carlos else f"(SUM({rango})-{parte_carlos})"
            return f"=Ingresos!{c}{fi}-{parte}"

        fila_meses(ws, f, disponible, col_inicio=11, negrita=True, relleno=AMBAR)
        celda(ws, f, 6, f"=K{f}", formato=COLONES, negrita=True, alineacion="right", relleno=AMBAR)
        celda(ws, f, 8 if persona == CARLOS else 9, f"=K{f}", formato=COLONES, negrita=True,
              alineacion="right", relleno=AMBAR)
    celda(ws, FILA_PRES_DISP, 1, "Sobrante", negrita=True)
    celda(ws, FILA_PRES_DISP, 2, "Dinero disponible para repartir: total", negrita=True)
    fila_meses(ws, FILA_PRES_DISP,
               lambda c, pc: f"={pc}{FILA_PRES_DISP_CARLOS}+{pc}{FILA_PRES_DISP_MARIA}",
               col_inicio=11, negrita=True, relleno=AMBAR)
    celda(ws, FILA_PRES_DISP, 6, f"=K{FILA_PRES_DISP}", formato=COLONES, negrita=True,
          alineacion="right", relleno=AMBAR)
    celda(ws, FILA_PRES_DISP, 8, f"=H{FILA_PRES_DISP_CARLOS}", formato=COLONES, negrita=True,
          alineacion="right", relleno=AMBAR)
    celda(ws, FILA_PRES_DISP, 9, f"=I{FILA_PRES_DISP_MARIA}", formato=COLONES, negrita=True,
          alineacion="right", relleno=AMBAR)

    f = FILA_PRES_TOTAL
    celda(ws, f, 2, "Total asignado (debe ser igual al ingreso)", negrita=True)
    for col in range(3, 25):
        letra = get_column_letter(col)
        formato = (DOLARES if col in (4, 26) else PORCENTAJE if col in (7, 10) else COLONES)
        celda(ws, f, col, f"=SUM({letra}{FILA_PRES_INI}:{letra}{FILA_PRES_FIN})",
              formato=formato, negrita=True, alineacion="right")
    borde_fila(ws, f, 1, 24, relleno=GRIS)

    fila = FILA_PRES_COMPROBACION - 1
    seccion(ws, fila, "Comprobación de cada mes (todo debe dar ₡0)", 22)
    # Cada persona se compara con su propia columna (H y I); el total, con la del total (K).
    # Solo cuentan las filas 6 a la última meta: el total asignado está en la fila del total.
    comprobaciones = [
        (f"Ingreso de {CARLOS} menos lo asignado a él", "H", FILA_INGRESO_CARLOS),
        (f"Ingreso de {MARIA} menos lo asignado a ella", "I", FILA_INGRESO_MARIA),
        ("Ingreso total menos presupuesto total", "K", FILA_INGRESO_TOTAL),
    ]
    for nombre, columna, fila_ing in comprobaciones:
        fila += 1
        celda(ws, fila, 1, nombre)
        ws.merge_cells(start_row=fila, start_column=1, end_row=fila, end_column=5)
        # En los meses, la parte de cada persona no está en Presupuesto: está en la hoja de cada mes
        # (columnas C y D del plan). El total sí está aquí, en la columna del mes.
        for i in range(12):
            if columna == "K":
                formula = f"=Ingresos!{COL_MES[i]}{fila_ing}-SUM({COL_PRES_MES[i]}${FILA_PRES_INI}:{COL_PRES_MES[i]}${FILA_PRES_FIN})"
            else:
                hoja_mes_letra = f"'{MESES[i]}-{ANIO}'"
                formula = f"=Ingresos!{COL_MES[i]}{fila_ing}-{hoja_mes_letra}!{'C' if columna == 'H' else 'D'}{FILA_MES_TOTAL}"
            celda(ws, fila, 11 + i, formula, formato=COLONES, negrita=True, alineacion="right").border = BORDE
        celda(ws, fila, 6, f"={columna}{FILA_PRES_TOTAL}", formato=COLONES, negrita=True, alineacion="right")
    primera = fila - 2
    fila += 1
    celda(ws, fila, 1, "Los porcentajes de la regla de reparto suman (debe dar 100%)")
    ws.merge_cells(start_row=fila, start_column=1, end_row=fila, end_column=5)
    celda(ws, fila, 6, f"=SUM(Plan!$D${PL_REPARTO_INI}:$D${PL_REPARTO_FIN})", formato="0%",
          negrita=True, alineacion="right")
    # Al cambiar los montos, el rojo muestra de inmediato cuánto sobra o falta
    ws.conditional_formatting.add(f"F{primera}:F{fila - 1}",
                                  CellIsRule(operator="notEqual", formula=["0"], fill=RELLENO_ROJO))
    ws.conditional_formatting.add(f"K{primera}:V{fila - 1}",
                                  CellIsRule(operator="notEqual", formula=["0"], fill=RELLENO_ROJO))
    ws.conditional_formatting.add(f"F{fila}", CellIsRule(operator="notEqual", formula=["1"], fill=RELLENO_ROJO))
    ws.freeze_panes = "C6"
    # Al imprimir salen la tabla y la comprobación; las columnas W a Z quedan fuera por espacio
    ws.print_area = f"A1:X{fila}"
    configurar_pagina(ws)
    return ws


# ---------------------------------------------------------------- Balance por persona

def hoja_balance(wb):
    ws = wb.create_sheet("Balance por persona")
    ancho(ws, {"A": 46, **{c: 18 for c in "BCDEFGH"}})
    titulo(ws, "Balance por persona", "Ingreso menos lo asignado. Cada quien cierra su saldo en ₡0",
           col_fin=8)
    encabezado(ws, 4, ["Todo el año", CARLOS, MARIA, "Total"])
    grupos = f"{P}$A${FILA_PRES_INI}:$A${FILA_PRES_FIN}"
    f_ingreso = 5
    celda(ws, f_ingreso, 1, "Ingreso del año")
    celda(ws, f_ingreso, 2, f"=Ingresos!$R${FILA_INGRESO_CARLOS}", formato=COLONES, alineacion="right")
    celda(ws, f_ingreso, 3, f"=Ingresos!$R${FILA_INGRESO_MARIA}", formato=COLONES, alineacion="right")
    for k, grupo in enumerate(GRUPOS):
        f = f_ingreso + 1 + k
        celda(ws, f, 1, grupo)
        celda(ws, f, 2, f'=SUMIF({grupos},$A{f},{P}$W${FILA_PRES_INI}:$W${FILA_PRES_FIN})',
              formato=COLONES, alineacion="right")
        celda(ws, f, 3, f'=SUMIF({grupos},$A{f},{P}$X${FILA_PRES_INI}:$X${FILA_PRES_FIN})',
              formato=COLONES, alineacion="right")
    primera_grupo, ultima_grupo = f_ingreso + 1, f_ingreso + len(GRUPOS)
    f_total, f_saldo = ultima_grupo + 1, ultima_grupo + 2
    for f in range(f_ingreso, f_saldo + 1):
        celda(ws, f, 4, f"=B{f}+C{f}", formato=COLONES, alineacion="right", negrita=f >= f_total)
    celda(ws, f_total, 1, "Total asignado", negrita=True)
    celda(ws, f_saldo, 1, "Saldo del año (debe dar ₡0)", negrita=True)
    for col in (2, 3):
        letra = get_column_letter(col)
        celda(ws, f_total, col, f"=SUM({letra}{primera_grupo}:{letra}{ultima_grupo})",
              formato=COLONES, negrita=True, alineacion="right")
        celda(ws, f_saldo, col, f"={letra}{f_ingreso}-{letra}{f_total}", formato=COLONES,
              negrita=True, alineacion="right")
    for f in range(f_ingreso, f_saldo + 1):
        borde_fila(ws, f, 1, 4, relleno=GRIS if f >= f_total else None)

    # Mes por mes: el plan de cada hoja mensual ya trae la parte de cada persona
    encabezado(ws, f_saldo + 3, ["Mes", f"Ingreso de {CARLOS}", "Asignado a él", "Saldo",
                                 f"Ingreso de {MARIA}", "Asignado a ella", "Saldo", "Saldo total"])
    primera_mes = f_saldo + 4
    for i in range(12):
        f = primera_mes + i
        celda(ws, f, 1, ETIQUETAS_MESES[i])
        hoja = f"'{MESES[i]}-{ANIO}'"
        celda(ws, f, 2, f"=Ingresos!{COL_MES[i]}{FILA_INGRESO_CARLOS}", formato=COLONES, alineacion="right")
        celda(ws, f, 3, f"={hoja}!C{FILA_MES_TOTAL}", formato=COLONES, alineacion="right")
        celda(ws, f, 5, f"=Ingresos!{COL_MES[i]}{FILA_INGRESO_MARIA}", formato=COLONES, alineacion="right")
        celda(ws, f, 6, f"={hoja}!D{FILA_MES_TOTAL}", formato=COLONES, alineacion="right")
        for saldo, ingreso, asignado in ((4, "B", "C"), (7, "E", "F")):
            celda(ws, f, saldo, f"={ingreso}{f}-{asignado}{f}", formato=COLONES, negrita=True,
                  alineacion="right")
        celda(ws, f, 8, f"=D{f}+G{f}", formato=COLONES, negrita=True, alineacion="right")
        borde_fila(ws, f, 1, 8)
    ws.conditional_formatting.add(f"B{f_saldo}:C{f_saldo}",
                                  CellIsRule(operator="notEqual", formula=["0"], fill=RELLENO_ROJO))
    ws.conditional_formatting.add(f"D{primera_mes}:D{primera_mes + 11}",
                                  CellIsRule(operator="notEqual", formula=["0"], fill=RELLENO_ROJO))
    ws.conditional_formatting.add(f"G{primera_mes}:H{primera_mes + 11}",
                                  CellIsRule(operator="notEqual", formula=["0"], fill=RELLENO_ROJO))
    configurar_pagina(ws)
    return {"saldo_ano": f_saldo, "mes_ini": primera_mes}


# ---------------------------------------------------------------- Hoja de cada mes

def hoja_mes(wb, indice):
    mes = MESES[indice]
    ws = wb.create_sheet(f"{mes}-{ANIO}")
    ancho(ws, {"A": 14, "B": 42, "C": 18, "D": 17, "E": 15, "F": 16, "G": 18, "H": 24, "I": 15, "J": 11})
    col_pres = COL_PRES_MES[indice]
    col_ing = COL_MES[indice]
    titulo(ws, f"{NOMBRE_MES[indice]} de {ANIO}", col_fin=10)
    celda(ws, 2, 1, "Ingreso del mes")
    celda(ws, 2, 5, f"=Ingresos!{col_ing}{FILA_INGRESO_TOTAL}", formato=COLONES,
          negrita=True, alineacion="right").border = BORDE
    # Recuento del registro: líneas completas (entran en el real) y líneas empezadas que faltan por completar
    rango = lambda col: f"${col}${REG_INI}:${col}${REG_FIN}"
    # Con argumentos separados: Excel se niega a abrir el libro si la suma y el producto van en una sola
    # expresión dentro de SUMPRODUCT
    vacio = '<>""'
    completas = (f"=SUMPRODUCT(({rango('E')}{vacio})+({rango('F')}{vacio}),"
                 f"--({rango('C')}{vacio}),--({rango('D')}{vacio}))")
    empezadas = "+".join(f'({rango(c)}<>"")' for c in "BCDEF")
    celda(ws, 2, 7, "Gastos anotados (completos / por completar)", cursiva=True, alineacion="right")
    ws.merge_cells(start_row=2, start_column=7, end_row=2, end_column=8)
    celda(ws, 2, 9, completas, formato="0", negrita=True, alineacion="right").border = BORDE
    celda(ws, 2, 10, f"=SUMPRODUCT(--(({empezadas})>0))-I2", formato="0", negrita=True,
          alineacion="right").border = BORDE
    ws.conditional_formatting.add("J2", CellIsRule(operator="greaterThan", formula=["0"],
                                                   fill=RELLENO_ROJO))

    # La fila 2 lleva el ingreso y el recuento del registro: se le da aire para que no se pegue al encabezado
    ws.row_dimensions[2].height = 20
    # Encabezado en dos filas: grupo de columnas (3) y nombre de columna (4)
    ws.merge_cells("A3:B3")
    ws.merge_cells("C3:E3")
    ws.merge_cells("F3:H3")
    textos = {"A3": "Categoría", "C3": "Plan", "F3": "Real (anotado en el registro)",              "I3": "Real menos plan", "J3": "Plan usado"}
    for col in range(1, 11):
        c = ws.cell(row=3, column=col)
        c.font = Font(name="Calibri", size=11, bold=True, color=BLANCO)
        c.fill = PatternFill("solid", start_color=AZUL)
        c.alignment = Alignment(horizontal="center", vertical="center")
        c.border = BORDE
    for ref, texto in textos.items():
        ws[ref].value = texto
    encabezado(ws, 4, ["Grupo", "Categoría", CARLOS, MARIA, "Total", CARLOS, MARIA, "Total", "", ""])

    # Registro: A Fecha, B Descripción, C Categoría, D Pagado por, E Monto en colones, F Monto en dólares,
    # G Forma de pago, H Nota. Los dólares se convierten con el tipo de cambio de la hoja Ingresos.
    registro = f"$C${REG_INI}:$C${REG_FIN}"
    pagado = f"$D${REG_INI}:$D${REG_FIN}"
    monto = f"$E${REG_INI}:$E${REG_FIN}"
    dolares = f"$F${REG_INI}:$F${REG_FIN}"
    fijo_carlos = (f"SUMPRODUCT({P}$G${FILA_PRES_INI}:$G${FILA_PRES_FIJOS_FIN},"
                   f"{P}{col_pres}${FILA_PRES_INI}:{col_pres}${FILA_PRES_FIJOS_FIN})")
    ultimo = len(REPARTO) - 1
    for fila_datos in PRESUPUESTO_TODO:
        grupo, cat, *_ = fila_datos
        f = FILA_MES[cat]
        fp = FILA_PRES[cat]
        celda(ws, f, 1, grupo)
        celda(ws, f, 2, cat)
        if grupo != "Metas":
            plan_carlos = f"={P}$G${fp}*{P}{col_pres}{fp}"
        else:
            # Las metas salen del sobrante de cada persona, según el porcentaje de la hoja Plan
            i = NOMBRE_REPARTO.index(cat)
            sobrante = f"(Ingresos!{col_ing}{FILA_INGRESO_CARLOS}-{fijo_carlos})"
            plan_carlos = (f"=Ingresos!{col_ing}{FILA_INGRESO_CARLOS}-{fijo_carlos}"
                           f"-SUM($C${FILA_MES_INI + len(PRESUPUESTO)}:$C{f - 1})" if i == ultimo
                           else f"=ROUND(Plan!$D${PL_REPARTO_INI + i}*{sobrante},0)")
        celda(ws, f, 3, plan_carlos, formato=COLONES, alineacion="right")
        celda(ws, f, 4, f"=E{f}-C{f}", formato=COLONES, alineacion="right")
        celda(ws, f, 5, f"={P}{col_pres}{fp}", formato=COLONES, alineacion="right", negrita=True)
        for col in (6, 7):
            letra = get_column_letter(col)
            real = (f'SUMIFS({monto},{registro},$B{f},{pagado},{letra}$4)'
                    f'+SUMIFS({dolares},{registro},$B{f},{pagado},{letra}$4)*Ingresos!$B$3')
            celda(ws, f, col, f"={real}", formato=COLONES, alineacion="right")
        celda(ws, f, 8, f"=F{f}+G{f}", formato=COLONES, alineacion="right")
        celda(ws, f, 9, f"=H{f}-E{f}", formato=COLONES, alineacion="right")
        celda(ws, f, 10, f'=IF(E{f}=0,"",H{f}/E{f})', formato=PORCENTAJE, alineacion="right")
        borde_fila(ws, f, 1, 10)
    f = FILA_MES_TOTAL
    celda(ws, f, 2, "Total", negrita=True)
    for col in range(3, 10):
        letra = get_column_letter(col)
        celda(ws, f, col, f"=SUM({letra}{FILA_MES_INI}:{letra}{FILA_MES_FIN})", formato=COLONES,
              negrita=True, alineacion="right")
    celda(ws, f, 10, f'=IF(E{f}=0,"",H{f}/E{f})', formato=PORCENTAJE, negrita=True, alineacion="right")
    borde_fila(ws, f, 1, 10, relleno=GRIS)

    g = FILA_MES_GRUPO_INI
    seccion(ws, g - 1, "Resumen por grupo", 4)
    encabezado(ws, g, ["Grupo", "Plan", "Real", "Real menos plan"])
    for k, grupo in enumerate(GRUPOS):
        f = g + 1 + k
        celda(ws, f, 1, grupo)
        celda(ws, f, 2, f'=SUMIF($A${FILA_MES_INI}:$A${FILA_MES_FIN},A{f},$E${FILA_MES_INI}:$E${FILA_MES_FIN})',
              formato=COLONES, alineacion="right")
        celda(ws, f, 3, f'=SUMIF($A${FILA_MES_INI}:$A${FILA_MES_FIN},A{f},$H${FILA_MES_INI}:$H${FILA_MES_FIN})',
              formato=COLONES, alineacion="right")
        celda(ws, f, 4, f"=C{f}-B{f}", formato=COLONES, alineacion="right")
        borde_fila(ws, f, 1, 4)

    # Rojo cuando un gasto supera el plan o cuando una reserva o meta queda por debajo del plan
    rojo = RELLENO_ROJO
    # La reserva no se anota en el registro, así que no se compara. Las metas empiezan el mes por debajo del
    # plan y suben a medida que se aparta el dinero: por eso llevan ámbar y no rojo.
    for grupo, relleno in (("Deducciones", rojo), ("Fijos", rojo), ("Variables", rojo),
                           ("Metas", RELLENO_AMBAR)):
        filas = filas_de_grupo(grupo)
        ws.conditional_formatting.add(f"I{filas[0]}:I{filas[-1]}",
                                      CellIsRule(operator="lessThan" if relleno is RELLENO_AMBAR
                                                 else "greaterThan", formula=["0"], fill=relleno))

    # Registro de gastos
    s, d, t = FILA_REG_SECCION, FILA_REG_DIAS, FILA_REG_TRANSCURRIDOS
    seccion(ws, s, "Registro de gastos", 5)
    # Días con al menos un gasto anotado (columna K, oculta) y días transcurridos del mes
    primer_mes = f"DATE({ANIO},{indice + 1},1)"
    ws.column_dimensions["K"].hidden = True
    celda(ws, d, 11, f"=SUM($K${REG_INI}:$K${REG_FIN})")
    celda(ws, t, 11, f"=IF(TODAY()<{primer_mes},0,DAY(MIN(TODAY(),EOMONTH({primer_mes},0))))")
    celda(ws, s, 11, f'=IF($K${t}=0,"",IF($K${d}>=0.9*$K${t},"Sí","No"))')
    celda(ws, s, 7, "Días sin anotar", cursiva=True, alineacion="right")
    celda(ws, s, 8, f'=IF($K${t}=0,"Todavía no empieza el mes","Días con gastos anotados: "&$K${d}&" de "&$K${t})',
          cursiva=True, alineacion="right")
    celda(ws, s, 9, f'=IF($K${t}=0,"",$K${t}-$K${d})', formato="0", negrita=True, alineacion="right").border = BORDE
    # Rojo a partir del tercer día del mes si se anotó menos de 9 de cada 10 días
    ws.conditional_formatting.add(f"I{s}", FormulaRule(
        formula=[f"AND($K${t}>=3,$K${d}<0.9*$K${t})"], fill=RELLENO_ROJO))
    parrafo(ws, REG_INI - 2,
            f"Hay {FILAS_REGISTRO} líneas. Cada gasto se anota con el nombre de quien lo pagó en 'Pagado "
            "por'. Lo que cuenta es lo anotado aquí. Un gasto en dólares va en la columna de dólares, tal cual; el libro lo convierte "
            "al tipo de cambio de la hoja Ingresos. Si un gasto no tiene monto, categoría o persona, la línea "
            "se marca en rojo y no cuenta en el plan. Use el filtro del encabezado para ver una categoría "
            "o una persona.",
            8, alto=44)
    encabezado(ws, FILA_REG_ENCABEZADO,
               ["Fecha", "Descripción", "Categoría", "Pagado por", "Monto (₡)", "Monto ($)",
                "Forma de pago", "Nota"])
    formatos = {1: "dd/mm/yyyy", 5: COLONES, 6: DOLARES}
    for f in range(REG_INI, REG_FIN + 1):
        for col in range(1, 9):
            c = entrada(celda(ws, f, col, None, alineacion="right" if col in formatos else "left"))
            c.number_format = formatos.get(col, "General")
        # Cuenta el día una sola vez, y solo si la línea está completa
        completa = f'AND($A{f}<>"",OR($E{f}<>"",$F{f}<>""),$C{f}<>"",$D{f}<>"")'
        ws.cell(row=f, column=11).value = (
            f'=IF({completa},IF(COUNTIF($A${REG_INI}:$A{f},$A{f})=1,1,0),0)')
        borde_fila(ws, f, 1, 8)
    validaciones = [
        (f"C{REG_INI}:C{REG_FIN}", DataValidation(type="list", allow_blank=True,
                                                   formula1=f"={P}$B${FILA_PRES_INI}:$B${FILA_PRES_FIN}")),
        (f"D{REG_INI}:D{REG_FIN}", DataValidation(type="list", allow_blank=True,
                                                  formula1=f'"{CARLOS},{MARIA}"')),
        (f"G{REG_INI}:G{REG_FIN}", DataValidation(type="list", allow_blank=True,
                                                  formula1='"' + ",".join(FORMAS_DE_PAGO) + '"')),
        (f"A{REG_INI}:A{REG_FIN}", DataValidation(type="date", operator="between", allow_blank=True,
                                                   formula1=f"DATE({ANIO},1,1)", formula2=f"DATE({ANIO},12,31)")),
    ]
    for rango_validacion, dv in validaciones:
        ws.add_data_validation(dv)
        dv.add(rango_validacion)
    ws.auto_filter.ref = f"A{FILA_REG_ENCABEZADO}:H{REG_FIN}"
    # Rojo cuando una línea anotada está incompleta y, por lo tanto, no entra en el real
    con_monto = f'AND($B{REG_INI}<>"",$E{REG_INI}="",$F{REG_INI}="")'
    sin_categoria_o_persona = f'AND($E{REG_INI}&$F{REG_INI}<>"",OR($C{REG_INI}="",$D{REG_INI}=""))'
    ws.conditional_formatting.add(f"A{REG_INI}:H{REG_FIN}",
                                  FormulaRule(formula=[con_monto], fill=RELLENO_ROJO))
    ws.conditional_formatting.add(f"A{REG_INI}:H{REG_FIN}",
                                  FormulaRule(formula=[sin_categoria_o_persona],
                                              fill=RELLENO_ROJO))
    ws.freeze_panes = "C5"
    # Al imprimir salen el plan y las primeras 30 líneas del registro, en dos páginas. Para imprimir más
    # líneas: Diseño de página > Área de impresión. En pantalla están disponibles las FILAS_REGISTRO.
    ws.print_area = f"A1:J{REG_INI + 29}"
    configurar_pagina(ws)
    return ws


# ---------------------------------------------------------------- Metas

def hoja_metas(wb):
    ws = wb.create_sheet("Metas")
    ancho(ws, {"A": 50, "B": 18, "C": 18, "D": 16, "E": 18, "F": 22, "G": 14, "H": 14, "I": 14,
               "J": 15, "K": 16, "L": 14, "M": 16})
    titulo(ws, f"Metas {ANIO}",
           "Celdas amarillas: aquí se cambian la semilla, la porción elegida, los retiros y los datos del auto",
           col_fin=9)

    seccion(ws, 4, "Fondo de emergencia", 9)
    esenciales = (f'=SUMIF({P}$E${FILA_PRES_INI}:$E${FILA_PRES_FIN},"Sí",'
                  f'{P}$F${FILA_PRES_INI}:$F${FILA_PRES_FIN})')
    datos = [
        (M_SEMILLA, "Semilla del fondo en diciembre de 2026 (colones)", SEMILLA_EMERGENCIA, COLONES, True,
         "El bono de fin de año."),
        (M_SEMILLA_USD, "Semilla del fondo en diciembre de 2026 (dólares)", SEMILLA_EMERGENCIA_USD, DOLARES,
         True, "Los otros $500 de los bonos son para regalos de Navidad."),
        (M_SEMILLA_TOTAL, "Semilla total en colones",
         f"=B{M_SEMILLA}+B{M_SEMILLA_USD}*Ingresos!$B$3", COLONES, False, None),
        (M_ESENCIAL, "Gasto esencial mensual", esenciales, COLONES, False,
         "Categorías marcadas como esenciales en el Presupuesto 2027."),
        (M_META1, "Meta de 1 mes (etapa 2)", f"=B{M_ESENCIAL}", COLONES, False, None),
        (M_META3, "Meta de 3 meses", f"=B{M_ESENCIAL}*3", COLONES, False, None),
        (M_PORCION, "Porción de los tres meses que se quiere cubrir en la etapa 3", PORCION_FONDO, PORCENTAJE,
         True, "Escriba 100% para apuntar a los tres meses completos."),
        (M_META_ETAPA3, "Meta de la etapa 3", f"=ROUND(B{M_META3}*B{M_PORCION},0)", COLONES, False, None),
        (M_META6, "Meta de 6 meses (etapa 4)", f"=B{M_META3}*2", COLONES, False, None),
        (M_APORTE, "Aporte planificado al fondo durante el año", f"=SUM(B{M_PROY_INI}:B{M_PROY_FIN})",
         COLONES, False, "Si cada mes se aparta lo planificado."),
        (M_FONDO_HOY, "Fondo de emergencia hoy",
         f"=INDEX($E${M_PROY_INI}:$E${M_PROY_FIN},{hoy_mes()})", COLONES, False,
         "Saldo según los aportes y los retiros anotados."),
    ]
    for f, nombre, valor, formato, editable, nota in datos:
        celda(ws, f, 1, nombre, negrita=f == M_FONDO_HOY)
        c = celda(ws, f, 2, valor, formato=formato, alineacion="right", negrita=True)
        c.border = BORDE
        if editable:
            entrada(c)
        if nota:
            nota_al_lado(ws, f, nota, col_fin=9)

    encabezado(ws, M_PROY_ENC, ["Mes", "Aporte plan", "Aporte real", "Retiro", "Saldo",
                                "Saldo si se cumple el plan", "¿Cubre 1 mes?", "¿Cubre la etapa 3?",
                                "¿Cubre 6 meses?"])
    fila_real = FILA_MES[FONDO]
    for i in range(12):
        f = M_PROY_INI + i
        celda(ws, f, 1, ETIQUETAS_MESES[i])
        celda(ws, f, 2, f"={P}{COL_PRES_MES[i]}{FILA_PRES[FONDO]}", formato=COLONES, alineacion="right")
        celda(ws, f, 3, f"='{MESES[i]}-{ANIO}'!H{fila_real}", formato=COLONES, alineacion="right")
        entrada(celda(ws, f, 4, None, formato=COLONES, alineacion="right"))
        anterior = f"E{f - 1}" if i else f"$B${M_SEMILLA_TOTAL}"
        celda(ws, f, 5, f"={anterior}+N(C{f})-N(D{f})", formato=COLONES, alineacion="right", negrita=True)
        anterior = f"F{f - 1}" if i else f"$B${M_SEMILLA_TOTAL}"
        celda(ws, f, 6, f"={anterior}+B{f}", formato=COLONES, alineacion="right")
        celda(ws, f, 7, f'=IF(E{f}>=$B${M_META1},"Sí","No")', alineacion="center")
        celda(ws, f, 8, f'=IF(E{f}>=$B${M_META_ETAPA3},"Sí","No")', alineacion="center")
        celda(ws, f, 9, f'=IF(E{f}>=$B${M_META6},"Sí","No")', alineacion="center")
        borde_fila(ws, f, 1, 9)
    parrafo(ws, M_PROY_FIN + 1,
            "'Aporte real' es lo que se transfirió al fondo ese mes y viene de la hoja del mes. "
            "'Retiro' se anota aquí a mano, cada vez que se usa el fondo. La meta se mide sobre el saldo real.",
            9, alto=30)

    # Auto: calculadora de costo del crédito (material de la Clase 7; la compra se decide en la etapa 3)
    seccion(ws, M_AUTO_SEC, "Calculadora del auto: de contado o financiado (Clase 7)", 9)
    f_precio, f_prima, f_prima_usd, f_monto, f_cuota, f_plazo = (M_PRECIO, M_PRIMA, M_PRIMA_USD, M_MONTO,
                                                                 M_CUOTA, M_PLAZO)
    f_cuotas, f_costo, f_intereses, f_parte, f_tasa, f_tasa_anual = (M_CUOTAS, M_COSTO, M_INTERESES, M_PARTE,
                                                                     M_TASA, M_TASA_ANUAL)
    auto = [
        (f_precio, "Precio del auto (dólares)", AUTO["precio_usd"], DOLARES, True),
        (f_prima, "Prima pagada (colones)", AUTO["prima_colones"], COLONES, True),
        (f_prima_usd, "Prima en dólares", f"=B{f_prima}/Ingresos!$B$3", DOLARES, False),
        (f_monto, "Monto financiado (dólares)", f"=B{f_precio}-B{f_prima_usd}", DOLARES, False),
        (f_cuota, "Cuota mensual (dólares)", AUTO["cuota_usd"], DOLARES, True),
        (f_plazo, "Plazo (meses)", AUTO["plazo_meses"], "0", True),
        (f_cuotas, "Total de cuotas (dólares)", f"=B{f_cuota}*B{f_plazo}", DOLARES, False),
        (f_costo, "Costo total del auto (dólares)", f"=B{f_prima_usd}+B{f_cuotas}", DOLARES, False),
        (f_intereses, "Intereses pagados (dólares)", f"=B{f_cuotas}-B{f_monto}", DOLARES, False),
        (f_parte, "Intereses como parte del monto financiado", f"=B{f_intereses}/B{f_monto}",
         PORCENTAJE, False),
        (f_tasa, "Tasa de interés mensual implícita", f"=RATE(B{f_plazo},-B{f_cuota},B{f_monto})",
         TASA, False),
        (f_tasa_anual, "Tasa anual efectiva", f"=(1+B{f_tasa})^12-1", TASA, False),
    ]
    notas = {
        f_costo: "Prima más el total de cuotas.",
        f_intereses: "Lo que se paga además del precio del auto.",
        f_tasa: "La tasa que está escondida en la cuota.",
        f_tasa_anual: "Una tasa anual alta es la señal de esperar y pagar mas contado.",
    }
    for f, nombre, valor, formato, editable in auto:
        celda(ws, f, 1, nombre, negrita=f in (f_costo, f_intereses))
        c = celda(ws, f, 2, valor, formato=formato, alineacion="right", negrita=True)
        c.border = BORDE
        if editable:
            entrada(c)
        if f in notas:
            nota_al_lado(ws, f, notas[f], col_fin=9)
    parrafo(ws, M_AUTO_SEC + 1,
            "Todavía no se ha comprado. Los datos son los de la oferta que se estudió en diciembre de 2026. "
            "Cambie precio, prima, cuota y plazo para comparar opciones antes de decidir.", 9, alto=30)

    fila = M_TASA_ANUAL + 2
    seccion(ws, fila, "Simulación 1: mismo monto y misma tasa, con plazos más cortos", 9)
    encabezado(ws, fila + 1, ["Plazo (meses)", "Cuota mensual (USD)", "Total pagado (USD)",
                              "Intereses (USD)"])
    sim1_ini = fila + 2
    for i, plazo in enumerate((36, 48, 60, 72)):
        f = sim1_ini + i
        celda(ws, f, 1, plazo, alineacion="right")
        celda(ws, f, 2, f"=-PMT($B${f_tasa},A{f},$B${f_monto})", formato=DOLARES, alineacion="right")
        celda(ws, f, 3, f"=B{f}*A{f}", formato=DOLARES, alineacion="right")
        celda(ws, f, 4, f"=C{f}-$B${f_monto}", formato=DOLARES, alineacion="right")
        borde_fila(ws, f, 1, 4)

    fila = fila + 2 + 4 + 1
    seccion(ws, fila, "Simulación 2: prima más alta, mismo plazo y misma tasa", 9)
    encabezado(ws, fila + 1, ["Prima total (colones)", "Monto financiado (USD)",
                              "Cuota mensual (USD)", "Intereses (USD)"])
    sim2_ini = fila + 2
    for i, prima in enumerate((1_000_000, 2_000_000, 3_000_000, 4_000_000)):
        f = sim2_ini + i
        celda(ws, f, 1, prima, formato=COLONES, alineacion="right")
        celda(ws, f, 2, f"=$B${f_precio}-A{f}/Ingresos!$B$3", formato=DOLARES, alineacion="right")
        celda(ws, f, 3, f"=-PMT($B${f_tasa},$B${f_plazo},B{f})", formato=DOLARES, alineacion="right")
        celda(ws, f, 4, f"=C{f}*$B${f_plazo}-B{f}", formato=DOLARES, alineacion="right")
        borde_fila(ws, f, 1, 4)

    # Las seis metas, mes por mes: primero lo planificado y luego lo real (lo anotado en cada hoja mensual)
    seccion(ws, M_TABLA_ENC - 1, "Las seis metas: lo planificado", 13)
    encabezado(ws, M_TABLA_ENC, ["Mes"] + NOMBRE_REPARTO + [n + " acumulado" for n in NOMBRE_REPARTO])
    for i in range(12):
        f = M_TABLA_INI + i
        celda(ws, f, 1, ETIQUETAS_MESES[i])
        for k, nombre in enumerate(NOMBRE_REPARTO):
            celda(ws, f, 2 + k, f"={P}{COL_PRES_MES[i]}{FILA_PRES[nombre]}", formato=COLONES, alineacion="right")
            celda(ws, f, 8 + k, f"=SUM(${get_column_letter(2 + k)}${M_TABLA_INI}:{get_column_letter(2 + k)}{f})",
                  formato=COLONES, alineacion="right", negrita=True)
        borde_fila(ws, f, 1, 13)

    seccion(ws, M_REAL_ENC - 1, "Las seis metas: lo real y lo acumulado", 13)
    encabezado(ws, M_REAL_ENC, ["Mes"] + NOMBRE_REPARTO + [n + " acumulado" for n in NOMBRE_REPARTO])
    for i in range(12):
        f = M_REAL_INI + i
        hoja = f"'{MESES[i]}-{ANIO}'"
        celda(ws, f, 1, ETIQUETAS_MESES[i])
        for k, nombre in enumerate(NOMBRE_REPARTO):
            celda(ws, f, 2 + k, f"={hoja}!H{FILA_MES[nombre]}", formato=COLONES, alineacion="right")
            # El fondo acumula desde la semilla y descuenta los retiros
            acumulado = (f"=$E${M_PROY_INI + i}" if k == 0 else
                         f"=SUM(${get_column_letter(2 + k)}${M_REAL_INI}:${get_column_letter(2 + k)}{f})")
            celda(ws, f, 8 + k, acumulado, formato=COLONES, alineacion="right", negrita=True)
        borde_fila(ws, f, 1, 13)

    posiciones = {"proyeccion": M_PROY_INI, "semilla": M_SEMILLA_TOTAL, "semilla_colones": M_SEMILLA,
                  "semilla_usd": M_SEMILLA_USD, "esencial": M_ESENCIAL,
                  "meta1": M_META1, "meta3": M_META3, "porcion": M_PORCION, "meta": M_META_ETAPA3,
                  "meta6": M_META6, "aporte": M_APORTE, "fondo_hoy": M_FONDO_HOY,
                  "auto_monto": f_monto, "auto_cuotas": f_cuotas, "auto_costo": f_costo,
                  "auto_intereses": f_intereses, "auto_tasa": f_tasa, "auto_tasa_anual": f_tasa_anual,
                  "simulacion1_ini": sim1_ini, "simulacion2_ini": sim2_ini}
    posiciones.update(hoja_pension(ws, M_PENSION_SEC))
    configurar_pagina(ws, horizontal=False)
    return posiciones


# ---------------------------------------------------------------- Pensión

def hoja_pension(ws, fila):
    """Bloque de pensión. Devuelve las posiciones que usa la verificación."""
    seccion(ws, fila, "Pensión", 9)
    plan = f"SUM($F${M_TABLA_INI}:$F${M_TABLA_FIN})"       # columna de 'Pensión' en lo planificado
    real = f"INDEX($L${M_REAL_INI}:$L${M_REAL_FIN},{hoy_mes()})"
    datos = [
        (fila + 1, f"Edad de {CARLOS}", EDADES[CARLOS], "0", True),
        (fila + 2, f"Edad de {MARIA}", EDADES[MARIA], "0", True),
        (fila + 3, "Aporte a pensión planificado en el año", f"={plan}", COLONES, False),
        (fila + 4, "Aporte a pensión anotado hasta hoy", f"={real}", COLONES, False),
    ]
    for f, nombre, valor, formato, editable in datos:
        celda(ws, f, 1, nombre)
        c = celda(ws, f, 2, valor, formato=formato, alineacion="right", negrita=True)
        c.border = BORDE
        if editable:
            entrada(c)
    textos_pension(ws, fila + 6)
    return {"pension_plan": fila + 3, "pension_real": fila + 4}


def textos_pension(ws, fila):
    for texto in TEXTOS_PENSION:
        parrafo(ws, fila, texto, 9, alto=alto_texto(texto, 150))
        fila += 1
    return fila


# ---------------------------------------------------------------- Gastos anuales

def hoja_gastos_anuales(wb):
    ws = wb.create_sheet("Gastos anuales")
    ancho(ws, {"A": 44, "B": 20, "C": 15})
    for i in range(4, 17):
        ws.column_dimensions[get_column_letter(i)].width = 12.5
    titulo(ws, f"Gastos anuales {ANIO}",
           "Celdas amarillas: aquí se anota cada gasto en el mes en que toca", col_fin=16)
    encabezado(ws, 5, ["Concepto", "Pagado por", "Total 2027"] + MESES)
    primera, fin = FILA_ANUALES_INI, FILA_ANUALES_FIN
    for i, (concepto, persona, meses) in enumerate(GASTOS_ANUALES):
        f = primera + i
        celda(ws, f, 1, concepto)
        entrada(celda(ws, f, 2, persona, alineacion="left"))
        for j in range(12):
            entrada(celda(ws, f, 4 + j, meses.get(j + 1), formato=COLONES, alineacion="right"))
        borde_fila(ws, f, 1, 15)
        # Los renglones sin montos quedan en blanco en lugar de mostrar ₡0
        celda(ws, f, 3, f'=IF(COUNT(D{f}:O{f})=0,"",SUM(D{f}:O{f}))', formato=COLONES, negrita=True,
              alineacion="right")
        ws.cell(row=f, column=3).border = BORDE

    f_total = FILA_ANUALES_TOTAL
    celda(ws, f_total, 1, "Gasto del mes", negrita=True)
    for col in range(3, 16):
        letra = get_column_letter(col)
        celda(ws, f_total, col, f"=SUM({letra}{primera}:{letra}{fin})", formato=COLONES,
              negrita=True, alineacion="right")
    borde_fila(ws, f_total, 1, 15, relleno=GRIS)
    agregar_lista(ws, f"B{primera}:B{fin}", [CARLOS, MARIA])

    # Fondo de gastos anuales: cada mes se aparta un monto fijo y los gastos se pagan de ese fondo
    fila = f_total + 2
    seccion(ws, fila, "Fondo de gastos anuales", 15)
    fila_reserva = FILA_PRES[RESERVA_ANUAL]
    f_aporte, f_gasto, f_movimiento, f_saldo = fila + 1, fila + 2, fila + 3, fila + 4
    celda(ws, f_aporte, 1, "Aporte del mes (desde el Presupuesto 2027)")
    fila_meses(ws, f_aporte, lambda c, pc: f"={P}{pc}{fila_reserva}")
    celda(ws, f_gasto, 1, "Gasto del mes")
    fila_meses(ws, f_gasto, lambda c, pc: f"={c}{f_total}")
    celda(ws, f_movimiento, 1, "Movimiento del fondo")
    fila_meses(ws, f_movimiento, lambda c, pc: f"={c}{f_aporte}-{c}{f_gasto}")
    celda(ws, f_saldo, 1, "Saldo del fondo", negrita=True)
    for i in range(12):
        este, anterior = get_column_letter(4 + i), get_column_letter(3 + i)
        formula = f"={este}{f_movimiento}" if i == 0 else f"={anterior}{f_saldo}+{este}{f_movimiento}"
        celda(ws, f_saldo, 4 + i, formula, formato=COLONES, negrita=True, alineacion="right").border = BORDE
    celda(ws, f_saldo, 16, f"=O{f_saldo}", formato=COLONES, negrita=True, alineacion="right").border = BORDE
    ws.conditional_formatting.add(f"D{f_saldo}:O{f_saldo}",
                                  CellIsRule(operator="lessThan", formula=["0"], fill=RELLENO_ROJO))
    parrafo(ws, f_saldo + 2,
            "Cada mes se aparta un monto fijo y los gastos se pagan de ese fondo cuando toca. La reserva "
            "del Presupuesto 2027 es el total del año dividido entre 12, redondeado hacia arriba: si agregan "
            "un gasto aquí, la reserva cambia sola. Los gastos del auto corresponden al auto actual; si "
            "cambian de auto, actualícenlos. El fondo empieza en ₡0, así que un mes con muchos gastos puede "
            "salir en negativo: ese faltante se toma del fondo de emergencia, se anota como retiro en Metas y "
            "se devuelve en cuanto el saldo lo permita. Los últimos renglones están libres: escriba ahí el "
            "nombre de cualquier otro gasto del año y el mes en que toca. La columna Pagado por es "
            "informativa; el dinero sale de este fondo.",
            15, alto=64)
    configurar_pagina(ws)
    return ws


# ---------------------------------------------------------------- Resumen

def hoja_resumen(wb):
    ws = wb.create_sheet("Resumen")
    ancho(ws, {"A": 52})
    for i in range(2, 15):
        ws.column_dimensions[get_column_letter(i)].width = 13
    titulo(ws, f"Resumen {ANIO}", "Se llena solo con lo anotado en la hoja de cada mes", col_fin=14)
    encabezado(ws, 4, ["Concepto"] + MESES + ["Total 2027"])
    g = FILA_MES_GRUPO_INI + 1  # primera fila de grupos; el encabezado está una fila arriba
    f_ingreso, f_gasto_plan, f_gasto_real, f_metas_plan, f_metas_real, f_sobrante, f_fondo = range(5, 12)

    def por_hoja(indice, columnas):
        hoja = f"'{MESES[indice]}-{ANIO}'"
        return "=" + "+".join(f"{hoja}!{col}{g + k}" for col, k in columnas)

    indicadores = [
        (f_ingreso, "Ingreso"),
        (f_gasto_plan, "Gasto plan (deducciones, fijos y variables)"),
        (f_gasto_real, "Gasto real"),
        (f_metas_plan, "Reservas y metas plan"),
        (f_metas_real, "Reservas y metas real"),
        (f_sobrante, "Sobrante o faltante del mes (ingreso menos gasto y metas reales)"),
        (f_fondo, "Fondo de emergencia acumulado"),
    ]
    for f, nombre in indicadores:
        celda(ws, f, 1, nombre, negrita=f in (f_ingreso, f_sobrante, f_fondo))
    for j in range(12):
        col = get_column_letter(2 + j)
        valores = {
            f_ingreso: f"=Ingresos!{COL_MES[j]}{FILA_INGRESO_TOTAL}",
            f_gasto_plan: por_hoja(j, [("B", 0), ("B", 1), ("B", 2)]),
            f_gasto_real: por_hoja(j, [("C", 0), ("C", 1), ("C", 2)]),
            f_metas_plan: por_hoja(j, [("B", 3), ("B", 4)]),
            f_metas_real: por_hoja(j, [("C", 3), ("C", 4)]),
            f_sobrante: f"={col}{f_ingreso}-{col}{f_gasto_real}-{col}{f_metas_real}",
            f_fondo: f"=Metas!E{M_PROY_INI + j}",
        }
        for f, valor in valores.items():
            c = celda(ws, f, 2 + j, valor, formato=COLONES, alineacion="right",
                      negrita=f in (f_ingreso, f_sobrante, f_fondo))
            c.border = BORDE
    for f, _nombre in indicadores:
        if f == f_fondo:          # el saldo del fondo no se suma: es el del último mes
            continue
        celda(ws, f, 14, f"=SUM(B{f}:M{f})", formato=COLONES, negrita=True,
              alineacion="right").border = BORDE
    ws.conditional_formatting.add(f"B{f_sobrante}:M{f_sobrante}",
                                  CellIsRule(operator="lessThan", formula=["0"],
                                             fill=RELLENO_ROJO))
    ws.freeze_panes = "B5"
    configurar_pagina(ws)
    return ws


# ---------------------------------------------------------------- Plan

ETAPAS_PASOS = [
    ("Anotar cada gasto con el método de la Clase 3.",
     "El día de pago, los dos padres reparten el dinero disponible con la regla de esta hoja: cada "
     "parte a su lugar, sin mezclar.",
     "Último domingo: reunión de 20 minutos y marcar el mes en Hábitos."),
    ("Confirmar que la semilla está apartada y anotada en Metas.",
     "Guardar el fondo en un lugar seguro, apartado del dinero del gasto diario.",
     "Celebrar el primer colchón: ya hay un mes de tranquilidad."),
    ("Anotar en Metas cada retiro del fondo, si lo hay.",
     "Cuando llegue un ingreso extraordinario, revisar ese día que el fondo recibe su parte.",
     "Subir la porción de la meta en Metas si quieren llegar antes."),
    ("Ajustar la columna 'Desde la etapa 4' y revisar que sume 100%.",
     "Pedir en la CCSS el estado de cuentas de pensión de cada quien.",
     "Aportar a la pensión todos los meses, igual que al fondo."),
    ("Poner monto y mes a cada meta de bienestar.",
     "Decidir el auto en la reunión, con la calculadora de Metas: de contado o financiado.",
     "Anotar cada proyecto pagado en 'Ya pagado o apartado'."),
]
PASOS_LISTOS = ("Las cinco etapas están cumplidas: tocará mantener los hábitos.",
                "Revisar una vez al año los porcentajes de reparto.",
                "Con el colchón completo, el siguiente tema es hacer crecer el dinero: inversiones y "
                "emprendimientos.")
PARA_QUE = {
    FONDO: "Un mes, tres meses y seis meses de gasto esencial. Solo para emergencias.",
    HIJOS: "Útiles, cursos y necesidades de Sara y de Carlos Alfonso que no caben en el mes.",
    SALUD: "Chequeos, tratamientos, lentes y emergencias médicas.",
    PROYECTOS_META: "Auto, muebles, aire acondicionado y vacaciones.",
    PENSION: "Ingreso para cuando se deje de trabajar. Empieza en la etapa 4.",
    DISFRUTAR: "Salidas y planes en familia, sin culpa: ya tienen su lugar.",
}
SI_EMERGENCIA = [
    "Pierden un ingreso y hay que pagar la comida y la casa.",
    "Una emergencia médica o dental que no puede esperar.",
    "Una reparación urgente de la casa: agua, techo o electricidad.",
    "Arreglar el auto cuando es necesario para trabajar o para llegar a la universidad y al colegio.",
    "Reemplazar lo que se dañó y es indispensable: nevera, estufa, computadora para estudiar o trabajar.",
]
NO_EMERGENCIA = [
    "Regalos, aunque sea Navidad o un cumpleaños.",
    "Vacaciones, salidas o compras con descuento.",
    "Ropa, muebles o aparatos que pueden esperar unas semanas.",
    "La cuota de algo comprado a crédito.",
    "Un gasto anual ya conocido: para eso existe el fondo de gastos anuales.",
]
TEXTOS_PENSION = [
    "La pensión es el ingreso que llega cuando se deja de trabajar. En Costa Rica la construye la Caja "
    "Costarricense de Seguro Social (CCSS) con las cuotas pagadas durante la vida laboral, en el régimen de "
    "Invalidez, Vejez y Muerte. Los ₡29.000 que se pagan cada mes son del seguro de salud voluntario: dan "
    "atención médica, no pensión.",
    "Reglas vigentes en diciembre de 2026: la pensión de vejez se pide a los 65 años con 300 cuotas pagadas; "
    "entre 180 y 299 cuotas es proporcional; con menos de 180 no la hay. El monto se calcula sobre el promedio "
    "de los mejores 300 salarios. Como trabajador independiente, la cuota del IVM es de 11,66% del ingreso en "
    "2026 (12,16% desde 2029). Las reglas pueden cambiar: confírmelas en la CCSS junto con el estado de "
    "cuentas y la pensión estimada de cada quien.",
    "Cómo cerrar la brecha, paso a paso: 1) pedir el estado de cuentas de cada quien; 2) preguntar si "
    "conviene cotizar como trabajador independiente o con un convenio; 3) anotar abajo la pensión mensual "
    "estimada; 4) compararla con el gasto esencial de la casa y aportar cada mes la diferencia, desde la "
    "etapa 4.",
    "La familia también puede tener su propia pensión: la meta 'Pensión' de este libro. Funciona igual que "
    "el fondo, con la diferencia de que este dinero no se toca hasta la vejez.",
]


def hoja_plan(wb):
    ws = wb.create_sheet("Plan")
    ws.sheet_view.showGridLines = False
    ancho(ws, {"A": 30, "B": 16, "C": 16, "D": 16, "E": 16, "F": 16, "G": 16, "H": 46})
    titulo(ws, f"Plan de finanzas de la familia: {ANIO} en cinco etapas",
           "Celdas amarillas: los números son de la familia; si no calzan, se cambian aquí: "
           "porcentajes, montos y meses de las metas", col_fin=8)
    primero, ultimo = PL_ETAPA_INI, PL_ETAPA_FIN
    celda(ws, PL_ETAPA_NUM, 1, "Etapa actual (1 a 5; 0 quiere decir que todas están cumplidas)", negrita=True)
    celda(ws, PL_ETAPA_NUM, 2, f'=IFERROR(MATCH("No",$F${primero}:$F${ultimo},0),0)', formato="0", negrita=True,
          alineacion="right").border = BORDE
    celda(ws, PL_ETAPA_NUM, 3, "Etapa", negrita=True)
    nombre_etapa = f'IF($B${PL_ETAPA_NUM}=0,"¡Las cinco etapas están cumplidas!",INDEX($A${primero}:$A${ultimo},$B${PL_ETAPA_NUM}))'
    celda(ws, PL_ETAPA_NUM, 4, f"={nombre_etapa}", negrita=True, relleno=VERDE)
    ws.merge_cells(start_row=PL_ETAPA_NUM, start_column=4, end_row=PL_ETAPA_NUM, end_column=8)
    ws.row_dimensions[PL_ETAPA_NUM].height = 22
    celda(ws, PL_TOCA, 1, "Primer paso de la etapa", negrita=True)
    celda(ws, PL_TOCA, 2, f"=INDEX($B${PL_PASOS_INI}:$B${PL_PASOS_FIN - 1},MAX(1,$B${PL_ETAPA_NUM}))")
    ws.merge_cells(start_row=PL_TOCA, start_column=2, end_row=PL_TOCA, end_column=8)
    ws.row_dimensions[PL_TOCA].height = 22
    celda(ws, PL_FONDO, 1, "Fondo de emergencia hoy", negrita=True)
    celda(ws, PL_FONDO, 2, f"=Metas!$B${M_FONDO_HOY}", formato=COLONES, negrita=True, alineacion="right"
          ).border = BORDE
    celda(ws, PL_FONDO, 3, f'="Equivale a "&TEXT($B${PL_FONDO}/Metas!$B${M_ESENCIAL},"0.0")&" meses de gasto '
          'esencial."', cursiva=True, color="595959")
    ws.merge_cells(start_row=PL_FONDO, start_column=3, end_row=PL_FONDO, end_column=8)
    ws.row_dimensions[PL_FONDO].height = 22
    celda(ws, PL_FONDO + 1, 1, "Se avanza de etapa cuando el hito se cumple; el libro lo detecta solo.",
          cursiva=True, color="595959")
    ws.merge_cells(start_row=PL_FONDO + 1, start_column=1, end_row=PL_FONDO + 1, end_column=8)

    encabezado(ws, PL_ETAPA_ENC, ["Etapa", "En qué consiste", "", "Hito (cómo se sabe que está cumplida)", "",
                                  "Hito cumplido", "Estado", "Detalles"])
    for col in ("BC", "DE"):
        ws.merge_cells(f"{col[0]}{PL_ETAPA_ENC}:{col[1]}{PL_ETAPA_ENC}")
    etapas = [
        ("Empezar bien",
         "Anotar los gastos, repartir el dinero disponible el día de pago, cada parte a su lugar, y "
         "hacer la reunión del mes.",
         "Algún mes quedó completo: los cuatro hábitos en verde (hoja Hábitos).",
         f'=IFERROR(INDEX(Hábitos!$F${H_INI}:$F${H_FIN},MATCH("Sí",Hábitos!$F${H_INI}:$F${H_FIN},0)),"No")',
         "Dos semanas bastan para crear el hábito. El registro se hace con el método de la Clase 3."),
        ("Colchón de 1 mes", "Guardar un mes de gasto esencial.",
         "El fondo de emergencia llega a 1 mes de gasto esencial.",
         f'=IF(Metas!$B${M_FONDO_HOY}>=Metas!$B${M_META1},"Sí","No")',
         "Se cumple en enero, al apartar la semilla. Primero se confirma que ese dinero esté en su propio "
         "lugar."),
        ("Colchón de 3 meses", "Guardar el equivalente a tres meses de gasto esencial.",
         "El fondo llega a la meta de la etapa 3.",
         f'=IF(Metas!$B${M_FONDO_HOY}>=Metas!$B${M_META_ETAPA3},"Sí","No")',
         "El dinero de febrero, agosto y del trabajo freelance es el que más avanza esta etapa."),
        ("Colchón de 6 meses y pensión", "Completar seis meses y empezar el aporte a la pensión.",
         "El fondo llega a 6 meses de gasto esencial.",
         f'=IF(Metas!$B${M_FONDO_HOY}>=Metas!$B${M_META6},"Sí","No")',
         "Desde aquí el reparto cambia: se aplica la columna 'Desde la etapa 4'."),
        ("Proyectos en familia", "Pagar los proyectos de bienestar con dinero apartado, sin deuda.",
         "Todas las metas de bienestar tienen fecha y están pagadas o financiadas.",
         f'=IF(COUNTIF($H${PL_METAS_INI}:$H${PL_METAS_FIN},"Falta")+COUNTIF($H${PL_METAS_INI}:$H${PL_METAS_FIN},'
         '"Sin fecha")=0,"Sí","No")',
         "El auto se decide solo cuando el colchón de tres meses está completo."),
    ]
    for i, (nombre, consiste, hito, cumplido, detalles) in enumerate(etapas):
        f = primero + i
        celda(ws, f, 1, f"{i + 1}. {nombre}", negrita=True)
        celda(ws, f, 2, consiste)
        celda(ws, f, 4, hito)
        celda(ws, f, 6, cumplido, alineacion="center")
        # Solo está "En curso" la primera etapa sin cumplir; las siguientes quedan "Pendiente"
        estado = (f'=IF($F{f}="Sí","Cumplida",IF(COUNTIF($F${primero}:$F{f},"No")=1,"En curso",'
                  '"Pendiente"))')
        celda(ws, f, 7, estado, negrita=True, alineacion="center")
        celda(ws, f, 8, detalles)
        for a, b in (("B", "C"), ("D", "E")):
            ws.merge_cells(f"{a}{f}:{b}{f}")
        borde_fila(ws, f, 1, 8)
        ws.row_dimensions[f].height = 46
    for texto, relleno in (("Cumplida", RELLENO_VERDE), ("En curso", RELLENO_AMBAR)):
        ws.conditional_formatting.add(f"G{primero}:G{ultimo}",
                                      FormulaRule(formula=[f'$G{primero}="{texto}"'], fill=relleno))

    # Cifras del fondo
    f = PL_KPI_ENC
    encabezado(ws, f, ["El fondo de emergencia en cifras", "Valor", "", "", "Qué significa", "", "", ""])
    for col in ("BCD", "EFGH"):
        ws.merge_cells(f"{col[0]}{f}:{col[-1]}{f}")
    kpis = [
        (f"Fondo de emergencia hoy", f"=Metas!$B${M_FONDO_HOY}",
         "Saldo del mes en curso según los aportes y los retiros anotados en Metas."),
        ("Meta de la etapa 3 (colchón de tres meses)", f"=Metas!$B${M_META_ETAPA3}",
         "La porción se ajusta en Metas; con 100% son los tres meses completos."),
        ("Aporte planificado al fondo durante el año", f"=Metas!$B${M_APORTE}",
         "Lo que recibiría el fondo si cada mes se aparta lo planificado, con la regla de hoy."),
    ]
    for i, (nombre, valor, nota) in enumerate(kpis):
        f = PL_KPI_INI + i
        celda(ws, f, 1, nombre)
        celda(ws, f, 2, valor, formato=COLONES, negrita=True, alineacion="right").border = BORDE
        ws.merge_cells(start_row=f, start_column=2, end_row=f, end_column=4)
        celda(ws, f, 5, nota, cursiva=True, color="595959")
        ws.merge_cells(start_row=f, start_column=5, end_row=f, end_column=8)
        ws.row_dimensions[f].height = 22

    # Regla de reparto
    f = PL_REPARTO_ENC
    encabezado(ws, f, ["Meta", "% en las etapas 1 a 3", "% desde la etapa 4", "% que se aplica hoy",
                       "En un mes normal", "En un mes con alquiler", "En todo el año", "Para qué es"])
    # El encabezado de la columna F necesita tres líneas
    ws.row_dimensions[f].height = 46
    p_col, p_prop = COL_PRES_MES[MES_NORMAL], COL_PRES_MES[MES_PROPIEDAD]
    ultimo_r = PL_REPARTO_FIN
    for i, (nombre, antes, despues) in enumerate(REPARTO):
        f, fp, es_ajuste = PL_REPARTO_INI + i, FILA_PRES[nombre], i == len(REPARTO) - 1
        celda(ws, f, 1, nombre, negrita=True)
        for col, valor in ((2, antes), (3, despues)):
            entrada(celda(ws, f, col, valor, formato="0%", alineacion="right")).border = BORDE
        celda(ws, f, 4, f"=IF($B${PL_ETAPA_NUM}>=4,C{f},B{f})", formato="0%", negrita=True, alineacion="right",
              relleno=GRIS).border = BORDE
        for col, col_mes in ((5, p_col), (6, p_prop)):
            formula = (f"={P}{col_mes}${FILA_PRES_DISP}-SUM(${get_column_letter(col)}${PL_REPARTO_INI}:"
                       f"{get_column_letter(col)}{f - 1})" if es_ajuste else f"={P}{col_mes}{fp}")
            celda(ws, f, col, formula, formato=COLONES, alineacion="right").border = BORDE
        celda(ws, f, 7, f"=SUM({P}K{fp}:V{fp})", formato=COLONES, alineacion="right").border = BORDE
        celda(ws, f, 8, PARA_QUE[nombre], cursiva=True, color="595959")
        ws.row_dimensions[f].height = 30
    f = PL_REPARTO_SUMA
    celda(ws, f, 1, "Suma (cada columna de porcentajes debe dar 100%)", negrita=True)
    for col in range(2, 8):
        letra = get_column_letter(col)
        celda(ws, f, col, f"=SUM({letra}{PL_REPARTO_INI}:{letra}{ultimo_r})", formato="0%" if col <= 4 else COLONES,
              negrita=True, alineacion="right")
    borde_fila(ws, f, 1, 8, relleno=GRIS)
    for col in "BCD":
        ws.conditional_formatting.add(f"{col}{f}", CellIsRule(operator="notEqual", formula=["1"],
                                                              fill=RELLENO_ROJO))
    celda(ws, PL_REPARTO_AVISO1, 1,
          f'=IF(ABS(B{f}-1)>0.0001,"Falta o sobra porcentaje en la columna de las etapas 1 a 3: hoy suma "'
          f'&TEXT(B{f},"0%"),IF(ABS(C{f}-1)>0.0001,"Falta o sobra porcentaje en la columna desde la etapa 4: '
          f'hoy suma "&TEXT(C{f},"0%"),"La regla está completa: cada columna suma 100%."))', negrita=True)
    ws.merge_cells(start_row=PL_REPARTO_AVISO1, start_column=1, end_row=PL_REPARTO_AVISO1, end_column=8)
    ws.row_dimensions[PL_REPARTO_AVISO1].height = 22
    ws.conditional_formatting.add(f"A{PL_REPARTO_AVISO1}", FormulaRule(
        formula=[f"OR(ABS($B${f}-1)>0.0001,ABS($C${f}-1)>0.0001)"], fill=RELLENO_ROJO))
    celda(ws, PL_REPARTO_AVISO2, 1,
          f'=IF(AND($B${PL_ETAPA_NUM}>=4,$B${PL_ETAPA_NUM}<=5),"Ya cambiaron de etapa: desde la etapa 4 se '
          'aplica la segunda columna de porcentajes. Revísenla en la reunión del mes.","")', negrita=True)
    ws.merge_cells(start_row=PL_REPARTO_AVISO2, start_column=1, end_row=PL_REPARTO_AVISO2, end_column=8)
    ws.row_dimensions[PL_REPARTO_AVISO2].height = 22

    # Metas de bienestar
    f = PL_METAS_ENC
    encabezado(ws, f, ["Proyecto", "Monto (₡)", "Mes objetivo", "Ya pagado o apartado (₡)", "Falta (₡)",
                       "Le toca del dinero de 'Bienestar y proyectos'", "Meses que faltan", "Estado"])
    acumulado = f"INDEX(Metas!$K${M_REAL_INI}:$K${M_REAL_FIN},{hoy_mes()})"
    rango_pagado = f"$D${PL_METAS_INI}:$D${PL_METAS_FIN}"
    for i, (proyecto, prioridad, monto, mes) in enumerate(PROYECTOS):
        f = PL_METAS_INI + i
        celda(ws, f, 1, f"{proyecto} (prioridad {prioridad.lower()})", negrita=True)
        valor = monto if monto is not None else f"=Metas!$B${M_COSTO}*Ingresos!$B$3"
        (entrada if monto is not None else calculada)(
            celda(ws, f, 2, valor, formato=COLONES, alineacion="right")).border = BORDE
        entrada(celda(ws, f, 3, mes, alineacion="center")).border = BORDE
        entrada(celda(ws, f, 4, 0, formato=COLONES, alineacion="right")).border = BORDE
        celda(ws, f, 5, f"=MAX(0,B{f}-D{f})", formato=COLONES, alineacion="right").border = BORDE
        celda(ws, f, 6, f"=MAX(0,{acumulado}-SUM({rango_pagado})+D{f})", formato=COLONES, alineacion="right"
              ).border = BORDE
        celda(ws, f, 7, f'=IF(ISNUMBER(MATCH(C{f},Ingresos!$D${FILA_EXTRA_ENC}:$O${FILA_EXTRA_ENC},0)),'
          f'MAX(1,MATCH(C{f},Ingresos!$D${FILA_EXTRA_ENC}:$O${FILA_EXTRA_ENC},0)-MONTH(TODAY())),"")',
              formato="0", alineacion="right").border = BORDE
        aporte = f"AVERAGE({P}K{FILA_PRES[PROYECTOS_META]}:V{FILA_PRES[PROYECTOS_META]})"
        estado = (f'=IF(B{f}<=D{f},"Lista",IF(C{f}="{SIN_FECHA}","Sin fecha",'
                  f'IF(G{f}*{aporte}+F{f}>=E{f},"En camino","Falta")))')
        celda(ws, f, 8, estado, negrita=True, alineacion="center")
        ws.row_dimensions[f].height = 30
    agregar_lista(ws, f"C{PL_METAS_INI}:C{PL_METAS_FIN}", ETIQUETAS_MESES + [SIN_FECHA])
    for texto, relleno in (("Lista", RELLENO_VERDE), ("En camino", RELLENO_VERDE), ("Falta", RELLENO_ROJO),
                           ("Sin fecha", RELLENO_AMBAR)):
        ws.conditional_formatting.add(f"H{PL_METAS_INI}:H{PL_METAS_FIN}",
                                      FormulaRule(formula=[f'$H{PL_METAS_INI}="{texto}"'], fill=relleno))
    parrafo(ws, PL_METAS_FIN + 1,
            "Monto, mes y 'Ya pagado o apartado' se escriben a mano. 'Ya pagado o apartado' es lo que salió "
            "de la meta 'Bienestar y proyectos' para ese proyecto. Una meta queda 'Lista' cuando lo pagado "
            "iguala el monto.", 8, alto=32)

    # Pasos por etapa
    f = PL_PASOS_ENC
    encabezado(ws, f, ["Etapa", "Paso 1", "", "Paso 2", "", "Paso 3", "", ""])
    for col in ("BC", "DE", "FGH"):
        ws.merge_cells(f"{col[0]}{f}:{col[-1]}{f}")
    for i, pasos in enumerate(ETAPAS_PASOS):
        f = PL_PASOS_INI + i
        celda(ws, f, 1, f"{i + 1}. {etapas[i][0]}", negrita=True)
        for col, texto in zip((2, 4, 6), pasos):
            celda(ws, f, col, texto)
        for col in ("BC", "DE", "FGH"):
            ws.merge_cells(f"{col[0]}{f}:{col[-1]}{f}")
        borde_fila(ws, f, 1, 8)
        ws.row_dimensions[f].height = alto_texto(max(pasos, key=len), 30)
    f = PL_PASOS_FIN
    celda(ws, f, 1, "Todas cumplidas", negrita=True)
    for col, texto in zip((2, 4, 6), PASOS_LISTOS):
        celda(ws, f, col, texto)
    for col in ("BC", "DE", "FGH"):
        ws.merge_cells(f"{col[0]}{f}:{col[-1]}{f}")
    borde_fila(ws, f, 1, 8)
    ws.row_dimensions[f].height = alto_texto(max(PASOS_LISTOS, key=len), 30)

    f = PL_PASOS_FIN + 2
    seccion(ws, f, "Qué es una emergencia (y qué no)", 8)
    f += 1
    encabezado(ws, f, ["Sí es una emergencia: se paga del fondo", "", "", "", "No es una emergencia", "", "", ""])
    ws.merge_cells(start_row=f, start_column=1, end_row=f, end_column=4)
    ws.merge_cells(start_row=f, start_column=5, end_row=f, end_column=8)
    for i in range(max(len(SI_EMERGENCIA), len(NO_EMERGENCIA))):
        f += 1
        if i < len(SI_EMERGENCIA):
            celda(ws, f, 1, f"{i + 1}. {SI_EMERGENCIA[i]}")
            ws.merge_cells(start_row=f, start_column=1, end_row=f, end_column=4)
        if i < len(NO_EMERGENCIA):
            celda(ws, f, 5, f"{i + 1}. {NO_EMERGENCIA[i]}")
            ws.merge_cells(start_row=f, start_column=5, end_row=f, end_column=8)
        ws.row_dimensions[f].height = 30
    f += 2
    parrafo(ws, f, "Cada retiro se anota en Metas, en la columna 'Retiro'. Después de usar el fondo, se vuelve "
            "a llenar primero, antes de añadir otra meta.", 8, alto=30)
    f += 2
    seccion(ws, f, "La regla del dinero que no llega todos los meses", 8)
    f += 1
    parrafo(ws, f, "El pago del alquiler de la propiedad, el trabajo freelance, un bono o cualquier otro ingreso "
            "extraordinario no se gasta antes de llegar. El día que llega se reparte entero con la regla de "
            "esta hoja, igual que el sobrante de cada mes. Así son esos ingresos los que llenan el fondo y "
            "acercan las metas, y el presupuesto de todos los meses no depende de ellos.", 8, alto=52)
    ws.print_area = f"A1:H{f}"
    configurar_pagina(ws, horizontal=False)
    return ws


# ---------------------------------------------------------------- Hábitos

GUION = [
    ("5 min", f"Lo que sí salió. Cada quien dice una cosa que le salió bien en el mes."),
    ("5 min", "Las cifras del libro. Se mira cuánto fue a cada lugar en el mes, con el Resumen y el "
              "Balance por persona: ingreso, gasto real y cuánto se apartó para cada meta."),
    ("5 min", "Lo que se pasó. Se busca la causa: no se anotó, no estaba previsto o no se apartó."),
    ("5 min", "Una sola decisión para el mes que viene. Se escribe en la última columna de la tabla."),
]
PREGUNTAS = [
    "¿Qué falló: olvidar anotar, no apartar, no reunirse o un gasto que sorprendió?",
    "¿Qué se simplifica este mes para que el método pese menos?",
    "¿Qué decisión se toma y quién la hace?",
]


def hoja_habitos(wb):
    ws = wb.create_sheet("Hábitos")
    ws.sheet_view.showGridLines = False
    ancho(ws, {"A": 12, "B": 24, "C": 17, "D": 18, "E": 20, "F": 20, "G": 14, "H": 10, "I": 46})
    titulo(ws, f"Hábitos {ANIO}",
           "Celdas amarillas: cada mes, cada quien marca si apartó lo suyo; la reunión y la decisión se "
           "marcan en familia", col_fin=9)
    encabezado(ws, H_ENC, ["Mes", "Se anotaron los gastos 9 de cada 10 días", f"{NOMBRE_CORTO[CARLOS]} apartó lo suyo",
                           f"{NOMBRE_CORTO[MARIA]} apartó lo suyo", "Reunión de 20 minutos hecha",
                           "El fondo de emergencia siguió intacto", "Mes completo", "Racha", "Una decisión del mes"])
    ws.row_dimensions[H_ENC].height = 48
    for i in range(12):
        f, hoja = H_INI + i, f"'{MESES[i]}-{ANIO}'"
        celda(ws, f, 1, ETIQUETAS_MESES[i], negrita=True)
        celda(ws, f, 2, f"={hoja}!$K${FILA_REG_SECCION}", alineacion="center")
        # Cada quien marca su propia casilla
        entrada(celda(ws, f, 3, None, alineacion="center"))
        entrada(celda(ws, f, 4, None, alineacion="center"))
        celda(ws, f, 5, f'=IF(N(Metas!D{M_PROY_INI + i})=0,"Sí","No")', alineacion="center")
        celda(ws, f, 6, f'=IF(COUNTA(C{f}:D{f})=0,"",IF(AND(B{f}="Sí",C{f}="Sí",D{f}="Sí",E{f}="Sí"),"Sí","No"))',
              negrita=True, alineacion="center")
        celda(ws, f, 7, f'=IF(F{f}="","",IF(F{f}="Sí",N(H{f - 1})+1,0))', formato="0", negrita=True,
              alineacion="center")
        entrada(celda(ws, f, 9, None))
        borde_fila(ws, f, 1, 9)
        ws.row_dimensions[f].height = 30
    agregar_lista(ws, f"C{H_INI}:E{H_FIN}", ["Sí", "No"])
    for texto, relleno in (("Sí", RELLENO_VERDE), ("No", RELLENO_ROJO)):
        ws.conditional_formatting.add(f"B{H_INI}:G{H_FIN}",
                                      FormulaRule(formula=[f'B{H_INI}="{texto}"'], fill=relleno))

    col_racha = get_column_letter(7)
    racha = f'LOOKUP(2,1/(${col_racha}${H_INI}:${col_racha}${H_FIN}<>""),${col_racha}${H_INI}:${col_racha}${H_FIN})'
    resumen = [
        (H_COMPLETADOS, "Meses completados en el año", f'=COUNTIF($F${H_INI}:$F${H_FIN},"Sí")', "0",
         "Meses con los cuatro hábitos en verde."),
        (H_RACHA, "Racha actual (meses seguidos)", f"=IFERROR({racha},0)", "0",
         "Se reinicia a 0 si un mes no se completa; lo andado no se borra."),
        (H_CON_DATOS, "Meses con datos", f'=SUMPRODUCT(--(${col_racha}${H_INI}:${col_racha}${H_FIN}<>""))', "0",
         None),
    ]
    for f, nombre, formula, formato, nota in resumen:
        celda(ws, f, 1, nombre, negrita=f == H_RACHA)
        ws.merge_cells(start_row=f, start_column=1, end_row=f, end_column=3)
        celda(ws, f, 4, formula, formato=formato, negrita=True, alineacion="right").border = BORDE
        if nota:
            celda(ws, f, 5, nota, cursiva=True, color="595959")
            ws.merge_cells(start_row=f, start_column=5, end_row=f, end_column=9)
    celda(ws, H_AVISO, 1,
          f'=IF($D${H_CON_DATOS}<2,"Todavía no hay dos meses con datos.",IF($D${H_RACHA}>0,"La racha sigue. '
          'Sigan así.","Dos meses seguidos sin completar no es un fracaso: es la señal de que el método pesa '
          'demasiado. Cambien una sola cosa este mes."))', negrita=True)
    ws.merge_cells(start_row=H_AVISO, start_column=1, end_row=H_AVISO, end_column=9)
    ws.row_dimensions[H_AVISO].height = 32
    ws.conditional_formatting.add(f"A{H_AVISO}", FormulaRule(
        formula=[f"AND($D${H_CON_DATOS}>=2,$D${H_RACHA}=0)"], fill=RELLENO_AMBAR))

    f = H_AVISO + 2
    seccion(ws, f, "Guion de la reunión: 20 minutos, el último domingo del mes", 9)
    f += 1
    encabezado(ws, f, ["Tiempo", "Qué se habla", "", "", "", "", "", "", "Hecho"])
    ws.merge_cells(start_row=f, start_column=2, end_row=f, end_column=8)
    for i, (tiempo, texto) in enumerate(GUION):
        f += 1
        celda(ws, f, 1, tiempo, alineacion="center")
        celda(ws, f, 2, f"{i + 1}. {texto}")
        ws.merge_cells(start_row=f, start_column=2, end_row=f, end_column=8)
        entrada(celda(ws, f, 9, None, alineacion="center"))
        borde_fila(ws, f, 1, 9)
        ws.row_dimensions[f].height = 26
    agregar_lista(ws, f"I{f - len(GUION) + 1}:I{f}", ["Sí", "No"])

    f += 2
    seccion(ws, f, "Si la racha se rompe: ¿qué cambiamos?", 9)
    f += 1
    encabezado(ws, f, ["Pregunta", "", "", "", "", "", "", "", "Respuesta de la familia"])
    ws.merge_cells(start_row=f, start_column=1, end_row=f, end_column=8)
    for i, pregunta in enumerate(PREGUNTAS):
        f += 1
        celda(ws, f, 1, f"{i + 1}. {pregunta}")
        ws.merge_cells(start_row=f, start_column=1, end_row=f, end_column=8)
        entrada(celda(ws, f, 9, None))
        borde_fila(ws, f, 1, 9)
        ws.row_dimensions[f].height = 32
    f += 2
    parrafo(ws, f, "El hábito de anotar y el del fondo intacto se llenan solos, con lo anotado en la hoja de "
            "cada mes y en Metas. Los otros se marcan a mano: cada quien su casilla de 'apartó lo suyo', y la "
            "reunión y la decisión en familia. Un mes queda completo cuando los cuatro hábitos se cumplieron.",
            9, alto=44)
    ws.print_area = f"A1:I{f}"
    configurar_pagina(ws, horizontal=False)
    return ws


# ---------------------------------------------------------------- Clases

C_FIN = C_INI + 9


def hoja_clases(wb):
    ws = wb.create_sheet("Clases")
    ancho(ws, {"A": 5, "B": 30, "C": 66, "D": 56, "E": 44, **{get_column_letter(6 + k): 13
                                                           for k in range(len(PERSONAS))}})
    titulo(ws, "Clases de finanzas de la familia",
           "Diez lecciones cortas, en orden. Cada una trae un ejemplo con el dinero de la familia y un "
           "ejercicio de cinco minutos. Cada quien marca su columna al terminar. Las rutas propias de Sara y "
           f"de {CARLOS_ALFONSO} están en la página {PAGINAS_WEB[0][1]}", col_fin=5 + len(PERSONAS))
    encabezado(ws, C_ENC, ["Nº", "Lección", "Qué aprender", "Ejemplo con el dinero de la familia", "Ejercicio"]
                           + [f"Terminada: {NOMBRE_CORTO[p]}" for p in PERSONAS])
    lecciones = clases()
    ultima = get_column_letter(5 + len(PERSONAS))
    for i, (nombre, ideas, ejemplo, ejercicio) in enumerate(lecciones):
        f = C_INI + i
        texto = "\n".join(f"• {idea}" for idea in ideas)
        trozos = ejemplo.split('"')
        largo_ejemplo = sum(len(t) for t in trozos[1::2]) + 22 * ejemplo.count("TEXT(")
        celda(ws, f, 1, i + 1, negrita=True, alineacion="center")
        # El número va en la columna A; aquí solo el nombre de la lección
        celda(ws, f, 2, nombre[0].upper() + nombre[1:], negrita=True)
        celda(ws, f, 3, texto)
        celda(ws, f, 4, ejemplo)
        celda(ws, f, 5, ejercicio)
        for k in range(len(PERSONAS)):
            entrada(celda(ws, f, 6 + k, None, alineacion="center"))
        borde_fila(ws, f, 1, 5 + len(PERSONAS))
        ws.row_dimensions[f].height = max(alto_texto(texto, 72), alto_texto(largo_ejemplo, 60),
                                          alto_texto(ejercicio, 48))
    agregar_lista(ws, f"F{C_INI}:{ultima}{C_FIN}", ["Sí", "No"])
    # La fila se pinta de verde cuando los cuatro terminaron la lección
    ws.conditional_formatting.add(f"A{C_INI}:{ultima}{C_FIN}",
                                  FormulaRule(formula=[f'COUNTIF($F{C_INI}:${ultima}{C_INI},"Sí")={len(PERSONAS)}'],
                                              fill=RELLENO_VERDE))
    ws.row_dimensions[C_ENC].height = 46
    ws.print_area = f"A1:{ultima}{C_FIN}"
    configurar_pagina(ws, horizontal=True)
    return ws


# ---------------------------------------------------------------- Mi mes

MM_SEL = 4        # selectores: B4 nombre, D4 mes
MM_ENC = 5
MM_INGRESO = 6
MM_GRUPOS = MM_INGRESO + 1                     # Deducciones, Fijos, Variables
MM_RESERVA = MM_GRUPOS + 3
MM_OBLIG = MM_RESERVA + 1                      # total de obligaciones
MM_METAS_SEC = MM_OBLIG + 2
MM_META_ENC = MM_METAS_SEC + 1
MM_META_INI = MM_META_ENC + 1
MM_META_FIN = MM_META_INI + len(REPARTO) - 1
MM_APARTAR = MM_META_FIN + 1                   # total de metas: lo que falta apartar
MM_SALDO = MM_APARTAR + 2
MM_SIN_DESTINO = MM_SALDO + 1
MM_AVISO = MM_SALDO + 3
MM_LINEAS, MM_PAGADO, MM_DIAS = MM_AVISO + 2, MM_AVISO + 3, MM_AVISO + 4
MM_NOTA = MM_DIAS + 2
MM_AYUDA = 4                                   # celdas de ayuda, en la columna H (oculta)


def hoja_mi_mes(wb):
    ws = wb.create_sheet("Mi mes")
    ws.sheet_view.showGridLines = False
    ancho(ws, {"A": 54, "B": 18, "C": 18, "D": 22, "E": 46, "H": 10})
    titulo(ws, "Mi mes", "Elige tu nombre y el mes: aquí está tu parte: lo que te toca cubrir, lo que has anotado y "
                        "lo que te toca apartar", col_fin=5)
    hoy = date.today()
    quien, mes = f"$B${MM_SEL}", f"$D${MM_SEL}"
    celda(ws, MM_SEL, 1, "Mi nombre", negrita=True, alineacion="right")
    entrada(celda(ws, MM_SEL, 2, CARLOS, negrita=True)).border = BORDE
    celda(ws, MM_SEL, 3, "Mes", negrita=True, alineacion="right")
    entrada(celda(ws, MM_SEL, 4,
                  ETIQUETAS_MESES[hoy.month - 1] if hoy.year == ANIO else ETIQUETAS_MESES[0],
                  negrita=True)).border = BORDE
    ws.row_dimensions[MM_SEL].height = 24
    ws.row_dimensions[MM_SEL].height = 24
    agregar_lista(ws, f"B{MM_SEL}", PERSONAS)
    agregar_lista(ws, f"D{MM_SEL}", ETIQUETAS_MESES)

    # Celdas de ayuda (ocultas): hoja del mes, columna del plan y de lo real de esa persona, posición de su
    # ingreso. Sara y Carlos Alfonso administran su mesada en la hoja Mesadas: la columna Z está vacía y da ₡0.
    ayudas = [
        # Nombre de la hoja del mes entre comillas simples: la etiqueta "Ene 2027" es la hoja 'Ene-2027'
        f'=CHAR(39)&SUBSTITUTE({mes}," ","-")&CHAR(39)',
        f'=IF({quien}="{CARLOS}","C",IF({quien}="{MARIA}","D","Z"))',
        f'=IF($H${MM_AYUDA + 1}="Z","Z",IF($H${MM_AYUDA + 1}="C","F","G"))',
        f'=IFERROR(MATCH("Ingreso de "&{quien},Ingresos!$A${FILA_INGRESO_CARLOS}:$A${FILA_INGRESO_MARIA},0),0)',
    ]
    for k, formula in enumerate(ayudas):
        celda(ws, MM_AYUDA + k, 8, formula)
    ws.column_dimensions["H"].hidden = True
    hoja = f"$H${MM_AYUDA}"
    col_plan, col_real, fila_ingreso = (f"$H${MM_AYUDA + k}" for k in (1, 2, 3))

    def celda_de(col, fila):
        """Una celda de la hoja del mes elegido (la columna puede salir de una celda de ayuda)."""
        return f'INDIRECT({hoja}&"!"&{col}&"{fila}")'

    def rango(col, fila):
        """Desde una fila del presupuesto hasta la última, en la hoja del mes elegido."""
        return f'INDIRECT({hoja}&"!"&{col}&"${fila}:\"&{col}&"${FILA_MES_FIN + 1}")'

    primera, ultima = FILA_MES_INI, FILA_MES_INI + len(PRESUPUESTO) - 1
    etiquetas = f'INDIRECT({hoja}&"!$A${primera}:$A${ultima}")'

    encabezado(ws, MM_ENC, ["Lo que entra y lo que me toca cubrir", "Lo que me toca", "Lo que ya anoté",
                            "Me queda", ""])
    celda(ws, MM_INGRESO, 1, "Mi ingreso del mes", negrita=True)
    celda(ws, MM_INGRESO, 2,
          f'=IF({fila_ingreso}=0,0,INDEX(Ingresos!$D${FILA_INGRESO_CARLOS}:$O${FILA_INGRESO_MARIA},{fila_ingreso},'
          f'MATCH({mes},Ingresos!$D${FILA_EXTRA_ENC}:$O${FILA_EXTRA_ENC},0)))',
          formato=COLONES, negrita=True, alineacion="right")
    celda(ws, MM_INGRESO, 4, f"=B{MM_INGRESO}", formato=COLONES, alineacion="right")
    celda(ws, MM_INGRESO, 5, "Todo lo que entra a tus manos este mes.", cursiva=True, color="595959")
    for k, grupo in enumerate(GRUPOS[:3]):
        f = MM_GRUPOS + k
        celda(ws, f, 1, grupo)
        for col, columna in ((2, col_plan), (3, col_real)):
            celda(ws, f, col, f"=SUMIF({etiquetas},$A{f},{rango(columna, primera)})",
                  formato=COLONES, alineacion="right")
        celda(ws, f, 4, f"=B{f}-C{f}", formato=COLONES, alineacion="right")
    f = MM_RESERVA
    celda(ws, f, 1, RESERVA_ANUAL)
    for col, columna in ((2, col_plan), (3, col_real)):
        celda(ws, f, col, "=" + celda_de(columna, FILA_MES[RESERVA_ANUAL]), formato=COLONES, alineacion="right")
    celda(ws, f, 4, f"=B{f}-C{f}", formato=COLONES, alineacion="right")
    celda(ws, f, 5, "Para los gastos que no llegan todos los meses.", cursiva=True,
          color="595959")
    for f in range(MM_GRUPOS, MM_RESERVA + 1):
        borde_fila(ws, f, 1, 4)
        ws.row_dimensions[f].height = 22
    f = MM_OBLIG
    celda(ws, f, 1, "Obligaciones en total", negrita=True)
    for col in (2, 3, 4):
        letra = get_column_letter(col)
        celda(ws, f, col, f"=SUM({letra}{MM_GRUPOS}:{letra}{MM_RESERVA})", formato=COLONES, negrita=True,
              alineacion="right")
    borde_fila(ws, f, 1, 4, relleno=GRIS)
    ws.row_dimensions[f].height = 22
    borde_fila(ws, MM_INGRESO, 1, 4)
    ws.row_dimensions[MM_INGRESO].height = 22

    seccion(ws, MM_METAS_SEC, "Lo que me toca apartar para las metas", 5)
    encabezado(ws, MM_META_ENC, ["Meta", "Lo que me toca apartar", "Lo que ya aparté", "Me falta apartar", ""])
    for meta in NOMBRE_REPARTO:
        f = MM_META_INI + NOMBRE_REPARTO.index(meta)
        celda(ws, f, 1, meta)
        celda(ws, f, 2, "=" + celda_de(col_plan, FILA_MES[meta]), formato=COLONES, alineacion="right")
        celda(ws, f, 3, "=" + celda_de(col_real, FILA_MES[meta]), formato=COLONES, alineacion="right")
        celda(ws, f, 4, f"=B{f}-C{f}", formato=COLONES, alineacion="right")
        borde_fila(ws, f, 1, 4)
        ws.row_dimensions[f].height = 22
    f = MM_APARTAR
    celda(ws, f, 1, "Todas las metas", negrita=True)
    for col in (2, 3, 4):
        letra = get_column_letter(col)
        celda(ws, f, col, f"=SUM({letra}{MM_META_INI}:{letra}{MM_META_FIN})", formato=COLONES, negrita=True,
              alineacion="right")
    borde_fila(ws, f, 1, 4, relleno=GRIS)
    ws.row_dimensions[f].height = 22
    celda(ws, f + 1, 1, "Se aparta el día de pago. Después se marca la casilla de "
                        "'apartó lo suyo' en la hoja Hábitos.", cursiva=True, color="595959")
    ws.merge_cells(start_row=f + 1, start_column=1, end_row=f + 1, end_column=5)
    ws.row_dimensions[f + 1].height = 22

    f = MM_SALDO
    celda(ws, f, 1, "Mi saldo (debe dar ₡0)", negrita=True)
    celda(ws, f, 3, "Ingreso menos lo que te toca cubrir y apartar.", cursiva=True, color="595959")
    ws.merge_cells(start_row=f, start_column=3, end_row=f, end_column=5)
    celda(ws, f, 2, f"=B{MM_INGRESO}-B{MM_OBLIG}-B{MM_APARTAR}", formato=COLONES, negrita=True,
          alineacion="right").border = BORDE
    borde_fila(ws, f, 1, 1)
    ws.row_dimensions[f].height = 22
    f = MM_SIN_DESTINO
    celda(ws, f, 1, "Lo mío que todavía no tiene destino, según lo anotado")
    celda(ws, f, 2, f"=B{MM_INGRESO}-C{MM_OBLIG}-C{MM_APARTAR}", formato=COLONES, alineacion="right").border = BORDE
    borde_fila(ws, f, 1, 1)
    celda(ws, f, 3, "Es lo que te queda por gastar más lo que te falta apartar. Llega a ₡0 cuando el mes cerró.",
          cursiva=True, color="595959")
    ws.merge_cells(start_row=f, start_column=3, end_row=f, end_column=5)
    ws.row_dimensions[f].height = 22

    falta_oblig, falta_metas = f"D{MM_OBLIG}", f"D{MM_APARTAR}"
    aviso = (
        f'=IF($H${MM_AYUDA + 1}="Z","Tu mesada se lleva en la hoja Mesadas: plan, meta y registro.",'
        f'IF(AND(C{MM_OBLIG}=0,C{MM_APARTAR}=0),"Todavía no has anotado nada de este mes. Empieza hoy: cada '
        f'gasto, una línea del registro con tu nombre.",'
        f'IF({falta_oblig}<0,"Ya gastaste ₡"&TEXT(-{falta_oblig},"#,##0")&" más del plan en obligaciones. El '
        f'ajuste sale de salidas y ropa, nunca del fondo de emergencia.",'
        f'IF({falta_metas}>0,"Te falta apartar ₡"&TEXT({falta_metas},"#,##0")&" para tus metas. Hazlo hoy, '
        f'y marca tu casilla en Hábitos.",'
        f'IF({falta_oblig}>0,"Al día con tus metas. Todavía te quedan ₡"&TEXT({falta_oblig},"#,##0")&" de '
        f'obligaciones por gastar.",'
        f'"Al día: obligaciones dentro del plan y metas apartadas. Así se cierra tu mes en ₡0.")))))'
    )
    celda(ws, MM_AVISO, 1, aviso, negrita=True, alineacion="center")
    ws.merge_cells(start_row=MM_AVISO, start_column=1, end_row=MM_AVISO, end_column=5)
    borde_fila(ws, MM_AVISO, 1, 5)
    ws.row_dimensions[MM_AVISO].height = 42

    reg = lambda col: f'INDIRECT({hoja}&"!${col}${REG_INI}:${col}${REG_FIN}")'
    k = lambda fila: f'INDIRECT({hoja}&"!$K${fila}")'
    filas_registro = [
        (MM_LINEAS, "Líneas del registro que llevan mi nombre",
         f'=SUMPRODUCT(--({reg("D")}={quien}))', "0", None),
        (MM_PAGADO, "Colones que pagué yo (anotados)",
         f'=SUMPRODUCT(--({reg("D")}={quien}),{reg("E")})', COLONES, None),
        (MM_DIAS, "Días con gastos anotados (todos los que anotan)",
         # Las celdas de ayuda del registro están en la columna K (oculta) de la hoja del mes
         f'=IF({k(FILA_REG_TRANSCURRIDOS)}=0,"Todavía no empieza",'
         f'{k(FILA_REG_DIAS)}&" de "&{k(FILA_REG_TRANSCURRIDOS)})', None, "right"),
    ]
    for f, nombre, formula, formato, alineacion in filas_registro:
        celda(ws, f, 1, nombre)
        celda(ws, f, 2, formula, formato=formato, negrita=True, alineacion="right")
        borde_fila(ws, f, 1, 2)
        ws.row_dimensions[f].height = 22

    parrafo(ws, MM_NOTA,
            "Estas cifras salen solas de la hoja del mes y del registro: cada gasto lleva quién lo pagó. En la "
            "reunión del mes se miran el Resumen y el Balance por persona, donde tu saldo debe dar ₡0.", 5,
            alto=alto_texto("Estas cifras salen solas de la hoja del mes y del registro: cada gasto lleva quién lo "
                            "pagó. En la reunión del mes se miran el Resumen y el Balance por persona, donde tu "
                            "saldo debe dar ₡0.", 118))

    ws.conditional_formatting.add(f"D{MM_GRUPOS}:D{MM_OBLIG}", CellIsRule(
        operator="lessThan", formula=["0"], fill=RELLENO_ROJO))
    ws.conditional_formatting.add(f"D{MM_APARTAR}", CellIsRule(operator="greaterThan", formula=["0"],
                                                                fill=RELLENO_AMBAR))
    ws.conditional_formatting.add(f"D{MM_APARTAR}", FormulaRule(
        formula=[f"AND(C{MM_APARTAR}>0,D{MM_APARTAR}=0)"], fill=RELLENO_VERDE))
    ws.conditional_formatting.add(f"B{MM_SALDO}", CellIsRule(operator="notEqual", formula=["0"], fill=RELLENO_ROJO))
    ws.print_area = f"A1:E{MM_NOTA}"
    configurar_pagina(ws, horizontal=False, una_pagina=True)
    return {
        "quien": f"B{MM_SEL}", "mes": f"D{MM_SEL}", "ingreso": f"B{MM_INGRESO}",
        "oblig_plan": f"B{MM_OBLIG}", "oblig_real": f"C{MM_OBLIG}", "oblig_queda": f"D{MM_OBLIG}",
        "metas_plan": f"B{MM_APARTAR}", "metas_real": f"C{MM_APARTAR}", "falta_apartar": f"D{MM_APARTAR}",
        "saldo": f"B{MM_SALDO}", "aviso": f"A{MM_AVISO}", "filas_metas": [MM_META_INI, MM_META_FIN],
        "lineas": f"B{MM_LINEAS}", "pagado": f"B{MM_PAGADO}",
    }


# ---------------------------------------------------------------- Mesadas

MS_RUBROS = ["Gastar", "Ahorrar para mi meta", "Compartir"]
MS_LINEAS = 20
MS_ALTO = MS_LINEAS + 22              # filas de cada bloque


def bloque_mesada(ws, f0, nombre, periodo):
    """Plan a cero, meta y registro de la mesada de un hijo. Devuelve las posiciones para la verificación."""
    nota = {"cursiva": True, "color": "595959"}
    seccion(ws, f0, f"{nombre}: mesada {periodo}", 5)
    celda(ws, f0 + 1, 1, "Período (mes o semana)", negrita=True)
    entrada(celda(ws, f0 + 1, 2, None)).border = BORDE
    celda(ws, f0 + 2, 1, "Mesada del período", negrita=True)
    mesada = entrada(celda(ws, f0 + 2, 2, None, formato=COLONES, negrita=True, alineacion="right"))
    mesada.border = BORDE

    encabezado(ws, f0 + 4, ["Plan a cero: cada colón con un nombre", "Plan", "Anotado", "Me queda", ""])
    registro_ini, registro_fin = f0 + 19, f0 + 19 + MS_LINEAS - 1
    for k, rubro in enumerate(MS_RUBROS):
        f = f0 + 5 + k
        celda(ws, f, 1, rubro)
        entrada(celda(ws, f, 2, None, formato=COLONES, alineacion="right"))
        celda(ws, f, 3, f'=SUMIF($C${registro_ini}:$C${registro_fin},$A{f},$D${registro_ini}:$D${registro_fin})',
              formato=COLONES, alineacion="right")
        celda(ws, f, 4, f"=B{f}-C{f}", formato=COLONES, alineacion="right")
        borde_fila(ws, f, 1, 4)
        ws.row_dimensions[f].height = 22
    f = f0 + 8
    celda(ws, f, 1, "Suma del plan", negrita=True)
    for col in (2, 3, 4):
        letra = get_column_letter(col)
        celda(ws, f, col, f"=SUM({letra}{f0 + 5}:{letra}{f0 + 7})", formato=COLONES, negrita=True,
              alineacion="right")
    borde_fila(ws, f, 1, 4, relleno=GRIS)
    ws.row_dimensions[f].height = 22
    f = f0 + 9
    celda(ws, f, 1, "Mesada menos el plan (debe dar ₡0)", negrita=True)
    saldo = f"D{f}"
    celda(ws, f, 4, f"=IF(COUNT(B{f0 + 2}:B{f0 + 7})=0,\"\",B{f0 + 2}-B{f0 + 8})", formato=COLONES, negrita=True,
          alineacion="right")
    borde_fila(ws, f, 1, 4)
    ws.row_dimensions[f].height = 22
    ws.conditional_formatting.add(saldo, FormulaRule(
        formula=[f"AND(ISNUMBER({saldo}),{saldo}<>0)"], fill=RELLENO_ROJO))
    for f in (f0 + 1, f0 + 2):
        ws.row_dimensions[f].height = 22

    seccion(ws, f0 + 11, "Mi meta", 5)
    textos = [(f0 + 12, "Qué quiero", None), (f0 + 13, "Cuánto cuesta", COLONES),
              (f0 + 14, "Ya tengo ahorrado", COLONES)]
    for f, texto, formato in textos:
        celda(ws, f, 1, texto, negrita=True)
        entrada(celda(ws, f, 2, None, formato=formato, alineacion="right" if formato else "left")).border = BORDE
        ws.row_dimensions[f].height = 22
    ws.merge_cells(start_row=f0 + 12, start_column=2, end_row=f0 + 12, end_column=5)
    f = f0 + 15
    celda(ws, f, 1, "Me falta para mi meta", negrita=True)
    falta = f"B{f}"
    celda(ws, f, 2, f'=IF(OR(B{f0 + 13}="",B{f0 + 14}=""),"",B{f0 + 13}-B{f0 + 14})', formato=COLONES,
          negrita=True, alineacion="right").border = BORDE
    celda(ws, f, 3, "períodos me faltan, ahorrando lo del plan:", alineacion="right")
    ws.merge_cells(start_row=f, start_column=3, end_row=f, end_column=4)
    celda(ws, f, 5, f'=IF(OR({falta}="",{falta}<=0,B{f0 + 6}<=0),"",ROUNDUP({falta}/B{f0 + 6},0))', formato="0",
          negrita=True, alineacion="center").border = BORDE
    ws.row_dimensions[f].height = 22

    seccion(ws, f0 + 17, "Mi registro: una línea por cada vez que uso dinero de mi mesada", 5)
    encabezado(ws, f0 + 18, ["Fecha", "Qué me llevé o pagué", "Rubro", "Monto", "Nota"])
    for f in range(registro_ini, registro_fin + 1):
        for col in range(1, 6):
            entrada(celda(ws, f, col, None, formato="dd/mm/yyyy" if col == 1 else COLONES if col == 4 else None,
                          alineacion="center" if col in (1, 3) else "right" if col == 4 else "left")).border = BORDE
        ws.row_dimensions[f].height = 20
    agregar_lista(ws, f"C{registro_ini}:C{registro_fin}", MS_RUBROS)
    parrafo(ws, registro_fin + 2,
            "Tu mesada se lleva con este plan y este registro. Cuando empieza otro período, suma "
            "lo anotado en 'Ahorrar para mi meta' a 'Ya tengo ahorrado', borra las líneas del registro y vuelve "
            "a repartir la mesada a cero.", 5, alto=alto_texto(
                "Tu mesada se lleva con este plan y este registro. Cuando empieza otro período, "
                "suma lo anotado en 'Ahorrar para mi meta' a 'Ya tengo ahorrado', borra las líneas del registro "
                "y vuelve a repartir la mesada a cero.", 118))
    return {"periodo": f"B{f0 + 1}", "mesada": f"B{f0 + 2}", "plan": [f0 + 5, f0 + 7],
            "suma_plan": f"B{f0 + 8}", "saldo": saldo, "meta_falta": falta,
            "registro": [registro_ini, registro_fin]}


def hoja_mesadas(wb):
    ws = wb.create_sheet("Mesadas")
    ws.sheet_view.showGridLines = False
    ancho(ws, {"A": 44, "B": 22, "C": 20, "D": 22, "E": 30})
    titulo(ws, "Mesadas", "El plan y el registro de la mesada de cada hijo. Celdas amarillas: cada quien llena "
                         "las suyas", col_fin=5)
    parrafo(ws, 3, "Método de los tres frascos: la mesada se reparte a cero entre gastar, ahorrar para mi meta "
                   "y compartir. Lo que se anota aquí es lo que cuenta.", 5, alto=30)
    sara = bloque_mesada(ws, 5, SARA, "mensual")
    carlos = bloque_mesada(ws, 5 + MS_ALTO, CARLOS_ALFONSO, "semanal")
    ws.print_area = f"A1:E{5 + 2 * MS_ALTO - 3}"
    configurar_pagina(ws, horizontal=False)
    return {"bloques": [sara, carlos], "rubros": MS_RUBROS}


# ---------------------------------------------------------------- Ensamblaje

RUTA_LAYOUT = Path(__file__).with_name("layout.json")


def main():
    verificar_balance()
    wb = Workbook()
    hoja_inicio(wb)
    hoja_clases(wb)
    hoja_plan(wb)
    hoja_habitos(wb)
    hoja_ingresos(wb)
    hoja_presupuesto(wb)
    pos_balance = hoja_balance(wb)
    pos_mi_mes = hoja_mi_mes(wb)
    pos_mesadas = hoja_mesadas(wb)
    for i in range(12):
        hoja_mes(wb, i)
    pos_metas = hoja_metas(wb)
    hoja_gastos_anuales(wb)
    hoja_resumen(wb)
    wb.calculation.fullCalcOnLoad = True
    wb.save(RUTA_SALIDA)

    # Posiciones que usa la verificación en Excel, para no dejar direcciones sueltas en el script
    layout = {
        "hojas": wb.sheetnames,
        "tipo_cambio": "Ingresos!B3",
        "ingresos": {
            "corriente": FILA_ING_CORRIENTE, "extraordinarios": FILA_ING_EXTRA, "total": FILA_INGRESO_TOTAL,
            "carlos": FILA_INGRESO_CARLOS, "maria": FILA_INGRESO_MARIA, "columna_total": "R",
            "freelance": {"fila": FILA_EXTRA_INI + 2, "mes": "P", "monto": "Q"},
        },
        "presupuesto": {
            "primera": FILA_PRES_INI, "fin": FILA_PRES_FIN, "metas_ini": FILA_PRES_META_INI,
            "metas_fin": FILA_PRES_META_FIN, "disponible": [FILA_PRES_DISP_CARLOS, FILA_PRES_DISP_MARIA,
                                                            FILA_PRES_DISP],
            "total": FILA_PRES_TOTAL, "comprobacion": [FILA_PRES_COMPROBACION, FILA_PRES_COMPROBACION + 2],
            "filas": FILA_PRES,
        },
        "balance": pos_balance,
        "mes": {"primera": FILA_MES_INI, "fin": FILA_MES_FIN, "total": FILA_MES_TOTAL, "filas": FILA_MES,
                "registro": [REG_INI, REG_FIN], "dias_anotados": f"K{FILA_REG_DIAS}",
                "dias_transcurridos": f"K{FILA_REG_TRANSCURRIDOS}", "aviso_dias": f"I{FILA_REG_SECCION}",
                "completo": f"K{FILA_REG_SECCION}", "columnas_mes": COL_PRES_MES},
        "metas": pos_metas,
        "anuales": {"primera": FILA_ANUALES_INI, "fin": FILA_ANUALES_FIN, "total": FILA_ANUALES_TOTAL,
                    "saldo": FILA_ANUALES_SALDO},
        # Hoja Resumen: ingreso, gasto plan, gasto real, metas plan, metas real, sobrante, fondo
        "resumen": {"filas": list(range(5, 12))},
        "plan": {"etapa": f"B{PL_ETAPA_NUM}", "etapas": [PL_ETAPA_INI, PL_ETAPA_FIN], "reparto": PL_REPARTO_INI,
                 "reparto_suma": PL_REPARTO_SUMA, "metas_bienestar": [PL_METAS_INI, PL_METAS_FIN]},
        "habitos": {"filas": [H_INI, H_FIN], "completados": f"D{H_COMPLETADOS}", "racha": f"D{H_RACHA}",
                    "con_datos": f"D{H_CON_DATOS}",
                    # Columnas: apartó lo suyo (una por adulto), reunión, mes completo, racha, decisión
                    "columnas": {"aparto": ["C", "D"], "reunion": "E", "mes_completo": "F", "racha": "H",
                                 "decision": "I"}},
        "clases": {"filas": [C_INI, C_FIN], "columnas": [get_column_letter(6 + k) for k in range(len(PERSONAS))]},
        "mi_mes": pos_mi_mes,
        "mesadas": pos_mesadas,
    }
    RUTA_LAYOUT.write_text(json.dumps(layout, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Listo: {RUTA_SALIDA.name} ({len(wb.sheetnames)} hojas)")
    print(plan_python())


if __name__ == "__main__":
    main()
