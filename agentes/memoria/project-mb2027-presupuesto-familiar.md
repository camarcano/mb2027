---
name: project-mb2027-presupuesto-familiar
description: "mb2027 es el presupuesto familiar 2027 en Excel de una familia de cuatro en Costa Rica, con plan en cinco etapas, clases y páginas web de aprendizaje; estado, decisiones tomadas y próximos pasos"
metadata:
  node_type: memory
  type: project
  originSessionId: 4de50ed7-3d38-4b39-bb8f-aff5f1e4bf77
  modified: 2026-12-20T13:54:53.530Z
---

mb2027 es el presupuesto familiar 2027 en Excel de una familia de cuatro que vive en Costa Rica, sin acceso a crédito bancario y sin deudas: Carlos Augusto (48, maestro desde 2026), María Antonieta (46, servicios profesionales, paga ₡29.000 al mes de seguro de salud voluntario de la CCSS), Sara (18, Ingeniería Industrial en la UCR) y Carlos Alfonso (14).

Entregables:
- `construir_presupuesto.py` genera `Presupuesto_Familiar_2027.xlsx` con openpyxl: 24 hojas. Cada categoría lleva la parte que cubre cada persona y hay balance por persona. `Presupuesto_Familiar_2027-editado.xlsx` es el esbozo que llenó la familia: no se toca, queda como respaldo, y sus 17 cambios ya están en el generador.
- `construir_web.py` (más `web_contenido.py`, `web_contenido_joven.py` y la carpeta `web/`) genera tres páginas web autocontenidas en la misma carpeta: `Curso_de_finanzas.html`, `Presentacion_en_familia.html` y `Practica_con_simuladores.html`. Un solo archivo cada una, sin internet ni librerías, JavaScript puro, para compartir tal cual. El avance del curso se guarda en el navegador de cada quien.
- Las hojas **Mi mes** (elegir nombre y mes: lo que me toca cubrir, lo que anoté, lo que me toca apartar, mi saldo en ₡0) y **Mesadas** (un bloque por hijo: mesada, plan a cero en tres rubros, meta, registro de 20 líneas) existen desde el 17 de diciembre de 2026. El libro enlaza las tres páginas desde Inicio.

Cómo se maneja el dinero en casa (indicación del 17 de diciembre de 2026, reemplaza la anterior de no hablar del tema): cada quien mantiene su propia cuenta, y el control del mes se hace con el registro del libro, sin entrar a las cuentas del banco a revisar. El libro y las páginas lo reflejan, pero **de pasada y en positivo** (matizado el mismo día: la primera versión lo decía "tan marcadamente" que el usuario pidió bajar el tono):
- Las tres ideas se dicen así: "El libro dice la parte de cada quien" (cada uno sabe cuánto le toca cubrir y cuánto apartar); "El registro manda" (para saber en qué se fue el dinero se mira la hoja del mes); "Ahorro primero" (el día de pago, cada uno aparta lo de sus metas y marca su casilla en Hábitos).
- No volver a mencionar la app del banco, ni "trabajo doble", ni frases como "cada quien administra su dinero", "decisión de cada quien", "lo organiza a su manera", "sin revisar nada más", "sin dar cuentas". La mesada de los hijos se "lleva" con un plan y un registro; no se dice que se "administra".
- El registro sigue siendo común (cada línea lleva quién pagó), no hojas separadas por persona.
- No se presenta como privacidad ni como "para que nadie revise lo de los demás".
- Para comprobar que no quedó nada, barrer el texto generado (celdas del `.xlsx` y cadenas de los tres HTML) con un léxico amplio (banco, app, cuenta, administra, decisión, propio, lo suyo, cada quien, revisar, nadie, permiso), no las fuentes: las fuentes tienen comentarios y variables que no salen en pantalla.

Alumnos: los cuatro. Los adultos con la "Ruta de la casa" (diez lecciones, las de la hoja Clases); Sara con una ruta joven 16 a 18 y Carlos Alfonso con una ruta joven 13 a 15, ambas con su mesada. En total 22 lecciones y 86 ejercicios; en la hoja Clases hay una columna "Terminada" por persona.

Estado al 17 de diciembre de 2026: todo terminado y verificado. El libro pasa `verificar_presupuesto.ps1` (146 pruebas, 0 errores de fórmula, ₡0 por persona en los 12 meses); las páginas pasan en Edge a 390 y 1280 de ancho, sin errores de JavaScript, y abren solas en otra carpeta con la red desactivada. Después de cualquier cambio: `python construir_presupuesto.py`, `python construir_web.py` y el verificador, que además guarda el libro limpio y exporta un PDF a `%TEMP%\presupuesto_verificacion.pdf`.

