/* Comprueba que la aplicación calcula lo mismo que el generador del libro. Uso: node app/pruebas/prueba_calculo.js */
const fs = require("fs"), path = require("path");
const MB = require("../public/js/calculo.js");
const leer = f => JSON.parse(fs.readFileSync(path.join(__dirname, f), "utf8"));
const semilla = leer("../semilla.json"), esperado = leer("esperado.json");
let bien = 0, mal = 0;
function igual(nombre, da, espera) {
  if (JSON.stringify(da) === JSON.stringify(espera)) { bien++; } else { mal++; console.log("FALLO", nombre, "\n   da     ", JSON.stringify(da), "\n   espera ", JSON.stringify(espera)); }
}
const copia = () => JSON.parse(JSON.stringify(semilla));
const suma = o => Object.values(o).reduce((a, b) => a + b, 0);
const A = "per-carlos-augusto", M = "per-maria-antonieta";
let C = MB.Calculo(copia(), "2027-01-15");

// --- Igual que el libro, mes por mes
for (const m in esperado.meses) {
  const e = esperado.meses[m], r = C.mes(m), metas = r.filas.filter(f => f.cat.grupo === "Metas");
  igual(m + " ingreso", r.ingreso.total, e.ingreso);
  igual(m + " disponible", r.total, e.disponible);
  igual(m + " disponible por persona (a un colón)", [A, M].every((p, i) => Math.abs(r.disponible[p] - e.disponible_persona[i]) <= 1), true);
  igual(m + " metas", metas.map(f => f.plan), e.metas);
  igual(m + " cierra en cero por persona", [A, M].map(p => r.ingreso.persona[p] - r.filas.reduce((s, f) => s + f.persona[p], 0)), [0, 0]);
  igual(m + " partes suman el plan", r.filas.every(f => suma(f.persona) === f.plan), true);
}
igual("reserva", C.reserva("2027"), esperado.reserva);
igual("gasto esencial", C.fondo().esencial, esperado.esencial);
igual("semilla", C.fondo().saldo, esperado.semilla);
igual("etapa 1 al empezar", C.etapas().actual, 1);
igual("colchón de un mes ya cumplido", C.etapas().lograda, [false, true, false, false, false]);
igual("saldo del fondo anual en diciembre", C.anuales("2027").meses[11].saldo, esperado.reserva * 12 - C.anuales("2027").total);

// --- Real, retiros, presupuesto que cambia
const d = copia();
d.gastos = [
  {id: "g1", fecha: "2027-01-03", monto: 25000, moneda: "CRC", categoria_id: "cat-supermercado", persona_id: A, descripcion: "Pali"},
  {id: "g2", fecha: "2027-01-04", monto: 100, moneda: "USD", tc: 450, categoria_id: "cat-alquiler", persona_id: M, descripcion: "Alquiler"},
  {id: "g3", fecha: "2027-01-05", monto: 90000, moneda: "CRC", categoria_id: "cat-gasolina", persona_id: A, anual_id: "anu-0"},
  {id: "g4", fecha: "2027-01-15", monto: 126600, moneda: "CRC", categoria_id: "cat-fondo-de-emergencia", persona_id: A}];
d.retiros = [{id: "r1", fecha: "2027-02-01", categoria_id: "cat-fondo-de-emergencia", monto: 50000}];
d.presupuestos.push({id: "p1", categoria_id: "cat-supermercado", mes: "2027-03", modo: "desde", colones: 350000, dolares: 0},
  {id: "p2", categoria_id: "cat-supermercado", mes: "2027-04", modo: "solo", colones: 400000, dolares: 0});
C = MB.Calculo(d, "2027-01-15");
const fila = (m, id) => C.mes(m).filas.find(f => f.cat.id === id);
igual("real de supermercado", fila("2027-01", "cat-supermercado").real, 25000);
igual("dólares con el tipo de cambio de su día", fila("2027-01", "cat-alquiler").real, 45000);
igual("lo pagado del fondo anual no cuenta en el mes", fila("2027-01", "cat-gasolina").real, 0);
igual("fondo con aporte y retiro", C.fondo().saldo, esperado.semilla + 126600 - 50000);
igual("cambio de presupuesto", ["02", "03", "04", "05"].map(m => fila("2027-" + m, "cat-supermercado").plan), [320000, 350000, 400000, 350000]);
igual("ritmo del día", [C.ritmo("2027-01").faltan, C.ritmo("2027-01").queda], [17, C.mes("2027-01").grupos[2].plan - 25000]);
igual("alquiler pendiente solo de quien falta", C.pendientes("2027-01").filter(p => p.categoria_id === "cat-alquiler").map(p => [p.persona_id, p.moneda, p.monto]), [[A, "USD", 552.5]]);
igual("falta apartar", C.porApartar("2027-01", A)[0].falta, 0);

