---
name: reference-mb2027-trampas-excel
description: Errores de openpyxl, Excel (COM por PowerShell), dirección de celdas y de las páginas web (JavaScript puro) descubiertos al generar y verificar mb2027; aplicarlos antes de tocar construir_presupuesto.py, verificar_presupuesto.ps1 o la carpeta web/
metadata:
  node_type: memory
  type: reference
  originSessionId: 4de50ed7-3d38-4b39-bb8f-aff5f1e4bf77
  modified: 2026-12-17T22:22:38.501Z
---

Trampas comprobadas el 16 de diciembre de 2026 al generar `Presupuesto_Familiar_2027.xlsx` con openpyxl 3.1.5 y verificarlo con Excel por PowerShell 5.1:

- **Avisos en rojo del formato condicional**: el relleno debe ser `PatternFill(bgColor=...)`. Con `PatternFill("solid", start_color=...)` la regla se guarda y se cumple, pero Excel no pinta nada. Por eso en las primeras versiones ningún aviso en rojo se veía.
- **Excel se niega a abrir el libro** ("Unable to get the Open property of the Workbooks class") si una fórmula `SUMPRODUCT` mezcla `+` y `*` en una sola expresión; p. ej. `SUMPRODUCT((A<>"")+(B<>""))*(C<>"")`. La misma lógica con argumentos separados (`SUMPRODUCT((A<>"")+(B<>""),--(C<>""))`) sí abre. Para aislar la causa: generar variantes con partes del libro e intentar abrirlas una por una.
- **Área de impresión dinámica** (`OFFSET`/`COUNTA` en el nombre `_xlnm.Print_Area`): este Excel la descarta, venga de openpyxl o se defina por COM. Usar área fija con `ws.print_area`.
- **PowerShell**: en una cadena, `$r:H` se interpreta mal; usar llaves: `"A${r}:H${ultima}"`. Por eso una vez no se borraron los datos de prueba y quedaron guardados en el libro. Borrar con `ClearContents()` (conserva el relleno amarillo), no con `Clear()`.
- **openpyxl al cargar** un libro guardado por Excel emite "Data Validation extension is not supported and will be removed": no volver a guardar con openpyxl el libro que la familia llenó.
- **Scripts .ps1 sin BOM** se leen como ANSI en PowerShell 5.1: escribirlos sin acentos.
- **Página mensual**: al imprimir salen el plan y las primeras 30 líneas del registro (área fija de dos páginas).

Trampas añadidas el 16 y 17 de diciembre de 2026 (plan de finanzas y hojas Clases, Plan, Hábitos):

- **Excel se niega a abrir el libro** si una fórmula `TEXT(...)` lleva comillas dentro del formato (p. ej. `TEXT(x,"$"#,##0)`). El número con moneda va en el texto fijo y el formato sin comillas (`"#,##0"`).
- **`SUMPRODUCT($G6,K6:V6)` da #VALUE!** si las dos partes no tienen el mismo tamaño. Multiplicar por una celda fuera del `SUMPRODUCT` o sumar los 12 meses uno a uno.
- **Escribir por COM `Range.Value2 = "Jun 2027"` lo convierte en fecha** (46447), sobre todo si la celda ya tiene un número de fecha encima. Poner antes `NumberFormat = "@"`; en el libro se escoge de la lista desplegable y no pasa.
- **Excel recalcula solo al escribir por COM**: no hace falta `CalculateFull` para cada cambio, aunque el verificador lo llama antes de cada bloque de lecturas.
- **Celdas calculadas en las pruebas**: el verificador solo escribe en celdas de entrada (registro, meses, semilla, porcentajes) y al final hace `ClearContents` de esas mismas.
- **`Write` tiene límite de tamaño**: `construir_presupuesto.py` (más de 2.000 líneas) se escribió en cinco partes que luego se unieron con `cat`. Para cambios pequeños, usar `Edit` o un script de Python que reemplace texto.
- **Filas y columnas distintas por hoja**: en `Presupuesto 2027` las metas están en las filas 35 a 40; en las hojas mensuales, en las 34 a 39. Junio es la columna P (K es enero). Una prueba que da 0 o un valor de "mes normal" suele ser dirección equivocada: leer `layout.json` (`presupuesto.filas` o `mes.filas`) y revisar la dirección antes de sospechar del libro.
- **Revisar el PDF con el texto, no solo con la imagen**: a 110 puntos por pulgada los números de la imagen se leen mal. Extraer las palabras con `pymupdf` para confirmar un valor antes de corregir.
- **Notas junto a una tabla**: una nota de más de unas 45 letras se corta si su fila mide una línea. Acortar la nota (en Mi mes: "Para los gastos que no llegan todos los meses.") y mirar la hoja en el PDF.
- **Formato de moneda**: un formato mal copiado dejó `DOLARES` con `-"₡"` en los negativos. Al tocar un formato, mirar las dos mitades (positivos y negativos).
- **El verificador también se desactualiza**: si da "FALLO … da 0, se esperaba 0 de 10", el libro cambió de diseño y la prueba no. Antes de tocar el libro, ver cuál de los dos dice la verdad.
- **El verificador guarda el libro al final** (`$libro.Save()`), así que la fecha del `.xlsx` cambia después de cada corrida: no es señal de que la familia lo haya editado.

