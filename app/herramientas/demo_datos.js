/* Datos de la versión de prueba: una familia inventada, con tres meses de gastos alrededor de la fecha de hoy. */
window.MB_DEMO = function () {
  "use strict";
  const hoy = MB.hoy(), mes = hoy.slice(0, 7), inicio = MB.sumarMeses(mes, -2), A = "ana", L = "luis";
  let s = 7;
  const azar = () => (s = (s * 16807) % 2147483647) / 2147483647, entre = (a, b, paso) => Math.round((a + azar() * (b - a)) / (paso || 100)) * (paso || 100);
  const cat = (id, nombre, grupo, icono, colones, parte, mas) => Object.assign({id, nombre, grupo, icono, colones, dolares: 0, papel: "normal", esencial: 0, archivada: 0, partes: parte === null ? null : {[A]: parte, [L]: 1 - parte}}, mas);
  const categorias = [
    cat("cc", "Cuota de la CCSS", "Deducciones", "salud", 40000, 1, {esencial: 1, dia: 15}), cat("al", "Alquiler", "Fijos", "casa", 300000, .5, {esencial: 1, dia: 1}), cat("el", "Electricidad", "Fijos", "rayo", 28000, 0, {esencial: 1, dia: 12}),
    cat("ag", "Agua", "Fijos", "gota", 16000, 0, {esencial: 1, dia: 18}), cat("in", "Internet", "Fijos", "wifi", 25000, 1, {esencial: 1, dia: 5}), cat("te", "Teléfonos", "Fijos", "telefono", 22000, .5, {esencial: 1, dia: 20}),
    cat("su", "Supermercado", "Variables", "carrito", 240000, .5, {esencial: 1}), cat("pa", "Panadería y feria", "Variables", "pan", 45000, .5, {esencial: 1}), cat("ga", "Gasolina", "Variables", "gasolina", 70000, 0, {esencial: 1}),
    cat("tr", "Transporte", "Variables", "auto", 30000, 1, {esencial: 1}), cat("me", "Medicinas y farmacia", "Variables", "pastilla", 25000, 1, {esencial: 1}), cat("re", "Restaurantes", "Variables", "plato", 45000, .5), cat("sa", "Salidas y pasatiempos", "Variables", "boleto", 35000, .5),
    cat("ro", "Ropa y calzado", "Variables", "camisa", 25000, .5), cat("co", "Gastos de colegio", "Variables", "mochila", 30000, 1, {esencial: 1}), cat("im", "Imprevistos", "Variables", "paraguas", 30000, 0),
    cat("ra", "Fondo de gastos anuales", "Reservas", "calendario", 0, 0, {papel: "reserva"}),
    cat("fe", "Fondo de emergencia", "Metas", "escudo", 0, null, {papel: "fondo", pct_a: .6, pct_b: .4, para: "Un mes, tres meses y seis meses de gasto esencial. Solo para emergencias."}), cat("hi", "Necesidades de los hijos", "Metas", "mochila", 0, null, {papel: "meta", pct_a: .15, pct_b: .1}),
    cat("pr", "Bienestar y proyectos", "Metas", "bandera", 0, null, {papel: "proyectos", pct_a: .2, pct_b: .25}), cat("pe", "Pensión", "Metas", "arbol", 0, null, {papel: "meta", pct_a: 0, pct_b: .15}), cat("di", "Disfrutar en familia", "Metas", "sol", 0, null, {papel: "meta", pct_a: .05, pct_b: .1})
  ].map((c, i) => Object.assign(c, {orden: i}));
  const gastos = [], habitos = [];
  const g = (fecha, descripcion, categoria_id, persona_id, monto, forma_pago, mas) => { if (fecha <= hoy) { gastos.push(Object.assign({id: "d" + gastos.length, fecha, descripcion, categoria_id, persona_id, monto, moneda: "CRC", forma_pago, editado: MB.aFecha(fecha).getTime() + gastos.length}, mas)); } };
  for (let k = 0; k < 3; k++) {
    const m = MB.sumarMeses(inicio, k), n = MB.diasDelMes(m), f = d => m + "-" + String(Math.min(d, n)).padStart(2, "0"), sin = [];
    g(f(1), "Alquiler", "al", A, 150000, "Transferencia"); g(f(1), "Alquiler", "al", L, 150000, "Transferencia"); g(f(5), "Internet", "in", A, 25000, "En línea"); g(f(12), "Recibo de luz", "el", L, entre(25000, 30000), "En línea");
    g(f(15), "Cuota de la CCSS", "cc", A, 40000, "En línea"); g(f(18), "Recibo de agua", "ag", L, entre(14000, 17500), "En línea");
    if (k < 2) { g(f(20), "Recargas", "te", A, 11000, "Tarjeta"); g(f(20), "Recargas", "te", L, 11000, "Tarjeta"); [["fe", 110000], ["hi", 27000], ["pr", 36000], ["di", 9000]].forEach(([c, x]) => { g(f(16), "", c, A, x * .55, "Transferencia"); g(f(16), "", c, L, x * .45, "Transferencia"); }); }
    for (let d = 1; d <= n; d++) {
      const dia = MB.aFecha(f(d)).getDay(), q = azar() < .5 ? A : L;
      let algo = false;
      const x = (...a) => { algo = true; g(f(d), ...a); };
      if (dia === 6) { x("Compra de la semana", "su", q, entre(38000, 56000), "Tarjeta"); x("Feria", "pa", A, entre(6000, 9500), "Efectivo"); }
      if (dia === 3) { x("Súper de la esquina", "su", q, entre(4000, 9500), "Tarjeta"); }
      if (dia === 1) { x("Gasolina", "ga", L, entre(14000, 18000, 500), "Tarjeta"); }
      if (dia === 5 && azar() < .7) { x("Pizza en familia", "re", q, entre(9000, 15000), "Tarjeta"); }
      if (dia === 2 && azar() < .6) { x("Taxi", "tr", A, entre(2500, 5500), "En línea"); }
      if (dia === 4 && azar() < .45) { x("Farmacia", "me", A, entre(5000, 12000), "Tarjeta"); }
      if (dia === 0 && azar() < .4) { x("Cine", "sa", q, entre(9000, 14000), "Tarjeta"); }
      if (dia === 2 && azar() < .3) { x("Fotocopias", "co", A, entre(1500, 6000), "Efectivo"); }
      if (dia !== 0 && !algo && azar() < .55) { x("Panadería", "pa", q, entre(1200, 3200), "Efectivo"); }
      if (!gastos.some(z => z.fecha === f(d)) && f(d) <= hoy) { sin.push(f(d)); }
    }
    if (k === 1) { g(f(22), "Zapatos del colegio", "ro", A, 27500, "Tarjeta"); }
    habitos.push({id: m, sin_gasto: sin, aparto: k < 2 ? {[A]: true, [L]: true} : {}, reunion: k < 2 ? 1 : 0, decision: k === 1 ? "Comprar la merienda en la feria" : k === 0 ? "Anotar en el momento de pagar" : null});
  }
  const enMes = n => MB.sumarMeses(mes, n);
  return {
    ajustes: [{id: "tipo_cambio", valor: 450}, {id: "semilla_crc", valor: 900000}, {id: "semilla_usd", valor: 0}, {id: "porcion", valor: 1}, {id: "inicio", valor: inicio}],
    personas: [[A, "Ana", "adulto"], [L, "Luis", "adulto"], ["sofia", "Sofía", "joven"], ["diego", "Diego", "joven"]].map(([id, nombre, rol], i) => ({id, nombre, corto: nombre, rol, color: i + 1, orden: i, activa: 1})),
    categorias, gastos, habitos,
    ingresos_plan: [{id: "i1", nombre: "Salario", persona_id: A, moneda: "CRC", monto: 700000, meses: null, orden: 0, activo: 1}, {id: "i2", nombre: "Salario", persona_id: L, moneda: "CRC", monto: 560000, meses: null, orden: 1, activo: 1}, {id: "i3", nombre: "Trabajo por aparte", persona_id: L, moneda: "USD", monto: 0, meses: {[enMes(1)]: 400}, orden: 2, activo: 1}],
    ingresos: [{id: "r1", fecha: mes + "-01", descripcion: "Primera quincena", persona_id: A, monto: 350000, moneda: "CRC", plan_id: "i1"}],
    recurrentes: [{id: "q1", descripcion: "Clases de fútbol", categoria_id: "co", persona_id: L, monto: 15000, moneda: "CRC", dia: 28, forma_pago: "Transferencia", activo: 1, desde: mes}],
    anuales: [["Marchamo", {[enMes(0).slice(0, 4) + "-12"]: 120000, [Number(mes.slice(0, 4)) + 1 + "-12"]: 125000}, L], ["Útiles y uniformes", {[Number(mes.slice(0, 4)) + 1 + "-01"]: 90000}, A], ["Regalos y celebraciones", {[enMes(2)]: 40000}, A], ["Mantenimiento del auto", {[enMes(4)]: 80000}, L]].map(([concepto, meses, persona_id], i) => ({id: "a" + i, concepto, meses, persona_id, orden: i})),
    proyectos: [{id: "p1", nombre: "Vacaciones en la playa", prioridad: "Media", monto: 350000, mes: enMes(6), apartado: 72000, orden: 0}, {id: "p2", nombre: "Refrigeradora", prioridad: "Alta", monto: 420000, mes: null, apartado: 0, orden: 1}],
    mesadas: [{id: "m1", persona_id: "sofia", nombre: MB.nombreMes(mes, false), desde: mes + "-01", monto: 20000, gastar: 11000, ahorrar: 7000, compartir: 2000}],
    mesada_movs: [{id: "v1", persona_id: "sofia", mesada_id: "m1", fecha: mes + "-01", descripcion: "Al sobre", rubro: "ahorrar", monto: 7000}, {id: "v2", persona_id: "sofia", mesada_id: "m1", fecha: mes + "-01", descripcion: "Helado con las amigas", rubro: "gastar", monto: 2800}],
    mesada_metas: [{id: "t1", persona_id: "sofia", nombre: "Audífonos", costo: 32000, ahorrado: 9000, lograda: 0}]
  };
};
