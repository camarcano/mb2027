#!/usr/bin/env python3
# Reemplazo en Linux de verificar_presupuesto.ps1.
# Abre el libro con LibreOffice sin ventana (UNO), recalcula todo, corre las mismas
# comprobaciones que la version de Excel y exporta el PDF de revision.
# Diferencias con la version de Excel (deliberadas):
#   1. Trabaja sobre una COPIA temporal del libro; el original no se abre ni se guarda.
#      (La version de Excel guarda el libro al final; aqui no hay nada que guardar.)
#   2. Los enlaces de Inicio se comprueban buscando los nombres de archivo en las celdas,
#      no por el conteo de hipervinculos del objeto libro.
#   3. "Plan usado (125%)" compara el numero (1.25), no el texto con formato.
# Requiere: LibreOffice y python3-uno del sistema. Uso (con el python del sistema, no el venv):
#   /usr/bin/python3.12 herramientas/verificar_linux.py [ruta del libro]
import json
import os
import random
import shutil
import subprocess
import sys
import tempfile
import time

import uno
import unohelper
from com.sun.star.beans import PropertyValue

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SI, NO = "S\u00ed", "No"
MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
COLONES = "\u20a1"
CLEAR = 1 + 2 + 4 + 16  # valor, fecha, texto, formula (conserva el relleno)


def prop(nombre, valor):
    p = PropertyValue()
    p.Name = nombre
    p.Value = valor
    return p


class Hoja:
    def __init__(self, doc, nombre):
        self.h = doc.Sheets.getByName(nombre)

    def num(self, direccion):
        return self.h.getCellRangeByName(direccion).getValue()

    def txt(self, direccion):
        return self.h.getCellRangeByName(direccion).getString()

    def escribir_num(self, direccion, valor):
        self.h.getCellRangeByName(direccion).setValue(valor)

    def escribir_txt(self, direccion, valor):
        self.h.getCellRangeByName(direccion).setString(valor)

    def formula(self, direccion):
        return self.h.getCellRangeByName(direccion).getFormula()

    def poner_formula(self, direccion, formula):
        self.h.getCellRangeByName(direccion).setFormula(formula)

    def fila(self, direccion):
        return list(self.h.getCellRangeByName(direccion).getDataArray()[0])

    def borrado(self, direccion):
        self.h.getCellRangeByName(direccion).clearContents(CLEAR)

    def color(self, direccion):
        return self.h.getCellRangeByName(direccion).CellBackColor

    def formato_texto(self, direccion, formatos, locale):
        c = self.h.getCellRangeByName(direccion)
        clave = formatos.queryKey("@", locale, False)
        if clave == -1:
            clave = formatos.addNew("@", locale)
        c.NumberFormat = clave

    def formato_general(self, direccion):
        self.h.getCellRangeByName(direccion).NumberFormat = 0

    def area_impresion(self):
        partes = []
        for a in self.h.PrintAreas:
            col = chr(ord("A") + a.StartColumn)
            partes.append(f"{col}{a.StartRow + 1}:{col}{a.EndRow + 1}")
        return ", ".join(partes)


class Revision:
    def __init__(self):
        self.fallas = 0

    def mostrar(self, nombre, valor):
        print(f"{nombre:<64} {valor}")

    def revisar(self, nombre, valor, esperado):
        if isinstance(valor, str) or isinstance(esperado, str):
            t, te = str(valor), str(esperado)
            ok = t == te
        else:
            t, te = f"{valor:.4f}", f"{esperado:.4f}"
            ok = t == te
        if ok:
            print(f"  ok    {nombre:<58} {t}")
        else:
            self.fallas += 1
            print(f"  FALLO {nombre:<58} da {t}, se esperaba {te}")

    def revisar_ceros(self, nombre, valores):
        distintos = [f"{MESES[j]}={v}" for j, v in enumerate(valores) if v != 0]
        if distintos:
            self.fallas += 1
            print(f"  FALLO {nombre:<58} {', '.join(distintos)}")
        else:
            print(f"  ok    {nombre:<58} 0 en los 12 meses")

    def contiene(self, nombre, valor, trozo):
        if trozo in str(valor):
            print(f"  ok    {nombre:<58} {valor}")
        else:
            self.fallas += 1
            print(f"  FALLO {nombre:<58} da '{valor}', se esperaba el trozo '{trozo}'")


def texto_clases(n):
    return f"Carlos A.: {n[0]}  \u00b7  Mar\u00eda A.: {n[1]}  \u00b7  Sara: {n[2]}  \u00b7  Carlos Al.: {n[3]}"


def conectar(puerto):
    ctx_local = uno.getComponentContext()
    resolver = ctx_local.ServiceManager.createInstanceWithContext(
        "com.sun.star.bridge.UnoUrlResolver", ctx_local)
    for _ in range(120):
        try:
            return resolver.resolve(
                f"uno:socket,host=localhost,port={puerto};urp;StarOffice.ComponentContext")
        except Exception:
            time.sleep(0.5)
    raise RuntimeError("LibreOffice no respondio")


