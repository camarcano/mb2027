# -*- coding: utf-8 -*-
"""Contenido de las páginas web: la Ruta de la casa (diez lecciones, las mismas de la hoja Clases).

Las cifras llegan en un diccionario que arma construir_web.py a partir de construir_presupuesto,
así la página y el libro dicen siempre lo mismo.
"""


def c(n):
    """Colones con punto de miles: ₡2.018.000"""
    return "₡" + f"{n:,}".replace(",", ".")


# ---------------------------------------------------------------- Formas de una diapositiva

def idea(titulo, *puntos):
    return {"t": "idea", "titulo": titulo, "puntos": list(puntos)}


def texto(titulo, cuerpo, *puntos):
    return {"t": "texto", "titulo": titulo, "texto": cuerpo, "puntos": list(puntos)}


def cifra(titulo, valor, etiqueta, *cajas, puntos=()):
    """Un número grande y, debajo, cajas de (título, valor, texto) o ideas."""
    return {"t": "cifra", "titulo": titulo, "cifra": valor, "etiqueta": etiqueta,
            "cajas": [list(k) for k in cajas], "puntos": list(puntos)}


def pasos(titulo, *lista):
    return {"t": "pasos", "titulo": titulo, "pasos": list(lista)}


def comparar(titulo, *columnas):
    """Dos o tres columnas: (título, [(etiqueta, valor), ...], nota)."""
    return {"t": "comparar", "titulo": titulo, "columnas": [list(k) for k in columnas]}


def casa(texto_casa, *puntos):
    return {"t": "casa", "texto": texto_casa, "puntos": list(puntos)}


# ---------------------------------------------------------------- Formas de un ejercicio

def om(pregunta, correcta, otras, explicacion):
    """Opción múltiple. Las opciones se mezclan en la pantalla."""
    return {"tipo": "om", "pregunta": pregunta, "opciones": [correcta] + list(otras), "respuesta": 0,
            "explicacion": explicacion}


def vf(pregunta, respuesta, explicacion):
    return {"tipo": "vf", "pregunta": pregunta, "respuesta": respuesta, "explicacion": explicacion}


def ordenar(pregunta, orden, explicacion):
    return {"tipo": "ordenar", "pregunta": pregunta, "orden": list(orden), "explicacion": explicacion}


def escribir(pregunta, respuesta, unidad, explicacion):
    """Escribir una cifra. `unidad` es lo que va junto a la casilla (₡, %, meses...)."""
    return {"tipo": "cifra", "pregunta": pregunta, "respuesta": respuesta, "unidad": unidad,
            "explicacion": explicacion}


def canastos(pregunta, nombres, items, explicacion):
    """Clasificar: cada elemento va en uno de los canastos. `items` = [(texto, nº de canasto, detalle)]."""
    return {"tipo": "canastos", "pregunta": pregunta, "canastos": list(nombres),
            "items": [list(i) for i in items], "explicacion": explicacion}


def repartir(pregunta, etiquetas, meta, unidad, explicacion, limites=()):
    """Repartir con deslizadores hasta llegar a la meta. `limites` = [(nº de barra, mínimo, máximo, aviso)]."""
    return {"tipo": "deslizar", "pregunta": pregunta, "etiquetas": list(etiquetas), "meta": meta,
            "unidad": unidad, "explicacion": explicacion,
            "limites": [{"barra": l[0], "min": l[1], "max": l[2], "aviso": l[3]} for l in limites]}


def leccion(titulo, resumen, diapositivas, ejercicios, tarea, conversar):
    return {"titulo": titulo, "resumen": resumen, "diapositivas": diapositivas, "ejercicios": ejercicios,
            "tarea": tarea, "conversar": conversar}


# ---------------------------------------------------------------- Ruta de la casa