Trampas de las páginas web (17 de diciembre de 2026; JavaScript puro, sin librerías):

- **`node --check` no detecta errores de ejecución.** Cada pantalla se probó en Edge sin ventana por el protocolo de depuración (`--headless=new --remote-debugging-port`, `Runtime.evaluate`, `Page.captureScreenshot`, captura de `Runtime.exceptionThrown`) a 390 y 1280 de ancho, recorriendo todas las lecciones. Ahí aparecieron siete errores reales que la revisión del código no vio.
- **`h()` construye nodos con atributos por nombre**: `clase`, `texto`, `estilo`, `href`, `type`; lo que empieza por `al-` es un oyente (`al-click`). Cualquier otra llave se pasa a `setAttribute`. Desde esta versión acepta listas de hijos dentro de los argumentos.
- **Un oyente guarda la función del momento en que se registra**: `addEventListener("input", cambiar)` con `cambiar` reasignada después llama a la versión vacía. Usar `function () { cambiar(); }`.
- **`classList.add("")` lanza un error** y detiene el resto de la función. Usar `if / else if`, no dos `add` seguidos.
- **Unidades de las tasas en `comun.js`**: `interesCompuesto`, `serieAhorro` y `mesesParaLlegar` reciben la tasa anual en porcentaje (3 = 3 %); `serieDeuda` y `cuotaDeuda` reciben la fracción mensual (0,0236). `barraSegmentada` y las demás gráficas reciben un solo objeto de opciones.
- **Rejillas**: una columna `fr` crece con el contenido y saca la rejilla del ancho. En un contenedor de ancho fijo usar `minmax(0, 1fr)`; repartos medidos, en porcentaje, no en píxeles.
- **Cada página recibe solo sus datos**: la presentación no tenía la lista de personas y falló al abrir con `?persona=2`. Probar también las formas de abrir directo, además del recorrido normal.
- **En Git Bash**, `python - <<'EOF'` exige que el cuerpo y el `EOF` no lleven sangría inicial. Además quita una barra invertida de cada par (`"\\u"` queda como `"\u"`) y puede alterar comillas: los guiones con secuencias de escape se escriben con `Write` o `Edit`, no con heredoc.
- **Edge abierto del usuario**: no hacer `taskkill` de Excel ni de Edge en general; el guion cierra solo su propio proceso.

Trampas al cambiar textos (17 de diciembre de 2026):

- **`construir_presupuesto.py` usa saltos de línea de Windows (CRLF)**; los demás archivos usan LF. Un script que lo reescriba debe conservarlos (`newline="\r\n"` si el original los tenía). `Edit` los conserva.
- **Un parche que busca el texto "tolerando cualquier sangría" rompe la sangría**: reemplaza cada bloque con una sangría calculada y deja renglones a la columna 0 o con sangría doble en `web_contenido.py` y `web_contenido_joven.py`. Python lo sigue leyendo, así que no da error y pasa desapercibido. Para cambiar textos usar `Edit`, o exigir el texto exacto. Si ya se rompió: reindentar el archivo a partir de su estructura (columna del paréntesis que abre + 1, con `tokenize`) repitiendo hasta que deje de cambiar, y comprobar con `ast.dump` que el árbol sintáctico sea idéntico antes y después.
- **Los renglones de los dos archivos de contenido son muy largos**: al leer una coincidencia de `grep`, copiar el texto exacto (con acentos y comillas) antes de escribir el `old_string` de `Edit`; varios intentos fallaron por una letra.
- **La presentación abierta con `?persona=2&leccion=1` no escribe `location.hash`**: una prueba que espere `#/ruta/1` falla sin que la página esté mal. Comprobar que haya una diapositiva en pantalla.
- **Un guion de prueba en la carpeta temporal se pierde al borrar los temporales**: el recorrido completo de las páginas (curso, presentación y simuladores a 390 y 1280) se rehizo desde cero; fueron varios intentos por errores de escritura. Antes de ejecutarlo, `node --check`, y revisar la estructura del archivo con `grep -n` si el error apunta al final del archivo.

Relacionado: [[project-mb2027-presupuesto-familiar]]
