# -*- coding: utf-8 -*-
"""Contenido de las páginas web: las dos rutas jóvenes (de 13 a 15 y de 16 a 18 años).

Mismo hilo en las dos: la mesada se lleva con un plan y un registro.
Los montos de mesada de los ejemplos son solo ejemplos: en la hoja Mesadas cada quien escribe la suya.
"""

from web_contenido import (c, idea, texto, cifra, pasos, casa, leccion, om, vf, ordenar, escribir,
                           canastos, repartir)


def _mencion(mesada):
    return f"En los ejemplos usamos una mesada de {c(mesada)}. En la hoja Mesadas va la tuya."


# ---------------------------------------------------------------- Ruta joven 16-18 (mesada mensual)

def lecciones_joven_alta(d):
    m = d["mesada_ejemplo_alta"]
    ah = d["ahorro_joven"]
    auto = d["auto"]
    nota = _mencion(m)
    g, a, comp = round(m * 0.55), round(m * 0.30), round(m * 0.15)

    L = [
         leccion(
                 "Mi dinero, con plan y registro",
                 "Tu mesada se lleva con dos herramientas: tu plan y tu registro",
                 [
                  idea("Tu mesada",
                       "Llega cada mes y con ella haces un plan.",
                       "Dos herramientas: tu plan (qué va a hacer el dinero) y tu registro (qué hizo de verdad).",
                       "Las dos están en la hoja Mesadas del libro."),
                  texto("Cómo lo hacen los adultos de la casa",
                        "El día de pago, papá y mamá sirven cada lugar: lo de la casa, el fondo, las metas y "
                        "lo propio de cada quien, sin mezclar.",
                        "Con tu mesada es igual: un plan para el mes. Lo de las metas se aparta primero y el "
                        "mes cierra en ₡0.",
                        "Después, cada gasto va al registro con su categoría."),
                  texto("El registro manda",
                        "Para saber en qué se fue tu mesada miras tu registro. Lo anotado es lo que cuenta.",
                        "En tu registro cada gasto dice qué fue y en qué rubro fue.",
                        "Foto del recibo al momento, y el domingo pasas las fotos: 15 minutos."),
                  casa("En casa el dinero de cada quien lleva plan y registro, y el mes cierra en ₡0. Tu mesada "
                       "también: tu plan y tu registro están en la hoja Mesadas."),
                  texto("Los tres rubros de tu plan",
                        "Gastar: lo del día a día (transporte, almuerzos, salidas).",
                        "Ahorrar para mi meta: lo que apartas primero, no lo que sobra.",
                        "Compartir: un detalle para alguien, tu aporte en casa.",
                        nota),
                  ],
                 [
                  om("¿Con qué dos herramientas llevas tu mesada?",
                     "Tu plan y tu registro",
                     ["La memoria y las ganas", "Con lo que sobre a fin de mes",
                      "Adivinar a fin de mes"],
                     "El plan dice qué va a hacer el dinero; el registro dice qué hizo de verdad."),
                  vf("Para saber en qué se fue tu mesada, lo mejor es acordarse de memoria.", False,
                     "De memoria nadie se acuerda de todo. Lo que dice en qué se fue es tu registro."),
                  canastos("¿Qué se hace con tu mesada y qué se hace en familia?",
                           ["Lo hago yo", "Se hace en familia"],
                           [("Cómo repartir mi mesada entre los rubros", 0, "está en mi plan"),
                            ("El monto de la mesada", 1, "se conversa con tus papás"),
                            ("Mi meta de ahorro y para cuándo", 0, "la escribo en mi plan"),
                            ("El presupuesto de la casa", 1, "se mira en la reunión")],
                           "La mesada se lleva con tu plan y tu registro. Los montos y el plan de la casa se conversan."),
                  ordenar("Ordena el hábito de cada semana.",
                          ["Foto del recibo al momento", "El domingo, 15 minutos: pasarlo al registro",
                           "Revisar que no quede nada en rojo"],
                          "La foto se hace al momento. El domingo se pasa todo de una vez."),
                  ],
                 "Abre la hoja Mesadas, busca tu bloque y escribe el monto de tu mesada en la celda amarilla.",
                 "¿Qué lleva tu plan de mesada y qué se conversa en casa?"),

         leccion(
                 "Plan a cero: mi mesada con nombre",
                 "Repartir toda la mesada hasta que quede ₡0",
                 [
                  idea("Qué significa",
                       "No es gastársela toda. Es que cada colón tenga un trabajo antes de que empiece el mes.",
                       "El mes termina en ₡0: ni falta ni sobra sin nombre.",
                       "El dinero 'que sobra por si acaso' es el que se pierde."),
                  pasos("Cómo se hace",
                        "Escribir cuánto llega.",
                        "Restar lo que ya tienes comprometido (transporte, materiales).",
                        "Apartar para tu meta: primero, no al final.",
                        "El resto es para gastar y compartir, hasta que quede ₡0."),
                  cifra("Ejemplo con una mesada de " + c(m), c(m), "repartida a cero",
                        ("Gastar", c(g), "55 %"),
                        ("Ahorrar para mi meta", c(a), "30 %"),
                        ("Compartir", c(comp), "15 %"),
                        puntos=[nota, "Si tu mesada es semanal, haces lo mismo cada semana."]),
                  texto("La regla se decide una vez",
                        "Si cada semana decides de nuevo, al final decides con el antojo del momento. La regla "
                        "se escribe una vez y se cumple sin pensarlo.",
                        "Puedes cambiarla, pero solo en la reunión, no en la caja de la tienda."),
                  casa("En casa la regla del reparto está en la hoja Plan y el libro la aplica todos los meses. "
                       "En la hoja Mesadas, tu plan hace lo mismo con tu mesada."),
                  ],
                 [
                  repartir(f"Reparte 100 % de una mesada de {c(m)}. Ahorrar debe recibir al menos 20 %.",
                           ["Gastar", "Ahorrar para mi meta", "Compartir"], 100, "%",
                           "Cuando suma 100 %, ningún colón queda sin nombre. Y si el ahorro recibe primero, "
                           "llega fin de mes con algo guardado.",
                           limites=[(1, 20, 100, "Primero el ahorro: aparta al menos 20 % para tu meta.")]),
                  escribir(f"Si el 30 % de {c(m)} va para tu meta, ¿cuánto ahorras en un mes?", a, "₡",
                           f"El 30 % de {c(m)} es {c(a)}."),
                  om("¿Qué significa 'presupuesto a cero'?",
                     "Cada colón tiene un destino antes de que empiece el mes",
                     ["Gastarse todo lo que llega", "No gastar nada", "Terminar el mes sin nada en la cuenta"],
                     "A cero se llega dando nombre a todo el dinero, no gastándolo."),
                  escribir(f"Si ahorras {c(a)} cada mes, ¿cuánto tienes guardado al cabo de un año?", a * 12, "₡",
                           f"Son 12 aportes de {c(a)}: {c(a * 12)}."),
                  ],
                 "En tu bloque de la hoja Mesadas, reparte tu mesada entre los tres rubros hasta que el saldo dé ₡0.",
                 "¿Qué porcentaje de tu mesada quieres que sea para tu meta? ¿Para qué?"),

         leccion(
                 "El registro sin esfuerzo",
                 "Un método tan corto que no cuesta",
                 [
                  idea("El control no se logra con fuerza de voluntad",
                       "Se logra con un método tan corto que no cuesta.",
                       "Los intentos de anotar 'todo, siempre' se abandonan en la segunda semana.",
                       "Este método toma una foto y quince minutos."),
                  pasos("El método",
                        "Al momento: foto del recibo o del cobro. Todavía no se anota nada.",
                        "El domingo, 15 minutos: pasas las fotos a tu registro de la hoja Mesadas.",
                        "Cada línea lleva fecha, qué fue, rubro y monto."),
                  texto("Para qué sirve, si la mesada es poca",
                        "Porque en una mesada pequeña el dinero se va más rápido: dos salidas sin anotar y ya no "
                        "se sabe cuánto queda.",
                        "Con el registro sabes cuánto te queda de 'Gastar'.",
                        "Y sabes si vas a llegar a tu meta o no, a tiempo para hacer algo."),
                  casa("En casa el domingo se pasan al registro los recibos de la semana. Ahí queda cada gasto "
                       "con su categoría."),
                  ],
                 [
                  om("¿Cuál línea del registro está completa?",
                     "12 de enero · Almuerzos · Gastar · ₡2.500",
                     ["Almuerzos · ₡2.500", "12 de enero · ₡2.500", "12 de enero · Gastar · falta el monto"],
                     "Lleva fecha, qué fue, rubro y monto."),
                  vf("Si una semana no anotaste, hay que empezar de cero.", False,
                     "Una semana fallida no reinicia nada. Se pasa lo que haya y se sigue."),
                  ordenar("Ordena el método del registro.",
                          ["Foto del recibo al momento", "El domingo, 15 minutos: pasarlo al registro",
                           "Revisar que no quede nada en rojo"],
                          "La foto se hace al momento porque después se olvida."),
                  om("¿Cuánto tiempo toma a la semana?",
                     "Unos 15 minutos, más la foto de cada recibo",
                     ["Una hora todos los días", "Toda la tarde del domingo", "No toma nada: se hace solo"],
                     "Corto y seguido: por eso no se abandona."),
                  ],
                 "Anota en tu registro de la hoja Mesadas tres gastos de esta semana, con su rubro.",
                 "¿Qué se te dificulta más al anotar: acordarte, el tiempo o saber en qué rubro va?"),

         leccion(
                 "Ahorrar primero e interés compuesto",
                 "Los intereses también ganan intereses",
                 [
                  idea("Qué es el interés",
                       "Interés es el precio del dinero. Cuando lo guardas en un banco, te lo pagan.",
                       "Interés compuesto quiere decir que los intereses también ganan intereses.",
                       "Lo que más pesa no es el monto: es el tiempo."),
                  pasos("Págate primero",
                        "En cuanto llega la mesada, apartas la parte de tu meta.",
                        "Lo que queda es lo que puedes gastar.",
                        "Si esperas a que 'sobre', nunca sobra."),
                  cifra(f"Guardar {c(ah['aporte'])} al mes durante {ah['anios']} años", c(ah["final"]),
                        f"a un {ah['tasa']} % anual de ejemplo",
                        ("Aportado", c(ah["aportado"]), "sale de tu mesada"),
                        ("Intereses", c(ah["final"] - ah["aportado"]), "los pone el tiempo"),
                        puntos=[f"Es {c(ah['aportado'])} tuyo y {c(ah['final'] - ah['aportado'])} de regalo. "
                                "Sin hacer nada más que dejarlo."]),
                  texto("Si empiezas a los 18 y no a los 28",
                        "Diez años de diferencia son diez años más de intereses ganando intereses.",
                        "Empezar pequeño y temprano vale más que empezar grande y tarde."),
                  casa("En casa el orden es primero el colchón y después invertir: el dinero invertido no debe "
                       "ser el que se necesita para una emergencia."),
                  ],
                 [
                  escribir(f"Si guardas {c(ah['aporte'])} al mes durante un año, ¿cuánto aportaste?", ah["aporte"] * 12,
                           "₡", f"Son 12 aportes de {c(ah['aporte'])}: {c(ah['aporte'] * 12)}."),
                  vf("Con el ahorro, el interés compuesto juega a favor de quien guarda.", True,
                     "Los intereses se suman y también ganan intereses."),
                  ordenar("Ordena el hábito de 'págate primero'.",
                          ["Llega la mesada", "Aparto la parte de mi meta", "Gasto lo que queda"],
                          "Si esperas a que sobre, nunca sobra. Primero se aparta."),
                  om("¿Qué pesa más en el interés compuesto?",
                     "El tiempo que el dinero está guardado",
                     ["El logo del banco", "El número de la cuenta", "La suerte"],
                     "Empezar pequeño y temprano vale más que empezar grande y tarde."),
                  ],
                 "En la hoja Mesadas, escribe tu meta: cuánto y para cuándo. Mira cuánto te falta y cuántos meses "
                 "quedan.",
                 "¿Qué te gustaría tener dentro de tres años? ¿Cuánto costaría?"),

         leccion(
                 "Lo que pedir prestado cuesta",
                 "Una cuota pequeña puede esconder un costo grande",
                 [
                  idea("Pedir prestado no es gratis",
                       "Interés es el precio del dinero. Cuando se pide prestado, se paga.",
                       "Con las deudas, el interés compuesto juega en contra.",
                       "Siempre se pregunta: ¿cuánto pago en total?"),
                  texto("El caso del auto en casa",
                        f"De contado cuesta ${auto['precio']:,}".replace(",", ".") + ". Financiado, con prima y "
                        f"{auto['plazo']} cuotas, cuesta ${auto['total']:,}".replace(",", ".") + ".",
                        f"La diferencia es de ${auto['intereses']:,}".replace(",", ".") + ": eso es lo que cuesta "
                        "pedir prestado.",
                        "Cada cuota parece pequeña. La suma no."),
                  cifra("Lo que cuesta financiar el auto", f"${auto['intereses']:,}".replace(",", "."), "solo en intereses",
                        ("De contado", f"${auto['precio']:,}".replace(",", "."), "se paga una vez"),
                        ("Financiado", f"${auto['total']:,}".replace(",", "."), "prima más cuotas"),
                        puntos=["Antes de firmar se pregunta: ¿cuánto pago en total?"]),
                  texto("Los 'meses sin intereses' y la tarjeta",
                        "Muchas veces el precio ya incluye el costo. Y si se atrasa un pago, la tasa salta.",
                        "La regla de la casa: ninguna deuda nueva sin pasar por la reunión del mes."),
                  casa("En casa ninguna deuda nueva entra sin pasar por la reunión del mes. Y siempre se pregunta "
                       "el total, no la cuota."),
                  ],
                 [
                  vf("Si la cuota es pequeña, el préstamo es barato.", False,
                     "La cuota puede ser pequeña y el total muy grande. Se pregunta el total."),
                  escribir(f"Si son {auto['plazo']} cuotas de ${auto['cuota']:,}".replace(",", ".") +
                           ", ¿cuánto se paga solo en cuotas?", auto["cuotas_total"], "$",
                           f"{auto['plazo']} × ${auto['cuota']:,}".replace(",", ".") +
                           f" = ${auto['cuotas_total']:,}".replace(",", ".") + "."),
                  om("¿Qué hay que preguntar siempre antes de firmar?",
                     "¿Cuánto pago en total?",
                     ["¿Cómo es la tarjeta?", "¿Tiene puntos?", "¿Cuánto es la cuota, nada más?"],
                     "La cuota esconde el costo. El total lo muestra."),
                  vf("Con las deudas, el interés compuesto juega en contra de quien pide prestado.", True,
                     "Los intereses se suman y también generan intereses."),
                  ],
                 "Pregunta en casa por el costo total de alguna compra a plazos que conozcas. Compara el total con "
                 "el precio de contado.",
                 "¿Conoces alguna compra a plazos que haya costado más de lo esperado?"),

         leccion(
                 "Mi meta: cuánto, para cuándo, cuánto al mes",
                 "De deseo a plan en una resta y una división",
                 [
                  idea("Deseo o plan",
                       "Una meta sin monto ni fecha es un deseo. Con monto y fecha es un plan.",
                       "Monto: cuánto cuesta. Fecha: para cuándo.",
                       "Los dos se escriben en la hoja Mesadas."),
                  pasos("La fórmula",
                        "Lo que cuesta, menos lo que ya tienes.",
                        "Dividir entre los meses que faltan.",
                        "Ese es el dinero que apartas cada mes: va primero en tu plan."),
                  cifra(f"Ejemplo: una meta de {c(180_000)} en 6 meses", c(30_000), "que apartar cada mes",
                        ("Cuesta", c(180_000), "un curso, un equipo, un viaje"),
                        ("Ya tienes", c(0), "todavía nada"),
                        ("Quedan", "6 meses", "para llegar")),
                  texto("Si el número no cuadra",
                        "Si tocaría apartar más de lo que puedes, hay tres salidas: más tiempo, una meta más "
                        "pequeña o más prioridad.",
                        "Cambiar el plan está bien. No tener plan, no."),
                  casa("En casa las metas se deciden en la reunión y cada una lleva monto y mes. La tuya va en "
                       "tu bloque de la hoja Mesadas, con su 'Me falta' y sus períodos que faltan."),
                  ],
                 [
                  escribir("Una meta cuesta ₡180.000, ya tienes ₡60.000 y faltan 6 meses. ¿Cuánto apartas al mes?",
                           20_000, "₡", "(₡180.000 − ₡60.000) ÷ 6 = ₡20.000 al mes."),
                  ordenar("Ordena los pasos para armar tu meta.",
                          ["Averiguar cuánto cuesta", "Decidir para cuándo", "Restar lo que ya tengo",
                           "Dividir entre los meses que faltan"],
                          "Con monto y fecha, una división da el aporte de cada mes."),
                  repartir(f"Tocan {c(30_000)} al mes para tu meta y tu mesada de ejemplo es {c(m)}. "
                           "Reparte la mesada; la meta debe recibir al menos lo que toca.",
                           ["Gastar", "Ahorrar para mi meta", "Compartir"], 100, "%",
                           "Con esa mesada, la meta ocupa el 75 %. Es mucha: conviene más tiempo o una meta más "
                           "pequeña.",
                           limites=[(1, 75, 100, "A tu meta le tocan ₡30.000 de los ₡40.000: 75 % como mínimo.")]),
                  om("Si para tu meta toca apartar más de lo que puedes, ¿qué haces?",
                     "Más tiempo, una meta más pequeña o más prioridad",
                     ["Me endeudo sin preguntar", "Abandono todo", "No anoto nada"],
                     "Cambiar el plan está bien. No tener plan, no."),
                  ],
                 "En tu bloque de la hoja Mesadas escribe el monto de tu meta, lo que ya tienes y la fecha. Mira "
                 "cuánto te falta.",
                 "¿Cuál es tu primera meta? ¿Cuánto y para cuándo?"),
         ]
    for i, l in enumerate(L):
        l["id"] = f"joven18-{i + 1}"
        l["numero"] = i + 1
    return L