def main():
    ruta = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, "Presupuesto_Familiar_2027.xlsx")
    with open(os.path.join(RAIZ, "layout.json"), encoding="utf-8") as f:
        layout = json.load(f)

    copia = os.path.join(tempfile.mkdtemp(prefix="mb_verifica_"), "copia_verificacion.xlsx")
    shutil.copy2(ruta, copia)
    url = unohelper.systemPathToFileUrl(copia)

    puerto = 2100 + random.randint(0, 500)
    perfil = tempfile.mkdtemp(prefix="mb_lo_")
    soffice = subprocess.Popen([
        "soffice", "--headless", "--invisible", "--norestore", "--nologo", "--nolockcheck",
        f"-env:UserInstallation=file://{perfil}",
        f"--accept=socket,host=localhost,port={puerto};urp;",
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    fallas = 0
    pdf = ""
    desktop = None
    try:
        ctx = conectar(puerto)
        desktop = ctx.ServiceManager.createInstanceWithContext("com.sun.star.frame.Desktop", ctx)
        doc = desktop.loadComponentFromURL(url, "_blank", 0, (prop("Hidden", True),))
        doc.calculateAll()

        locale = uno.createUnoStruct("com.sun.star.lang.Locale")
        formatos = doc.getNumberFormats()
        rev = Revision()
        hojas = {n: Hoja(doc, n) for n in doc.Sheets.ElementNames}
        presupuesto = hojas["Presupuesto 2027"]
        ingresos = hojas["Ingresos"]
        balance = hojas["Balance por persona"]
        metas = hojas["Metas"]
        plan = hojas["Plan"]
        habitos = hojas["H\u00e1bitos"]
        clases = hojas["Clases"]
        inicio = hojas["Inicio"]
        enero = hojas["Ene-2027"]
        resumen = hojas["Resumen"]
        anuales = hojas["Gastos anuales"]
        mi_mes = hojas["Mi mes"]
        mesadas = hojas["Mesadas"]
        col_clases = layout["clases"]["columnas"]
        col_hab = layout["habitos"]["columnas"]

        def meses(hoja, direccion):
            return ", ".join(str(int(v)) for v in hoja.fila(direccion))

        # === 1. Errores de formula ===
        print("=== 1. Errores de formula ===")
        errores = []
        for nombre in doc.Sheets.ElementNames:
            h = hojas[nombre].h
            cur = h.createCursor()
            cur.gotoEndOfUsedArea(False)
            a = cur.RangeAddress
            datos = h.getCellRangeByPosition(0, 0, a.EndColumn, a.EndRow).getDataArray()
            for i, fila_txt in enumerate(datos):
                for j, v in enumerate(fila_txt):
                    # Los errores de formula llegan como texto ("#DIV/0!" o "Err:502").
                    if isinstance(v, str) and (v.startswith("#") or v.startswith("Err:")):
                        errores.append(f"{nombre}!{chr(ord('A') + j)}{i + 1} = {v}")
        rev.mostrar("Hojas del libro (se esperan 24)", doc.Sheets.Count)
        rev.revisar("Celdas con error de formula", len(errores), 0)
        for e in errores:
            print("   " + e)

        # === 2. Ingresos, presupuesto y balance ===
        print("")
        print("=== 2. Ingresos, presupuesto y balance ===")
        ing = layout["ingresos"]
        pre = layout["presupuesto"]
        bal = layout["balance"]
        rev.mostrar("Ingreso total ene ... dic", meses(ingresos, f"D{ing['total']}:O{ing['total']}"))
        rev.mostrar("Ingreso de Carlos ene ... dic", meses(ingresos, f"D{ing['carlos']}:O{ing['carlos']}"))
        rev.mostrar("Ingreso de Maria Antonieta ene ... dic", meses(ingresos, f"D{ing['maria']}:O{ing['maria']}"))
        rev.revisar("Ingresos por mes", meses(ingresos, f"D{ing['total']}:O{ing['total']}"),
                    "2018000, 3021200, 3998000, 2018000, 2018000, 2018000, 2018000, 3021200, 2018000, 2018000, 2018000, 2018000")
        rev.revisar("Ingreso de Carlos por mes", meses(ingresos, f"D{ing['carlos']}:O{ing['carlos']}"),
                    "1358000, 1859600, 3338000, 1358000, 1358000, 1358000, 1358000, 1859600, 1358000, 1358000, 1358000, 1358000")
        d = pre["disponible"]
        rev.revisar("Disponible de Carlos por mes", meses(presupuesto, f"K{d[0]}:V{d[0]}"),
                    "127800, 629400, 2107800, 127800, 127800, 127800, 127800, 629400, 127800, 127800, 127800, 99200")
        rev.revisar("Disponible de Maria Antonieta por mes", meses(presupuesto, f"K{d[1]}:V{d[1]}"),
                    "83200, 584800, 83200, 83200, 83200, 83200, 83200, 584800, 83200, 83200, 83200, 54600")
        rev.mostrar("Dinero disponible para repartir: total", meses(presupuesto, f"K{d[2]}:V{d[2]}"))
        rev.revisar("Disponible total por mes", meses(presupuesto, f"K{d[2]}:V{d[2]}"),
                    "211000, 1214200, 2191000, 211000, 211000, 211000, 211000, 1214200, 211000, 211000, 211000, 153800")
        rev.revisar("Total asignado del ano, Carlos (igual a su ingreso del ano)",
                    presupuesto.num(f"W{pre['total']}"), ingresos.num(f"R{ing['carlos']}"))
        rev.revisar("Total asignado del ano, Maria Antonieta (igual a su ingreso)",
                    presupuesto.num(f"X{pre['total']}"), ingresos.num(f"R{ing['maria']}"))
        c = pre["comprobacion"][0]
        rev.revisar_ceros("Carlos: ingreso menos lo asignado", presupuesto.fila(f"K{c}:V{c}"))
        rev.revisar_ceros("Maria Antonieta: ingreso menos lo asignado", presupuesto.fila(f"K{c + 1}:V{c + 1}"))
        rev.revisar_ceros("Ingreso total menos presupuesto total", presupuesto.fila(f"K{c + 2}:V{c + 2}"))
        sb = bal["saldo_ano"]
        rev.revisar("Balance del ano: Carlos", balance.num(f"B{sb}"), 0)
        rev.revisar("Balance del ano: Maria Antonieta", balance.num(f"C{sb}"), 0)
        mi = bal["mes_ini"]
        saldos = balance.h.getCellRangeByName(f"D{mi}:H{mi + 11}").getDataArray()
        distintos = []
        for i in range(12):
            for j in (0, 3, 4):
                if saldos[i][j] != 0:
                    distintos.append(f"{MESES[i]} col {j + 1} = {saldos[i][j]}")
        rev.revisar("Balance mes por mes: saldos distintos de 0", ", ".join(distintos), "")
        f_aporte = pre["filas"]["Aporte a familiar"]
        rev.revisar("Aporte a familiar de enero", presupuesto.num(f"K{f_aporte}"), 57200)
        rev.revisar("Aporte a familiar de diciembre", presupuesto.num(f"V{f_aporte}"), 114400)
        f_reserva = pre["filas"]["Fondo de gastos anuales"]
        rev.revisar("Reserva de gastos anuales al mes", presupuesto.num(f"F{f_reserva}"), 114000)
        rev.revisar("Ya no existe la categoria Cuota del auto", str(pre["filas"].get("Cuota del auto", "")), "")
        rev.revisar("Categorias de gasto (sin metas)", pre["metas_ini"] - pre["primera"], 29)
        rev.revisar("Obligaciones del mes (deducciones, fijos y variables)",
                    presupuesto.num(f"K{pre['total']}") - presupuesto.num(f"K{f_reserva}") - presupuesto.num(f"K{d[2]}"),
                    1693000)

        # === 3. Metas ===
        print("")
        print("=== 3. Fondo de emergencia y calculadora del auto ===")
        m = layout["metas"]
        rev.revisar("Semilla del fondo (colones y dolares)", metas.num(f"B{m['semilla']}"), 2100000)
        rev.revisar("Gasto esencial mensual", metas.num(f"B{m['esencial']}"), 1331200)
        rev.revisar("Meta de 1 mes", metas.num(f"B{m['meta1']}"), 1331200)
        rev.revisar("Meta de 3 meses", metas.num(f"B{m['meta3']}"), 3993600)
        rev.revisar("Meta de la etapa 3 (70% de tres meses)", metas.num(f"B{m['meta']}"), 2795520)
        rev.revisar("Meta de 6 meses", metas.num(f"B{m['meta6']}"), 7987200)
        rev.revisar("Aporte planificado al fondo en el ano", metas.num(f"B{m['aporte']}"), 3876720)
        saldos = metas.h.getCellRangeByName(f"F{m['proyeccion']}:F{m['proyeccion'] + 11}").getDataArray()
        rev.mostrar("Saldo del fondo si se cumple el plan, ene ... dic",
                    ", ".join(str(int(saldos[i][0])) for i in range(12)))
        rev.mostrar("Auto: monto financiado (USD)", f"{metas.num('B' + str(m['auto_monto'])):.0f}")
        rev.mostrar("Auto: total de cuotas (USD)", f"{metas.num('B' + str(m['auto_cuotas'])):.0f}")
        rev.mostrar("Auto: costo total (USD)", f"{metas.num('B' + str(m['auto_costo'])):.0f}")
        rev.mostrar("Auto: intereses (USD)", f"{metas.num('B' + str(m['auto_intereses'])):.0f}")
        rev.mostrar("Auto: tasa mensual implicita", f"{metas.num('B' + str(m['auto_tasa'])):.2%}")
        rev.mostrar("Auto: tasa anual efectiva", f"{metas.num('B' + str(m['auto_tasa_anual'])):.2%}")
        rev.mostrar("Fondo de gastos anuales, saldo ene ... dic",
                    meses(anuales, f"D{layout['anuales']['saldo']}:O{layout['anuales']['saldo']}"))
        rev.revisar("Gasto anual total", anuales.num(f"C{layout['anuales']['total']}"), 1360000)

        # === 4. Plan y reparto ===
        print("")
        print("=== 4. Plan: etapas y regla de reparto ===")
        pl = layout["plan"]
        r = pl["reparto"]
        suma = " / ".join(f"{plan.num(f'{chr(66 + j)}{pl['reparto_suma']}'):.4f}" for j in range(3))
        rev.revisar("Cada columna de porcentajes: etapas 1 a 3 / desde la etapa 4 / aplicada",
                    suma, "1.0000 / 1.0000 / 1.0000")
        rev.mostrar("Aviso de la regla", plan.txt(f"A{pl['reparto_suma'] + 2}"))
        f_fondo = pre["filas"]["Fondo de emergencia"]
        f_hijos = pre["filas"]["Necesidades de los hijos"]
        rev.revisar("Fondo de emergencia en un mes normal", presupuesto.num(f"K{f_fondo}"), 126600)
        rev.revisar("Fondo de emergencia en febrero", presupuesto.num(f"L{f_fondo}"), 728520)
        rev.revisar("Necesidades de los hijos en un mes normal", presupuesto.num(f"K{f_hijos}"), 31650)
        rev.revisar("Pension en un mes normal (etapas 1 a 3)", presupuesto.num(f"K{pre['filas']['Pensión']}"), 0)
        estados = [plan.txt(f"G{f}") for f in range(pl["etapas"][0], pl["etapas"][1] + 1)]
        rev.revisar("Estado de las cinco etapas", " / ".join(estados),
                    "En curso / Cumplida / Pendiente / Pendiente / Pendiente")
        rev.revisar("Etapa actual", plan.num(pl["etapa"]), 1)
        rev.mostrar("Nombre de la etapa actual", plan.txt("D" + pl["etapa"][1:]))
        rev.mostrar("Primer paso de la etapa", plan.txt(f"B{int(pl['etapa'][1:]) + 1}"))
        rev.revisar("Racha actual", habitos.num(layout["habitos"]["racha"]), 0)
        rev.revisar("Meses con datos", habitos.num(layout["habitos"]["con_datos"]), 0)
        total_clases = layout["clases"]["filas"][1] - layout["clases"]["filas"][0] + 1
        rev.revisar("Lecciones en la hoja Clases", total_clases, 10)
        rev.revisar("Una columna de Terminada por persona", ", ".join(col_clases), "F, G, H, I")
        rev.revisar("Titulo de la tarjeta de lecciones en Inicio", inicio.txt("A8"),
                    f"Lecciones terminadas, de {total_clases}")
        rev.revisar("Lecciones terminadas, por persona (tarjeta de Inicio)", inicio.txt("F8"),
                    texto_clases([0, 0, 0, 0]))
        rev.revisar("Columnas de Habitos: aparto una por adulto", ", ".join(col_hab["aparto"]), "C, D")
        # Enlaces de Inicio: los tres nombres de archivo deben aparecer y los archivos deben existir.
        objetivos = ["Curso_de_finanzas.html", "Presentacion_en_familia.html", "Practica_con_simuladores.html"]
        cur = inicio.h.createCursor()
        cur.gotoEndOfUsedArea(False)
        datos = inicio.h.getCellRangeByPosition(0, 0, cur.RangeAddress.EndColumn, cur.RangeAddress.EndRow).getDataArray()
        hallados = set()
        for fila_txt in datos:
            for v in fila_txt:
                for obj in objetivos:
                    if obj in str(v):
                        hallados.add(obj)
        rev.revisar("Inicio: enlaces a las paginas web", len(hallados), 3)
        for obj in sorted(hallados):
            existe = os.path.exists(os.path.join(RAIZ, obj))
            rev.revisar(f"Existe la pagina enlazada: {obj}", "True" if existe else "False", "True")
        mm0 = layout["mi_mes"]
        rev.revisar("Mi mes al abrir: saldo", mi_mes.num(mm0["saldo"]), 0)
        rev.revisar("Mi mes al abrir: nombre", mi_mes.txt(mm0["quien"]), "Carlos Augusto")

        # === 5. Prueba con datos de prueba en enero ===
        print("")
        print("=== 5. Prueba con datos de prueba en enero ===")
        reg = layout["mes"]["registro"][0]
        nombre_carlos = enero.txt("C4")
        nombre_maria = enero.txt("D4")
        f_super = layout["mes"]["filas"]["Supermercado"]
        f_gasolina = layout["mes"]["filas"]["Gasolina"]
        f_ropa = layout["mes"]["filas"]["Ropa y calzado"]
        enero.escribir_num(f"A{reg}", 46388)
        enero.escribir_txt(f"C{reg}", enero.txt(f"B{f_super}"))
        enero.escribir_txt(f"D{reg}", nombre_carlos)
        enero.escribir_num(f"E{reg}", 400000)
        enero.escribir_txt(f"G{reg}", "Efectivo")
        f_fondo_mes = layout["mes"]["filas"]["Fondo de emergencia"]
        enero.escribir_num(f"A{reg + 1}", 46388)
        enero.escribir_txt(f"C{reg + 1}", enero.txt(f"B{f_fondo_mes}"))
        enero.escribir_txt(f"D{reg + 1}", nombre_maria)
        enero.escribir_num(f"E{reg + 1}", 51000)
        enero.escribir_num(f"A{reg + 2}", 46402)
        enero.escribir_txt(f"C{reg + 2}", enero.txt(f"B{f_gasolina}"))
        enero.escribir_txt(f"D{reg + 2}", nombre_carlos)
        enero.escribir_num(f"F{reg + 2}", 100)
        enero.escribir_txt(f"B{reg + 3}", "Camisa, falta anotar el precio")
        enero.escribir_txt(f"C{reg + 3}", enero.txt(f"B{f_ropa}"))
        enero.escribir_txt(f"D{reg + 3}", nombre_carlos)
        enero.escribir_txt(f"B{reg + 4}", "Sin completar")
        enero.escribir_num(f"E{reg + 4}", 7000)
        doc.calculateAll()
        rev.revisar("Lineas completas del registro (se esperan 3)", enero.num("I2"), 3)
        rev.revisar("Lineas por completar (se esperan 2)", enero.num("J2"), 2)
        rev.revisar("Supermercado: real de Carlos", enero.num(f"F{f_super}"), 400000)
        rev.revisar("Supermercado: real menos plan", enero.num(f"I{f_super}"), 80000)
        rev.revisar("Supermercado: plan usado (125%)", enero.num(f"J{f_super}"), 1.25)
        rev.revisar("Fondo: real de Maria Antonieta", enero.num(f"G{f_fondo_mes}"), 51000)
        rev.revisar("Gasolina: 100 dolares (se espera 44000)", enero.num(f"F{f_gasolina}"), 44000)
        rev.revisar("Ropa: real (0, la linea esta incompleta)", enero.num(f"H{f_ropa}"), 0)
        rs = layout["resumen"]["filas"]
        rev.revisar("Resumen: gasto plan de enero", resumen.num(f"B{rs[1]}"), 1693000)
        rev.revisar("Resumen: gasto real de enero", resumen.num(f"B{rs[2]}"), 444000)
        rev.revisar("Resumen: reservas y metas plan", resumen.num(f"B{rs[3]}"), 325000)
        rev.revisar("Resumen: reservas y metas real", resumen.num(f"B{rs[4]}"), 51000)
        rev.revisar("Resumen: sobrante de enero", resumen.num(f"B{rs[5]}"), 1523000)
        rev.revisar("Resumen: fondo de emergencia en enero", resumen.num(f"B{rs[6]}"), 2151000)
        rev.revisar("Metas: aporte real de enero", metas.num(f"C{m['proyeccion']}"), 51000)
        rev.revisar("Metas: saldo del fondo en enero", metas.num(f"E{m['proyeccion']}"), 2151000)

        # === 5b. Mi mes y Mesadas ===
        print("")
        print("=== 5b. Mi mes y Mesadas ===")
        mm = layout["mi_mes"]
        nombre_sara = "Sara"
        rev.revisar("Mi mes (Carlos Augusto): ingreso de enero", mi_mes.num(mm["ingreso"]), 1358000)
        rev.revisar("Mi mes (Carlos Augusto): lo que le toca cubrir", mi_mes.num(mm["oblig_plan"]), 1230200)
        rev.revisar("Mi mes (Carlos Augusto): lo que ya anoto", mi_mes.num(mm["oblig_real"]), 444000)
        rev.revisar("Mi mes (Carlos Augusto): le queda por gastar", mi_mes.num(mm["oblig_queda"]), 786200)
        rev.revisar("Mi mes (Carlos Augusto): lo que le toca apartar", mi_mes.num(mm["metas_plan"]), 127800)
        rev.revisar("Mi mes (Carlos Augusto): le falta apartar", mi_mes.num(mm["falta_apartar"]), 127800)
        rev.revisar("Mi mes (Carlos Augusto): saldo", mi_mes.num(mm["saldo"]), 0)
        rev.revisar("Mi mes (Carlos Augusto): lineas con su nombre", mi_mes.num(mm["lineas"]), 3)
        rev.revisar("Mi mes (Carlos Augusto): colones que pago", mi_mes.num(mm["pagado"]), 400000)
        rev.contiene("Mi mes (Carlos Augusto): aviso", mi_mes.txt(mm["aviso"]), "para tus metas")
        rev.contiene("Mi mes: dias anotados antes de que empiece el mes",
                     mi_mes.txt(f"B{int(mm['lineas'][1:]) + 2}"), "no empieza")
        mi_mes.escribir_txt(mm["quien"], nombre_maria)
        doc.calculateAll()
        rev.revisar("Mi mes (Maria Antonieta): ingreso de enero", mi_mes.num(mm["ingreso"]), 660000)
        rev.revisar("Mi mes (Maria Antonieta): lo que le toca cubrir", mi_mes.num(mm["oblig_plan"]), 576800)
        rev.revisar("Mi mes (Maria Antonieta): lo que ya anoto", mi_mes.num(mm["oblig_real"]), 0)
        rev.revisar("Mi mes (Maria Antonieta): lo que le toca apartar", mi_mes.num(mm["metas_plan"]), 83200)
        rev.revisar("Mi mes (Maria Antonieta): lo que ya aparto", mi_mes.num(mm["metas_real"]), 51000)
        rev.revisar("Mi mes (Maria Antonieta): le falta apartar", mi_mes.num(mm["falta_apartar"]), 32200)
        rev.revisar("Mi mes (Maria Antonieta): saldo", mi_mes.num(mm["saldo"]), 0)
        rev.revisar("Mi mes (Maria Antonieta): lineas con su nombre", mi_mes.num(mm["lineas"]), 1)
        rev.contiene("Mi mes (Maria Antonieta): aviso", mi_mes.txt(mm["aviso"]), f"Te falta apartar {COLONES}")
        mi_mes.formato_texto(mm["mes"], formatos, locale)
        mi_mes.escribir_txt(mm["mes"], "Feb 2027")
        doc.calculateAll()
        rev.revisar("Mi mes (Maria Antonieta, febrero): ingreso", mi_mes.num(mm["ingreso"]), 1161600)
        rev.revisar("Mi mes (Maria Antonieta, febrero): lo que le toca apartar", mi_mes.num(mm["metas_plan"]), 584800)
        rev.revisar("Mi mes (Maria Antonieta, febrero): lo que ya aparto", mi_mes.num(mm["metas_real"]), 0)
        rev.revisar("Mi mes (Maria Antonieta, febrero): saldo", mi_mes.num(mm["saldo"]), 0)
        mi_mes.escribir_txt(mm["mes"], "Ene 2027")
        mi_mes.formato_general(mm["mes"])
        mi_mes.escribir_txt(mm["quien"], nombre_sara)
        doc.calculateAll()
        rev.contiene("Mi mes (Sara): aviso que remite a Mesadas", mi_mes.txt(mm["aviso"]), "Mesadas")
        rev.revisar("Mi mes (Sara): lo que le toca cubrir", mi_mes.num(mm["oblig_plan"]), 0)
        rev.revisar("Mi mes (Sara): saldo", mi_mes.num(mm["saldo"]), 0)
        mi_mes.escribir_txt(mm["quien"], nombre_carlos)
        doc.calculateAll()
        rev.revisar("Mi mes: de vuelta con Carlos Augusto, lo que ya anoto", mi_mes.num(mm["oblig_real"]), 444000)

        ms = layout["mesadas"]["bloques"][0]
        plan_ini, plan_fin = ms["plan"]
        falta = int(ms["meta_falta"][1:])
        reg_m0, reg_m1 = ms["registro"]
        rev.revisar("Mesadas (Sara): saldo sin datos (vacio)", mi_mes_saldo := mesadas.txt(ms["saldo"]), "")
        del mi_mes_saldo
        mesadas.escribir_num(ms["mesada"], 40000)
        mesadas.escribir_num(f"B{plan_ini}", 20000)
        mesadas.escribir_num(f"B{plan_ini + 1}", 15000)
        mesadas.escribir_num(f"B{plan_fin}", 5000)
        mesadas.escribir_num(f"B{falta - 2}", 90000)
        mesadas.escribir_num(f"B{falta - 1}", 30000)
        mesadas.escribir_num(f"A{reg_m0}", 46388)
        mesadas.escribir_txt(f"B{reg_m0}", "Almuerzos")
        mesadas.escribir_txt(f"C{reg_m0}", mesadas.txt(f"A{plan_ini}"))
        mesadas.escribir_num(f"D{reg_m0}", 6000)
        doc.calculateAll()
        rev.revisar("Mesadas (Sara): plan a cero, suma", mesadas.num(ms["suma_plan"]), 40000)
        rev.revisar("Mesadas (Sara): saldo", mesadas.num(ms["saldo"]), 0)
        rev.revisar("Mesadas (Sara): gastar, anotado", mesadas.num(f"C{plan_ini}"), 6000)
        rev.revisar("Mesadas (Sara): gastar, me queda", mesadas.num(f"D{plan_ini}"), 14000)
        rev.revisar("Mesadas (Sara): me falta para mi meta", mesadas.num(ms["meta_falta"]), 60000)
        rev.revisar("Mesadas (Sara): periodos que me faltan", mesadas.num(f"E{falta}"), 4)
        mesadas.escribir_num(f"B{plan_ini}", 22000)
        doc.calculateAll()
        rev.revisar("Mesadas (Sara): plan que pasa la mesada, saldo", mesadas.num(ms["saldo"]), -2000)
        rev.revisar("Mesadas (Carlos Alfonso): sigue sin datos",
                    mesadas.txt(layout["mesadas"]["bloques"][1]["saldo"]), "")

        # === 6. Habitos, racha y etapas con datos de prueba ===
        print("")
        print("=== 6. Habitos, racha y etapas con datos de prueba ===")
        formula_dias = enero.formula(layout["mes"]["dias_transcurridos"])
        enero.escribir_num(layout["mes"]["dias_transcurridos"], 30)
        doc.calculateAll()
        rev.revisar("Con 30 dias transcurridos y 2 dias anotados: dias sin anotar",
                    enero.num(layout["mes"]["aviso_dias"]), 28)
        rev.mostrar("Texto junto al registro", enero.txt(f"H{reg - 3}"))
        rev.revisar("Habit de anotar del mes (se espera No)", enero.txt(layout["mes"]["completo"]), NO)
        f_ene = layout["habitos"]["filas"][0]
        f_feb = layout["habitos"]["filas"][1]
        aparto = col_hab["aparto"]
        c_reunion = col_hab["reunion"]
        c_completo = col_hab["mes_completo"]
        habitos.escribir_txt(f"{aparto[0]}{f_ene}", SI)
        habitos.escribir_txt(f"{c_reunion}{f_ene}", SI)
        doc.calculateAll()
        rev.revisar("Enero completo (falta el habit de anotar)", habitos.txt(f"{c_completo}{f_ene}"), NO)
        rev.revisar("Racha con enero incompleto", habitos.num(layout["habitos"]["racha"]), 0)
        enero.escribir_num(f"A{reg + 5}", 46388)
        enero.escribir_num(f"A{reg + 6}", 46389)
        enero.escribir_txt(f"C{reg + 5}", enero.txt(f"B{f_super}"))
        enero.escribir_txt(f"D{reg + 5}", nombre_carlos)
        enero.escribir_num(f"E{reg + 5}", 1000)
        enero.escribir_txt(f"C{reg + 6}", enero.txt(f"B{f_super}"))
        enero.escribir_txt(f"D{reg + 6}", nombre_carlos)
        enero.escribir_num(f"E{reg + 6}", 1000)
        enero.escribir_num(f"A{reg + 7}", 46390)
        enero.escribir_txt(f"C{reg + 7}", enero.txt(f"B{f_super}"))
        enero.escribir_txt(f"D{reg + 7}", nombre_carlos)
        enero.escribir_num(f"E{reg + 7}", 1000)
        enero.escribir_num(f"A{reg + 8}", 46402)
        enero.escribir_txt(f"C{reg + 8}", enero.txt(f"B{f_super}"))
        enero.escribir_txt(f"D{reg + 8}", nombre_carlos)
        enero.escribir_num(f"E{reg + 8}", 1000)
        doc.calculateAll()
        rev.mostrar("Dias anotados / transcurridos en la prueba",
                    f"{enero.num(layout['mes']['dias_anotados'])} / {enero.num(layout['mes']['dias_transcurridos'])}")
        rev.revisar("Con 4 dias anotados de 30: dias sin anotar", enero.num(layout["mes"]["aviso_dias"]), 26)
        enero.escribir_num(layout["mes"]["dias_transcurridos"], 4)
        doc.calculateAll()
        rev.revisar("Con 4 dias transcurridos y 4 anotados: habit de anotar",
                    enero.txt(layout["mes"]["completo"]), SI)
        rev.revisar("Enero completo cuando solo Carlos Augusto marco que aparto (se espera No)",
                    habitos.txt(f"{c_completo}{f_ene}"), NO)
        rev.revisar("Racha cuando falta que Maria Antonieta marque que aparto",
                    habitos.num(layout["habitos"]["racha"]), 0)
        habitos.escribir_txt(f"{aparto[1]}{f_ene}", SI)
        doc.calculateAll()
        rev.revisar("Enero completo cuando los dos marcaron que apartaron",
                    habitos.txt(f"{c_completo}{f_ene}"), SI)
        rev.revisar("Racha", habitos.num(layout["habitos"]["racha"]), 1)
        rev.revisar("Meses completados", habitos.num(layout["habitos"]["completados"]), 1)
        rev.revisar("Meses con datos", habitos.num(layout["habitos"]["con_datos"]), 1)
        enero.escribir_num(layout["mes"]["dias_transcurridos"], 30)
        doc.calculateAll()
        rev.revisar("Con el mes terminado y 4 dias anotados: habit de anotar",
                    enero.txt(layout["mes"]["completo"]), NO)
        habitos.escribir_txt(f"{aparto[0]}{f_feb}", SI)
        habitos.escribir_txt(f"{aparto[1]}{f_feb}", SI)
        doc.calculateAll()
        rev.revisar("Con enero incompleto y febrero sin anotar: racha",
                    habitos.num(layout["habitos"]["racha"]), 0)
        rev.mostrar("Aviso de dos meses sin completar",
                    habitos.txt(f"A{layout['habitos']['filas'][1] + 5}"))
        rev.revisar("Etapa actual con ninguna cumplida del habit (se espera 1)", plan.num(pl["etapa"]), 1)
        enero.escribir_num(layout["mes"]["dias_transcurridos"], 4)
        doc.calculateAll()
        rev.revisar("Con enero completo: etapa actual (la 2 ya esta cumplida)", plan.num(pl["etapa"]), 3)
        rev.mostrar("Nombre de la etapa actual", plan.txt("D" + pl["etapa"][1:]))
        rev.mostrar("Primer paso de la etapa", plan.txt(f"B{int(pl['etapa'][1:]) + 1}"))
        rev.mostrar("Primer paso de la etapa, segun Inicio", inicio.txt("A27"))
        semilla = metas.h.getCellRangeByName(f"B{m['semilla_colones']}")
        semilla.setValue(8000000)
        doc.calculateAll()
        rev.revisar("Con fondo de 8 millones: etapa actual (la 5 no esta cumplida)", plan.num(pl["etapa"]), 5)
        estados = [plan.txt(f"G{f}") for f in range(pl["etapas"][0], pl["etapas"][1] + 1)]
        rev.mostrar("Estado de las cinco etapas con fondo alto", " / ".join(estados))
        rev.mostrar("Aviso de cambio de etapa", plan.txt(f"A{pl['reparto_suma'] + 3}"))
        rev.revisar("Pension aplicada con fondo alto (se espera 15%)", plan.num(f"D{r + 4}"), 0.15)
        semilla.setValue(1000000)
        c_ini = layout["clases"]["filas"][0]
        c_fin = layout["clases"]["filas"][1]
        clases.escribir_txt(f"{col_clases[0]}{c_ini}", SI)
        clases.escribir_txt(f"{col_clases[0]}{c_fin}", SI)
        clases.escribir_txt(f"{col_clases[2]}{c_ini}", SI)
        doc.calculateAll()
        rev.revisar("Lecciones terminadas (total en Inicio)", inicio.num("E8"), 3)
        rev.revisar("Lecciones terminadas, por persona (texto de Inicio)", inicio.txt("F8"),
                    texto_clases([2, 0, 1, 0]))
        rev.revisar("Al bajar el fondo: etapa actual", plan.num(pl["etapa"]), 3)

        # === 7. Mes del pago freelance y cambios en la regla de reparto ===
        print("")
        print("=== 7. Mes del freelance y reparto ===")
        fl = ing["freelance"]
        rev.revisar("Mes del freelance al abrir", ingresos.txt(f"{fl['mes']}{fl['fila']}"), "Mar 2027")
        rev.revisar("Total del ano del freelance (USD)", ingresos.num(f"R{fl['fila']}"), 4500)
        ingresos.formato_texto(f"{fl['mes']}{fl['fila']}", formatos, locale)
        ingresos.escribir_txt(f"{fl['mes']}{fl['fila']}", "Jun 2027")
        doc.calculateAll()
        rev.revisar("Ingresos con el freelance en junio", meses(ingresos, f"D{ing['total']}:O{ing['total']}"),
                    "2018000, 3021200, 2018000, 2018000, 2018000, 3998000, 2018000, 3021200, 2018000, 2018000, 2018000, 2018000")
        rev.revisar_ceros("Con el freelance en junio: ingreso menos presupuesto",
                          presupuesto.fila(f"K{c + 2}:V{c + 2}"))
        rev.revisar("Disponible de Carlos en junio con el freelance", presupuesto.num(f"P{d[0]}"), 2107800)
        rev.revisar("Fondo en junio con el freelance", presupuesto.num(f"P{f_fondo}"), 1314600)
        rev.revisar("Fondo en marzo cuando el freelance se muda", presupuesto.num(f"M{f_fondo}"), 126600)
        ingresos.escribir_txt(f"{fl['mes']}{fl['fila']}", "Mar 2027")
        ingresos.formato_general(f"{fl['mes']}{fl['fila']}")
        plan.escribir_num(f"B{r}", 0.5)
        plan.escribir_num(f"B{r + 1}", 0.25)
        doc.calculateAll()
        rev.revisar("Regla cambiada (50% / 25%): fondo en un mes normal", presupuesto.num(f"K{f_fondo}"), 105500)
        rev.revisar("Regla cambiada: hijos en un mes normal", presupuesto.num(f"K{f_hijos}"), 52750)
        rev.revisar_ceros("Regla cambiada: ingreso menos presupuesto", presupuesto.fila(f"K{c + 2}:V{c + 2}"))
        plan.escribir_num(f"B{r + 1}", 0.30)
        doc.calculateAll()
        rev.revisar("Regla que suma 105%: columna de etapas 1 a 3", plan.num(f"B{pl['reparto_suma']}"), 1.05)
        rev.mostrar("Aviso con la regla en 105%", plan.txt(f"A{pl['reparto_suma'] + 2}"))
        plan.escribir_num(f"B{r}", 0.6)
        plan.escribir_num(f"B{r + 1}", 0.15)
        doc.calculateAll()

        # === 8. Limpieza ===
        print("")
        print("=== 8. Limpieza ===")
        ultima = reg + 8
        enero.borrado(f"A{reg}:H{ultima}")
        enero.poner_formula(layout["mes"]["dias_transcurridos"], formula_dias)
        habitos.borrado(f"{aparto[0]}{f_ene}:{c_reunion}{f_feb}")
        clases.borrado(f"{col_clases[0]}{c_ini}:{col_clases[-1]}{c_fin}")
        mesadas.borrado(ms["mesada"])
        mesadas.borrado(f"B{plan_ini}:B{plan_fin}")
        mesadas.borrado(f"B{falta - 2}:B{falta - 1}")
        mesadas.borrado(f"A{reg_m0}:E{reg_m1}")
        doc.calculateAll()
        rev.revisar("Tras borrar: lineas del registro",
                    f"{int(enero.num('I2'))} / {int(enero.num('J2'))}", "0 / 0")
        rev.revisar("Tras borrar: real de supermercado de enero", enero.num(f"F{f_super}"), 0)
        rev.revisar("Tras borrar: dias transcurridos de enero", enero.num(layout["mes"]["dias_transcurridos"]), 0)
        rev.revisar("Tras borrar: etapa actual", plan.num(pl["etapa"]), 1)
        rev.revisar("Tras borrar: racha", habitos.num(layout["habitos"]["racha"]), 0)
        rev.revisar("Tras borrar: lecciones terminadas (texto de Inicio)", inicio.txt("F8"),
                    texto_clases([0, 0, 0, 0]))
        rev.revisar("Tras borrar: Mi mes, lo que ya anoto Carlos Augusto", mi_mes.num(mm["oblig_real"]), 0)
        rev.revisar("Tras borrar: Mi mes, mes elegido", mi_mes.txt(mm["mes"]), "Ene 2027")
        rev.revisar("Tras borrar: Mesadas (Sara), saldo sin datos", mesadas.txt(ms["saldo"]), "")
        rev.revisar("Tras borrar: Mesadas (Sara), relleno amarillo del plan",
                    f"{mesadas.color(f'B{plan_ini}'):06X}", "FFF2CC")
        rev.revisar("Tras borrar: ingresos por mes", meses(ingresos, f"D{ing['total']}:O{ing['total']}"),
                    "2018000, 3021200, 3998000, 2018000, 2018000, 2018000, 2018000, 3021200, 2018000, 2018000, 2018000, 2018000")
        rev.revisar("Tras borrar: fondo en un mes normal", presupuesto.num(f"K{f_fondo}"), 126600)
        rev.revisar_ceros("Tras borrar: ingreso menos presupuesto", presupuesto.fila(f"K{c + 2}:V{c + 2}"))
        rev.mostrar("Area de impresion de enero (se espera A1:J82)", enero.area_impresion())

        # === 9. PDF de revision (de la copia; el original no se toca) ===
        pdf = os.path.join(tempfile.gettempdir(), "presupuesto_verificacion.pdf")
        doc.storeToURL(unohelper.systemPathToFileUrl(pdf), (prop("FilterName", "calc_pdf_Export"),))
        rev.mostrar("PDF de revision", pdf)
        doc.close(False)

        fallas = rev.fallas
    finally:
        try:
            desktop.terminate()
        except Exception:
            pass
        time.sleep(1)
        if soffice.poll() is None:
            soffice.kill()
        try:
            os.remove(copia)
            os.rmdir(os.path.dirname(copia))
            shutil.rmtree(perfil, ignore_errors=True)
        except Exception:
            pass

    print("")
    if fallas == 0:
        print("RESULTADO: todo correcto")
        return 0
    print(f"RESULTADO: {fallas} revisiones fallaron")
    return 1


if __name__ == "__main__":
    sys.exit(main())
