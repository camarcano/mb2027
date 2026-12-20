# Abre el libro en Excel, lo recalcula, busca errores de formula y comprueba el plan completo.
# Las direcciones de las celdas se leen de layout.json, que escribe construir_presupuesto.py.
# Uso: powershell -File verificar_presupuesto.ps1
# Nota: guardar sin BOM hace que PowerShell 5.1 lo lea como ANSI; por eso no lleva acentos.

param(
    [string]$Ruta = "$PSScriptRoot\Presupuesto_Familiar_2027.xlsx"
)

$ErrorActionPreference = "Stop"
$layout = Get-Content (Join-Path $PSScriptRoot "layout.json") -Raw -Encoding UTF8 | ConvertFrom-Json

$excel = New-Object -ComObject Excel.Application
$excel.Visible = $false
$excel.DisplayAlerts = $false
$fallas = 0
$si = "S" + [char]0xED
$no = "No"
$meses = @("Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic")

function Leer($hoja, $direccion) {
    return $hoja.Range($direccion).Value2
}

function Mostrar($nombre, $valor) {
    Write-Output ("{0,-64} {1}" -f $nombre, $valor)
}

function Revisar($nombre, $valor, $esperado) {
    $esTexto = ($valor -is [string]) -or ($esperado -is [string])
    if ($esTexto) { $texto = "$valor"; $textoEsperado = "$esperado" }
    else { $texto = "{0:N4}" -f $valor; $textoEsperado = "{0:N4}" -f $esperado }
    if ($texto -eq $textoEsperado) {
        Write-Output ("  ok    {0,-58} {1}" -f $nombre, $texto)
    }
    else {
        $script:fallas++
        Write-Output ("  FALLO {0,-58} da {1}, se esperaba {2}" -f $nombre, $texto, $textoEsperado)
    }
}

function RevisarCeros($nombre, $hoja, $direccion) {
    $valores = $hoja.Range($direccion).Value2
    $distintos = @()
    for ($j = 1; $j -le $valores.GetLength(1); $j++) {
        if ([double]$valores[1, $j] -ne 0) { $distintos += ($meses[$j - 1] + "=" + $valores[1, $j]) }
    }
    if ($distintos.Count -eq 0) {
        Write-Output ("  ok    {0,-58} 0 en los 12 meses" -f $nombre)
    }
    else {
        $script:fallas++
        Write-Output ("  FALLO {0,-58} {1}" -f $nombre, ($distintos -join ", "))
    }
}

function Contiene($nombre, $valor, $trozo) {
    if (("$valor").Contains($trozo)) {
        Write-Output ("  ok    {0,-58} {1}" -f $nombre, $valor)
    }
    else {
        $script:fallas++
        Write-Output ("  FALLO {0,-58} da '{1}', se esperaba el trozo '{2}'" -f $nombre, $valor, $trozo)
    }
}

function TextoClases($n) {
    # Lo que dice la tarjeta de Inicio: lecciones terminadas de cada quien
    $medio = [string][char]0xB7
    $maria = "Mar" + [char]0xED + "a A."
    return ("Carlos A.: " + $n[0] + "  " + $medio + "  " + $maria + ": " + $n[1] + "  " + $medio + "  Sara: " + $n[2] + "  " + $medio + "  Carlos Al.: " + $n[3])
}

function Meses($hoja, $direccion) {
    $valores = $hoja.Range($direccion).Value2
    return (($valores | ForEach-Object { [int]$_ }) -join ", ")
}