# ---------------------------------------------------------------- Ruta joven 13-15 (mesada semanal)

def lecciones_joven_baja(d):
    m = d["mesada_ejemplo_baja"]
    nota = _mencion(m).replace("una mesada de", "una mesada semanal de")
    g, a, comp = round(m * 0.6), round(m * 0.3), round(m * 0.1)

    L = [
         leccion(
                 "Mi mesada y mis responsabilidades",
                 "Tu mesada, con tu plan y tu registro",
                 [
                  idea("Tu mesada",
                       "Llega cada semana y haces un plan para ella.",
                       "Está ligada a tus responsabilidades: haces tu parte y la mesada llega.",
                       "Tienes dos herramientas: tu plan y tu registro."),
                  texto("Cómo lo hacen en tu casa",
                        "El día de pago, papá y mamá sirven cada lugar de la casa: cada parte queda en su "
                        "lugar, sin mezclar.",
                        "Con tu mesada es igual: un plan para la semana.",
                        "La hoja Mesadas del libro tiene un bloque que es tuyo."),
                  casa("En casa el dinero de cada quien lleva plan y registro, y el mes cierra en ₡0. Tu mesada "
                       "funciona igual, en tu bloque de la hoja Mesadas."),
                  texto("Tus dos herramientas",
                        "Tu plan: qué va a hacer el dinero esta semana.",
                        "Tu registro: qué hizo de verdad.",
                        "Se usan los dos, y ninguno es un castigo: son tuyos."),
                  ],
                 [
                  om("¿Con qué herramientas llevas tu mesada?", "Con mi plan y mi registro",
                     ["Con la suerte", "Con mi hermana", "Con nada: se gasta sola"],
                     "La llevas con tus dos herramientas."),
                  vf("Tu registro es una forma de castigo.", False,
                     "Es tu herramienta: te dice en qué se fue y cuánto te queda."),
                  canastos("¿Qué es de tu mesada y qué es de la casa?",
                           ["Es de mi mesada", "Es de la casa"],
                           [("Cómo repartir mi mesada", 0, "está en mi plan"), ("Mi registro", 0, "va conmigo"),
                            ("El presupuesto de la casa", 1, "se mira en la reunión"),
                            ("La mesada de mi hermana", 1, "ella tiene su bloque")],
                           "Tu mesada la llevas tú. El plan de la casa se mira en la reunión."),
                  ],
                 "Encuentra tu bloque en la hoja Mesadas. Escribe el monto de tu mesada en la celda amarilla.",
                 "¿Qué responsabilidades están ligadas a tu mesada? ¿Las conoces las dos partes?"),

         leccion(
                 "Tres frascos: gastar, ahorrar, compartir",
                 "Repartir la mesada hasta que quede ₡0",
                 [
                  idea("Los tres frascos",
                       "Gastar: lo del día a día (snacks, salidas, tarjetas).",
                       "Ahorrar: para tu meta. Se llena primero.",
                       "Compartir: un detalle para alguien.",
                       "Cada colón va a un frasco: por eso no se pierde."),
                  cifra("Ejemplo con una mesada semanal de " + c(m), c(m), "repartida entre los frascos",
                        ("Gastar", c(g), "60 %"), ("Ahorrar", c(a), "30 %"), ("Compartir", c(comp), "10 %"),
                        puntos=[nota]),
                  texto("El frasco de ahorrar se llena primero",
                        "Si esperas a que sobre, nunca sobra. Se aparta en cuanto llega la mesada.",
                        "El dinero 'por si acaso' se va en pequeñas cosas y nadie sabe en qué."),
                  casa("En casa el reparto sigue una regla fija que está en la hoja Plan. Tu regla de tres "
                       "frascos se escribe en tu bloque de la hoja Mesadas."),
                  ],
                 [
                  repartir(f"Reparte 100 % de una mesada semanal de {c(m)}. Ahorrar debe recibir al menos 20 %.",
                           ["Gastar", "Ahorrar", "Compartir"], 100, "%",
                           "Cuando suma 100 %, cada colón tiene su frasco. Y el de ahorrar, lleno desde el "
                           "principio.",
                           limites=[(1, 20, 100, "Primero el ahorro: al menos 20 % para tu meta.")]),
                  escribir(f"Si el 30 % de {c(m)} va para tu meta, ¿cuánto ahorras a la semana?", a, "₡",
                           f"El 30 % de {c(m)} es {c(a)}."),
                  om("¿Cuál frasco se llena primero?", "Ahorrar",
                     ["Gastar", "Compartir", "Ninguno: se gasta y ya"],
                     "Si esperas a que sobre, nunca sobra."),
                  escribir(f"Si ahorras {c(a)} cada semana, ¿cuánto tienes en un mes (4 semanas)?", a * 4, "₡",
                           f"4 × {c(a)} = {c(a * 4)}."),
                  ],
                 "En tu bloque de la hoja Mesadas, reparte tu mesada entre los tres frascos hasta que el saldo dé ₡0.",
                 "¿Qué va en tu frasco de ahorrar? ¿Para qué?"),

         leccion(
                 "Anotar para no perderlo",
                 "Tu registro, en dos pasos",
                 [
                  idea("Para qué anotar",
                       "Porque el dinero pequeño se va rápido: dos salidas sin anotar y ya no sabes cuánto queda.",
                       "Tu registro dice cuánto te queda de 'Gastar'.",
                       "Y dice si vas a llegar a tu meta."),
                  pasos("El método",
                        "Al momento: pides el recibo y lo guardas (o le pides a tus papás una foto).",
                        "Un día fijo a la semana: pasas los recibos a tu registro, 10 minutos.",
                        "Cada línea lleva fecha, qué fue, frasco y monto."),
                  casa("En casa el domingo se pasan al registro los recibos de la semana, y ahí queda cada gasto con su "
                       "categoría. Con tu registro es igual."),
                  ],
                 [
                  om("¿Cuál línea está completa?", "Sábado · Snacks · Gastar · ₡1.200",
                     ["Snacks · ₡1.200", "Sábado · ₡1.200", "Sábado · Gastar · falta el precio"],
                     "Lleva fecha, qué fue, frasco y monto."),
                  vf("Si una semana no anotaste, hay que empezar de cero.", False,
                     "Una semana fallida no reinicia nada. Se pasa lo que haya y se sigue."),
                  ordenar("Ordena el método.", ["Guardo el recibo", "Un día fijo: lo paso a mi registro, 10 minutos",
                                                "Reviso que no quede nada sin pasar"],
                          "El recibo se guarda al momento porque después se olvida."),
                  om("¿Cuánto tiempo toma a la semana tu registro?",
                     "Unos 10 minutos, más guardar el recibo",
                     ["Una hora todos los días", "Toda la tarde del domingo", "Nada: se anota solo"],
                     "Corto y seguido: por eso no se abandona."),
                  ],
                 "Anota tres gastos de esta semana en tu registro de la hoja Mesadas.",
                 "¿Qué día de la semana te queda bien para los 10 minutos?"),

         leccion(
                 "Quiero o necesito",
                 "Pensarlo dos días antes de comprar",
                 [
                  idea("La diferencia",
                       "Necesito: sin eso no puedo (los útiles, el transporte, los alimentos).",
                       "Quiero: me hace ilusión (un juego, una gorra, una salida).",
                       "Los dos valen: pero no se pagan del mismo frasco."),
                  texto("La espera de dos días",
                        "Si algo cuesta más de lo que tienes en el frasco de gastar, espera dos días.",
                        "Si después de dos días todavía lo quieres, se compra sin culpa.",
                        "Casi siempre ya no lo quieres: era el antojo del momento."),
                  casa("En casa las compras grandes pasan primero por la reunión del mes. Y ninguna deuda nueva "
                       "entra sin conversarla."),
                  texto("Los dos valen",
                        "Querer cosas está bien. El plan es lo que decide cuándo.",
                        "Si sale del frasco de ahorrar, se ve en tu registro y sabes por qué.",
                        "La pregunta no es '¿puedo pagarlo?', sino '¿está en mi plan?'."),
                  ],
                 [
                  canastos("¿Necesito o quiero?", ["Necesito", "Quiero"],
                           [("Los útiles del colegio", 0, "sin eso no puedo"), ("Una gorra nueva", 1, "me hace ilusión"),
                            ("El bus para la casa", 0, "sin eso no puedo"), ("Un helado con amigos", 1, "me hace ilusión")],
                           "Los dos valen. Pero no se pagan del mismo frasco."),
                  om("¿Cuándo se puede comprar algo que quieres y cuesta más de lo que tienes en 'Gastar'?",
                     "Después de esperar dos días, si todavía lo quieres",
                     ["En el momento, con el dinero de la meta", "Nunca", "Pidiendo prestado"],
                     "Después de dos días casi siempre ya no lo quieres."),
                  escribir(f"De una mesada semanal de {c(m)}, el 30 % va al frasco de ahorrar. ¿Cuánto queda "
                           "para gastar y compartir?", m - a, "₡",
                           f"{c(m)} − {c(a)} = {c(m - a)}."),
                  vf("Querer cosas está mal.", False,
                     "Querer cosas está bien. El plan decide cuándo."),
                  ],
                 "Piensa en algo que quieras. Anótalo con su precio y espera dos días antes de decidir.",
                 "¿Qué compraste últimamente por antojo? ¿Lo sigues usando?"),

         leccion(
                 "Pequeño y seguido",
                 "Cómo crece el ahorro",
                 [
                  idea("Lo pequeño suma",
                       "₡1.000 a la semana son ₡52.000 en un año.",
                       "Poco y seguido vence a mucho y de vez en cuando.",
                       "Lo que más pesa es el tiempo, no el monto."),
                  cifra("₡1.000 cada semana", "₡52.000", "ahorrados en un año",
                        ("En dos años", "₡104.000", "la misma costumbre"),
                        ("En cinco años", "₡260.000", "la misma costumbre"),
                        puntos=["Y si está en el banco, además gana intereses."]),
                  texto("El interés compuesto",
                        "Cuando el dinero está guardado en el banco, paga intereses. Y esos intereses también "
                        "pagan intereses.",
                        "Es como una bola de nieve: al principio crece despacio y después solo.",
                        "Por eso empezar temprano, aunque sea poco, vale muchísimo."),
                  casa("En casa primero se llena el colchón para emergencias y después se piensa en invertir."),
                  ],
                 [
                  escribir("Si ahorras ₡1.000 cada semana, ¿cuánto reúnes en un año (52 semanas)?", 52_000, "₡",
                           "52 × ₡1.000 = ₡52.000."),
                  vf("Para que valga la pena, hay que ahorrar montos grandes.", False,
                     "Poco y seguido vence a mucho y de vez en cuando."),
                  om("¿Qué convence más a la bola de nieve?",
                     "₡1.000 cada semana, sin falta",
                     ["₡52.000 una vez al año, si sobra", "Lo que sobre al final del mes",
                      "Guardar solo en diciembre"],
                     "Poco y seguido vence a mucho y de vez en cuando."),
                  om("¿Qué es el interés compuesto?",
                     "Que los intereses también ganan intereses",
                     ["Un impuesto del banco", "Un castigo por gastar", "Una tarjeta"],
                     "Es una bola de nieve: crece despacio al principio y después sola."),
                  ],
                 "En tu registro, anota cuánto has apartado ya para tu meta. Multiplica por las semanas del año.",
                 "¿Cuánto ahorrarías en un año con tu plan? ¿Para qué te alcanzaría?"),

         leccion(
                 "Mi meta: cuánto, para cuándo, cuánto a la semana",
                 "De deseo a plan",
                 [
                  idea("Deseo o plan",
                       "Una meta sin monto ni fecha es un deseo. Con monto y fecha es un plan.",
                       "Monto: cuánto cuesta. Fecha: para cuándo.",
                       "Los dos se escriben en la hoja Mesadas."),
                  pasos("La fórmula",
                        "Lo que cuesta, menos lo que ya tienes.",
                        "Dividir entre las semanas que faltan.",
                        "Ese es el dinero que va al frasco de ahorrar, primero."),
                  cifra(f"Ejemplo: una meta de {c(60_000)}", "₡4.000", "a la semana durante 12 semanas",
                        ("Cuesta", c(60_000), "lo que quieres"),
                        ("Ya tienes", c(12_000), "lo ahorrado"),
                        ("Faltan", "12 semanas", "unas 3 meses")),
                  casa("En casa cada meta lleva monto y mes. La tuya lleva monto y semana, en tu bloque de la "
                       "hoja Mesadas."),
                  ],
                 [
                  escribir("Una meta cuesta ₡60.000, ya tienes ₡12.000 y faltan 12 semanas. ¿Cuánto a la semana?",
                           4_000, "₡", "(₡60.000 − ₡12.000) ÷ 12 = ₡4.000 a la semana."),
                  ordenar("Ordena los pasos de tu meta.", ["Averiguo cuánto cuesta", "Decido para cuándo",
                                                           "Resto lo que ya tengo", "Divido entre las semanas"],
                          "Con monto y fecha, una división da lo que apartas cada semana."),
                  vf("Si toca apartar más de lo que puedes, la meta se olvida.", False,
                     "Hay tres salidas: más tiempo, una meta más pequeña o más prioridad."),
                  ],
                 "En tu bloque de la hoja Mesadas escribe tu meta: cuánto, cuánto tienes y para cuándo.",
                 "¿Cuál es tu primera meta? ¿Cuánto y para cuándo?"),
         ]
    for i, l in enumerate(L):
        l["id"] = f"joven13-{i + 1}"
        l["numero"] = i + 1
    return L
