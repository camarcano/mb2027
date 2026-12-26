/* Pantallas principales: Hoy, Registro, Presupuesto, Categoría y Apartar. Cada vista recibe sus parámetros y devuelve un nodo. */
(function (MB) {
  "use strict";
  const {h, svg, icono, colones} = MB, A = MB.A, V = MB.vistas;
  const ir = r => { location.hash = r; };
  const suma = (l, f) => l.reduce((s, x) => s + f(x), 0);

  // ---------------------------------------------------------------- Hoy
  function tira(C, m) {
    /* La tira del mes: una barra por día. Lo que falta del mes se ve como la altura que da por día. */
    const d = C.porDia(m), r = C.ritmo(m), alto = 74, an = 340, paso = an / d.length, ideal = r.plan / r.dias;
    const tope = Math.max(ideal * 2, 1), y = v => Math.min(1, v / tope) * (alto - 20);
    const s = svg("svg", {viewBox: `0 0 ${an} ${alto}`, class: "tira", role: "img", "aria-label": "Gasto variable de cada día del mes"});
    d.forEach((v, i) => {
      const dia = i + 1, f = m + "-" + String(dia).padStart(2, "0"), futuro = f > C.hoy, x = i * paso + 1, w = paso - 2;
      const a = futuro ? y(Math.min(r.porDia, tope)) : y(v), minimo = Math.max(a, 2);
      s.append(svg("rect", {x, y: alto - 16 - minimo, width: w, height: minimo, rx: Math.min(2, w / 2), class: futuro ? "t-futuro" : f === C.hoy ? "t-hoy" : v > ideal * 1.5 ? "t-alto" : "t-dia"}));
      if (v > tope) { s.append(svg("rect", {x, y: 5, width: w, height: 2, class: "t-corte"})); }
      if (dia === 1 || dia % 5 === 0 && d.length - dia > 1 || dia === d.length || f === C.hoy) {
        if (f === C.hoy || Math.abs(dia - Number(C.hoy.slice(8))) > 1 || m !== C.mesHoy) { s.append(svg("text", {x: x + w / 2, y: alto - 3, "text-anchor": "middle", class: "t-num" + (f === C.hoy ? " t-num--hoy" : "")}, String(dia))); }
      }
      if (!futuro) { s.append(svg("rect", {x: x - 1, y: 0, width: paso, height: alto, fill: "transparent", "al-click": () => ir("#/registro?dia=" + f)})); }
    });
    s.append(svg("line", {x1: 0, x2: an, y1: alto - 16 - y(ideal), y2: alto - 16 - y(ideal), class: "t-ideal"}));
    return s;
  }

  V.hoy = function () {
    const C = A.C(), m = C.mesHoy, r = C.ritmo(m), M = C.mes(m), hb = C.habito(m), rd = C.rachaDias();
    const hoyQueda = r.porDia - r.gastadoHoy, joven = A.usuario() && A.usuario().rol === "joven", yo = MB.yo();
    const avisos = [];
    const ayer = MB.sumarDias(C.hoy, -1), yaEmpezo = C.t("gastos").length > 0;
    if (yaEmpezo && !joven && m >= C.inicio()) {
      const huecos = [];
      for (let i = 1; i <= 5; i++) { const f = MB.sumarDias(C.hoy, -i); if (!C.habito(f.slice(0, 7)).dias.has(f) && C.t("gastos").some(g => g.fecha < f)) { huecos.push(f); } }
      if (huecos.length) {
        const f = huecos[0];
        avisos.push(h("div", {clase: "nota-aviso"}, h("p", null, h("b", {texto: f === ayer ? "Ayer quedó sin anotar" : MB.nombreDia(f) + " quedó sin anotar"}), huecos.length > 1 ? " y hay " + (huecos.length - 1) + (huecos.length > 2 ? " días más" : " día más") : ""),
          h("div", {clase: "botones botones--inicio"}, h("button", {type: "button", clase: "boton boton--segundo", texto: "Anotar", "al-click": () => MB.anotar({fecha: f})}),
            h("button", {type: "button", clase: "boton boton--segundo", texto: "No hubo gastos", "al-click": () => MB.sinGastos(f)}))));
      }
    }
    const sinCat = C.gastosMes(m).filter(g => !C.buscar("categorias", g.categoria_id));
    if (sinCat.length && !joven) { avisos.push(h("a", {clase: "nota-aviso", href: "#/registro?sin=1"}, h("p", null, h("b", {texto: sinCat.length === 1 ? "Hay un gasto sin categoría" : "Hay " + sinCat.length + " gastos sin categoría"}), " y no cuenta en el plan."))); }
    const pen = C.pendientes(m), falta = yo && !joven ? suma(C.porApartar(m, yo.id), x => x.falta) : 0;
    const anu = C.proximosAnuales(2).filter(x => x.mes <= MB.sumarMeses(m, 2));
    const ultimos = C.t("gastos").slice().sort((a, b) => a.fecha === b.fecha ? b.editado - a.editado : a.fecha < b.fecha ? 1 : -1).slice(0, 5);
    const et = C.etapas(), fo = C.fondo();

    return h("div", {clase: "vista"},
      h("section", {clase: "portada"},
        r.plan ? [h("p", {clase: "portada__frase", texto: hoyQueda >= 0 ? "Hoy quedan" : "Hoy se pasaron"}), h("p", {clase: "portada__cifra", texto: colones(Math.abs(hoyQueda))}),
          h("p", {clase: "portada__pie"}, r.queda >= 0 ? [h("b", {texto: colones(r.queda)}), " en gastos variables para ", r.faltan === 1 ? "el último día" : r.faltan + " días", " de " + MB.MESES[Number(m.slice(5)) - 1]] :
            ["Los gastos variables van ", h("b", {texto: colones(-r.queda)}), " por encima del plan de " + MB.MESES[Number(m.slice(5)) - 1]])] :
          [h("p", {clase: "portada__frase", texto: "Gastos variables de " + MB.nombreMes(m, false).toLowerCase()}), h("p", {clase: "portada__cifra", texto: colones(r.real)})],
        tira(C, m)),
      m < C.inicio() ? h("div", {clase: "nota-aviso nota-aviso--bien"}, h("p", null, h("b", {texto: "El plan empieza en " + MB.nombreMes(C.inicio()).toLowerCase() + ". "}), "Mientras tanto pueden practicar: lo que anoten queda en su mes."),
        h("div", {clase: "botones botones--inicio"}, h("a", {clase: "boton boton--segundo", href: "#/presupuesto?mes=" + C.inicio(), texto: "Ver el plan"}))) : null,
      avisos,
      !yaEmpezo && !joven && m >= C.inicio() ? h("div", {clase: "nota-aviso nota-aviso--bien"}, h("p", null, h("b", {texto: "Anoten el primer gasto. "}), "Con el botón + toma menos de diez segundos: monto, categoría y listo.")) : null,
      !yaEmpezo ? null : h("div", {clase: "cifras"},
        h("a", {href: "#/habitos"}, h("b", {texto: rd.dias + (rd.dias === 1 ? " día" : " días")}), h("span", {texto: "seguidos anotando"})),
        h("a", {href: "#/plan"}, h("b", {texto: fo.meses.toFixed(1).replace(".", ",") + " meses"}), h("span", {texto: et.actual ? "de colchón, etapa " + et.actual : "de colchón"}))),
      falta > 0 ? h("a", {clase: "enlace-fila", href: "#/apartar"}, h("span", {clase: "ficha", "data-grupo": "Metas"}, icono("escudo")), h("span", {clase: "enlace-fila__texto"}, h("b", {texto: "Ahorro primero"}), h("small", {texto: "Este mes falta apartar"})), h("b", {clase: "num", texto: colones(falta)}), icono("sigue", 18)) : null,
      pen.length ? MB.seccion("Por pagar", {texto: "Los que se repiten", ruta: "#/recurrentes"}, listaPendientes(C, pen, 4)) : null,
      anu.length ? MB.seccion("Se acerca", {texto: "Gastos anuales", ruta: "#/anuales"}, h("div", {clase: "lista"}, anu.map(x => h("button", {type: "button", clase: "gasto", "al-click": () => MB.anotar({anual_id: x.anual.id, monto: x.monto, descripcion: x.anual.concepto, persona_id: x.anual.persona_id})}, h("span", {clase: "ficha", "data-grupo": "Reservas"}, icono("calendario")),
        h("span", {clase: "gasto__texto"}, h("b", {texto: x.anual.concepto}), h("small", {texto: x.mes === m ? "Este mes, del fondo anual" : MB.nombreMes(x.mes, false) + ", del fondo anual"})), h("span", {clase: "gasto__monto", texto: colones(x.monto)}))))) : null,
      ultimos.length ? MB.seccion("Lo último", {texto: "Ver todo", ruta: "#/registro"}, h("div", {clase: "lista"}, ultimos.map(g => MB.filaGasto(g, C, true)))) : null,
      hb.sinAnotar === 0 || rd.hoy || joven || !yaEmpezo ? null : h("button", {type: "button", clase: "enlace centro", texto: "Hoy no hubo gastos", "al-click": () => MB.sinGastos(C.hoy)}));
  };
  MB.sinGastos = f => {
    const C = A.C(), x = C.habito(f.slice(0, 7)).fila, previos = x.sin_gasto || [];
    A.guardar("habitos", {id: f.slice(0, 7), sin_gasto: previos.concat(f)});
    MB.avisar(MB.nombreDia(f) + ": día sin gastos", {texto: "Deshacer", hacer: () => A.guardar("habitos", {id: f.slice(0, 7), sin_gasto: previos})});
  };

  function listaPendientes(C, pen, tope) {
    const caja = h("div", {clase: "lista"});
    const pintar = todos => caja.replaceChildren(...(todos ? pen : pen.slice(0, tope)).map(x => {
      const c = C.buscar("categorias", x.categoria_id), p = C.buscar("personas", x.persona_id);
      return h("div", {clase: "pendiente"}, h("button", {type: "button", clase: "gasto", "al-click": () => MB.anotar(datosPendiente(x))}, MB.iconoCat(c),
        h("span", {clase: "gasto__texto"}, h("b", {texto: x.titulo}), h("small", {clase: x.vencido ? "mal" : ""}, p ? h("i", {clase: "punto", "data-color": p.color}) : null, p ? p.corto : "", x.dia ? (p ? ", " : "") + (x.vencido ? "tocaba el " : "el ") + x.dia : "")),
        h("span", {clase: "gasto__monto", texto: x.monto ? MB.dinero(x.monto, x.moneda) : ""})),
        h("button", {type: "button", clase: "redondo redondo--listo", "aria-label": "Ya se pagó: " + x.titulo + (p ? ", " + p.corto : ""), "al-click": () => pagar(x)}, icono("ok")));
    }), pen.length > tope && !todos ? h("button", {type: "button", clase: "enlace centro", texto: "Ver los " + pen.length, "al-click": () => pintar(true)}) : "");
    pintar(false);
    return caja;
  }
  const datosPendiente = x => ({descripcion: x.titulo, categoria_id: x.categoria_id, persona_id: x.persona_id, monto: x.monto, moneda: x.moneda, recurrente_id: x.recurrente_id || null, forma_pago: x.forma_pago || MB.recordar.leer("forma") || "Transferencia"});
  function pagar(x) {
    const C = A.C();
    if (!x.monto || !C.buscar("personas", x.persona_id)) { return MB.anotar(datosPendiente(x)); }
    try {
      const g = A.guardar("gastos", Object.assign(datosPendiente(x), {fecha: C.hoy, tc: x.moneda === "USD" ? C.tc() : null}));
      MB.avisar("Anotado: " + x.titulo + ", " + MB.dinero(x.monto, x.moneda), {texto: "Deshacer", hacer: () => A.borrar("gastos", g.id)});
    } catch (e) { MB.avisar(e.message); }
  }
  MB.listaPendientes = listaPendientes;

  // ---------------------------------------------------------------- Registro
  const filtro = {q: "", categoria: "", persona: "", forma: ""};
  V.registro = function (p) {
    const C = A.C(), m = p.dia ? p.dia.slice(0, 7) : p.mes || C.mesHoy;
    const lista = h("div"), resumen = h("p", {clase: "resumen", "aria-live": "polite"});
    const activos = () => [filtro.categoria, filtro.persona, filtro.forma].filter(Boolean).length;
    let vistos = [];
    function pintar() {
      const q = MB.plano(filtro.q), D = A.C();
      let l = q ? D.t("gastos") : D.gastosMes(m);
      if (p.dia && !q) { l = l.filter(g => g.fecha === p.dia); }
      if (p.sin) { l = l.filter(g => !D.buscar("categorias", g.categoria_id)); }
      l = l.filter(g => (!filtro.categoria || g.categoria_id === filtro.categoria) && (!filtro.persona || g.persona_id === filtro.persona) && (!filtro.forma || g.forma_pago === filtro.forma) &&
        (!q || MB.plano(g.descripcion + " " + (g.nota || "") + " " + ((D.buscar("categorias", g.categoria_id) || {}).nombre || "") + " " + g.monto).includes(q)));
      l = l.slice().sort((a, b) => a.fecha === b.fecha ? b.editado - a.editado : a.fecha < b.fecha ? 1 : -1);
      vistos = l;
      resumen.textContent = l.length ? l.length + (l.length === 1 ? " gasto, " : " gastos, ") + colones(suma(l, D.crc)) + (q ? " en todos los meses" : "") : "";
      const dias = new Map();
      l.slice(0, 400).forEach(g => { if (!dias.has(g.fecha)) { dias.set(g.fecha, []); } dias.get(g.fecha).push(g); });
      lista.replaceChildren(...(l.length ? Array.from(dias, ([f, gs]) => h("section", {clase: "dia"}, h("h3", null, h("span", {texto: MB.nombreDia(f)}), h("span", {clase: "num", texto: colones(suma(gs, D.crc))})), h("div", {clase: "lista"}, gs.map(g => MB.filaGasto(g, D))))) :
        [q || activos() || p.sin ? MB.vacio("Ningún gasto coincide.", "Quitar filtros", () => { Object.assign(filtro, {q: "", categoria: "", persona: "", forma: ""}); if (p.sin) { ir("#/registro"); } else { MB.repintar(); } }) :
          MB.vacio(p.dia ? "Ese día no tiene gastos anotados." : "En " + MB.nombreMes(m).toLowerCase() + " todavía no hay gastos anotados.", "Anotar gasto", () => MB.anotar(p.dia ? {fecha: p.dia} : {}))]));
    }
    pintar();
    const campo = h("input", {clase: "campo", type: "search", placeholder: "Buscar en todo lo anotado", "aria-label": "Buscar gastos", valor: filtro.q, "al-input": e => { filtro.q = e.target.value; pintar(); }});
    return h("div", {clase: "vista"}, p.dia ? h("div", {clase: "mes"}, h("a", {clase: "enlace", href: "#/registro?mes=" + m, texto: "Ver todo " + MB.nombreMes(m, false).toLowerCase()})) : MB.selectorMes(m, x => ir("#/registro?mes=" + x)),
      h("div", {clase: "buscador"}, campo, h("button", {type: "button", clase: "boton boton--segundo", texto: activos() ? "Filtros (" + activos() + ")" : "Filtrar", "al-click": () =>
        MB.formulario("Filtrar", [{id: "categoria", etiqueta: "Categoría", tipo: "categoria", vacio: "Todas"}, {id: "persona", etiqueta: "Pagado por", tipo: "persona", vacio: "Todos"}, {id: "forma", etiqueta: "Forma de pago", tipo: "opcion", vacio: "Todas", opciones: MB.FORMAS.map(x => [x, x])}], filtro,
          r => { Object.assign(filtro, {categoria: r.categoria || "", persona: r.persona || "", forma: r.forma || ""}); MB.repintar(); }, {boton: "Ver"})})),
      h("div", {clase: "resumen-fila"}, resumen, h("button", {type: "button", clase: "enlace", texto: "Llevar al libro", "al-click": () => MB.llevarAlLibro(vistos)})), lista);
  };

  // ---------------------------------------------------------------- Presupuesto (de la casa o de una persona)
  V.presupuesto = function (p) {
    const C = A.C(), m = p.mes || C.mesHoy, M = C.mes(m), quien = p.quien || "casa", per = C.buscar("personas", quien);
    const hacia = o => ir("#/presupuesto?" + new URLSearchParams(Object.assign({mes: m, quien}, o)));
    const plan = f => per ? f.persona[per.id] || 0 : f.plan, real = f => per ? f.realPersona[per.id] || 0 : f.real;
    const ingreso = per ? M.ingreso.persona[per.id] || 0 : M.ingreso.total;
    const obligaciones = suma(M.grupos.slice(0, 3), g => suma(g.filas, plan)), gastado = suma(M.grupos.slice(0, 3), g => suma(g.filas, real));
    const apartar = suma(M.grupos[4].filas, plan), apartado = suma(M.grupos[4].filas, real), reserva = suma(M.grupos[3].filas, plan);
    const saldo = ingreso - obligaciones - reserva - apartar;
    return h("div", {clase: "vista"}, MB.selectorMes(m, x => hacia({mes: x})),
      MB.pestanas([["casa", "La casa"]].concat(C.adultos().map(x => [x.id, x.corto || x.nombre])), quien, x => hacia({quien: x}), "Ver el presupuesto de"),
      m < C.inicio() ? h("a", {clase: "nota-aviso nota-aviso--bien", href: "#/presupuesto?mes=" + C.inicio(), texto: "El plan empieza en " + MB.nombreMes(C.inicio()).toLowerCase() + ". Tocar para verlo."}) : null,
      h("section", {clase: "cuadro"},
        h("dl", {clase: "reparto"},
          h("div", null, h("dt", {texto: "Ingreso del mes"}), h("dd", null, h("a", {href: "#/ingresos?mes=" + m, texto: colones(ingreso)}))),
          h("div", null, h("dt", null, per ? "Me toca cubrir" : "Gastos de la casa", h("small", {texto: "Van " + colones(gastado)})), h("dd", {texto: colones(obligaciones)}), MB.barra(gastado, obligaciones)),
          h("div", null, h("dt", null, "Fondo de gastos anuales"), h("dd", {texto: colones(reserva)})),
          h("div", null, h("dt", null, per ? "Me toca apartar" : "Para las metas", h("small", {texto: "Van " + colones(apartado)})), h("dd", {texto: colones(apartar)}), MB.barra(apartado, apartar, true)),
          h("div", {clase: "reparto__saldo"}, h("dt", {texto: Math.abs(saldo) < 1 ? "Cada colón con su lugar" : saldo > 0 ? "Sin destino todavía" : "Falta para cubrir el mes"}), h("dd", {clase: saldo < -0.5 ? "mal" : "", texto: colones(saldo)}))),
        per && apartar - apartado > 0.5 && m === C.mesHoy ? h("a", {clase: "boton", href: "#/apartar?quien=" + per.id, texto: "Apartar lo del mes"}) : null),
      M.grupos.map(g => {
        const fs = g.filas.filter(f => plan(f) || real(f) || !per);
        if (!fs.length) { return null; }
        const meta = g.grupo === "Metas";
        return h("section", {clase: "seccion"}, h("div", {clase: "seccion__cabeza"}, h("h2", {texto: g.grupo}), h("span", {clase: "num tenue", texto: g.grupo === "Reservas" ? colones(suma(fs, plan)) : colones(suma(fs, real)) + " de " + colones(suma(fs, plan))})),
          h("div", {clase: "lista"}, fs.map(f => {
            const q = plan(f) - real(f), esReserva = f.cat.papel === "reserva";
            return h("a", {clase: "renglon", href: esReserva ? "#/anuales" : "#/categoria?id=" + f.cat.id + "&mes=" + m}, MB.iconoCat(f.cat),
              h("span", {clase: "renglon__cuerpo"}, h("span", {clase: "renglon__linea"}, h("b", {texto: f.cat.nombre}), h("span", {clase: "num", texto: colones(esReserva ? plan(f) : real(f))})), esReserva ? null : MB.barra(real(f), plan(f), meta),
                h("small", {clase: !meta && q < -0.5 ? "mal" : "", texto: esReserva ? "Se aparta cada mes para los gastos del año" : !plan(f) && !real(f) ? "Sin plan este mes" : meta ? (q > 0.5 ? "Falta apartar " + colones(q) : "Listo") : q >= -0.5 ? "Quedan " + colones(q) + " de " + colones(plan(f)) : "Se pasó " + colones(-q) + " de " + colones(plan(f))})));
          })));
      }),
      M.sinCategoria ? h("a", {clase: "nota-aviso", href: "#/registro?sin=1&mes=" + m, texto: "Hay gastos sin categoría este mes."}) : null,
      A.puede("categorias") ? h("a", {clase: "enlace centro", href: "#/categorias", texto: "Ordenar o agregar categorías"}) : null);
  };

  MB.editarPlan = function (cat, m) {
    const C = A.C(), v = C.montosCategoria(cat, m);
    MB.formulario("Plan de " + cat.nombre, [
      {id: "colones", etiqueta: "Colones al mes", tipo: "monto", min: 0}, {id: "dolares", etiqueta: "Dólares al mes", tipo: "monto", min: 0, ayuda: "Si una parte se paga en dólares. Se suman los dos."},
      {id: "modo", etiqueta: "Desde cuándo", tipo: "opcion", opciones: [["desde", "Desde " + MB.nombreMes(m).toLowerCase() + " en adelante"], ["solo", "Solo en " + MB.nombreMes(m).toLowerCase()]]}],
    {colones: v.colones || 0, dolares: v.dolares || 0, modo: v.modo === "solo" ? "solo" : "desde"}, r => {
      const todos = C.t("presupuestos").filter(x => x.categoria_id === cat.id && x.mes === m), mismo = todos.find(x => x.modo === r.modo);
      const l = [["presupuestos", {id: mismo ? mismo.id : MB.nuevoId(), categoria_id: cat.id, mes: m, modo: r.modo, colones: r.colones || 0, dolares: r.dolares || 0}]];
      if (r.modo === "desde") { todos.filter(x => x.modo === "solo").forEach(x => l.push(["presupuestos", {id: x.id, borrado: 1}])); }
      A.guardarVarios(l);
      const t = A.C().mes(m).total;
      setTimeout(() => MB.avisar(t >= 0 ? "Plan guardado. Quedan " + colones(t) + " para las metas." : "Plan guardado, pero faltan " + colones(-t) + " para cubrir el mes."), 50);
    });
  };

  V.categoria = function (p) {
    const C = A.C(), cat = C.buscar("categorias", p.id), m = p.mes || C.mesHoy;
    if (!cat) { return MB.vacio("Esa categoría ya no existe.", "Ver el presupuesto", () => ir("#/presupuesto")); }
    const meses = Array.from({length: 12}, (_, i) => MB.sumarMeses(m, i - 11)), F = x => C.mes(x).filas.find(f => f.cat.id === cat.id), f = F(m), meta = cat.grupo === "Metas";
    const datos = meses.map(x => { const y = F(x); return {nombre: MB.mesCorto(x).slice(0, 1), valor: y ? y.real : 0, plan: y && x >= C.inicio() ? y.plan : 0, resaltar: x === m, detalle: [MB.nombreMes(x), "Real " + colones(y ? y.real : 0), "Plan " + colones(y ? y.plan : 0)]}; });
    const gs = C.gastosMes(m).filter(g => g.categoria_id === cat.id).sort((a, b) => a.fecha < b.fecha ? 1 : -1);
    const conDatos = datos.slice(0, 11).filter(d => d.valor > 0);
    return h("div", {clase: "vista"}, MB.selectorMes(m, x => ir("#/categoria?id=" + cat.id + "&mes=" + x)),
      h("section", {clase: "cuadro"}, h("div", {clase: "titulo-cat"}, MB.iconoCat(cat, "ficha--grande"), h("div", null, h("h2", {texto: cat.nombre}), cat.para ? h("p", {clase: "tenue", texto: cat.para}) : null)),
        f ? [h("p", {clase: "cifra-media", texto: colones(f.real)}), MB.barra(f.real, f.plan, meta), h("p", {clase: "tenue", texto: "Plan " + colones(f.plan) + (meta ? "" : f.queda >= 0 ? ", quedan " + colones(f.queda) : ", se pasó " + colones(-f.queda))}),
          h("div", {clase: "partes-personas"}, C.adultos().filter(x => f.persona[x.id] || f.realPersona[x.id]).map(x => h("span", null, h("i", {clase: "punto", "data-color": x.color}), x.corto + ": " + colones(f.realPersona[x.id] || 0) + " de " + colones(f.persona[x.id] || 0))))] : h("p", {texto: "Está archivada."}),
        meta ? h("p", null, "Saldo de todo lo apartado: ", h("b", {texto: colones(C.saldoMeta(cat.id))})) : null,
        A.puede("categorias") && f ? h("div", {clase: "botones botones--inicio"}, h("button", {type: "button", clase: "boton", texto: meta ? "Apartar" : "Anotar", "al-click": () => MB.anotar({categoria_id: cat.id})}),
          meta ? h("button", {type: "button", clase: "boton boton--segundo", texto: "Anotar retiro", "al-click": () => MB.retiro({categoria_id: cat.id})}) : h("button", {type: "button", clase: "boton boton--segundo", texto: "Cambiar el plan", "al-click": () => MB.editarPlan(cat, m)})) : null),
      MB.seccion("Doce meses", null, MB.columnas(datos, {etiqueta: "Gasto real y plan de " + cat.nombre + " en doce meses"}), h("p", {clase: "leyenda"}, h("span", null, h("i", {clase: "marca marca--col"}), "Real"), h("span", null, h("i", {clase: "marca marca--plan"}), "Plan")),
        conDatos.length > 1 ? h("p", {clase: "tenue", texto: "En los meses anteriores con datos, el promedio es " + colones(suma(conDatos, d => d.valor) / conDatos.length) + "."}) : null),
      MB.seccion(MB.nombreMes(m), null, gs.length ? h("div", {clase: "lista"}, gs.map(g => MB.filaGasto(g, C, true))) : h("p", {clase: "tenue", texto: "Sin nada anotado."})));
  };

  // ---------------------------------------------------------------- Apartar: ahorro primero
  V.apartar = function (p) {
    const C = A.C(), m = C.mesHoy, yo = C.buscar("personas", p.quien) || MB.yo() || C.adultos()[0];
    if (!yo) { return MB.vacio("Primero hay que agregar a las personas de la casa.", "Personas", () => ir("#/personas")); }
    if (m < C.inicio()) { return MB.vacio("El plan empieza en " + MB.nombreMes(C.inicio()).toLowerCase() + ". Ese día de pago aparece aquí cuánto apartar para cada meta.", "Ver el plan", () => ir("#/presupuesto?mes=" + C.inicio())); }
    const quien = yo.rol === "adulto" ? yo : C.adultos()[0], l = C.porApartar(m, quien.id), falta = suma(l, x => x.falta), hb = C.habito(m).fila;
    const entradas = l.map(x => ({x, e: h("input", {clase: "campo num", inputmode: "decimal", "aria-label": "Monto para " + x.cat.nombre, valor: MB.miles(x.falta), "al-input": () => total(), "al-blur": ev => { const n = MB.leerNumero(ev.target.value); if (!isNaN(n)) { ev.target.value = MB.miles(n); } }})}));
    const tot = h("b", {clase: "num"}), leer = e => { const n = MB.leerNumero(e.value || "0"); return isNaN(n) ? 0 : Math.max(0, n); };
    const total = () => { tot.textContent = colones(suma(entradas, y => leer(y.e))); };
    total();
    const marcar = () => A.guardar("habitos", {id: m, aparto: Object.assign({}, hb.aparto, {[quien.id]: true})});
    return h("div", {clase: "vista"}, MB.pestanas(C.adultos().map(x => [x.id, x.corto || x.nombre]), quien.id, x => ir("#/apartar?quien=" + x), "Quién aparta"),
      h("section", {clase: "cuadro"}, h("h2", {texto: "Cada parte a su lugar"}), h("p", {clase: "tenue", texto: falta > 0 ? "Lo que toca apartar en " + MB.nombreMes(m).toLowerCase() + ". Pueden ajustar los montos antes de anotarlos." : "Lo de " + MB.nombreMes(m).toLowerCase() + " ya está apartado."}),
        h("div", {clase: "lista"}, entradas.map(y => h("div", {clase: "apartar"}, MB.iconoCat(y.x.cat), h("span", null, h("b", {texto: y.x.cat.nombre}), h("small", {texto: y.x.real ? "Van " + colones(y.x.real) + " de " + colones(y.x.plan) : "Plan " + colones(y.x.plan)})), y.e))),
        h("div", {clase: "total"}, h("span", {texto: "Total"}), tot),
        h("button", {type: "button", clase: "boton", texto: "Anotar lo apartado", "al-click": () => {
          const lista = entradas.filter(y => leer(y.e) > 0).map(y => ["gastos", {fecha: C.hoy, descripcion: "", categoria_id: y.x.cat.id, persona_id: quien.id, monto: leer(y.e), moneda: "CRC", forma_pago: "Transferencia"}]);
          if (!lista.length && falta > 0) { return MB.avisar("Escriban al menos un monto"); }
          try {
            const g = A.guardarVarios(lista); marcar();
            MB.avisar("Apartado. " + (quien.corto || quien.nombre) + " ya cumplió este mes.", {texto: "Deshacer", hacer: () => { A.borrar("gastos", g.map(z => z.id)); A.guardar("habitos", {id: m, aparto: hb.aparto || {}}); }});
            ir("#/hoy");
          } catch (e) { MB.avisar(e.message); }
        }})));
  };
})(MB);