Cifras vigentes (esbozo de la familia, provisionales hasta el gasto real de enero):
- Ingreso corriente ₡2.018.000 al mes (Carlos ₡1.358.000, María Antonieta ₡660.000). Obligaciones ₡1.693.000; reserva de gastos anuales ₡114.000 (₡1.360.000 al año en 7 gastos); disponible ₡211.000 en un mes normal.
- Reparto de hoy: fondo ₡126.600, hijos ₡31.650, salud ₡21.100, bienestar ₡21.100, pensión ₡0, disfrutar ₡10.550.
- Gasto esencial ₡1.331.200 al mes. Semilla del fondo ₡2.100.000 (1,6 meses). Con el aporte de hoy: etapa 3 en 6 meses, colchón de 3 meses en 15 y de 6 meses en 43.
- Ingresos que no llegan todos los meses: alquiler de una propiedad $2.280 en febrero y agosto (mitad y mitad); trabajo freelance de Carlos $4.500 en un mes del primer trimestre, todavía sin definir (celda con lista en Ingresos, puesto en marzo); $700 extra al mes de Carlos; bonos de fin de año.
- Aporte fijo a un familiar: $130 al mes, mitad y mitad; en diciembre $260.

Cifras oficiales (investigadas el 17 de diciembre de 2026; en los textos dicen "reglas vigentes, confirmar"): pensión de la CCSS a los 65 años con 300 cuotas (proporcional de 180 a 299); trabajador independiente paga 11,66 % en 2026 y 12,16 % desde 2029; impuesto sobre la renta libre hasta ₡520.333 al mes, el excedente 10 %; los alquileres tributan 15 %; cuentas de ahorro 0,3 a 1,5 % y certificados a plazo 2,2 a 4,65 % al año.

Otras decisiones (16 y 17 de diciembre de 2026):
- El auto todavía no se compró (existe uno viejo). Es una meta por decidir, solo con el colchón de tres meses completo. La calculadora "de contado o financiado" de Metas: $10.900 con prima de ₡1.000.000 (≈ $2.273) y 72 cuotas de $250 cuesta $20.273 en total, $9.373 de intereses (32 % anual efectiva). El total solo cuadra si se menciona la prima.
- Antes abandonaron los intentos por cuatro causas: se olvidaban de anotar, el dinero sin destino se gastaba, gastos que sorprenden, se desanimaban. El libro responde a cada una.
- Plan en cinco etapas (hoja **Plan**): 1 Empezar bien, 2 Colchón de 1 mes, 3 Colchón de 3 meses, 4 Colchón de 6 meses y pensión, 5 Proyectos. Regla de reparto del disponible (celdas amarillas): fondo 60/40%, hijos 15/10%, salud 10/10%, bienestar y proyectos 10/15%, pensión 0/15%, disfrutar en familia 5/10% (etapas 1 a 3 / desde la etapa 4). La última meta recibe el ajuste para cerrar el mes en ₡0.
- Inversiones y emprendimiento se tratan al terminar la etapa 3.

Adaptación del 20 de diciembre de 2026 (pedido del usuario; los productos no mencionan la fuente): el dinero de la casa se piensa en lugares separados que los dos padres sirven el día de pago — lo de la casa, el fondo, las metas y lo propio de cada quien —, cada parte queda en su lugar sin mezclar, los números son de la familia y se ajustan en las celdas amarillas del Plan si no calzan, y en la reunión del mes se mira cuánto fue a cada lugar. Los textos dicen "los dos padres sirven cada lugar" y "cada parte a su lugar", de pasada y en positivo; no se usa "sin preguntas" (sigue vigente la regla de tono del 17 de diciembre). Cambios en EN_CASA, EN_CASA_CLASE, reglas de Inicio, guion de Hábitos, textos del Plan y Clases, lecciones de web_contenido.py (reparto, fondo, reunión) y las dos rutas jóvenes de web_contenido_joven.py ("Cómo lo hacen los adultos de la casa" / "Cómo lo hacen en tu casa").

Pendiente:
- Repositorio privado desde el 20 de diciembre de 2026: https://github.com/camarcano/mb2027 (rama `main`). Contiene los generadores, los entregables, `herramientas/` (prueba de las páginas en Edge y barrido de fraseo), `AGENTS.md` con los procedimientos y una copia de esta memoria en `agentes/memoria/`. También incluye el esbozo `-editado.xlsx` (el usuario pidió subirlo el 20 de diciembre de 2026): ahí es solo respaldo, no se toca. Al cambiar la memoria, copiarla a `agentes/memoria/` y subir el cambio.
- Aviso dado a la familia, sin decisión todavía: el alquiler de la propiedad tributa un 15 % (unos ₡256.000 al año). No se agregó al presupuesto; lo confirma un contador.
- El 1 de febrero de 2027: reemplazar el esbozo por el gasto real de enero (ajustar el generador y regenerar).
- Los montos de las metas de bienestar (chequeos, aire acondicionado, muebles, vacaciones) son estimaciones mías sin cotización.

**Why:** Terminaban cada mes sin ahorro, todos los intentos anteriores se abandonaron y quieren estabilidad y seguridad antes de invertir.

**How to apply:** Antes de regenerar, comprobar si el `.xlsx` cambió después de la última generación: regenerar borra lo que la familia escribió. Trabajar en español, ver [[feedback-spanish-everything]]; revisar [[reference-mb2027-trampas-excel]] antes de tocar el generador, el verificador o las páginas.
