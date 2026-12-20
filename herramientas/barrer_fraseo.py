# -*- coding: utf-8 -*-
"""Barre el texto que se ve en pantalla (libro y paginas) y lista cada frase que toca el manejo
individual del dinero, los bancos o las apps.

Uso, desde la carpeta del proyecto, despues de generar el libro y las paginas:
    python herramientas/barrer_fraseo.py            todas las frases
    python herramientas/barrer_fraseo.py fuerte     solo las de riesgo alto

Solo lee: no guarda el libro. Cada frase sale con su hoja y celda, o con la pagina donde aparece.
"""
import html
import os
import re
import sys
import unicodedata
import warnings

import openpyxl

warnings.filterwarnings("ignore", message="Data Validation extension")   # el libro lo guarda Excel; aqui solo se lee

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIBRO = "Presupuesto_Familiar_2027.xlsx"
PAGINAS = ("Curso_de_finanzas.html", "Presentacion_en_familia.html", "Practica_con_simuladores.html")

# Palabras por las que se busca (en minusculas y sin acentos).
LEXICO = ["banco", "app", "aplicacion", "cuenta", "estado de cuenta", "movimiento", "administra", "autonom",
          "decis", "decide", "decidi", "propio", "propia", "lo suyo", "lo suya", "los suyos", "tuyo", "tuya",
          "es mio", "es mia", "su manera", "por dentro", "cada quien", "cada uno", "cada una", "separad",
          "revis", "nadie", "permiso", "privad", "sin preguntar", "libre", "independient", "personal"]

# Las que mas conviene revisar a mano (modo "fuerte").
RIESGO = ("banco", "app", "aplicacion", "administra", "autonom", "decis", "propio", "propia", "lo suyo",
          "lo suya", "tuyo", "tuya", "su manera", "por dentro", "separad", "nadie", "permiso", "privad",
          "revis", "cuenta", "cada quien", "cada uno", "cada una", "mio", "mia")


def norm(texto):
    texto = unicodedata.normalize("NFD", texto.lower())
    return "".join(c for c in texto if unicodedata.category(c) != "Mn")


def decodificar(f):
    """Las paginas guardan los acentos como \\uXXXX: los vuelve a poner."""
    if chr(92) + "u" not in f:
        return f
    return f.encode("ascii", "backslashreplace").decode("unicode_escape")


def frases(texto):
    for f in re.split(r"(?<=[.;:!?])\s+|\n+", texto):
        f = " ".join(f.split())
        if f:
            yield f


vistas = {}


def revisar(frase, lugar):
    n = norm(frase)
    hallazgos = sorted({k for k in LEXICO if k in n})
    if hallazgos:
        vistas.setdefault(frase, []).append((lugar, hallazgos))


libro = openpyxl.load_workbook(os.path.join(RAIZ, LIBRO))        # solo lectura: no se guarda
for hoja in libro:
    for fila in hoja.iter_rows():
        for celda in fila:
            valor = celda.value
            if not isinstance(valor, str):
                continue
            lugar = f"{hoja.title}!{celda.coordinate}"
            if valor.startswith("="):
                for literal in re.findall(r'"([^"]*)"', valor):
                    for g in frases(html.unescape(literal)):
                        revisar(g, lugar + " (formula)")
            else:
                for f in frases(valor):
                    revisar(f, lugar)

for nombre in PAGINAS:
    with open(os.path.join(RAIZ, nombre), encoding="utf-8") as fh:
        pagina = fh.read()
    corto = nombre[:9]
    for i, guion in enumerate(re.findall(r"<script[^>]*>(.*?)</script>", pagina, flags=re.S)):
        for literal in re.findall(r'"([^"\n]*)"', guion):
            for g in frases(decodificar(literal)):
                revisar(g, f"{corto} script{i}")
    for literal in re.findall(r">(?:\s|^)([^<>{}]{12,})<", pagina):
        for g in frases(html.unescape(literal)):
            revisar(g, f"{corto} html")

modo = sys.argv[1] if len(sys.argv) > 1 else "todo"
mostradas = 0
for frase, lugares in sorted(vistas.items(), key=lambda x: x[1][0][0]):
    n = norm(frase)
    if modo == "fuerte" and not any(k in n for k in RIESGO):
        continue
    mostradas += 1
    donde = ", ".join(l[0] for l in lugares)[:70]
    palabras = "; ".join(sorted({h for lugar in lugares for h in lugar[1]}))
    print("[" + donde + "] (" + palabras + ")")
    print("    " + frase[:260])
print("frases distintas:", len(vistas), "| mostradas:", mostradas)
