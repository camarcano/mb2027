/* Las cuentas de la aplicación. Son las mismas del libro (construir_presupuesto.py) y no tocan la pantalla.
   Calculo(datos, hoy): datos = {tabla: [filas sin borrar]}, hoy = "AAAA-MM-DD". */
(function (MB) {
  "use strict";
  const GRUPOS = ["Deducciones", "Fijos", "Variables", "Reservas", "Metas"];

  function Calculo(datos, hoy) {
    const t = n => datos[n] || [];
    const mesHoy = hoy.slice(0, 7);
    const memoria = new Map();
    function una(clave, f) {
      if (!memoria.has(clave)) { memoria.set(clave, f()); }
      return memoria.get(clave);
    }
    const orden = (a, b) => (a.orden || 0) - (b.orden || 0);
    function indice(tabla) { return una("i:" + tabla, () => new Map(t(tabla).map(f => [f.id, f]))); }
    function buscar(tabla, id) { return indice(tabla).get(id); }

    // ---------------------------------------------------------------- Básicos
    function ajuste(k, def) { const a = buscar("ajustes", k); return a && a.valor !== null && a.valor !== undefined ? a.valor : def; }
    const tc = () => Number(ajuste("tipo_cambio", 500)) || 500;
    /* Cada línea guarda el tipo de cambio de su día; si no lo trae, se usa el de hoy */
    const crc = f => f.moneda === "USD" ? f.monto * (f.tc || tc()) : f.monto;
    const inicio = () => ajuste("inicio", mesHoy);
    const personas = () => una("personas", () => t("personas").filter(p => p.activa !== 0).sort(orden));
    const adultos = () => personas().filter(p => p.rol === "adulto");
    const jovenes = () => personas().filter(p => p.rol === "joven");
    const categorias = grupo => una("cat:" + grupo, () => t("categorias").filter(c => !c.archivada && (!grupo || c.grupo === grupo))
      .sort((a, b) => GRUPOS.indexOf(a.grupo) - GRUPOS.indexOf(b.grupo) || orden(a, b)));
    const conPapel = papel => categorias().find(c => c.papel === papel);

    function repartir(monto, partes) {
      /* Cada adulto redondea su parte y el último recibe el resto: la suma siempre da el monto exacto */
      const a = adultos(), r = {};
      let queda = monto;
      a.forEach((p, i) => {
        const fr = partes && partes[p.id] !== undefined && partes[p.id] !== null ? Number(partes[p.id]) : (partes && Object.keys(partes).length ? 0 : 1 / a.length);
        r[p.id] = i === a.length - 1 ? queda : Math.round(monto * fr);
        queda -= r[p.id];
      });
      return r;
    }

    // ---------------------------------------------------------------- Plan del mes
    function reserva(anio) {
      return una("reserva:" + anio, () => {
        const total = t("anuales").reduce((s, a) => s + totalAnual(a, anio), 0);
        return Math.ceil(total / 12 / 1000) * 1000;
      });
    }
    function totalAnual(a, anio) {
      return Object.entries(a.meses || {}).reduce((s, [m, v]) => s + (m.startsWith(anio + "-") ? Number(v) || 0 : 0), 0);
    }
    function montosCategoria(cat, mes) {
      /* "solo" vale en su mes; "desde" vale desde su mes en adelante, hasta el siguiente cambio */
      const cambios = una("pre", () => {
        const m = new Map();
        t("presupuestos").forEach(p => { if (!m.has(p.categoria_id)) { m.set(p.categoria_id, []); } m.get(p.categoria_id).push(p); });
        return m;
      }).get(cat.id) || [];
      const solo = cambios.find(p => p.modo === "solo" && p.mes === mes);
      if (solo) { return solo; }
      const desde = cambios.filter(p => p.modo === "desde" && p.mes <= mes).sort((a, b) => a.mes < b.mes ? 1 : -1)[0];
      return desde || cat;
    }
    function planCategoria(cat, mes) {
      if (mes < inicio()) { return 0; }              // antes del primer mes del plan solo se anota
      if (cat.papel === "reserva") { return reserva(mes.slice(0, 4)); }
      const m = montosCategoria(cat, mes);
      return Math.round((m.colones || 0) + (m.dolares || 0) * tc());
    }

    function planIngreso(linea, mes) {
      if (linea.activo === 0 || mes < inicio()) { return 0; }
      const propio = (linea.meses || {})[mes];
      const monto = propio !== undefined && propio !== null ? Number(propio) : (linea.monto || 0);
      return linea.moneda === "USD" ? monto * tc() : monto;
    }
    function ingresosMes(mes) {
      return una("ing:" + mes, () => {
        const r = {total: 0, plan: 0, recibido: 0, persona: {}, lineas: []};
        adultos().forEach(p => { r.persona[p.id] = 0; });
        const recibidos = t("ingresos").filter(i => i.fecha.startsWith(mes));
        const sumar = (pid, m) => { if (!(pid in r.persona)) { r.persona[pid] = 0; } r.persona[pid] += m; r.total += m; };
        const vistos = new Set();
        t("ingresos_plan").slice().sort(orden).forEach(l => {
          const plan = planIngreso(l, mes), suyos = recibidos.filter(i => i.plan_id === l.id);
          const real = suyos.reduce((s, i) => s + crc(i), 0);
          suyos.forEach(i => vistos.add(i.id));
          // En un mes ya cerrado cuenta lo que llegó; en el mes en curso todavía puede faltar una parte
          const cuenta = suyos.length ? (mes < mesHoy ? real : Math.max(plan, real)) : plan;
          if (cuenta || plan) { r.lineas.push({linea: l, plan, real, cuenta}); }
          r.plan += plan; r.recibido += real;
          sumar(l.persona_id, cuenta);
        });
        recibidos.filter(i => !vistos.has(i.id)).forEach(i => { r.recibido += crc(i); sumar(i.persona_id, crc(i)); });
        return r;
      });
    }

    const gastosMes = mes => una("gas:" + mes, () => t("gastos").filter(g => g.fecha.startsWith(mes)));
    function realMes(mes) {
      /* Lo que se pagó del fondo de gastos anuales ya estaba apartado: no vuelve a contar en el mes */
      return una("real:" + mes, () => {
        const r = {};
        gastosMes(mes).forEach(g => {
          if (g.anual_id) { return; }
          const c = r[g.categoria_id] || (r[g.categoria_id] = {total: 0, persona: {}});
          const m = crc(g);
          c.total += m; c.persona[g.persona_id] = (c.persona[g.persona_id] || 0) + m;
        });
        return r;
      });
    }

    function mes(m) {
      return una("mes:" + m, () => {
        const ads = adultos(), ing = ingresosMes(m), real = realMes(m);
        const filas = [], fijo = {}, disponible = {};
        ads.forEach(p => { fijo[p.id] = 0; });
        const fila = (cat, plan, persona) => {
          const x = real[cat.id] || {total: 0, persona: {}};
          filas.push({cat, plan, persona, real: x.total, realPersona: x.persona, queda: plan - x.total});
        };
        categorias().filter(c => c.grupo !== "Metas").forEach(c => {
          const plan = planCategoria(c, m), partes = repartir(plan, c.partes);
          ads.forEach(p => { fijo[p.id] += partes[p.id]; });
          fila(c, plan, partes);
        });
        let total = 0, positivo = 0;
        ads.forEach(p => { disponible[p.id] = (ing.persona[p.id] || 0) - fijo[p.id]; total += disponible[p.id]; positivo += Math.max(0, disponible[p.id]); });
        total = Math.round(total);
        // Las metas salen del sobrante. Si a alguien no le alcanza, el resto lo cubre y aparta menos.
        const reparte = Math.max(0, total), base = {};
        let queda = reparte;
        ads.forEach((p, i) => {
          base[p.id] = i === ads.length - 1 ? queda : (positivo ? Math.round(Math.max(0, disponible[p.id]) * reparte / positivo) : 0);
          queda -= base[p.id];
        });
        const metas = categorias("Metas"), pcts = metas.map(porcentajeHoy), restoPersona = Object.assign({}, base);
        let restoTotal = reparte;
        metas.forEach((c, k) => {
          const ultima = k === metas.length - 1, plan = ultima ? restoTotal : Math.round(pcts[k] * reparte), persona = {};
          restoTotal -= plan;
          let falta = plan;
          ads.forEach((p, i) => {
            persona[p.id] = ultima ? restoPersona[p.id] : i === ads.length - 1 ? falta : Math.round(pcts[k] * base[p.id]);
            falta -= persona[p.id]; restoPersona[p.id] -= persona[p.id];
          });
          fila(c, plan, persona);
        });
        const grupos = GRUPOS.map(g => {
          const f = filas.filter(x => x.cat.grupo === g);
          return {grupo: g, filas: f, plan: f.reduce((s, x) => s + x.plan, 0), real: f.reduce((s, x) => s + x.real, 0)};
        });
        const sinCategoria = gastosMes(m).filter(g => !g.anual_id && (!buscar("categorias", g.categoria_id) || buscar("categorias", g.categoria_id).archivada));
        const deGasto = grupos.slice(0, 3);
        return {mes: m, ingreso: ing, filas, grupos, disponible, total, fijo,
          gastoPlan: deGasto.reduce((s, g) => s + g.plan, 0),
          gastoReal: deGasto.reduce((s, g) => s + g.real, 0) + sinCategoria.reduce((s, g) => s + crc(g), 0),
          apartadoPlan: grupos[4].plan, apartadoReal: grupos[4].real,
          sinCategoria: sinCategoria.length};
      });
    }

    function ritmo(m) {
      /* Cuánto queda en Variables y cuánto da por día hasta fin de mes */
      const v = mes(m).grupos[2], dias = MB.diasDelMes(m);
      const dia = m < mesHoy ? dias : m > mesHoy ? 0 : Number(hoy.slice(8));
      const faltan = Math.max(1, dias - dia + (m === mesHoy ? 1 : 0));
      const gastadoHoy = m === mesHoy ? gastosMes(m).filter(g => g.fecha === hoy && !g.anual_id && (buscar("categorias", g.categoria_id) || {}).grupo === "Variables")
        .reduce((s, g) => s + crc(g), 0) : 0;
      const queda = v.plan - v.real;
      return {plan: v.plan, real: v.real, queda, dia, dias, faltan, porDia: Math.max(0, (queda + gastadoHoy) / faltan), gastadoHoy,
        proyeccion: dia >= 5 ? v.real / dia * dias : null};
    }
    function porDia(m) {
      const r = Array(MB.diasDelMes(m)).fill(0);
      gastosMes(m).forEach(g => {
        if ((buscar("categorias", g.categoria_id) || {}).grupo === "Variables" && !g.anual_id) { r[Number(g.fecha.slice(8)) - 1] += crc(g); }
      });
      return r;
    }

    // ---------------------------------------------------------------- Fondo de emergencia y etapas
    const semilla = () => Number(ajuste("semilla_crc", 0)) + Number(ajuste("semilla_usd", 0)) * tc();
    function saldoMeta(catId) {
      return una("saldo:" + catId, () => {
        const c = buscar("categorias", catId);
        return (c && c.papel === "fondo" ? semilla() : 0) + t("gastos").filter(g => g.categoria_id === catId).reduce((s, g) => s + crc(g), 0)
          - t("retiros").filter(r => r.categoria_id === catId).reduce((s, r) => s + r.monto, 0);
      });
    }
    function fondo() {
      return una("fondo", () => {
        const c = conPapel("fondo"), saldo = c ? saldoMeta(c.id) : semilla();
        const esencial = categorias().filter(x => x.esencial && x.grupo !== "Metas").reduce((s, x) => s + planCategoria(x, mesHoy < inicio() ? inicio() : mesHoy), 0);
        return {cat: c, saldo, esencial, meses: esencial ? saldo / esencial : 0, meta1: esencial,
          meta3: Math.round(esencial * 3 * Number(ajuste("porcion", 1))), meta6: esencial * 6};
      });
    }
    function proyectos() {
      return una("proyectos", () => t("proyectos").slice().sort(orden).map(p => {
        const apartado = (p.apartado || 0) + t("gastos").filter(g => g.proyecto_id === p.id).reduce((s, g) => s + crc(g), 0);
        const falta = Math.max(0, (p.monto || 0) - apartado);
        const meses = p.mes ? Math.max(1, (Number(p.mes.slice(0, 4)) - Number(mesHoy.slice(0, 4))) * 12 + Number(p.mes.slice(5)) - Number(mesHoy.slice(5)) + 1) : null;
        return {proyecto: p, apartado, falta, porMes: p.mes && falta ? Math.ceil(falta / meses) : null, atrasado: !!(p.mes && falta && p.mes < mesHoy)};
      }));
    }
    function etapas() {
      return una("etapas", () => {
        const f = fondo(), pr = proyectos(), lograda = [
          mesesHabito().some(x => x.completo), f.esencial > 0 && f.saldo >= f.meta1, f.esencial > 0 && f.saldo >= f.meta3, f.esencial > 0 && f.saldo >= f.meta6,
          pr.length > 0 && pr.every(p => p.falta === 0 && p.proyecto.monto > 0)];
        const actual = lograda.indexOf(false) + 1;              // 0: todas cumplidas
        const objetivo = [null, f.meta1, f.meta3, f.meta6, null];
        return {lograda, actual, objetivo};
      });
    }
    function porcentajeHoy(cat) { const e = etapas().actual; return Number((e >= 4 || e === 0 ? cat.pct_b : cat.pct_a) || 0); }
    function mesesPara(objetivo) {
      /* Con el plan de cada mes que viene, cuántos meses toma llegar */
      const f = fondo();
      let saldo = f.saldo, m = mesHoy < inicio() ? inicio() : mesHoy;
      if (saldo >= objetivo) { return 0; }
      if (!f.cat) { return null; }
      for (let i = 1; i <= 120; i++) {
        const x = mes(m).filas.find(y => y.cat.id === f.cat.id);
        saldo += Math.max(0, x.plan - (m === mesHoy ? x.real : 0));
        if (saldo >= objetivo) { return i; }
        m = MB.sumarMeses(m, 1);
      }
      return null;
    }
    function serieFondo(anio) {
      const c = conPapel("fondo"), r = [];
      if (!c) { return r; }
      for (let i = 1; i <= 12; i++) {
        const m = anio + "-" + String(i).padStart(2, "0"), hasta = m + "-31";
        const saldo = semilla() + t("gastos").filter(g => g.categoria_id === c.id && g.fecha <= hasta).reduce((s, g) => s + crc(g), 0)
          - t("retiros").filter(x => x.categoria_id === c.id && x.fecha <= hasta).reduce((s, x) => s + x.monto, 0);
        r.push({mes: m, valor: m <= mesHoy && m >= inicio() ? saldo : null});
      }
      return r;
    }

    // ---------------------------------------------------------------- Hábitos
    function habito(m) {
      return una("hab:" + m, () => {
        const f = buscar("habitos", m) || {id: m, aparto: {}, reunion: 0, decision: "", sin_gasto: []};
        const transcurridos = m < inicio() ? 0 : m < mesHoy ? MB.diasDelMes(m) : m === mesHoy ? Number(hoy.slice(8)) : 0;
        const dias = new Set(gastosMes(m).filter(g => g.fecha <= hoy).map(g => g.fecha));
        (f.sin_gasto || []).forEach(d => { if (d.startsWith(m) && d <= hoy) { dias.add(d); } });
        const c = conPapel("fondo");
        const anoto = transcurridos > 0 && dias.size >= 0.9 * transcurridos;
        const aparto = adultos().length > 0 && adultos().every(p => (f.aparto || {})[p.id]);
        const intacto = !t("retiros").some(r => r.fecha.startsWith(m) && (!c || r.categoria_id === c.id));
        return {mes: m, fila: f, dias, transcurridos, sinAnotar: transcurridos - dias.size, anoto, aparto, reunion: !!f.reunion, intacto,
          completo: anoto && aparto && !!f.reunion && intacto};
      });
    }
    function mesesHabito() {
      const r = [];
      for (let m = inicio(), i = 0; m <= mesHoy && i < 240; m = MB.sumarMeses(m, 1), i++) { r.push(habito(m)); }
      return r;
    }
    function racha() {
      const l = mesesHabito();
      let n = 0;
      l.forEach(x => { n = x.completo ? n + 1 : x.mes === mesHoy ? n : 0; });
      return {actual: n, completados: l.filter(x => x.completo).length};
    }
    function rachaDias() {
      /* Días seguidos con algo anotado, hasta hoy o hasta ayer */
      const con = new Set(t("gastos").map(g => g.fecha));
      t("habitos").forEach(x => (x.sin_gasto || []).forEach(d => con.add(d)));
      let d = con.has(hoy) ? hoy : MB.sumarDias(hoy, -1), n = 0;
      while (con.has(d)) { n++; d = MB.sumarDias(d, -1); }
      return {dias: n, hoy: con.has(hoy)};
    }

    // ---------------------------------------------------------------- Gastos anuales
    function anuales(anio) {
      return una("anu:" + anio, () => {
        const lineas = t("anuales").slice().sort(orden).map(a => {
          const pagos = t("gastos").filter(g => g.anual_id === a.id && g.fecha.startsWith(anio + "-"));
          return {anual: a, plan: totalAnual(a, anio), pagado: pagos.reduce((s, g) => s + crc(g), 0), pagos};
        });
        const primero = Number(inicio().slice(0, 4));
        let saldo = 0;
        const meses = [];
        for (let y = Math.min(primero, Number(anio)); y <= Number(anio); y++) {
          for (let i = 1; i <= 12; i++) {
            const m = y + "-" + String(i).padStart(2, "0");
            const aporte = m >= inicio() ? reserva(String(y)) : 0;
            const pagos = t("gastos").filter(g => g.anual_id && g.fecha.startsWith(m)).reduce((s, g) => s + crc(g), 0);
            // Un mes cerrado cuenta lo pagado; el mes en curso y los que vienen, lo previsto si es más
            const previsto = m >= inicio() ? t("anuales").reduce((s, a) => s + (Number((a.meses || {})[m]) || 0), 0) : 0;
            const gasto = m < mesHoy ? pagos : Math.max(pagos, previsto);
            saldo += aporte - gasto;
            if (String(y) === String(anio)) { meses.push({mes: m, aporte, gasto, previsto, pagos, saldo}); }
          }
        }
        return {lineas, meses, total: lineas.reduce((s, l) => s + l.plan, 0), reserva: reserva(String(anio))};
      });
    }
    function proximosAnuales(cuantos) {
      const r = [];
      t("anuales").forEach(a => Object.entries(a.meses || {}).forEach(([m, v]) => {
        if (!Number(v) || m < mesHoy) { return; }
        const pagado = t("gastos").some(g => g.anual_id === a.id && g.fecha.startsWith(m));
        if (!pagado) { r.push({anual: a, mes: m, monto: Number(v)}); }
      }));
      return r.sort((a, b) => a.mes < b.mes ? -1 : 1).slice(0, cuantos || 3);
    }

    // ---------------------------------------------------------------- Pendientes del mes
    function pendientes(m) {
      return una("pen:" + m, () => {
        const r = [], cubiertas = new Set();
        const pagados = new Set(gastosMes(m).map(g => g.recurrente_id).filter(Boolean));
        t("recurrentes").forEach(x => {
          if (x.activo === 0 || m < inicio() || (x.desde && x.desde > m) || (x.hasta && x.hasta < m)) { return; }
          cubiertas.add(x.categoria_id);
          if (!pagados.has(x.id)) {
            r.push({clave: x.id, titulo: x.descripcion, categoria_id: x.categoria_id, persona_id: x.persona_id, monto: x.monto, moneda: x.moneda,
              forma_pago: x.forma_pago, dia: x.dia ? Math.min(x.dia, MB.diasDelMes(m)) : null, recurrente_id: x.id});
          }
        });
        mes(m).filas.forEach(f => {
          if (!["Deducciones", "Fijos"].includes(f.cat.grupo) || cubiertas.has(f.cat.id) || f.plan <= 0) { return; }
          adultos().forEach(p => {
            if (f.persona[p.id] > 0 && !f.realPersona[p.id]) {
              const usd = montosCategoria(f.cat, m), soloUsd = !usd.colones && usd.dolares;
              r.push({clave: f.cat.id + p.id, titulo: f.cat.nombre, categoria_id: f.cat.id, persona_id: p.id, moneda: soloUsd ? "USD" : "CRC",
                monto: soloUsd ? Math.round(f.persona[p.id] / tc() * 100) / 100 : f.persona[p.id], dia: f.cat.dia ? Math.min(f.cat.dia, MB.diasDelMes(m)) : null});
            }
          });
        });
        return r.map(x => Object.assign(x, {vencido: !!x.dia && (m < mesHoy || (m === mesHoy && x.dia < Number(hoy.slice(8))))}))
          .sort((a, b) => (a.dia || 99) - (b.dia || 99));
      });
    }

    function porApartar(m, pid) {
      /* Lo que a una persona le falta apartar para sus metas en el mes */
      return mes(m).filas.filter(f => f.cat.grupo === "Metas").map(f => ({cat: f.cat, plan: f.persona[pid] || 0, real: f.realPersona[pid] || 0,
        falta: Math.max(0, Math.round((f.persona[pid] || 0) - (f.realPersona[pid] || 0)))}));
    }

    // ---------------------------------------------------------------- Mesadas
    function mesada(pid) {
      const periodos = t("mesadas").filter(x => x.persona_id === pid).sort((a, b) => a.desde < b.desde ? 1 : -1);
      const actual = periodos.find(x => x.desde <= hoy) || periodos[0] || null;
      const movs = actual ? t("mesada_movs").filter(x => x.mesada_id === actual.id).sort((a, b) => a.fecha < b.fecha ? 1 : -1) : [];
      const usado = {gastar: 0, ahorrar: 0, compartir: 0};
      movs.forEach(x => { usado[x.rubro] += x.monto; });
      const meta = t("mesada_metas").find(x => x.persona_id === pid && !x.lograda) || null;
      // Lo ahorrado en todos los períodos desde que se creó la meta ya está sumado en "ahorrado" más lo del período actual
      const ahorrado = meta ? (meta.ahorrado || 0) + usado.ahorrar : 0;
      return {periodos, actual, movs, usado, meta, ahorrado, falta: meta ? Math.max(0, (meta.costo || 0) - ahorrado) : 0,
        sinNombre: actual ? (actual.monto || 0) - (actual.gastar || 0) - (actual.ahorrar || 0) - (actual.compartir || 0) : 0};
    }

    return {t, buscar, ajuste, tc, crc, inicio, personas, adultos, jovenes, categorias, conPapel, repartir, reserva, planCategoria, montosCategoria, planIngreso, ingresosMes,
      gastosMes, realMes, mes, ritmo, porDia, saldoMeta, fondo, proyectos, etapas, porcentajeHoy, mesesPara, serieFondo, habito, mesesHabito, racha, rachaDias,
      anuales, proximosAnuales, pendientes, porApartar, mesada, hoy, mesHoy};
  }

  // ---------------------------------------------------------------- "super 25 mil ayer"
  const PISTAS = {
    carrito: "super supermercado automercado auto mercado masxmenos mas x menos walmart pali maxi pricesmart megasuper perimercado compras fresh market",
    pan: "pan panaderia feria verduras frutas musmanni carniceria", gasolina: "gasolina combustible diesel bomba", auto: "uber didi taxi indriver peaje parqueo",
    bus: "bus tren pasaje", plato: "almuerzo cena restaurante pizza soda mcdonalds kfc comida cafe cafeteria desayuno sushi", rayo: "luz electricidad cnfl ice jasec esph",
    gota: "agua aya", wifi: "internet", telefono: "recarga celular kolbi claro liberty telefono", pastilla: "farmacia medicina medicinas pastillas fischel", salud: "doctor doctora cita dentista examenes laboratorio",
    boleto: "cine concierto netflix spotify entradas juego", camisa: "ropa zapatos tenis camisa", casa: "alquiler", libro: "copias fotocopias libros universidad",
    mochila: "colegio cuaderno", balon: "gimnasio futbol clase curso", jabon: "corte peluqueria champu limpieza detergente", llave: "ferreteria reparacion plomero", fuego: "gas"};
  const FORMAS = {efectivo: "Efectivo", tarjeta: "Tarjeta", sinpe: "Transferencia", transferencia: "Transferencia", "en linea": "En línea"};

  function sugerirCategoria(texto, C) {
    /* Primero lo que la familia ya anotó con esa descripción; después, palabras conocidas */
    const p = MB.plano(texto);
    if (p.length < 3) { return null; }
    const votos = {}, viva = id => { const c = C.buscar("categorias", id); return c && !c.archivada; };
    C.t("gastos").forEach(g => {
      const d = MB.plano(g.descripcion);
      if (!d || !viva(g.categoria_id)) { return; }
      const peso = d === p ? 10 : (d.length > 3 && (d.startsWith(p) || p.startsWith(d))) ? 2 : 0;
      if (peso) { votos[g.categoria_id] = (votos[g.categoria_id] || 0) + peso; }
    });
    const mejor = Object.entries(votos).sort((a, b) => b[1] - a[1])[0];
    if (mejor) { return mejor[0]; }
    const palabras = p.split(/\s+/);
    for (const ic in PISTAS) {
      const claves = PISTAS[ic].split(" ").filter(x => x.length > 2);
      if (palabras.some(w => claves.includes(w))) {
        const c = C.categorias().find(x => x.icono === ic && x.grupo !== "Metas");
        if (c) { return c.id; }
      }
    }
    const porNombre = C.categorias().find(c => c.papel !== "reserva" && MB.plano(c.nombre).split(/[\s,()]+/).some(w => w.length > 3 && palabras.includes(w)));
    return porNombre ? porNombre.id : null;
  }

  function interpretar(texto, C) {
    const r = {};
    let s = " " + String(texto).trim() + " ";
    const quitar = (re, f) => { const m = s.match(re); if (m && f(m) !== false) { s = s.replace(m[0], " "); return true; } return false; };
    // Fecha
    const f = C.hoy;
    quitar(/\s(hoy)\s/i, () => { r.fecha = f; }) || quitar(/\s(anteayer|antier)\s/i, () => { r.fecha = MB.sumarDias(f, -2); }) ||
      quitar(/\s(ayer)\s/i, () => { r.fecha = MB.sumarDias(f, -1); }) ||
      quitar(/\sel (domingo|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado)(?: pasado)?\s/i, m => {
        const d = MB.DIAS.findIndex(x => MB.plano(x) === MB.plano(m[1])), hoyD = MB.aFecha(f).getDay();
        r.fecha = MB.sumarDias(f, -(((hoyD - d + 7) % 7) || 7));
      }) || quitar(/\sel (\d{1,2})(?: de ([a-z]+))?\s/i, m => {
        const mesN = m[2] ? MB.MESES.indexOf(MB.plano(m[2])) + 1 : 0, d = Number(m[1]);
        if (m[2] && !mesN) { return false; }
        let mes = mesN ? f.slice(0, 5) + String(mesN).padStart(2, "0") : f.slice(0, 7);
        let x = mes + "-" + String(d).padStart(2, "0");
        if (x > f) { mes = MB.sumarMeses(mes, mesN ? -12 : -1); x = mes + "-" + String(d).padStart(2, "0"); }
        if (d < 1 || d > MB.diasDelMes(mes)) { return false; }
        r.fecha = x;
      });
    // Monto
    quitar(/\s(₡|\$)?\s?(\d[\d.,]*)\s*(mil(?:es)?|k|mill[oó]n(?:es)?)?(?:\s+(\d{3}))?\s*(colones|d[oó]lares|usd|\$)?(?=\s)/i, m => {
      let n = MB.leerNumero(m[2].replace(/[.,]$/, ""));
      if (isNaN(n) || !n) { return false; }
      const u = MB.plano(m[3]);
      if (u) { n *= u.startsWith("mill") ? 1e6 : 1000; }
      if (m[4]) { if (u && !u.startsWith("mill")) { n += Number(m[4]); } else { return false; } }
      r.monto = n;
      r.moneda = m[1] === "$" || (m[5] && !/^col/i.test(m[5])) ? "USD" : "CRC";
    });
    // Forma de pago y persona
    for (const k in FORMAS) { if (quitar(new RegExp("\\s(?:con |en |por )?" + k + "(?=\\s)", "i"), () => { r.forma_pago = FORMAS[k]; })) { break; } }
    const plan = () => MB.plano(s);
    for (const p of C.adultos()) {
      const n = MB.plano(p.nombre).split(" ")[0];
      const m = (" " + plan() + " ").match(new RegExp("\\s(?:(?:lo |la )?pago )" + n + "(?=\\s)|\\s" + n + " pago(?=\\s)"));
      if (m) { r.persona_id = p.id; const i = MB.plano(s).length ? s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().indexOf(m[0].trim()) : -1;
        if (i >= 0) { s = s.normalize("NFC"); s = s.slice(0, i) + s.slice(i + m[0].trim().length); } break; }
    }
    s = s.replace(/\s+/g, " ").trim().replace(/^(de|en|por|para)\s+|\s+(de|en|por|para)$/gi, "");
    if (s) { r.descripcion = MB.mayuscula(s); r.categoria_id = sugerirCategoria(s, C) || undefined; }
    return r;
  }

  MB.GRUPOS = GRUPOS; MB.Calculo = Calculo; MB.interpretar = interpretar; MB.sugerirCategoria = sugerirCategoria;
})(typeof module !== "undefined" && module.exports ? (globalThis.MB = require("./nucleo.js")) : MB);
if (typeof module !== "undefined" && module.exports) { module.exports = globalThis.MB; }