def lecciones_casa(d):
    m, auto, pen, ren, tasas = d["metas_normal"], d["auto"], d["pension"], d["renta"], d["tasas_ahorro"]
    ah = d["ahorro_ejemplo"]
    reparto = " · ".join(f"{r['nombre']}: {r['pct1']} %" for r in d["reparto"])

    L = []

    # 1 ------------------------------------------------------------------
    L.append(leccion(
                     "Lo que entra y lo que sale",
                     "Dos preguntas: ¿cuánto entra de verdad y en qué se va?",
                     [
                      idea("Todo empieza con dos preguntas",
                           "¿Cuánto dinero entra de verdad?",
                           "¿En qué se va?",
                           "Si entra más de lo que sale, sobra. Si sale más de lo que entra, falta. Todas las demás "
                           "lecciones salen de aquí."),
                      texto("Lo que entra de verdad",
                            "No es lo que dice el papel, sino lo que llega a las manos. A ese dinero se le llama ingreso "
                            "neto: lo que queda después de los descuentos.",
                            "El libro trabaja solo con lo que llega a las manos."),
                      cifra("Lo que entra en un mes normal", c(d["ingreso_normal"]), "en total, cada mes",
                            ("Carlos Augusto", c(d["carlos_ingreso"]), "aporta"),
                            ("María Antonieta", c(d["maria_ingreso"]), "aporta"),
                            ("Personas", "4", "en la familia")),
                      idea("Lo que sale se divide en tres",
                           "Obligaciones: hay que pagarlas sí o sí (la casa, la comida, el transporte).",
                           "Reservas: gastos que ya sabemos que van a llegar, aunque no sea este mes.",
                           "Metas: el dinero que se queda en la familia.",
                           "En un mes normal: " + c(d["obligaciones"]) + " + " + c(d["reserva"]) + " + " + c(d["disponible"])
                           + " = " + c(d["ingreso_normal"]) + "."),
                      casa("En el libro está la parte de cada quien: cuánto le toca cubrir y cuánto apartar en el mes.",
                           "Esta lección se aplica así: cada quien abre su hoja Mi mes y revisa su ingreso y lo que le "
                           "toca cubrir."),
                      ],
                     [
                      om("¿Qué es el ingreso de verdad?",
                         "Lo que llega a las manos después de los descuentos",
                         ["Lo que dice el contrato antes de los descuentos", "Lo que se espera ganar el próximo año"],
                         "El presupuesto se hace con lo que llega a las manos. Lo que nunca llegó no se puede repartir."),
                      canastos("Clasifica estas salidas de la familia en sus tres grupos.",
                               ["Obligación", "Reserva", "Meta"],
                               [("Supermercado del mes: " + c(320_000), 0, "se paga sí o sí"),
                                ("Seguro del auto que se renueva en diciembre", 1, "gasto anual ya conocido"),
                                ("Aporte al fondo de emergencia: " + c(m["Fondo de emergencia"]), 2, "se queda en la familia"),
                                ("Alquiler de la casa", 0, "se paga sí o sí")],
                               "El seguro se reserva un poco cada mes porque ya sabemos que llega. Lo que va al fondo de "
                               "emergencia es una meta: se queda con la familia."),
                      escribir(f"Si entran {c(d['ingreso_normal'])} y las obligaciones suman {c(d['obligaciones'])}, "
                               "¿cuánto queda antes de reservas y metas?", d["ingreso_normal"] - d["obligaciones"], "₡",
                               f"{c(d['ingreso_normal'])} − {c(d['obligaciones'])} = {c(d['ingreso_normal'] - d['obligaciones'])}. "
                               "De ahí salen la reserva y las metas."),
                      vf("El dinero que sobra sin destino suele gastarse sin darse cuenta.", True,
                         "Sin nombre, el dinero se va en pequeñas cosas. Por eso la lección siguiente lo reparte a cero."),
                      ],
                     "Abran Presupuesto 2027 y cambien una cifra, por ejemplo el supermercado. Vuelvan a la fila 'Dinero "
                     "disponible para repartir'. ¿Subió o bajó?",
                     "¿En qué se fue el dinero el mes pasado? ¿Alguien lo sabría decir de memoria?"))

    # 2 ------------------------------------------------------------------
    L.append(leccion(
                     "Presupuesto a cero: cada colón con nombre",
                     "Repartir todo lo que sobra hasta que quede ₡0",
                     [
                      idea("Qué significa",
                           "No significa gastarse todo. Significa que cada colón tiene un trabajo antes de que empiece "
                           "el mes.",
                           "El mes cierra en ₡0: ni sobra dinero sin nombre ni falta.",
                           "Por eso se llama 'a cero'."),
                      texto("El dinero sin nombre es el que se pierde",
                            "Lo que sobra 'por si acaso' se va en pequeñas cosas y nadie sabe en qué. La salida es "
                            "repartirlo el mismo día con una regla fija, cada parte a su lugar.",
                            "La regla se decide una vez, en la hoja Plan. El libro la aplica todos los meses."),
                      pasos("Cómo se hace, en cuatro pasos",
                            "Sumar todo lo que entra en el mes.",
                            "Restar las obligaciones.",
                            "Apartar la reserva para gastos anuales.",
                            "Repartir el resto entre las metas, cada parte a su lugar, hasta que quede ₡0."),
                      cifra("Para repartir en un mes normal", c(d["disponible"]), "con la regla de la familia",
                            ("Fondo de emergencia", c(m["Fondo de emergencia"]), "60 %"),
                            ("Necesidades de los hijos", c(m["Necesidades de los hijos"]), "15 %"),
                            ("Fondo de salud", c(m["Fondo de salud"]), "10 %"),
                            ("Bienestar y proyectos", c(m["Bienestar y proyectos"]), "10 %"),
                            ("Disfrutar en familia", c(m["Disfrutar en familia"]), "5 %")),
                      texto("Un mes con ingreso extraordinario",
                            f"En febrero llega el alquiler de la propiedad y hay {c(d['disponible_febrero'])} para repartir. "
                            f"Con la misma regla, el fondo de emergencia recibe {c(d['fondo_febrero'])}: en un solo mes "
                            "avanza lo de varios.",
                            "La regla no cambia. Cambia el monto, y las metas crecen solas."),
                      casa("El día de pago, los dos padres sirven cada lugar, sin mezclar; lo de las metas se "
                           "aparta y después se marca la casilla en Hábitos. Así el mes de cada quien cierra "
                           "en ₡0.",
                           "Esta lección se aplica así: el saldo de cada quien se ve en la hoja Mi mes "
                           "y en Balance por persona."),
                      ],
                     [
                      ordenar("Ordena los cuatro pasos del presupuesto a cero.",
                              ["Sumar lo que entra", "Restar las obligaciones", "Apartar la reserva de gastos anuales",
                               "Repartir el resto entre las metas"],
                              "Primero lo que entra, después lo que no se puede dejar de pagar, luego lo que ya sabemos "
                              "que va a llegar y al final las metas."),
                      repartir("Reparte 100 % del dinero disponible entre las metas.", ["Fondo", "Hijos", "Salud", "Disfrutar"],
                               100, "%", "Cuando suma 100 %, cada colón tiene nombre. No hay una sola forma correcta: la "
                               "familia decide la regla una vez y la mantiene."),
                      escribir("Con la regla de la familia, ¿cuánto va al fondo de emergencia en un mes normal "
                               f"({c(d['disponible'])} × 60 %)?", m["Fondo de emergencia"], "₡",
                               f"El 60 % de {c(d['disponible'])} es {c(m['Fondo de emergencia'])}."),
                      om("¿Qué significa 'presupuesto a cero'?",
                         "Cada colón tiene un destino antes de que empiece el mes",
                         ["Gastarse todo lo que entra", "No gastar nada en todo el mes",
                          "Terminar el mes con las cuentas en cero"],
                         "A cero se llega dando nombre a todo el dinero, no gastándolo."),
                      ],
                     "Vayan a Plan y muevan un porcentaje, sin pasar de 100 %. Vuelvan a Presupuesto 2027 y miren cómo "
                     "cambian las filas de Metas.",
                     "¿Hay dinero en la casa que hoy no tiene nombre? ¿Cuál?"))

    # 3 ------------------------------------------------------------------
    L.append(leccion(
                     "El registro sin esfuerzo",
                     "Un método tan corto que no cuesta",
                     [
                      idea("El control no se logra con fuerza de voluntad",
                           "Se logra con un método tan corto que no cuesta.",
                           "Por eso los intentos anteriores se abandonaron: anotar se volvió una tarea pesada.",
                           "Este método toma una foto y quince minutos a la semana."),
                      pasos("El método, en tres pasos",
                            "Al momento: foto del recibo o del cobro con el celular. Todavía no se anota nada.",
                            "El domingo, 15 minutos: pasar las fotos a la hoja del mes.",
                            "Una línea incompleta se pinta de rojo. Se completa y listo.",
                            "Cada línea lleva fecha, qué fue, categoría, quién pagó y monto."),
                      texto("El registro manda",
                            "Para saber en qué se fue el dinero se mira la hoja del mes, que trae cada gasto con su "
                            "categoría. Lo anotado es lo que cuenta.",
                            "En el registro cada gasto ya tiene su categoría y dice quién lo pagó.",
                            "Con todo anotado, la foto del mes sale en un minuto."),
                      cifra("La meta", "9 de cada 10 días", "con los gastos de ese día anotados",
                            puntos=["Junto al registro se leen los días con gastos anotados.",
                                    "Una línea roja es un aviso amable, no un castigo.",
                                    "Una semana fallida no reinicia nada."]),
                      casa("El domingo se pasan al registro los recibos de la semana. Ahí queda cada gasto con su "
                           "categoría.",
                           "Esta lección se aplica así: el domingo, 15 minutos para pasar las fotos a la hoja del mes."),
                      ],
                     [
                      ordenar("Ordena el método del registro.",
                              ["Foto del recibo al momento", "El domingo, 15 minutos: pasar las fotos a la hoja",
                               "Revisar que no queden líneas en rojo"],
                              "La foto se hace al momento porque después se olvida. El domingo se pasa todo de una vez."),
                      om("¿Dónde se mira para saber en qué se fue el dinero?",
                         "En la hoja del mes del libro",
                         ["De memoria", "A ojo, sin anotar", "Preguntándole a otro"],
                         "La hoja del mes tiene cada gasto con su categoría y dice quién lo pagó."),
                      vf("Una línea incompleta en rojo es un castigo.", False,
                         "Es un aviso amable. Se completa la línea y listo. Una semana fallida no reinicia nada."),
                      om("¿Cuál de estas líneas del registro está completa?",
                         "12 de enero · Supermercado · pagó Carlos Augusto · ₡18.500",
                         ["Supermercado · ₡18.500", "12 de enero · ₡18.500",
                          "12 de enero · Supermercado · falta el precio"],
                         "Una línea completa lleva fecha, qué fue, categoría, quién pagó y monto."),
                      ],
                     "Anoten hoy tres gastos de esta semana en la hoja del mes en curso. Vean cómo cambia la columna 'Real' "
                     "de su categoría.",
                     "¿Qué les ha impedido anotar antes? ¿Cómo encajaría el método de la foto en su semana?"))

    # 4 ------------------------------------------------------------------
    L.append(leccion(
                     "Ingresos que no llegan todos los meses",
                     "Corrientes y extraordinarios: cómo se trata cada uno",
                     [
                      idea("Dos clases de ingreso",
                           "Corriente: llega todos los meses (el salario, los servicios profesionales).",
                           "Extraordinario: llega a veces (el trabajo freelance, el alquiler de la propiedad, los bonos).",
                           "Se tratan distinto, y por eso se anotan aparte."),
                      texto("El error más común",
                            "Contar el extraordinario como si llegara siempre, y gastarlo antes de que llegue.",
                            "La regla: un ingreso extraordinario no entra en el gasto del mes hasta que llega.",
                            "Cuando llega, se reparte ese mismo día con la regla de la hoja Plan."),
                      cifra("Cuando llega el pago freelance", c(d["disponible_freelance"]), "hay para repartir ese mes",
                            ("Fondo de emergencia", c(d["fondo_freelance"]), "60 % de una sola vez"),
                            ("Hijos, salud y bienestar", c(round(d["disponible_freelance"] * 0.35)), "35 %"),
                            ("Disfrutar en familia", c(d["disponible_freelance"] - d["fondo_freelance"]
                                                       - round(d["disponible_freelance"] * 0.35)), "5 %")),
                      texto("También hay obligaciones con Hacienda",
                            "Quien factura servicios profesionales paga impuesto sobre la renta con la tabla del año. "
                            f"Tabla 2026: no se paga hasta {c(ren['libre_mensual'])} al mes; del excedente se paga "
                            f"{ren['tasa']} % (15 %, 20 % y 25 % en los tramos siguientes). Los alquileres pagan un "
                            f"{ren['alquiler']} %.",
                            "Por eso cada mes se aparta una provisión de impuesto: para que la declaración no sea una "
                            "sorpresa."),
                      casa("El día que llega un ingreso extraordinario, quien lo recibe lo anota en Ingresos y se reparte "
                           "ese mismo día.",
                           "Esta lección se aplica así: el mes del freelance se escoge en Ingresos y el libro lo reparte "
                           "solo."),
                      ],
                     [
                      om("¿Cuándo se reparte un ingreso extraordinario?",
                         "El mismo día que llega",
                         ["El mes anterior, por si acaso", "Repartido en partes iguales durante todo el año",
                          "No se reparte: se gasta"],
                         "Hasta que no llega, no se reparte. Cuando llega, ese mismo día, con la regla de la hoja Plan."),
                      vf("Conviene contar el pago freelance como si llegara todos los meses.", False,
                         "Es un ingreso extraordinario. Contarlo como fijo es el error más común: se gasta antes de "
                         "llegar."),
                      canastos("¿Cuál ingreso es corriente y cuál extraordinario?",
                               ["Corriente (todos los meses)", "Extraordinario (a veces)"],
                               [("Salario de maestro", 0, "llega todos los meses"), ("Alquiler de la propiedad", 1, "febrero y agosto"),
                                ("Servicios profesionales", 0, "llega todos los meses"), ("Trabajo freelance", 1, "un pago pendiente"),
                                ("Bono de fin de año", 1, "llega en diciembre")],
                               "El corriente se puede planificar mes a mes. El extraordinario se reparte cuando llega."),
                      escribir(f"En 2027, lo extraordinario (propiedad y freelance) suma {c(d['extraordinario_ano'])}. "
                               "Si se aparta 60 % para el fondo de emergencia, ¿cuánto es?",
                               round(d["extraordinario_ano"] * 0.6), "₡",
                               f"El 60 % de {c(d['extraordinario_ano'])} es {c(round(d['extraordinario_ano'] * 0.6))}."),
                      ],
                     "Cuando sepan el mes del pago freelance, escríbanlo en Ingresos, en la celda amarilla 'Mes en que "
                     "llega'. Miren cómo cambia ese mes.",
                     "¿Qué ingresos extraordinarios esperan en 2027? ¿Ya les pusieron destino?"))

    # 5 ------------------------------------------------------------------
    L.append(leccion(
                     "Los gastos que sorprenden",
                     "Reservar cada mes lo que se paga una o dos veces al año",
                     [
                      idea("No existen gastos sorpresa",
                           "Existen gastos anuales que no se reservaron.",
                           "El marchamo, los útiles, la matrícula, el seguro: todos se sabía que iban a llegar.",
                           "Sorprenden porque llegan juntos y no se había apartado nada."),
                      pasos("El método",
                            "Sumar todo lo que se paga una o dos veces al año.",
                            "Dividir entre 12.",
                            "Apartar esa cifra cada mes.",
                            "Cada vez que algo sorprenda, anotarlo en Gastos anuales."),
                      cifra("Los gastos anuales de la familia", c(d["gasto_anual"]), "en todo 2027",
                            ("Reserva de cada mes", c(d["reserva"]), "apartada de una vez"),
                            puntos=["Mayo y noviembre llega un semestre de la universidad: "
                                    + c(230_000) + " cada vez.",
                                    "En diciembre llegan juntos el seguro, los regalos y el gasto extra de fin de año.",
                                    "Por eso se aparta un poco cada mes, y no se junta todo de golpe."]),
                      texto("Lo imprevisible de verdad",
                            "Lo que no tiene fecha posible se paga del fondo de emergencia, y el retiro se anota en "
                            "Metas.",
                            "Un gasto con fecha no es una emergencia: es una reserva que faltó.",
                            "El fondo de emergencia es para lo que no se podía prever."),
                      casa("Quien se sorprende con un gasto lo anota ese mismo día en Gastos anuales: la próxima vez ya "
                           "está reservado.",
                           "Esta lección se aplica así: la reserva del mes se recalcula sola con cada gasto anotado."),
                      ],
                     [
                      escribir("Un seguro de ₡360.000 que se paga una vez al año, ¿cuánto hay que apartar cada mes?",
                               30_000, "₡", "₡360.000 ÷ 12 = ₡30.000. Es como pagar el seguro poco a poco."),
                      canastos("¿De dónde se paga cada cosa?",
                               ["Reserva de gastos anuales", "Fondo de emergencia", "Gasto del mes"],
                               [("Marchamo del auto en enero", 0, "se sabe que llega"),
                                ("Una reparación urgente de la tubería", 1, "no tenía fecha"),
                                ("La factura de la electricidad", 2, "se paga todos los meses"),
                                ("Útiles y matrícula del colegio", 0, "se sabe que llega")],
                               "Lo que tiene fecha se reserva. Lo imprevisto sale del fondo. Lo de todos los meses es gasto "
                               "del mes."),
                      om("¿Qué hacer cuando un gasto toma por sorpresa?",
                         "Anotarlo en Gastos anuales, para reservarlo desde el mes siguiente",
                         ["Olvidarlo, porque ya pasó", "Pedir prestado para cubrirlo",
                          "Quitarle a las metas de los próximos meses"],
                         "Anotado en Gastos anuales, la próxima vez ya está reservado."),
                      vf("Mayo y diciembre son meses difíciles porque el dinero alcanza menos esos meses.", False,
                         "El dinero entra igual. Lo que pasa es que llegan juntos gastos anuales que no se reservaron."),
                      ],
                     "Piensen en los últimos tres gastos que los tomaron por sorpresa y anótenlos en los renglones libres de "
                     "Gastos anuales, con su mes.",
                     "¿Qué gastos los tomaron por sorpresa este año? ¿Cuánto habrían necesitado apartar al mes?"))

    # 6 ------------------------------------------------------------------
    L.append(leccion(
                     "El fondo de emergencia",
                     "Dinero guardado para lo que no se puede prever",
                     [
                      idea("Para qué sirve",
                           "Es dinero guardado para lo que no se puede prever: perder un ingreso, una emergencia médica, "
                           "una reparación urgente.",
                           "No es dinero para invertir: su trabajo es estar disponible.",
                           "Se construye por etapas y cada etapa se celebra."),
                      texto("¿De cuánto?",
                            "Se mide en meses de gasto esencial, no en un monto fijo.",
                            "Primera meta: 1 mes. Segunda: 3 meses. Tercera: 6 meses.",
                            "El gasto esencial es lo que hay que pagar sí o sí para vivir un mes."),
                      cifra("El gasto esencial de la familia", c(d["esencial"]), "al mes",
                            ("1 mes", c(d["meta1"]), "primera meta"),
                            ("3 meses", c(d["meta3"]), "colchón completo"),
                            ("6 meses", c(d["meta6"]), "tercera meta")),
                      texto("¿Dónde?",
                            "En un lugar seguro, que se pueda usar en uno o dos días y apartado del dinero del gasto "
                            "diario.",
                            "No está en la cuenta del gasto diario: ahí se gasta.",
                            "Cada retiro se anota en Metas."),
                      casa("El fondo se llena el día de pago, cuando los dos padres sirven cada lugar por separado.",
                           "Esta lección se aplica así: el día de pago, los dos padres llenan cada lugar y cada quien "
                           "marca su casilla en Hábitos."),
                      cifra("Ya tienen una semilla", c(d["semilla"]), "apartada para el fondo",
                            ("Cubre", f"{d['semilla_meses']:.1f}".replace(".", ",") + " meses", "de gasto esencial"),
                            ("Meta de 2027", c(d["etapa3"]), "70 % de tres meses")),
                      ],
                     [
                      om("¿Cómo se mide el fondo de emergencia?",
                         "En meses de gasto esencial",
                         ["En millones de colones", "En la cantidad de cuentas que se tienen", "En semanas de salario"],
                         "Así sirve aunque los precios cambien: 1 mes, 3 meses, 6 meses."),
                      escribir(f"Si el gasto esencial es {c(d['esencial'])} al mes, ¿cuánto es el colchón de 3 meses?",
                               d["meta3"], "₡", f"{c(d['esencial'])} × 3 = {c(d['meta3'])}."),
                      canastos("¿Qué es una emergencia y qué no?",
                               ["Es emergencia", "No es emergencia"],
                               [("Se daña la nevera y hay que cambiarla", 0, "no tenía fecha"),
                                ("Vacaciones de fin de año", 1, "se puede reservar"),
                                ("Una cita médica de control", 1, "se puede reservar"),
                                ("Se pierde el trabajo", 0, "no tenía fecha")],
                               "El fondo es para lo que no se podía prever. Lo demás se reserva o se planifica."),
                      vf("El fondo de emergencia se puede usar para las vacaciones.", False,
                         "Las vacaciones se pueden reservar con anticipación. El fondo es solo para lo imprevisto."),
                      ],
                     "Lean la lista 'Qué es una emergencia' en la hoja Plan y agreguen o quiten una situación propia.",
                     "¿De cuántos meses es hoy su colchón? ¿Qué les faltaría para llegar a tres?"))

    # 7 ------------------------------------------------------------------
    L.append(leccion(
                     "Intereses e interés compuesto",
                     "El precio del dinero: en contra con las deudas, a favor con el ahorro",
                     [
                      idea("Qué es el interés",
                           "Interés es el precio del dinero. Cuando se pide prestado, se paga; cuando se guarda, se "
                           "recibe.",
                           "Interés compuesto quiere decir que los intereses también ganan intereses.",
                           "Con las deudas juega en contra; con el ahorro, a favor. Lo que más pesa es el tiempo."),
                      comparar("Un auto: de contado o financiado",
                               ("De contado", [("Precio", f"${auto['precio']:,}".replace(",", ".")),
                                               ("Intereses", "$0")], "se paga una vez"),
                               ("Financiado", [("Prima", f"${auto['prima']:,}".replace(",", ".")),
                                               (f"{auto['plazo']} cuotas de", f"${auto['cuota']:,}".replace(",", ".")),
                                               ("Total", f"${auto['total']:,}".replace(",", "."))],
                                f"de los cuales son intereses ${auto['intereses']:,}".replace(",", "."))),
                      texto("Una cuota pequeña puede esconder un costo grande",
                            f"El auto financiado cuesta ${auto['intereses']:,}".replace(",", ".") + " más que de contado. "
                            f"Eso es una tasa de {auto['tasa_anual']} % anual efectiva.",
                            "Siempre se pregunta: ¿cuánto pago en total?",
                            "La cuota parece pequeña. El total no."),
                      cifra("El mismo mecanismo, a favor", c(ah["final"]), f"al aportar {c(ah['aporte'])} al mes durante "
                            f"{ah['anios']} años",
                            ("Aportado", c(ah["aportado"]), "sale del bolsillo"),
                            ("Intereses", c(ah["final"] - ah["aportado"]), "los pone el tiempo"),
                            ("Tasa de ejemplo", f"{ah['tasa']} %", "anual")),
                      texto("Referencia de tasas (diciembre de 2026)",
                            f"Las cuentas de ahorro pagan entre {tasas['cuenta_min']} % y {tasas['cuenta_max']} % al año; "
                            f"los certificados a plazo en colones, entre {tasas['cdp_min']} % y {tasas['cdp_max']} %. La "
                            f"meta de inflación del Banco Central es {tasas['inflacion']} %: ahorrar por debajo de eso "
                            "pierde poder de compra.",
                            "Son referencias para comparar, no una recomendación de producto."),
                      casa("Ninguna deuda nueva sin pasar por la reunión del mes.",
                           "Esta lección se aplica así: la calculadora del auto está en Metas, para comparar antes de "
                           "decidir."),
                      ],
                     [
                      vf("Con las deudas, el interés compuesto juega a favor de quien pide prestado.", False,
                         "Juega en contra: los intereses se suman y también generan intereses."),
                      escribir(f"Si son {auto['plazo']} cuotas de ${auto['cuota']:,}".replace(",", ".") +
                               ", ¿cuánto se paga solo en cuotas?", auto["cuotas_total"], "$",
                               f"{auto['plazo']} × ${auto['cuota']:,}".replace(",", ".") + f" = ${auto['cuotas_total']:,}".replace(",", ".")
                               + f". Más la prima, el total es ${auto['total']:,}".replace(",", ".")),
                      om("¿Cuál es el orden correcto?",
                         "Primero el colchón, después invertir",
                         ["Primero invertir, después el colchón", "Al mismo tiempo, en partes iguales",
                          "Nunca invertir"],
                         "El dinero invertido no debe ser el que se necesita para una emergencia."),
                      escribir(f"Con {c(ah['aporte'])} al mes durante {ah['anios']} años, ¿cuánto sale del bolsillo en "
                               "total?", ah["aportado"], "₡", f"Son {ah['meses']} aportes de {c(ah['aporte'])}: "
                               f"{c(ah['aportado'])}. Lo demás lo pone el tiempo."),
                      ],
                     "En Metas, en la calculadora del auto, cambien el plazo de 72 a 48 meses y comparen los intereses.",
                     "¿Alguna vez una cuota pequeña les costó más de lo esperado? ¿Preguntaron el total?"))

    # 8 ------------------------------------------------------------------
    L.append(leccion(
                     "Metas con monto y fecha",
                     "De deseo a plan en una resta y una división",
                     [
                      idea("Deseo o plan",
                           "Una meta sin monto ni fecha es un deseo. Con monto y fecha es un plan.",
                           "Monto: cuánto cuesta. Fecha: para cuándo.",
                           "Los dos se escriben, no se dejan en la cabeza."),
                      pasos("La fórmula, en tres pasos",
                            "Lo que cuesta, menos lo que ya se tiene.",
                            "Dividir entre los meses que faltan.",
                            "Ese es el dinero que hay que apartar cada mes."),
                      cifra("Ejemplo: el aire acondicionado", c(450_000), "es el monto estimado",
                            ("Para dentro de un año", c(37_500), "al mes, durante 12 meses"),
                            ("Ya ahorrado", c(0), "todavía nada"),
                            ("Para dentro de dos años", c(18_750), "al mes, durante 24 meses")),
                      texto("Se ordenan por prioridad",
                            "Primero lo que protege (salud, chequeos), después lo que mejora la vida (muebles, aire "
                            "acondicionado), luego lo que se disfruta (vacaciones).",
                            "Una compra grande, como el auto, se decide cuando el colchón de tres meses está completo.",
                            "Nunca se paga con el fondo de emergencia."),
                      casa("Las metas de bienestar se deciden en la reunión; el monto y el mes se escriben en Plan.",
                           "Esta lección se aplica así: cada meta lleva su monto y su mes en la hoja Plan, y su estado "
                           "se lee ahí mismo."),
                      ],
                     [
                      escribir("Una meta cuesta ₡450.000 y ya hay ₡90.000. Si faltan 12 meses, ¿cuánto hay que apartar "
                               "al mes?", 30_000, "₡", "(₡450.000 − ₡90.000) ÷ 12 = ₡30.000 al mes."),
                      om("¿Qué va primero al ordenar las metas?",
                         "Lo que protege: salud y chequeos",
                         ["Lo que más antoja en el momento", "Lo que se disfruta", "Lo más caro"],
                         "Primero lo que protege, después lo que mejora la vida y al final lo que se disfruta."),
                      vf("El auto se puede pagar con el fondo de emergencia si aparece una buena oferta.", False,
                         "Nunca. El fondo es para lo imprevisto. La compra grande se decide con el colchón completo."),
                      ordenar("Ordena los pasos para convertir un deseo en plan.",
                              ["Averiguar cuánto cuesta", "Decidir para cuándo", "Restar lo que ya se tiene",
                               "Dividir entre los meses que faltan"],
                              "Sin monto ni fecha no hay plan. Con los dos, una división da el aporte de cada mes."),
                      ],
                     "En Plan, llenen el monto y el mes de una de las metas de bienestar y miren su 'Estado'. Si dice "
                     "'Falta': ¿más tiempo, un monto menor o más prioridad?",
                     "¿Qué meta de bienestar quieren primero? ¿Para cuándo?"))

    # 9 ------------------------------------------------------------------
    L.append(leccion(
                     "Pensión: el ingreso de cuando se deje de trabajar",
                     "Cómo funciona la pensión de la CCSS y qué toca hacer este año",
                     [
                      idea("Qué es la pensión",
                           "Es el ingreso que llega cuando se deja de trabajar.",
                           "En Costa Rica la construye la Caja Costarricense de Seguro Social (CCSS) con las cuotas "
                           "pagadas durante la vida laboral.",
                           "Cada mes cotizado es una cuota."),
                      texto("Los ₡29.000 no construyen pensión",
                            "Los ₡29.000 que se pagan cada mes a la CCSS son seguro de salud voluntario: dan atención "
                            "médica, pero no construyen pensión.",
                            "Para pensionarse hay que cotizar al régimen de Invalidez, Vejez y Muerte (IVM).",
                            "Pagar solo el seguro de salud voluntario no acumula cuotas."),
                      cifra("Las reglas vigentes (diciembre de 2026)", f"{pen['cuotas']} cuotas", f"a los {pen['edad']} años "
                            "para la pensión completa",
                            ("Proporcional", f"{pen['proporcional_min']} a {pen['cuotas'] - 1}", "cuotas: pensión reducida"),
                            ("Sin pensión de vejez", f"menos de {pen['proporcional_min']}", "cuotas"),
                            puntos=["El monto se calcula sobre el promedio de los mejores 300 salarios."]),
                      texto("Cotizar desde ahora marca la diferencia",
                            f"A los 48 y los 46 años, cotizando todos los meses desde 2027, llegarían a los 65 con "
                            f"{pen['cuotas_carlos']} y {pen['cuotas_maria']} cuotas: el {pen['pct_carlos']} % y el "
                            f"{pen['pct_maria']} % de una pensión completa.",
                            "No da para las 300 cuotas, pero sí para la pensión proporcional.",
                            "Cada mes sin cotizar baja ese porcentaje."),
                      texto("Quien trabaja por cuenta propia",
                            f"Cotiza como trabajador independiente: {pen['tasa_ivm']} % del ingreso en 2026 "
                            f"({pen['tasa_2029']} % desde 2029).",
                            "Es una cuota mensual, como cualquier obligación.",
                            "Las reglas pueden cambiar: se confirman en la CCSS."),
                      casa("Cada quien averigua sus cuotas en la CCSS y las anota en Metas.",
                           "Esta lección se aplica así: cada uno pide su estado de cuentas y lo anota en Metas."),
                      ],
                     [
                      vf("Los ₡29.000 del seguro de salud voluntario construyen pensión.", False,
                         "Dan atención médica, pero no acumulan cuotas del IVM. Para pensión hay que cotizar al IVM."),
                      om(f"¿Cuántas cuotas pide la pensión completa a los {pen['edad']} años?",
                         f"{pen['cuotas']} cuotas", [f"{pen['proporcional_min']} cuotas", "100 cuotas", "No pide cuotas"],
                         f"Con {pen['cuotas']} cuotas es completa. Entre {pen['proporcional_min']} y "
                         f"{pen['cuotas'] - 1} es proporcional."),
                      escribir(f"Con {pen['cuotas_carlos']} cuotas, ¿qué porcentaje de la pensión completa corresponde?",
                               pen["pct_carlos"], "%", f"{pen['cuotas_carlos']} ÷ {pen['cuotas']} = "
                               f"{pen['pct_carlos']} % (aproximado)."),
                      om("¿Qué porcentaje del ingreso cotiza un trabajador independiente en 2026?",
                         f"{pen['tasa_ivm']} %", [f"{pen['tasa_2029']} %", "5 %", "No cotiza"],
                         f"Es la cuota del IVM en 2026. Sube a {pen['tasa_2029']} % en 2029."),
                      ],
                     "Primer paso, este año: entren a la plataforma en línea de la CCSS o vayan a una oficina y anoten en "
                     "Metas las cuotas registradas de cada quien.",
                     "¿Sabían que el seguro voluntario no da pensión? ¿Quién de los dos debería cotizar al IVM?"))

    # 10 -----------------------------------------------------------------
    L.append(leccion(
                     "La reunión familiar y la racha",
                     "El presupuesto se decide una vez y se cuida cada mes",
                     [
                      idea("Para qué es la reunión",
                           "Es el momento en que el presupuesto se cuida.",
                           "20 minutos, el último domingo del mes.",
                           "Una reunión al mes son cuatro horas al año: es todo el tiempo que pide este plan."),
                      pasos("El guion, en cuatro pasos de 5 minutos",
                            "Lo que sí salió: cada quien dice una cosa que le salió bien en el mes.",
                            "Las cifras del libro: cuánto fue a cada lugar, con el Resumen y el Balance por persona.",
                            "Lo que se pasó: se busca la causa (no se anotó, no estaba previsto o no se apartó).",
                            "Una sola decisión para el mes que viene."),
                      texto("La racha",
                            "Cuenta los meses seguidos en que se cumplieron los cuatro hábitos.",
                            "Los cuatro hábitos: anotar, que los dos apartaran lo suyo, la reunión y el fondo intacto.",
                            "Si se rompe, lo andado no se borra."),
                      cifra("La reunión", "20 minutos", "el último domingo de cada mes",
                            puntos=["Son cuatro horas al año: es todo el tiempo que pide este plan.",
                                    "Una reunión al mes, con fecha fija, para que no dependa del ánimo."]),
                      casa("En la reunión se miran el Resumen y el Balance por persona. Cada quien cuenta cómo le fue "
                           "en el mes.",
                           "Esta lección se aplica así: el guion está en la hoja Hábitos, con la casilla de 'Hecho'."),
                      ],
                     [
                      ordenar("Ordena el guion de la reunión.",
                              ["Lo que sí salió", "Las cifras del libro", "Lo que se pasó", "Una sola decisión"],
                              "Se empieza por lo bueno. Las cifras se miran en el libro. Al final, una sola decisión: una "
                              "sola cosa por cambiar."),
                      om("¿Cuándo es la reunión familiar?",
                         "El último domingo de cada mes",
                         ["Cuando hay un problema", "Solo en diciembre", "Cada día, después de cenar"],
                         "Tiene fecha fija: el último domingo del mes. Así no depende del ánimo."),
                      vf("Dos meses seguidos sin completar son un fracaso.", False,
                         "Es la señal de que el método pesa demasiado para la vida real: se simplifica."),
                      om("¿Qué se revisa para saber en qué se fue el dinero?",
                         "El Resumen y el Balance por persona",
                         ["Los recuerdos de cada quien", "No se revisa", "A ojo, sin cifras"],
                         "Las cifras se miran en el libro: allí cada gasto tiene su categoría."),
                      ],
                     "Agenden la primera reunión y síganla con el guion de la hoja Hábitos.",
                     "¿Qué día de la semana les queda mejor para los 15 minutos del registro? ¿Y para la reunión mensual?"))

    for i, l in enumerate(L):
        l["id"] = f"casa-{i + 1}"
        l["numero"] = i + 1
    return L
