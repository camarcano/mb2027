# -*- coding: utf-8 -*-
"""Prueba el servidor por la misma puerta que usa la aplicación.

SOLO en una instalación de prueba: crea usuarios y gastos, y deja frenados los intentos de entrada.
Uso: python3 app/pruebas/prueba_servidor.py http://gastos.localhost USUARIO CLAVE
"""
import base64
import json
import sys
import time
import urllib.error
import urllib.request
import uuid
from http.cookiejar import CookieJar

URL, USUARIO, CLAVE = sys.argv[1].rstrip("/"), sys.argv[2], sys.argv[3]
bien = mal = 0
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==")


def igual(nombre, da, espera):
    global bien, mal
    if da == espera:
        bien += 1
    else:
        mal += 1
        print("FALLO", nombre, "\n   da     ", da, "\n   espera ", espera)


class Equipo:
    def __init__(self):
        self.galletas = CookieJar()
        self.abridor = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.galletas))

    def pedir(self, accion, datos=None, metodo="POST", encabezados=None, crudo=None):
        cuerpo = crudo if crudo is not None else json.dumps(datos).encode() if datos is not None else None
        p = urllib.request.Request(f"{URL}/api.php?r={accion}", data=cuerpo, method=metodo,
                                   headers={"X-MB": "1"} if encabezados is None else encabezados)
        try:
            with self.abridor.open(p) as r:
                t = r.read()
                return r.status, json.loads(t) if "json" in r.headers["Content-Type"] else t
        except urllib.error.HTTPError as e:
            return e.code, json.loads(e.read())

    def sync(self, cambios=(), desde=0):
        return self.pedir("sync", {"desde": desde, "cambios": list(cambios)})


def cambio(t, d, base=0, **k):
    d = {"editado": int(time.time() * 1000), **d, **k}
    return {"t": t, "id": d["id"], "base": base, "d": d}


def gasto(**k):
    return {"id": uuid.uuid4().hex, "fecha": "2027-01-05", "monto": 1000, "moneda": "CRC", "descripcion": "Prueba",
            "categoria_id": "cat-supermercado", "persona_id": "per-carlos-augusto", **k}


a, b = Equipo(), Equipo()
# --- Puerta cerrada
igual("sin entrar no hay datos", a.sync()[0], 401)
igual("sin entrar no hay recibos", a.pedir("recibo&id=x", metodo="GET")[0], 401)
igual("sin el encabezado propio no se escribe", a.pedir("entrar", {}, encabezados={"Content-Type": "text/plain"})[0], 403)
igual("clave mala", a.pedir("entrar", {"usuario": USUARIO, "clave": "no-es-esta"})[0], 401)
igual("tipos raros al entrar", a.pedir("entrar", {"usuario": ["x"], "clave": {"y": 1}})[0], 401)
igual("entrar", a.pedir("entrar", {"usuario": USUARIO, "clave": CLAVE})[0], 200)
igual("entrar en otro equipo", b.pedir("entrar", {"usuario": USUARIO, "clave": CLAVE})[0], 200)
g = next(iter(a.galletas))
igual("la galleta no la lee la página", (g.has_nonstandard_attr("HttpOnly"), g.get_nonstandard_attr("SameSite")), (True, "Strict"))

# --- Sincronización
c, r = a.sync()
igual("baja el presupuesto", (c, len(r["tablas"]["categorias"])), (200, 35))
rev = r["rev"]
g1 = gasto(descripcion="Ñandú ₡ 🥑 'comillas\"", monto=1234.5)
c, r = a.sync([cambio("gastos", g1)], rev)
f = r["tablas"]["gastos"][0]
igual("va y vuelve igual", (f["descripcion"], f["monto"], f["moneda"], r["rev"]), (g1["descripcion"], 1234.5, "CRC", rev + 1))
c, r2 = b.sync([], rev)
igual("llega al otro equipo", [x["id"] for x in r2["tablas"]["gastos"]], [g1["id"]])
igual("sin novedades no baja nada", b.sync([], r2["rev"])[1]["tablas"], {})
c, r = a.sync([cambio("gastos", g1)], rev)
igual("repetir un envío no duplica", len([x for x in a.sync()[1]["tablas"]["gastos"] if x["id"] == g1["id"]]), 1)
base = r["rev"]
ahora = int(time.time() * 1000)
a.sync([cambio("gastos", g1, base, monto=2000, editado=ahora - 1000)])
c, r = b.sync([cambio("gastos", g1, base, monto=3000, editado=ahora - 5000)], base)
igual("gana el cambio más reciente", (r["rechazados"][0]["motivo"], [x["monto"] for x in r["tablas"]["gastos"] if x["id"] == g1["id"]][0]), ("conflicto", 2000))
c, r = b.sync([cambio("gastos", g1, base, monto=4000, editado=ahora + 10**9)])
igual("un reloj adelantado se topa con la hora del servidor", max(x["editado"] for x in r["tablas"]["gastos"]) <= int(time.time() * 1000) + 2000, True)
g2 = gasto()
c, r = a.sync([cambio("gastos", g2, borrado=1)])
igual("borrar conserva la línea marcada", [x["borrado"] for x in r["tablas"]["gastos"] if x["id"] == g2["id"]], [1])
c, r = a.sync([cambio("habitos", {"id": "1999-01", "aparto": {"per-carlos-augusto": True}, "sin_gasto": ["2027-01-02"]})])
igual("listas y mapas", next(x for x in r["tablas"]["habitos"] if x["id"] == "1999-01")["aparto"], {"per-carlos-augusto": True})