// --- Ingresos recibidos
const e = copia();
e.ingresos = [{id: "i1", fecha: "2027-01-10", monto: 500000, moneda: "CRC", persona_id: A, plan_id: "ing-0"}, {id: "i2", fecha: "2027-01-12", monto: 100000, moneda: "CRC", persona_id: M}];
C = MB.Calculo(e, "2027-01-15");
igual("una quincena no baja el ingreso del mes en curso, y lo extraordinario suma", C.ingresosMes("2027-01").total, 2118000);
C = MB.Calculo(e, "2027-02-15");
igual("en un mes cerrado cuenta lo recibido", C.ingresosMes("2027-01").total, 2118000 - 550000);

// --- Antes del primer mes solo se anota
C = MB.Calculo(d, "2026-12-26");
igual("antes de empezar no hay plan ni pendientes", [C.mes("2026-12").gastoPlan, C.ingresosMes("2026-12").total, C.pendientes("2026-12").length, C.fondo().esencial], [0, 0, 0, esperado.esencial]);

// --- Nadie en negativo
const n = copia();
n.ingresos_plan.find(x => x.id === "ing-1").monto = 100;
C = MB.Calculo(n, "2027-01-15");
igual("con un ingreso que no alcanza las metas quedan en cero", [C.mes("2027-01").total < 0, C.mes("2027-01").apartadoPlan], [true, 0]);

// --- Hábitos: con dos meses completos la racha es 2
const hb = copia();
hb.habitos = ["2027-01", "2027-02"].map(m => ({id: m, aparto: {[A]: true, [M]: true}, reunion: 1, sin_gasto: Array.from({length: 27}, (_, i) => m + "-" + String(i + 1).padStart(2, "0"))
  .concat(m === "2027-01" ? [m + "-28"] : [])}));
C = MB.Calculo(hb, "2027-03-02");
igual("racha de dos meses", C.racha(), {actual: 2, completados: 2});
igual("etapa 3 al cumplir la primera", C.etapas().actual, 3);

// --- Números y frases
[["1.234.567", 1234567], ["1,234,567", 1234567], ["12,5", 12.5], ["12.5", 12.5], ["₡25.000", 25000], ["0,125", 0.125], ["abc", NaN], ["1.2.x", NaN]].forEach(([x, y]) => igual("leer " + x, MB.leerNumero(x), y));
[["12.500+3000", 15500], ["2×3+4", 10], ["100-20÷4", 95], ["500+", 500], ["", 0], ["10-3-2", 5], ["2+3×4", 14]].forEach(([x, y]) => igual("calcular " + x, MB.calcular(x), y));
C = MB.Calculo(d, "2027-01-15");
const leido = (t, ...k) => { const r = MB.interpretar(t, C); return k.map(x => r[x]); };
igual("frase 1", leido("super 25 mil ayer", "descripcion", "monto", "moneda", "fecha", "categoria_id"), ["Super", 25000, "CRC", "2027-01-14", "cat-supermercado"]);
igual("frase 2", leido("pali 12.500 con tarjeta", "descripcion", "monto", "forma_pago", "categoria_id"), ["Pali", 12500, "Tarjeta", "cat-supermercado"]);
igual("frase 3", leido("uber $8,50 el lunes", "descripcion", "monto", "moneda", "fecha"), ["Uber", 8.5, "USD", "2027-01-11"]);
igual("frase 4", leido("gasolina 20 mil 500 pagó María", "descripcion", "monto", "persona_id"), ["Gasolina", 20500, M]);
igual("frase 5", leido("cine el 28", "descripcion", "fecha", "monto"), ["Cine", "2026-12-28", null].map((x, i) => i === 2 ? undefined : x));
igual("meses", [MB.sumarMeses("2027-01", -1), MB.sumarMeses("2027-12", 1), MB.diasDelMes("2028-02")], ["2026-12", "2028-01", 29]);
igual("formato", [MB.colones(-1234567), MB.dolares(1250.5), MB.corto(1300000), MB.corto(45200)], ["−₡1.234.567", "$1.250,50", "₡1,3 M", "₡45 mil"]);

console.log(mal ? `RESULTADO: ${mal} fallos de ${bien + mal}` : `RESULTADO: todo correcto (${bien} comprobaciones)`);
process.exit(mal ? 1 : 0);
