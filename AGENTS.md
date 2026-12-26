# mb2027: presupuesto familiar 2027 con clases de finanzas

Guía para quien siga trabajando en este proyecto (persona o agente). Léala completa antes de tocar nada.

## Qué es

Una familia de cuatro en Costa Rica quiere dejar de terminar cada mes sin ahorro. Este repositorio contiene:

- **El libro de Excel** `Presupuesto_Familiar_2027.xlsx` (24 hojas): clases de finanzas, plan en cinco etapas, hábitos, presupuesto del año, balance por persona, una hoja por mes con su registro, metas y calculadoras.
- **Tres páginas web autocontenidas** que acompañan al libro: `Curso_de_finanzas.html` (curso con perfiles y ejercicios), `Presentacion_en_familia.html` (para proyectar) y `Practica_con_simuladores.html` (cinco simuladores). Un solo archivo cada una, sin internet ni librerías.

Los seis archivos anteriores **no se editan a mano**: se generan. Todo cambio se hace en las fuentes y se regenera.

## Mapa del repositorio

| Archivo o carpeta | Qué es |
|---|---|
| `construir_presupuesto.py` | Genera el libro y `layout.json` (direcciones de las celdas). Tiene las cifras, las clases y todos los textos del libro. |
| `verificar_presupuesto.ps1` | Abre el libro en Excel, lo recalcula y hace 146 comprobaciones. Al final guarda el libro limpio y exporta un PDF. |
| `layout.json` | Direcciones de celdas que usa el verificador. Lo escribe el generador; no se edita. |
| `construir_web.py` | Genera las tres páginas. Saca las cifras de `construir_presupuesto` para que libro y páginas digan lo mismo. |
| `web_contenido.py` | Las diez lecciones de la casa: diapositivas, ejercicios, textos. |
| `web_contenido_joven.py` | Las dos rutas jóvenes (13 a 15 y 16 a 18), con la mesada. |
| `web/` | Hojas de estilo y código de las páginas (JavaScript puro). `comun.js` tiene `h()`, el constructor de nodos, y las funciones de dinero. |
| `herramientas/prueba_paginas.js` | Recorre las tres páginas en Edge sin ventana y sin conexión, a 390 y 1280 de ancho, y lista errores y desbordes. |
| `herramientas/barrer_fraseo.py` | Busca en el libro y en las páginas las frases sobre manejo individual del dinero, bancos y apps. |
| `app/` | La aplicación para el teléfono (PHP, MySQL y JavaScript puro). Tiene su propio `README.md`: instalación en Ubuntu con Apache, estructura y pruebas. |
| `agentes/memoria/` | Lo aprendido con el usuario: sus preferencias, las decisiones del proyecto, las cifras y las trampas técnicas. |

`Presupuesto_Familiar_2027-editado.xlsx` es el esbozo que llenó la familia antes de que existiera el generador. **No se edita ni se regenera**: se guarda como respaldo y como referencia de lo que la familia quiso. Sus cambios ya están en el generador.

## Reglas de trabajo

1. **Todo en español**: respuestas, preguntas, archivos, comentarios del código y también el razonamiento visible.
2. **No editar a mano el libro ni las páginas.** Cambiar las fuentes y regenerar.
3. **Antes de regenerar el libro, mirar su fecha de modificación.** Si la familia lo abrió y escribió datos después de la última generación, regenerar borra lo que escribió. Ojo: el verificador también guarda el libro al final, así que su fecha cambia después de cada corrida.
4. **Nunca volver a guardar con openpyxl un libro que la familia llenó**: openpyxl descarta las listas desplegables que guarda Excel.
5. **Cerrar solo los procesos propios.** La familia puede tener Excel y Edge abiertos: no usar `taskkill` general.
6. **No enviar datos de la familia a servicios externos** (nombres, correos, el proyecto) salvo que el usuario lo pida.

## Orden de trabajo después de cualquier cambio

Desde la carpeta del proyecto:

```
python construir_presupuesto.py                      # 1. el libro y layout.json
python construir_web.py                              # 2. las tres páginas
powershell -NoProfile -ExecutionPolicy Bypass -File verificar_presupuesto.ps1     # 3. debe terminar en "RESULTADO: todo correcto"
for f in web/*.js; do node --check "$f" || echo "MAL $f"; done                    # 4. sintaxis de las páginas
node herramientas/prueba_paginas.js                 # 5. recorrido completo; debe terminar en "problemas: 0"
PYTHONIOENCODING=utf-8 python herramientas/barrer_fraseo.py fuerte  # 6. revisar una por una las frases que salgan
```