try {
    $libro = $excel.Workbooks.Open($Ruta)
    $excel.CalculateFull()
    $hojas = @{}
    foreach ($h in $libro.Worksheets) { $hojas[$h.Name] = $h }
    $presupuesto = $hojas["Presupuesto 2027"]
    $ingresos = $hojas["Ingresos"]
    $balance = $hojas["Balance por persona"]
    $metas = $hojas["Metas"]
    $plan = $hojas["Plan"]
    $habitos = $hojas["H" + [char]0xE1 + "bitos"]
    $clases = $hojas["Clases"]
    $inicio = $hojas["Inicio"]
    $enero = $hojas["Ene-2027"]
    $resumen = $hojas["Resumen"]
    $anuales = $hojas["Gastos anuales"]
    $miMes = $hojas["Mi mes"]
    $mesadas = $hojas["Mesadas"]
    $colClases = $layout.clases.columnas
    $colHab = $layout.habitos.columnas
    $colones = [string][char]0x20A1

    # 1. Errores de formula en todas las hojas
    Write-Output "=== 1. Errores de formula ==="
    $errores = @()
    foreach ($hoja in $libro.Worksheets) {
        $valores = $hoja.UsedRange.Value2
        if ($null -eq $valores) { continue }
        $filas = $valores.GetLength(0)
        $columnas = $valores.GetLength(1)
        for ($i = 1; $i -le $filas; $i++) {
            for ($j = 1; $j -le $columnas; $j++) {
                $v = $valores[$i, $j]
                $esTextoDeError = $v -is [string] -and $v.StartsWith("#")
                # Excel entrega los errores de formula como enteros negativos cercanos a -2146826281
                $esErrorDeFormula = ($v -is [int] -and $v -lt -2146826000) -or ($v -is [double] -and $v -lt -2146826000)
                if ($esTextoDeError -or $esErrorDeFormula) {
                    $errores += ($hoja.Name + "!" + $hoja.Cells.Item($i, $j).Address($false, $false) + " = " + $v)
                }
            }
        }
    }
    Mostrar "Hojas del libro (se esperan 24)" $libro.Worksheets.Count
    Revisar "Celdas con error de formula" $errores.Count 0
    $errores | ForEach-Object { Write-Output ("   " + $_) }

    # 2. Cada mes cierra en 0
    Write-Output ""
    Write-Output "=== 2. Ingresos, presupuesto y balance ==="
    $ing = $layout.ingresos
    $pre = $layout.presupuesto
    $bal = $layout.balance
    Mostrar "Ingreso total ene ... dic" (Meses $ingresos ("D" + $ing.total + ":O" + $ing.total))
    Mostrar "Ingreso de Carlos ene ... dic" (Meses $ingresos ("D" + $ing.carlos + ":O" + $ing.carlos))
    Mostrar "Ingreso de Maria Antonieta ene ... dic" (Meses $ingresos ("D" + $ing.maria + ":O" + $ing.maria))
    $v = Meses $ingresos ("D" + $ing.total + ":O" + $ing.total)
    Revisar "Ingresos por mes" $v "2018000, 3021200, 3998000, 2018000, 2018000, 2018000, 2018000, 3021200, 2018000, 2018000, 2018000, 2018000"
    $v = Meses $ingresos ("D" + $ing.carlos + ":O" + $ing.carlos)
    Revisar "Ingreso de Carlos por mes" $v "1358000, 1859600, 3338000, 1358000, 1358000, 1358000, 1358000, 1859600, 1358000, 1358000, 1358000, 1358000"
    $d = $pre.disponible
    Revisar "Disponible de Carlos por mes" (Meses $presupuesto ("K" + $d[0] + ":V" + $d[0])) "127800, 629400, 2107800, 127800, 127800, 127800, 127800, 629400, 127800, 127800, 127800, 99200"
    Revisar "Disponible de Maria Antonieta por mes" (Meses $presupuesto ("K" + $d[1] + ":V" + $d[1])) "83200, 584800, 83200, 83200, 83200, 83200, 83200, 584800, 83200, 83200, 83200, 54600"
    $v = Meses $presupuesto ("K" + $d[2] + ":V" + $d[2])
    Mostrar "Dinero disponible para repartir: total" $v
    Revisar "Disponible total por mes" $v "211000, 1214200, 2191000, 211000, 211000, 211000, 211000, 1214200, 211000, 211000, 211000, 153800"
    Revisar "Total asignado del ano, Carlos (igual a su ingreso del ano)" (Leer $presupuesto ("W" + $pre.total)) (Leer $ingresos ("R" + $ing.carlos))
    Revisar "Total asignado del ano, Maria Antonieta (igual a su ingreso)" (Leer $presupuesto ("X" + $pre.total)) (Leer $ingresos ("R" + $ing.maria))
    $c = $pre.comprobacion[0]
    RevisarCeros "Carlos: ingreso menos lo asignado" $presupuesto ("K${c}:V${c}")
    RevisarCeros "Maria Antonieta: ingreso menos lo asignado" $presupuesto ("K$($c + 1):V$($c + 1)")
    RevisarCeros "Ingreso total menos presupuesto total" $presupuesto ("K$($c + 2):V$($c + 2)")
    $sb = $bal.saldo_ano
    Revisar "Balance del ano: Carlos" (Leer $balance "B$sb") 0
    Revisar "Balance del ano: Maria Antonieta" (Leer $balance "C$sb") 0
    $mi = $bal.mes_ini
    $saldos = $balance.Range("D${mi}:H$($mi + 11)").Value2
    $distintos = @()
    for ($i = 1; $i -le 12; $i++) {
        foreach ($j in 1, 4, 5) {
            if ([double]$saldos[$i, $j] -ne 0) { $distintos += ($meses[$i - 1] + " col " + $j + " = " + $saldos[$i, $j]) }
        }
    }
    Revisar "Balance mes por mes: saldos distintos de 0" ($distintos -join ", ") ""
    $fAporte = $pre.filas.'Aporte a familiar'
    Revisar "Aporte a familiar de enero" (Leer $presupuesto "K$fAporte") 57200
    Revisar "Aporte a familiar de diciembre" (Leer $presupuesto "V$fAporte") 114400
    $fReserva = $pre.filas.'Fondo de gastos anuales'
    Revisar "Reserva de gastos anuales al mes" (Leer $presupuesto "F$fReserva") 114000
    $fAuto = $pre.filas.'Cuota del auto'
    Revisar "Ya no existe la categoria Cuota del auto" ([string]$fAuto) ""
    Revisar "Categorias de gasto (sin metas)" ($pre.metas_ini - $pre.primera) 29
    Revisar "Obligaciones del mes (deducciones, fijos y variables)" ((Leer $presupuesto ("K" + $pre.total)) - (Leer $presupuesto "K$fReserva") - (Leer $presupuesto ("K" + $d[2]))) 1693000

    # 3. Metas
    Write-Output ""
    Write-Output "=== 3. Fondo de emergencia y calculadora del auto ==="
    $m = $layout.metas
    Revisar "Semilla del fondo (colones y dolares)" (Leer $metas ("B" + $m.semilla)) 2100000
    Revisar "Gasto esencial mensual" (Leer $metas ("B" + $m.esencial)) 1331200
    Revisar "Meta de 1 mes" (Leer $metas ("B" + $m.meta1)) 1331200
    Revisar "Meta de 3 meses" (Leer $metas ("B" + $m.meta3)) 3993600
    Revisar "Meta de la etapa 3 (70% de tres meses)" (Leer $metas ("B" + $m.meta)) 2795520
    Revisar "Meta de 6 meses" (Leer $metas ("B" + $m.meta6)) 7987200
    Revisar "Aporte planificado al fondo en el ano" (Leer $metas ("B" + $m.aporte)) 3876720
    $saldos = $metas.Range("F" + $m.proyeccion + ":F" + ($m.proyeccion + 11)).Value2
    Mostrar "Saldo del fondo si se cumple el plan, ene ... dic" ((1..12 | ForEach-Object { [int]$saldos[$_, 1] }) -join ", ")
    Mostrar "Auto: monto financiado (USD)" ("{0:N0}" -f (Leer $metas ("B" + $m.auto_monto)))
    Mostrar "Auto: total de cuotas (USD)" ("{0:N0}" -f (Leer $metas ("B" + $m.auto_cuotas)))
    Mostrar "Auto: costo total (USD)" ("{0:N0}" -f (Leer $metas ("B" + $m.auto_costo)))
    Mostrar "Auto: intereses (USD)" ("{0:N0}" -f (Leer $metas ("B" + $m.auto_intereses)))
    Mostrar "Auto: tasa mensual implicita" ("{0:P2}" -f (Leer $metas ("B" + $m.auto_tasa)))
    Mostrar "Auto: tasa anual efectiva" ("{0:P2}" -f (Leer $metas ("B" + $m.auto_tasa_anual)))
    Mostrar "Fondo de gastos anuales, saldo ene ... dic" (Meses $anuales ("D" + $layout.anuales.saldo + ":O" + $layout.anuales.saldo))
    Revisar "Gasto anual total" (Leer $anuales ("C" + $layout.anuales.total)) 1360000

    # 4. Plan y reparto
    Write-Output ""
    Write-Output "=== 4. Plan: etapas y regla de reparto ==="
    $pl = $layout.plan
    $r = $pl.reparto
    Revisar "Cada columna de porcentajes: etapas 1 a 3 / desde la etapa 4 / aplicada" ((Leer $plan "B$($pl.reparto_suma)").ToString("N4") + " / " + (Leer $plan "C$($pl.reparto_suma)").ToString("N4") + " / " + (Leer $plan "D$($pl.reparto_suma)").ToString("N4")) "1.0000 / 1.0000 / 1.0000"
    Mostrar "Aviso de la regla" (Leer $plan ("A" + ($pl.reparto_suma + 2)))
    $fFondo = $pre.filas.'Fondo de emergencia'
    $fHijos = $pre.filas.'Necesidades de los hijos'
    Revisar "Fondo de emergencia en un mes normal" (Leer $presupuesto "K$fFondo") 126600
    Revisar "Fondo de emergencia en febrero" (Leer $presupuesto "L$fFondo") 728520
    Revisar "Necesidades de los hijos en un mes normal" (Leer $presupuesto "K$fHijos") 31650
    $nombrePension = "Pensi" + [char]0xF3 + "n"
    Revisar "Pension en un mes normal (etapas 1 a 3)" (Leer $presupuesto ("K" + $pre.filas.PSObject.Properties[$nombrePension].Value)) 0
    $estados = @()
    foreach ($f in $pl.etapas[0]..$pl.etapas[1]) { $estados += (Leer $plan "G$f") }
    Revisar "Estado de las cinco etapas" ($estados -join " / ") "En curso / Cumplida / Pendiente / Pendiente / Pendiente"
    Revisar "Etapa actual" (Leer $plan $pl.etapa) 1
    Mostrar "Nombre de la etapa actual" (Leer $plan ("D" + [int]($pl.etapa -replace "[A-Z]", "")))
    Mostrar "Primer paso de la etapa" (Leer $plan ("B" + ([int]($pl.etapa -replace "[A-Z]", "") + 1)))
    Revisar "Racha actual" (Leer $habitos $layout.habitos.racha) 0
    Revisar "Meses con datos" (Leer $habitos $layout.habitos.con_datos) 0
    $totalClases = $layout.clases.filas[1] - $layout.clases.filas[0] + 1
    Revisar "Lecciones en la hoja Clases" $totalClases 10
    Revisar "Una columna de Terminada por persona" ($colClases -join ", ") "F, G, H, I"
    Revisar "Titulo de la tarjeta de lecciones en Inicio" (Leer $inicio "A8") ("Lecciones terminadas, de " + $totalClases)
    Revisar "Lecciones terminadas, por persona (tarjeta de Inicio)" (Leer $inicio "F8") (TextoClases @(0, 0, 0, 0))
    Revisar "Columnas de Habitos: aparto una por adulto" ($colHab.aparto -join ", ") "C, D"
    Revisar "Inicio: enlaces a las paginas web" $inicio.Hyperlinks.Count 3
    foreach ($enlace in $inicio.Hyperlinks) {
        Revisar ("Existe la pagina enlazada: " + $enlace.Address) (Test-Path (Join-Path $PSScriptRoot $enlace.Address)) $true
    }
    $mm0 = $layout.mi_mes
    Revisar "Mi mes al abrir: saldo" (Leer $miMes $mm0.saldo) 0
    Revisar "Mi mes al abrir: nombre" (Leer $miMes $mm0.quien) "Carlos Augusto"

    # 5. Prueba con datos de prueba en enero
    Write-Output ""
    Write-Output "=== 5. Prueba con datos de prueba en enero ==="
    $reg = $layout.mes.registro[0]
    $nombreCarlos = Leer $enero "C4"
    $nombreMaria = Leer $enero "D4"
    $fSuper = $layout.mes.filas.Supermercado
    $fGasolina = $layout.mes.filas.Gasolina
    $fRopa = $layout.mes.filas.'Ropa y calzado'
    # Linea 1: supermercado de 400000 colones pagado por Carlos
    # Las fechas van como numero de serie de Excel: 46388 es el 1 de enero de 2027 y 46402, el 15
    $enero.Range("A$reg").Value2 = 46388
    $enero.Range("C$reg").Value2 = $enero.Range("B$fSuper").Value2
    $enero.Range("D$reg").Value2 = $nombreCarlos
    $enero.Range("E$reg").Value2 = 400000
    $enero.Range("G$reg").Value2 = "Efectivo"
    # Linea 2: aporte al fondo de 51000 pagado por Maria Antonieta
    $enero.Range("A$($reg + 1)").Value2 = 46388
    $fFondoMes = $layout.mes.filas.'Fondo de emergencia'
    $enero.Range("C$($reg + 1)").Value2 = $enero.Range("B$fFondoMes").Value2
    $enero.Range("D$($reg + 1)").Value2 = $nombreMaria
    $enero.Range("E$($reg + 1)").Value2 = 51000
    # Linea 3: gasolina de 100 dolares pagada por Carlos (debe convertirse a 44000)
    $enero.Range("A$($reg + 2)").Value2 = 46402
    $enero.Range("C$($reg + 2)").Value2 = $enero.Range("B$fGasolina").Value2
    $enero.Range("D$($reg + 2)").Value2 = $nombreCarlos
    $enero.Range("F$($reg + 2)").Value2 = 100
    # Linea 4: incompleta, con descripcion pero sin monto (no debe contar)
    $enero.Range("B$($reg + 3)").Value2 = "Camisa, falta anotar el precio"
    $enero.Range("C$($reg + 3)").Value2 = $enero.Range("B$fRopa").Value2
    $enero.Range("D$($reg + 3)").Value2 = $nombreCarlos
    # Linea 5: con monto pero sin categoria ni persona (no debe contar)
    $enero.Range("B$($reg + 4)").Value2 = "Sin completar"
    $enero.Range("E$($reg + 4)").Value2 = 7000
    $excel.CalculateFull()
    Revisar "Lineas completas del registro (se esperan 3)" (Leer $enero "I2") 3
    Revisar "Lineas por completar (se esperan 2)" (Leer $enero "J2") 2
    Revisar "Supermercado: real de Carlos" (Leer $enero "F$fSuper") 400000
    Revisar "Supermercado: real menos plan" (Leer $enero "I$fSuper") 80000
    Revisar "Supermercado: plan usado (125%)" ("{0:P0}" -f (Leer $enero "J$fSuper")) "125%"
    Revisar "Fondo: real de Maria Antonieta" (Leer $enero "G$fFondoMes") 51000
    Revisar "Gasolina: 100 dolares (se espera 44000)" (Leer $enero "F$fGasolina") 44000
    Revisar "Ropa: real (0, la linea esta incompleta)" (Leer $enero "H$fRopa") 0
    $rs = $layout.resumen.filas
    Revisar "Resumen: gasto plan de enero" (Leer $resumen ("B" + $rs[1])) 1693000
    Revisar "Resumen: gasto real de enero" (Leer $resumen ("B" + $rs[2])) 444000
    Revisar "Resumen: reservas y metas plan" (Leer $resumen ("B" + $rs[3])) 325000
    Revisar "Resumen: reservas y metas real" (Leer $resumen ("B" + $rs[4])) 51000
    Revisar "Resumen: sobrante de enero" (Leer $resumen ("B" + $rs[5])) 1523000
    Revisar "Resumen: fondo de emergencia en enero" (Leer $resumen ("B" + $rs[6])) 2151000
    Revisar "Metas: aporte real de enero" (Leer $metas ("C" + $m.proyeccion)) 51000
    Revisar "Metas: saldo del fondo en enero" (Leer $metas ("E" + $m.proyeccion)) 2151000

    # 5b. Mi mes y Mesadas con los mismos datos de prueba
    Write-Output ""
    Write-Output "=== 5b. Mi mes y Mesadas ==="
    $mm = $layout.mi_mes
    $nombreSara = "Sara"
    Revisar "Mi mes (Carlos Augusto): ingreso de enero" (Leer $miMes $mm.ingreso) 1358000
    Revisar "Mi mes (Carlos Augusto): lo que le toca cubrir" (Leer $miMes $mm.oblig_plan) 1230200
    Revisar "Mi mes (Carlos Augusto): lo que ya anoto" (Leer $miMes $mm.oblig_real) 444000
    Revisar "Mi mes (Carlos Augusto): le queda por gastar" (Leer $miMes $mm.oblig_queda) 786200
    Revisar "Mi mes (Carlos Augusto): lo que le toca apartar" (Leer $miMes $mm.metas_plan) 127800
    Revisar "Mi mes (Carlos Augusto): le falta apartar" (Leer $miMes $mm.falta_apartar) 127800
    Revisar "Mi mes (Carlos Augusto): saldo" (Leer $miMes $mm.saldo) 0
    Revisar "Mi mes (Carlos Augusto): lineas con su nombre" (Leer $miMes $mm.lineas) 3
    Revisar "Mi mes (Carlos Augusto): colones que pago" (Leer $miMes $mm.pagado) 400000
    Contiene "Mi mes (Carlos Augusto): aviso" (Leer $miMes $mm.aviso) "para tus metas"
    Contiene "Mi mes: dias anotados antes de que empiece el mes" (Leer $miMes ("B" + ([int]($mm.lineas -replace "[A-Z]", "") + 2))) ("no empieza")
    $miMes.Range($mm.quien).Value2 = $nombreMaria
    $excel.CalculateFull()
    Revisar "Mi mes (Maria Antonieta): ingreso de enero" (Leer $miMes $mm.ingreso) 660000
    Revisar "Mi mes (Maria Antonieta): lo que le toca cubrir" (Leer $miMes $mm.oblig_plan) 576800
    Revisar "Mi mes (Maria Antonieta): lo que ya anoto" (Leer $miMes $mm.oblig_real) 0
    Revisar "Mi mes (Maria Antonieta): lo que le toca apartar" (Leer $miMes $mm.metas_plan) 83200
    Revisar "Mi mes (Maria Antonieta): lo que ya aparto" (Leer $miMes $mm.metas_real) 51000
    Revisar "Mi mes (Maria Antonieta): le falta apartar" (Leer $miMes $mm.falta_apartar) 32200
    Revisar "Mi mes (Maria Antonieta): saldo" (Leer $miMes $mm.saldo) 0
    Revisar "Mi mes (Maria Antonieta): lineas con su nombre" (Leer $miMes $mm.lineas) 1
    Contiene "Mi mes (Maria Antonieta): aviso" (Leer $miMes $mm.aviso) ("Te falta apartar " + $colones)
    # La celda del mes se pasa a texto antes: si no, Excel convierte "Feb 2027" en una fecha al escribirla desde afuera.
    $miMes.Range($mm.mes).NumberFormat = "@"
    $miMes.Range($mm.mes).Value2 = "Feb 2027"
    $excel.CalculateFull()
    Revisar "Mi mes (Maria Antonieta, febrero): ingreso" (Leer $miMes $mm.ingreso) 1161600
    Revisar "Mi mes (Maria Antonieta, febrero): lo que le toca apartar" (Leer $miMes $mm.metas_plan) 584800
    Revisar "Mi mes (Maria Antonieta, febrero): lo que ya aparto" (Leer $miMes $mm.metas_real) 0
    Revisar "Mi mes (Maria Antonieta, febrero): saldo" (Leer $miMes $mm.saldo) 0
    $miMes.Range($mm.mes).Value2 = "Ene 2027"
    $miMes.Range($mm.mes).NumberFormat = "General"
    $miMes.Range($mm.quien).Value2 = $nombreSara
    $excel.CalculateFull()
    Contiene "Mi mes (Sara): aviso que remite a Mesadas" (Leer $miMes $mm.aviso) "Mesadas"
    Revisar "Mi mes (Sara): lo que le toca cubrir" (Leer $miMes $mm.oblig_plan) 0
    Revisar "Mi mes (Sara): saldo" (Leer $miMes $mm.saldo) 0
    $miMes.Range($mm.quien).Value2 = $nombreCarlos
    $excel.CalculateFull()
    Revisar "Mi mes: de vuelta con Carlos Augusto, lo que ya anoto" (Leer $miMes $mm.oblig_real) 444000

    $ms = $layout.mesadas.bloques[0]
    $planIni = $ms.plan[0]
    $planFin = $ms.plan[1]
    $falta = [int]($ms.meta_falta -replace "[A-Z]", "")
    $regM0 = $ms.registro[0]
    $regM1 = $ms.registro[1]
    Revisar "Mesadas (Sara): saldo sin datos (vacio)" ([string](Leer $mesadas $ms.saldo)) ""
    $mesadas.Range($ms.mesada).Value2 = 40000
    $mesadas.Range("B$planIni").Value2 = 20000
    $mesadas.Range("B$($planIni + 1)").Value2 = 15000
    $mesadas.Range("B$planFin").Value2 = 5000
    $mesadas.Range("B$($falta - 2)").Value2 = 90000
    $mesadas.Range("B$($falta - 1)").Value2 = 30000
    $mesadas.Range("A$regM0").Value2 = 46388
    $mesadas.Range("B$regM0").Value2 = "Almuerzos"
    $mesadas.Range("C$regM0").Value2 = Leer $mesadas "A$planIni"
    $mesadas.Range("D$regM0").Value2 = 6000
    $excel.CalculateFull()
    Revisar "Mesadas (Sara): plan a cero, suma" (Leer $mesadas $ms.suma_plan) 40000
    Revisar "Mesadas (Sara): saldo" (Leer $mesadas $ms.saldo) 0
    Revisar "Mesadas (Sara): gastar, anotado" (Leer $mesadas ("C$planIni")) 6000
    Revisar "Mesadas (Sara): gastar, me queda" (Leer $mesadas ("D$planIni")) 14000
    Revisar "Mesadas (Sara): me falta para mi meta" (Leer $mesadas $ms.meta_falta) 60000
    Revisar "Mesadas (Sara): periodos que me faltan" (Leer $mesadas ("E$falta")) 4
    $mesadas.Range("B$planIni").Value2 = 22000
    $excel.CalculateFull()
    Revisar "Mesadas (Sara): plan que pasa la mesada, saldo" (Leer $mesadas $ms.saldo) -2000
    Revisar "Mesadas (Carlos Alfonso): sigue sin datos" ([string](Leer $mesadas $layout.mesadas.bloques[1].saldo)) ""

    # 6. Días sin anotar, mes completo, racha y etapas. Para probarlos se simula que enero ya lleva 30 dias.
    Write-Output ""
    Write-Output "=== 6. Habitos, racha y etapas con datos de prueba ==="
    $formulaDias = $enero.Range($layout.mes.dias_transcurridos).Formula
    $enero.Range($layout.mes.dias_transcurridos).Value2 = 30
    $excel.CalculateFull()
    Revisar "Con 30 dias transcurridos y 2 dias anotados: dias sin anotar" (Leer $enero $layout.mes.aviso_dias) 28
    Mostrar "Texto junto al registro" (Leer $enero ("H" + ($reg - 3)))
    Revisar "Habit de anotar del mes (se espera No)" (Leer $enero $layout.mes.completo) $no
    $fEne = $layout.habitos.filas[0]
    $fFeb = $layout.habitos.filas[1]
    $aparto = $colHab.aparto
    $cReunion = $colHab.reunion
    $cCompleto = $colHab.mes_completo
    $habitos.Range($aparto[0] + $fEne).Value2 = $si
    $habitos.Range($cReunion + $fEne).Value2 = $si
    $excel.CalculateFull()
    Revisar "Enero completo (falta el habit de anotar)" (Leer $habitos ($cCompleto + $fEne)) $no
    Revisar "Racha con enero incompleto" (Leer $habitos $layout.habitos.racha) 0
    $enero.Range("A$($reg + 5)").Value2 = 46388
    $enero.Range("A$($reg + 6)").Value2 = 46389
    $enero.Range("C$($reg + 5)").Value2 = $enero.Range("B$fSuper").Value2
    $enero.Range("D$($reg + 5)").Value2 = $nombreCarlos
    $enero.Range("E$($reg + 5)").Value2 = 1000
    $enero.Range("C$($reg + 6)").Value2 = $enero.Range("B$fSuper").Value2
    $enero.Range("D$($reg + 6)").Value2 = $nombreCarlos
    $enero.Range("E$($reg + 6)").Value2 = 1000
    $enero.Range("A$($reg + 7)").Value2 = 46390
    $enero.Range("C$($reg + 7)").Value2 = $enero.Range("B$fSuper").Value2
    $enero.Range("D$($reg + 7)").Value2 = $nombreCarlos
    $enero.Range("E$($reg + 7)").Value2 = 1000
    $enero.Range("A$($reg + 8)").Value2 = 46402
    $enero.Range("C$($reg + 8)").Value2 = $enero.Range("B$fSuper").Value2
    $enero.Range("D$($reg + 8)").Value2 = $nombreCarlos
    $enero.Range("E$($reg + 8)").Value2 = 1000
    $excel.CalculateFull()
    Mostrar "Dias anotados / transcurridos en la prueba" ("" + (Leer $enero $layout.mes.dias_anotados) + " / " + (Leer $enero $layout.mes.dias_transcurridos))
    Revisar "Con 4 dias anotados de 30: dias sin anotar" (Leer $enero $layout.mes.aviso_dias) 26
    $enero.Range($layout.mes.dias_transcurridos).Value2 = 4
    $excel.CalculateFull()
    Revisar "Con 4 dias transcurridos y 4 anotados: habit de anotar" (Leer $enero $layout.mes.completo) $si
    Revisar "Enero completo cuando solo Carlos Augusto marco que aparto (se espera No)" (Leer $habitos ($cCompleto + $fEne)) $no
    Revisar "Racha cuando falta que Maria Antonieta marque que aparto" (Leer $habitos $layout.habitos.racha) 0
    $habitos.Range($aparto[1] + $fEne).Value2 = $si
    $excel.CalculateFull()
    Revisar "Enero completo cuando los dos marcaron que apartaron" (Leer $habitos ($cCompleto + $fEne)) $si
    Revisar "Racha" (Leer $habitos $layout.habitos.racha) 1
    Revisar "Meses completados" (Leer $habitos $layout.habitos.completados) 1
    Revisar "Meses con datos" (Leer $habitos $layout.habitos.con_datos) 1
    $enero.Range($layout.mes.dias_transcurridos).Value2 = 30
    $excel.CalculateFull()
    Revisar "Con el mes terminado y 4 dias anotados: habit de anotar" (Leer $enero $layout.mes.completo) $no
    $habitos.Range($aparto[0] + $fFeb).Value2 = $si
    $habitos.Range($aparto[1] + $fFeb).Value2 = $si
    $excel.CalculateFull()
    Revisar "Con enero incompleto y febrero sin anotar: racha" (Leer $habitos $layout.habitos.racha) 0
    Mostrar "Aviso de dos meses sin completar" (Leer $habitos ("A" + ($layout.habitos.filas[1] + 5)))
    Revisar "Etapa actual con ninguna cumplida del habit (se espera 1)" (Leer $plan $pl.etapa) 1
    $enero.Range($layout.mes.dias_transcurridos).Value2 = 4
    $excel.CalculateFull()
    Revisar "Con enero completo: etapa actual (la 2 ya esta cumplida)" (Leer $plan $pl.etapa) 3
    Mostrar "Nombre de la etapa actual" (Leer $plan ("D" + [int]($pl.etapa -replace "[A-Z]", "")))
    Mostrar "Primer paso de la etapa" (Leer $plan ("B" + ([int]($pl.etapa -replace "[A-Z]", "") + 1)))
    Mostrar "Primer paso de la etapa, segun Inicio" (Leer $inicio "A27")
    $semilla = $metas.Range("B" + $m.semilla_colones)
    $semilla.Value2 = 8000000
    $excel.CalculateFull()
    Revisar "Con fondo de 8 millones: etapa actual (la 5 no esta cumplida)" (Leer $plan $pl.etapa) 5
    $estados = @()
    foreach ($f in $pl.etapas[0]..$pl.etapas[1]) { $estados += (Leer $plan "G$f") }
    Mostrar "Estado de las cinco etapas con fondo alto" ($estados -join " / ")
    Mostrar "Aviso de cambio de etapa" (Leer $plan ("A" + ($pl.reparto_suma + 3)))
    Revisar "Pension aplicada con fondo alto (se espera 15%)" (Leer $plan ("D" + ($r + 4))) 0.15
    $semilla.Value2 = 1000000
    $cIni = $layout.clases.filas[0]
    $cFin = $layout.clases.filas[1]
    $clases.Range($colClases[0] + $cIni).Value2 = $si
    $clases.Range($colClases[0] + $cFin).Value2 = $si
    $clases.Range($colClases[2] + $cIni).Value2 = $si
    $excel.CalculateFull()
    Revisar "Lecciones terminadas (total en Inicio)" (Leer $inicio "E8") 3
    Revisar "Lecciones terminadas, por persona (texto de Inicio)" (Leer $inicio "F8") (TextoClases @(2, 0, 1, 0))
    Revisar "Al bajar el fondo: etapa actual" (Leer $plan $pl.etapa) 3

    # 7. Mes del pago freelance y cambios en la regla de reparto
    Write-Output ""
    Write-Output "=== 7. Mes del freelance y reparto ==="
    $fl = $ing.freelance
    Revisar "Mes del freelance al abrir" (Leer $ingresos ($fl.mes + $fl.fila)) "Mar 2027"
    Revisar "Total del ano del freelance (USD)" (Leer $ingresos ("R" + $fl.fila)) 4500
    # La celda se pasa a texto antes: si no, Excel convierte "Jun 2027" en una fecha al escribirla desde afuera.
    # En el libro se escoge de la lista desplegable y no ocurre.
    $ingresos.Range($fl.mes + $fl.fila).NumberFormat = "@"
    $ingresos.Range($fl.mes + $fl.fila).Value2 = "Jun 2027"
    $excel.CalculateFull()
    $v = Meses $ingresos ("D" + $ing.total + ":O" + $ing.total)
    Revisar "Ingresos con el freelance en junio" $v "2018000, 3021200, 2018000, 2018000, 2018000, 3998000, 2018000, 3021200, 2018000, 2018000, 2018000, 2018000"
    RevisarCeros "Con el freelance en junio: ingreso menos presupuesto" $presupuesto ("K$($c + 2):V$($c + 2)")
    # Junio es la columna P (K es enero)
    Revisar "Disponible de Carlos en junio con el freelance" (Leer $presupuesto ("P" + $d[0])) 2107800
    Revisar "Fondo en junio con el freelance" (Leer $presupuesto "P$fFondo") 1314600
    Revisar "Fondo en marzo cuando el freelance se muda" (Leer $presupuesto "M$fFondo") 126600
    $ingresos.Range($fl.mes + $fl.fila).Value2 = "Mar 2027"
    $ingresos.Range($fl.mes + $fl.fila).NumberFormat = "General"
    $plan.Range("B$r").Value2 = 0.5
    $plan.Range("B$($r + 1)").Value2 = 0.25
    $excel.CalculateFull()
    Revisar "Regla cambiada (50% / 25%): fondo en un mes normal" (Leer $presupuesto "K$fFondo") 105500
    Revisar "Regla cambiada: hijos en un mes normal" (Leer $presupuesto "K$fHijos") 52750
    RevisarCeros "Regla cambiada: ingreso menos presupuesto" $presupuesto ("K$($c + 2):V$($c + 2)")
    $plan.Range("B$($r + 1)").Value2 = 0.30
    $excel.CalculateFull()
    Revisar "Regla que suma 105%: columna de etapas 1 a 3" (Leer $plan "B$($pl.reparto_suma)") 1.05
    Mostrar "Aviso con la regla en 105%" (Leer $plan ("A" + ($pl.reparto_suma + 2)))
    $plan.Range("B$r").Value2 = 0.6
    $plan.Range("B$($r + 1)").Value2 = 0.15
    $excel.CalculateFull()

    # 8. Limpieza: se devuelve todo a como estaba
    Write-Output ""
    Write-Output "=== 8. Limpieza ==="
    $ultima = $reg + 8
    # Borrar solo el contenido: el relleno amarillo de las celdas se conserva.
    # Las llaves son obligatorias: sin ellas PowerShell lee "A55:H..." como "A55".
    $enero.Range("A${reg}:H${ultima}").ClearContents() | Out-Null
    $enero.Range($layout.mes.dias_transcurridos).Formula = $formulaDias
    $habitos.Range($aparto[0] + $fEne + ":" + $cReunion + $fFeb).ClearContents() | Out-Null
    $clases.Range($colClases[0] + $cIni + ":" + $colClases[$colClases.Count - 1] + $cFin).ClearContents() | Out-Null
    $mesadas.Range($ms.mesada).ClearContents() | Out-Null
    $mesadas.Range("B${planIni}:B${planFin}").ClearContents() | Out-Null
    $mesadas.Range("B$($falta - 2):B$($falta - 1)").ClearContents() | Out-Null
    $mesadas.Range("A${regM0}:E${regM1}").ClearContents() | Out-Null
    $excel.CalculateFull()
    Revisar "Tras borrar: lineas del registro" (([string](Leer $enero "I2")) + " / " + ([string](Leer $enero "J2"))) "0 / 0"
    Revisar "Tras borrar: real de supermercado de enero" (Leer $enero "F$fSuper") 0
    Revisar "Tras borrar: dias transcurridos de enero" (Leer $enero $layout.mes.dias_transcurridos) 0
    Revisar "Tras borrar: etapa actual" (Leer $plan $pl.etapa) 1
    Revisar "Tras borrar: racha" (Leer $habitos $layout.habitos.racha) 0
    Revisar "Tras borrar: lecciones terminadas (texto de Inicio)" (Leer $inicio "F8") (TextoClases @(0, 0, 0, 0))
    Revisar "Tras borrar: Mi mes, lo que ya anoto Carlos Augusto" (Leer $miMes $mm.oblig_real) 0
    Revisar "Tras borrar: Mi mes, mes elegido" (Leer $miMes $mm.mes) "Ene 2027"
    Revisar "Tras borrar: Mesadas (Sara), saldo sin datos" ([string](Leer $mesadas $ms.saldo)) ""
    Revisar "Tras borrar: Mesadas (Sara), relleno amarillo del plan" ("{0:X}" -f [int]$mesadas.Range("B$planIni").Interior.Color) "CCF2FF"
    Revisar "Tras borrar: ingresos por mes" (Meses $ingresos ("D" + $ing.total + ":O" + $ing.total)) "2018000, 3021200, 3998000, 2018000, 2018000, 2018000, 2018000, 3021200, 2018000, 2018000, 2018000, 2018000"
    Revisar "Tras borrar: fondo en un mes normal" (Leer $presupuesto "K$fFondo") 126600
    RevisarCeros "Tras borrar: ingreso menos presupuesto" $presupuesto ("K$($c + 2):V$($c + 2)")
    Mostrar "Area de impresion de enero (se espera A1:J82)" $enero.PageSetup.PrintArea

    # 9. Guardar con los valores calculados y exportar a PDF para la revision visual
    $libro.Save()
    $pdf = Join-Path $env:TEMP "presupuesto_verificacion.pdf"
    $libro.ExportAsFixedFormat(0, $pdf)
    Mostrar "PDF de revision" $pdf
    $libro.Close($true)
}
finally {
    $excel.Quit()
    [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($excel)
}

Write-Output ""
if ($fallas -eq 0) { Write-Output "RESULTADO: todo correcto" }
else { Write-Output ("RESULTADO: " + $fallas + " revisiones fallaron") }