# --- Lo que no debe pasar
for nombre, d in (("fecha imposible", gasto(fecha="2027-02-30")), ("sin monto", gasto(monto=None)), ("monto de texto", gasto(monto="1e999")),
                  ("moneda rara", gasto(moneda="EUR")), ("código raro", gasto(categoria_id="a'; DROP TABLE gastos;--")), ("lista donde va texto", gasto(descripcion=["x"]))):
    igual("rechaza " + nombre, len(a.sync([cambio("gastos", d)])[1]["rechazados"]), 1)
igual("rechaza una tabla que no es de sincronizar", len(a.sync([cambio("usuarios", {"id": "1", "rol": "admin"})])[1]["rechazados"]), 1)
igual("rechaza cambios sin forma", len(a.sync(["x", {"t": "gastos"}, {"t": ["gastos"], "id": [], "d": 1}])[1]["rechazados"]), 3)
bueno = gasto()
c, r = a.sync([cambio("gastos", gasto(fecha="ayer")), cambio("gastos", bueno)])
igual("un cambio malo no tumba a los buenos", any(x["id"] == bueno["id"] for x in r["tablas"]["gastos"]), True)
igual("cuerpo que no es JSON", a.pedir("sync", crudo=b"hola")[0], 400)
igual("acción que no existe", a.pedir("nada", metodo="GET")[0], 404)

# --- Recibos
rid = uuid.uuid4().hex
igual("sube un recibo", a.pedir(f"recibo&id={rid}", crudo=PNG)[0], 200)
igual("lo ve el otro equipo", b.pedir(f"recibo&id={rid}", metodo="GET"), (200, PNG))
igual("no acepta otra cosa", a.pedir(f"recibo&id={uuid.uuid4().hex}", crudo=b"<?php echo 1;")[0], 415)
igual("no sale de su carpeta", a.pedir("recibo&id=../../config.php", metodo="GET")[0], 400)

# --- Usuarios
suf = uuid.uuid4().hex[:6]
igual("crea a un hijo", a.pedir("usuario", {"usuario": "hijo" + suf, "clave": "clave-de-hijo", "rol": "joven", "persona_id": "per-sara", "activo": 1})[0], 200)
igual("clave corta", a.pedir("usuario", {"usuario": "otro" + suf, "clave": "123", "rol": "adulto", "activo": 1})[0], 400)
j = Equipo()
igual("entra el hijo", j.pedir("entrar", {"usuario": "hijo" + suf, "clave": "clave-de-hijo"})[0], 200)
igual("no anota gastos de la casa", len(j.sync([cambio("gastos", gasto())])[1]["rechazados"]), 1)
m = {"id": uuid.uuid4().hex, "persona_id": "per-sara", "desde": "2027-01-01", "monto": 40000}
igual("lleva su mesada", j.sync([cambio("mesadas", m)])[1]["rechazados"], [])
igual("no toca la de su hermano", len(j.sync([cambio("mesadas", {**m, "id": uuid.uuid4().hex, "persona_id": "per-carlos-alfonso"})])[1]["rechazados"]), 1)
otra = {**m, "id": uuid.uuid4().hex, "persona_id": "per-carlos-alfonso"}
a.sync([cambio("mesadas", otra)])
igual("ni se queda con ella", len(j.sync([cambio("mesadas", {**otra, "persona_id": "per-sara"}, 10**6)])[1]["rechazados"]), 1)
igual("no ve usuarios", j.pedir("usuarios", metodo="GET")[0], 403)
igual("no crea usuarios", j.pedir("usuario", {"usuario": "x" + suf, "clave": "12345678", "rol": "admin", "activo": 1})[0], 403)
igual("cambia su clave", j.pedir("clave", {"actual": "clave-de-hijo", "nueva": "clave-nueva-1"})[0], 200)
yo = next(u for u in a.pedir("usuarios", metodo="GET")[1]["usuarios"] if u["usuario"] == USUARIO)
igual("quien coordina no se saca solo", a.pedir("usuario", {**yo, "rol": "adulto", "clave": ""})[0], 400)
hijo = next(u for u in a.pedir("usuarios", metodo="GET")[1]["usuarios"] if u["usuario"] == "hijo" + suf)
a.pedir("usuario", {**hijo, "activo": 0, "clave": ""})
igual("sin acceso, la sesión deja de servir", j.sync()[0], 401)
igual("salir", (b.pedir("salir", {})[0], b.sync()[0]), (200, 401))

# --- Archivos que no se deben ver
for ruta in ("config.php", "../config.php", "%2e%2e/config.php", "src/nucleo.php", ".htaccess"):
    try:
        cod = urllib.request.urlopen(f"{URL}/{ruta}").status
    except urllib.error.HTTPError as e:
        cod = e.code
    igual("no se ve " + ruta, cod in (400, 403, 404), True)
x = Equipo()
codigos = [x.pedir("entrar", {"usuario": "nadie" + suf, "clave": "x"})[0] for _ in range(9)]
igual("frena a quien prueba claves", codigos[-1], 429)

print(f"RESULTADO: {mal} fallos de {bien + mal}" if mal else f"RESULTADO: todo correcto ({bien} comprobaciones)")
sys.exit(1 if mal else 0)