En Windows, sin `PYTHONIOENCODING=utf-8` el paso 6 se corta en cuanto toca una frase con ₡ (la consola usa otra codificación). Por la misma razón, en Git Bash conviene `PYTHONIOENCODING=utf-8` para los dos generadores (pasos 1 y 2).

Si cambiaron las cifras, también el presupuesto inicial de la aplicación (una base ya instalada no se toca: ahí los montos se cambian desde la pantalla):

```
python app/herramientas/exportar_semilla.py && node app/pruebas/prueba_calculo.js   # debe terminar en "todo correcto"
```

Sin Windows con Excel, el paso 3 se reemplaza por el verificador de LibreOffice (mismas comprobaciones, sobre una copia temporal; requiere LibreOffice y el python 3 del sistema con `python3-uno`):

```
/usr/bin/python3 herramientas/verificar_linux.py    # 3 (Linux): debe terminar en "RESULTADO: todo correcto"
```

Después mirar en el PDF (`%TEMP%\presupuesto_verificacion.pdf`, se abre con `pymupdf`) las hojas cuyo texto cambió, para ver que no quede nada cortado.

`node --check` solo revisa la sintaxis: no detecta errores al ejecutar. El paso 5 es el que de verdad prueba las páginas.

## Cómo se habla del dinero en casa

Es la indicación más delicada del proyecto y ya tuvo una corrección. Lo que la familia hace (cada quien mantiene su propia cuenta; el control del mes se hace con el registro del libro) **se dice de pasada y en positivo, nunca como regla destacada**:

- Las tres ideas se dicen así: "El libro dice la parte de cada quien"; "El registro manda" (para saber en qué se fue el dinero se mira la hoja del mes, que trae cada gasto con su categoría); "Ahorro primero" (el día de pago, cada uno aparta lo de sus metas y marca su casilla en Hábitos).
- **No mencionar la app del banco**, ni decir "trabajo doble", ni frases como "cada quien administra su dinero", "decisión de cada quien", "lo organiza a su manera", "sin revisar nada más", "sin dar cuentas".
- La mesada de los hijos se "lleva" con un plan y un registro; no se dice que se "administra".
- El registro es común (cada línea lleva quién pagó). No se presenta como privacidad ni como "para que nadie revise lo de los demás".

Al cambiar cualquier texto, pasar `herramientas/barrer_fraseo.py` sobre lo generado, no sobre las fuentes.

## Requisitos

- Python 3.12 con `openpyxl` 3.1 y `pymupdf` (este último solo para revisar el PDF).
- Excel 16 en Windows: el verificador lo maneja por COM desde PowerShell 5.1.
- Node 22 y Microsoft Edge para `prueba_paginas.js` (usa el protocolo de depuración de Edge). La ruta de Edge está escrita al inicio del archivo.
- Verificar que el libro abre solo se puede hacer en Windows con Excel.

## Antes de cambiar el código

Leer `agentes/memoria/reference-mb2027-trampas-excel.md`: allí están los errores que ya costaron tiempo (fórmulas que impiden abrir el libro, formatos que Excel ignora, parches que rompen la sangría). Dos de los más importantes:

- `construir_presupuesto.py` usa saltos de línea de Windows (CRLF); los demás archivos usan LF. Conservarlos.
- Para cambiar textos usar un editor o un reemplazo que exija el texto exacto. Un parche que tolere cualquier sangría desalinea el archivo sin dar error.

## Estado y pendientes

El estado completo, las cifras y las decisiones están en `agentes/memoria/project-mb2027-presupuesto-familiar.md`. En resumen (al 17 de diciembre de 2026): libro y páginas terminados y verificados. Pendiente:

1. **El 1 de febrero de 2027**, reemplazar el esbozo por el gasto real de enero (cambiar las cifras del generador y regenerar).
2. Las metas de bienestar (chequeos, aire acondicionado, muebles, vacaciones) son estimaciones sin cotización.
3. Confirmar las cifras oficiales (CCSS, Ministerio de Hacienda) y el aviso del 15 % sobre el alquiler de la propiedad, que la familia todavía no decide.

## Sobre las habilidades usadas

Este proyecto no tiene habilidades propias. Las gráficas de los simuladores (`web/graficas.js`) se hicieron siguiendo la guía de visualización de datos que trae Claude Code (`dataviz`), que no forma parte del repositorio: un solo eje por gráfica, un color por serie, texto en el color de la tinta y nunca en el de la serie.
