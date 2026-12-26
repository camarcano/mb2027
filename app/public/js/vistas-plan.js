/* Pantallas del plan: Plan, Gastos anuales, Ingresos, Los que se repiten, Hábitos, Reunión, Mesadas e Informes. */
(function (MB) {
  "use strict";
  const {h, icono, colones} = MB, A = MB.A, V = MB.vistas;
  const ir = r => { location.hash = r; };
  const suma = (l, f) => l.reduce((s, x) => s + f(x), 0);
  const ETAPAS = [
    ["Empezar bien", "Un mes completo: anotar, apartar, reunirse y no tocar el fondo.", ["Anotar cada gasto el mismo día.", "El día de pago, repartir el dinero disponible: cada parte a su lugar.", "Último domingo: reunión de 20 minutos."]],
    ["Colchón de 1 mes", "Un mes de gasto esencial guardado.", ["Confirmar que la semilla está apartada.", "Guardar el fondo en un lugar seguro, apartado del gasto diario.", "Celebrar el primer colchón."]],
    ["Colchón de 3 meses", "La meta de la etapa 3, según la porción que escogieron.", ["Anotar cada retiro del fondo, si lo hay.", "Cuando llegue un ingreso extraordinario, repartirlo ese día.", "Subir la porción de la meta si quieren llegar antes."]],
    ["Colchón de 6 meses y pensión", "Seis meses de gasto esencial y el aporte a la pensión.", ["Desde aquí cambia el reparto: revisar que sume 100 %.", "Pedir en la CCSS las cuotas registradas.", "Aportar a la pensión todos los meses, igual que al fondo."]],
    ["Proyectos en familia", "Las metas de bienestar pagadas o apartadas, sin deuda.", ["Poner monto y mes a cada proyecto.", "Decidir el auto en la reunión.", "Apartar cada mes lo que pide cada proyecto."]]];
  const tiempo = n => n === null ? "Con el plan de hoy no se alcanza; revisen el reparto" : n === 0 ? "Cumplida" : n === 1 ? "Con el plan, falta 1 mes" : "Con el plan, faltan " + n + " meses";

  V.plan = function () {
    const C = A.C(), et = C.etapas(), f = C.fondo(), n = et.actual, anio = C.mesHoy < C.inicio() ? C.inicio().slice(0, 4) : C.mesHoy.slice(0, 4), puede = A.puede("categorias");
    const metas = C.categorias("Metas"), s = k => suma(metas, c => Number(c[k]) || 0);
    const aviso = k => Math.abs(s(k) - 1) > 0.0001;
    const serie = C.serieFondo(anio), conSerie = serie.filter(x => x.valor !== null).length > 1;
    return h("div", {clase: "vista"},
      h("section", {clase: "cuadro"}, h("h2", {texto: n ? "Etapa " + n + ": " + ETAPAS[n - 1][0] : "Las cinco etapas están cumplidas"}),
        n ? h("ul", {clase: "pasos"}, ETAPAS[n - 1][2].map(x => h("li", {texto: x}))) : h("p", {texto: "Toca mantener los hábitos y revisar el reparto una vez al año."})),
      h("ol", {clase: "etapas"}, ETAPAS.map((e, i) => {
        const obj = et.objetivo[i];
        return h("li", {clase: et.lograda[i] ? "lograda" : i + 1 === n ? "actual" : ""}, h("span", {clase: "etapas__n"}, et.lograda[i] ? icono("ok", 18) : String(i + 1)), h("div", null, h("b", {texto: e[0]}), h("small", {texto: e[1]}),
          obj ? [MB.barra(Math.min(f.saldo, obj), obj, true), h("small", {texto: colones(obj) + ". " + tiempo(C.mesesPara(obj))})] : null));
      })),
      MB.seccion("Fondo de emergencia", puede ? {texto: "Ajustar", hacer: ajustarFondo} : null,
        h("p", {clase: "cifra-media", texto: colones(f.saldo)}), h("p", {clase: "tenue", texto: "Equivale a " + f.meses.toFixed(1).replace(".", ",") + " meses de gasto esencial (" + colones(f.esencial) + " al mes)."}),
        conSerie ? MB.linea(serie.map(x => ({nombre: MB.mesCorto(x.mes).slice(0, 1), valor: x.valor, detalle: [MB.nombreMes(x.mes), colones(x.valor || 0)]})), {etiqueta: "Saldo del fondo de emergencia en " + anio, metas: [{valor: f.meta3, nombre: "Meta de la etapa 3"}]}) : null,
        puede && f.cat ? h("div", {clase: "botones botones--inicio"}, h("a", {clase: "boton", href: "#/apartar", texto: "Apartar"}), h("button", {type: "button", clase: "boton boton--segundo", texto: "Anotar retiro", "al-click": () => MB.retiro({categoria_id: f.cat.id})})) : null,
        C.t("retiros").length ? h("div", {clase: "lista"}, C.t("retiros").slice().sort((a, b) => a.fecha < b.fecha ? 1 : -1).slice(0, 8).map(r => h("button", {type: "button", clase: "gasto", "al-click": () => MB.retiro(r)}, MB.iconoCat(C.buscar("categorias", r.categoria_id)), h("span", {clase: "gasto__texto"}, h("b", {texto: r.motivo || "Retiro"}), h("small", {texto: MB.fechaCorta(r.fecha) + ", " + ((C.buscar("categorias", r.categoria_id) || {}).nombre || "")})), h("span", {clase: "gasto__monto mal", texto: colones(-r.monto)})))) : null),
      MB.seccion("Reparto del dinero disponible", puede ? {texto: "Cambiar", hacer: cambiarReparto} : null,
        h("div", {clase: "tabla-caja"}, h("table", null, h("thead", null, h("tr", null, h("th", {texto: "Meta"}), h("th", {clase: n && n < 4 ? "vale" : "", texto: "Etapas 1 a 3"}), h("th", {clase: !n || n >= 4 ? "vale" : "", texto: "Desde la 4"}), h("th", {texto: "Saldo"}))),
          h("tbody", null, metas.map(c => h("tr", null, h("th", null, h("a", {href: "#/categoria?id=" + c.id, texto: c.nombre})), h("td", {texto: MB.porciento(c.pct_a || 0)}), h("td", {texto: MB.porciento(c.pct_b || 0)}), h("td", {texto: colones(C.saldoMeta(c.id))})))))),
        aviso("pct_a") || aviso("pct_b") ? h("p", {clase: "mal", texto: "Las columnas deben sumar 100 %: hoy suman " + MB.porciento(s("pct_a")) + " y " + MB.porciento(s("pct_b")) + "."}) : null),
      MB.seccion("Proyectos de la familia", puede ? {texto: "Agregar", hacer: () => proyecto({})} : null,
        C.proyectos().length ? h("div", {clase: "lista"}, C.proyectos().map(x => h("button", {type: "button", clase: "renglon", "al-click": () => proyecto(x.proyecto)}, h("span", {clase: "ficha", "data-grupo": "Metas"}, icono("bandera")), h("span", {clase: "renglon__cuerpo"},
          h("span", {clase: "renglon__linea"}, h("b", {texto: x.proyecto.nombre}), h("span", {clase: "num", texto: colones(x.apartado)})), MB.barra(x.apartado, x.proyecto.monto || 0, true),
          h("small", {clase: x.atrasado ? "mal" : "", texto: !x.falta && x.proyecto.monto ? "Listo" : "De " + colones(x.proyecto.monto || 0) + (x.proyecto.mes ? ", para " + MB.nombreMes(x.proyecto.mes).toLowerCase() + (x.porMes ? ": " + colones(x.porMes) + " al mes" : "") : ", sin fecha todavía")}))))) :
          MB.vacio("Todavía no hay proyectos.", puede ? "Agregar el primero" : null, () => proyecto({}))));
  };
  function ajustarFondo() {
    const C = A.C(), k = ["semilla_crc", "semilla_usd", "porcion"], v = {};
    k.forEach(x => { v[x] = Number(C.ajuste(x, x === "porcion" ? 1 : 0)); });
    MB.formulario("Fondo de emergencia", [{id: "semilla_crc", etiqueta: "Semilla en colones", tipo: "monto", min: 0, ayuda: "Lo que ya había guardado antes de empezar."}, {id: "semilla_usd", etiqueta: "Semilla en dólares", tipo: "monto", min: 0},
      {id: "porcion", etiqueta: "Porción de los tres meses para la etapa 3 (%)", tipo: "porcentaje", min: 0.05, max: 1, ayuda: "Con 100 se apunta a los tres meses completos."}], v, r => { A.guardarVarios(k.map(x => ["ajustes", {id: x, valor: r[x] || 0}])); });
  }
  function cambiarReparto() {
    const metas = A.C().categorias("Metas"), v = {};
    metas.forEach(c => { v["a" + c.id] = c.pct_a || 0; v["b" + c.id] = c.pct_b || 0; });
    MB.formulario("Reparto del dinero disponible", metas.flatMap(c => [{id: "a" + c.id, etiqueta: c.nombre + ", etapas 1 a 3 (%)", tipo: "porcentaje", min: 0, max: 1}, {id: "b" + c.id, etiqueta: "desde la etapa 4 (%)", tipo: "porcentaje", min: 0, max: 1}]), v, r => {
      for (const [k, t] of [["a", "Las etapas 1 a 3"], ["b", "Desde la etapa 4"]]) { const s = suma(metas, c => r[k + c.id] || 0); if (Math.abs(s - 1) > 0.0005) { throw new Error(t + ": suma " + MB.porciento(s) + " y debe sumar 100 %"); } }
      A.guardarVarios(metas.map(c => ["categorias", {id: c.id, pct_a: r["a" + c.id] || 0, pct_b: r["b" + c.id] || 0}]));
    }, {clase: "hoja--pares"});
  }
  MB.retiro = function (v) {
    const C = A.C();
    MB.formulario(v.id ? "Cambiar retiro" : "Anotar retiro", [{id: "monto", etiqueta: "Monto en colones", tipo: "monto", obligatorio: true, min: 1}, {id: "categoria_id", etiqueta: "Sale de", tipo: "categoria", filtro: c => c.grupo === "Metas"}, {id: "motivo", etiqueta: "Para qué se usó", tipo: "texto", obligatorio: true}, {id: "fecha", etiqueta: "Fecha", tipo: "fecha", obligatorio: true}],
      Object.assign({fecha: C.hoy}, v), r => { A.guardar("retiros", r); }, Object.assign({antes: h("p", {clase: "tenue", texto: "Un retiro baja el saldo de lo apartado. El gasto que se pagó con ese dinero se anota aparte solo si quieren verlo en el mes."})}, v.id ? {borrar: () => MB.borrarConDeshacer("retiros", v.id, "Retiro borrado")} : {}));
  };
  function proyecto(v) {
    if (!A.puede("proyectos")) { return; }
    MB.formulario(v.id ? "Proyecto" : "Proyecto nuevo", [{id: "nombre", etiqueta: "Nombre", tipo: "texto", obligatorio: true}, {id: "monto", etiqueta: "Cuánto cuesta (₡)", tipo: "monto", min: 0}, {id: "mes", etiqueta: "Para cuándo", tipo: "mes", ayuda: "Déjenlo vacío si todavía no lo deciden."}, {id: "prioridad", etiqueta: "Prioridad", tipo: "opcion", opciones: ["Alta", "Media", "Baja"].map(x => [x, x])},
      {id: "apartado", etiqueta: "Ya apartado antes de usar la aplicación (₡)", tipo: "monto", min: 0}], Object.assign({prioridad: "Media", orden: A.C().t("proyectos").length}, v), r => { A.guardar("proyectos", r); }, v.id ? {borrar: () => MB.borrarConDeshacer("proyectos", v.id, "Proyecto borrado")} : {});
  }

  // ---------------------------------------------------------------- Gastos anuales
  V.anuales = function (p) {
    const C = A.C(), anio = p.anio || (C.mesHoy < C.inicio() ? C.inicio().slice(0, 4) : C.mesHoy.slice(0, 4)), x = C.anuales(anio), puede = A.puede("anuales"), bajo = x.meses.find(m => m.saldo < 0);
    const cambia = d => ir("#/anuales?anio=" + (Number(anio) + d));
    const previo = String(Number(anio) - 1), copiable = !x.total && C.t("anuales").some(a => Object.keys(a.meses || {}).some(m => m.startsWith(previo)));
    return h("div", {clase: "vista"}, h("div", {clase: "mes"}, h("button", {type: "button", clase: "redondo", "aria-label": "Año anterior", "al-click": () => cambia(-1)}, icono("volver")), h("span", {clase: "mes__nombre", texto: anio}), h("button", {type: "button", clase: "redondo", "aria-label": "Año siguiente", "al-click": () => cambia(1)}, icono("sigue"))),
      h("section", {clase: "cuadro"}, h("p", {clase: "tenue", texto: "Se aparta cada mes"}), h("p", {clase: "cifra-media", texto: colones(x.reserva)}), h("p", {clase: "tenue", texto: "Los gastos del año suman " + colones(x.total) + ". Cada mes se guarda una doceava parte y de ahí se pagan."}),
        bajo ? h("p", {clase: "mal", texto: "En " + MB.nombreMes(bajo.mes, false).toLowerCase() + " el fondo quedaría en " + colones(bajo.saldo) + ". Lo que falte sale del fondo de emergencia y se devuelve después."}) : null),
      copiable && puede ? h("button", {type: "button", clase: "boton boton--segundo", texto: "Copiar los de " + previo, "al-click": () => { A.guardarVarios(C.t("anuales").map(a => { const m = Object.assign({}, a.meses); Object.entries(m).forEach(([k, v]) => { if (k.startsWith(previo)) { m[anio + k.slice(4)] = v; } }); return ["anuales", {id: a.id, meses: m}]; })); }}) : null,
      MB.seccion("Gastos del año", puede ? {texto: "Agregar", hacer: () => anual({}, anio)} : null, x.lineas.length ? h("div", {clase: "lista"}, x.lineas.map(l => h("button", {type: "button", clase: "renglon", "al-click": () => anual(l.anual, anio)}, h("span", {clase: "ficha", "data-grupo": "Reservas"}, icono("calendario")), h("span", {clase: "renglon__cuerpo"},
        h("span", {clase: "renglon__linea"}, h("b", {texto: l.anual.concepto}), h("span", {clase: "num", texto: l.plan ? colones(l.plan) : ""})), h("small", {texto: (Object.keys(l.anual.meses || {}).filter(m => m.startsWith(anio) && Number(l.anual.meses[m])).sort().map(m => MB.mesCorto(m)).join(", ") || "Sin monto todavía") + (l.pagado ? ". Pagado " + colones(l.pagado) : "")}))))) : MB.vacio("Marchamo, útiles, regalos: lo que llega una vez al año.", "Agregar el primero", () => anual({}, anio))),
      !x.meses.some(m => m.aporte || m.gasto || m.saldo) ? null : MB.seccion("Saldo del fondo, mes a mes", null, h("div", {clase: "tabla-caja"}, h("table", null, h("thead", null, h("tr", null, ["Mes", "Entra", "Sale", "Saldo"].map(t => h("th", {texto: t})))), h("tbody", null, x.meses.filter(m => m.aporte || m.gasto || m.saldo).map(m => h("tr", {clase: m.mes === C.mesHoy ? "fila-hoy" : ""}, h("th", {texto: MB.mesCorto(m.mes)}), h("td", {texto: colones(m.aporte)}), h("td", {texto: m.gasto ? colones(m.gasto) : ""}), h("td", {clase: m.saldo < 0 ? "mal" : "", texto: colones(m.saldo)}))))))));
  };
  function anual(v, anio) {
    if (!A.puede("anuales")) { return; }
    const campos = [{id: "concepto", etiqueta: "Concepto", tipo: "texto", obligatorio: true}, {id: "persona_id", etiqueta: "Quién lo paga", tipo: "persona"}], x = Object.assign({}, v);
    MB.MESES.forEach((n, i) => { const m = anio + "-" + String(i + 1).padStart(2, "0"); campos.push({id: m, etiqueta: MB.mayuscula(n), tipo: "monto", min: 0}); x[m] = (v.meses || {})[m] || null; });
    MB.formulario(v.id ? "Gasto anual" : "Gasto anual nuevo", campos, x, r => {
      const meses = Object.assign({}, v.meses);
      Object.keys(r).filter(k => k.startsWith(anio + "-")).forEach(k => { if (r[k]) { meses[k] = r[k]; } else { delete meses[k]; } });
      A.guardar("anuales", {id: v.id, concepto: r.concepto, persona_id: r.persona_id, meses, orden: v.orden === undefined ? 50 : v.orden});
    }, Object.assign({clase: "hoja--pares hoja--dos"}, v.id ? {borrar: () => MB.borrarConDeshacer("anuales", v.id, "Gasto anual borrado")} : {}));
  }

  // ---------------------------------------------------------------- Ingresos
  V.ingresos = function (p) {
    const C = A.C(), m = p.mes || C.mesHoy, x = C.ingresosMes(m), puede = A.puede("ingresos"), rec = C.t("ingresos").filter(i => i.fecha.startsWith(m)).sort((a, b) => a.fecha < b.fecha ? 1 : -1);
    const per = id => C.buscar("personas", id) || {};
    return h("div", {clase: "vista"}, MB.selectorMes(m, y => ir("#/ingresos?mes=" + y)),
      h("section", {clase: "cuadro"}, h("p", {clase: "tenue", texto: "Ingreso del mes"}), h("p", {clase: "cifra-media", texto: colones(x.total)}), h("p", {clase: "tenue", texto: "Anotado como recibido: " + colones(x.recibido)}), puede ? h("button", {type: "button", clase: "boton", texto: "Anotar un ingreso", "al-click": () => MB.anotarIngreso({})}) : null),
      MB.seccion("Previstos", puede ? {texto: "Agregar", hacer: () => previsto({}, m)} : null, h("div", {clase: "lista"}, x.lineas.map(l => h("div", {clase: "pendiente"}, h("button", {type: "button", clase: "gasto", "al-click": () => previsto(l.linea, m)}, h("span", {clase: "ficha", "data-grupo": "Ingresos"}, icono("moneda")), h("span", {clase: "gasto__texto"}, h("b", {texto: l.linea.nombre}), h("small", null, h("i", {clase: "punto", "data-color": per(l.linea.persona_id).color}), (per(l.linea.persona_id).corto || "") + (l.real ? ", recibido " + colones(l.real) : ""))), h("span", {clase: "gasto__monto", texto: colones(l.plan)})),
        puede && l.real < l.plan - 1 ? h("button", {type: "button", clase: "redondo redondo--listo", "aria-label": "Ya llegó: " + l.linea.nombre, "al-click": () => MB.anotarIngreso({plan_id: l.linea.id, persona_id: l.linea.persona_id, descripcion: l.linea.nombre, moneda: l.linea.moneda, monto: Math.round((l.plan - l.real) / (l.linea.moneda === "USD" ? C.tc() : 1) * 100) / 100, fecha: m === C.mesHoy ? C.hoy : m + "-01"})}, icono("ok")) : null)))),
      C.t("ingresos_plan").filter(l => !x.lineas.some(y => y.linea.id === l.id)).length ? h("details", {clase: "seccion"}, h("summary", {texto: "Previstos en otros meses"}), h("div", {clase: "lista"}, C.t("ingresos_plan").filter(l => !x.lineas.some(y => y.linea.id === l.id)).map(l => h("button", {type: "button", clase: "gasto", "al-click": () => previsto(l, m)}, h("span", {clase: "gasto__texto"}, h("b", {texto: l.nombre}), h("small", {texto: (per(l.persona_id).corto || "") + ": " + (Object.keys(l.meses || {}).sort().map(MB.mesCorto).join(", ") || "en pausa")})))))) : null,
      MB.seccion("Recibidos", null, rec.length ? h("div", {clase: "lista"}, rec.map(i => h("button", {type: "button", clase: "gasto", "al-click": () => MB.anotarIngreso(i)}, h("span", {clase: "ficha", "data-grupo": "Ingresos"}, icono("moneda")), h("span", {clase: "gasto__texto"}, h("b", {texto: i.descripcion || "Ingreso"}), h("small", null, h("i", {clase: "punto", "data-color": per(i.persona_id).color}), (per(i.persona_id).corto || "") + ", " + MB.fechaCorta(i.fecha))), h("span", {clase: "gasto__monto", texto: MB.dinero(i.monto, i.moneda)})))) : h("p", {clase: "tenue", texto: "Todavía no se ha anotado ninguno este mes. El plan usa los previstos."})));
  };
  function previsto(v, m) {
    if (!A.puede("ingresos_plan")) { return; }
    const x = Object.assign({moneda: "CRC", activo: 1}, v, {propio: (v.meses || {})[m] === undefined ? null : v.meses[m]});
    MB.formulario(v.id ? "Ingreso previsto" : "Ingreso previsto nuevo", [{id: "nombre", etiqueta: "Nombre", tipo: "texto", obligatorio: true}, {id: "persona_id", etiqueta: "De quién", tipo: "persona"}, {id: "moneda", etiqueta: "Moneda", tipo: "opcion", opciones: [["CRC", "Colones"], ["USD", "Dólares"]]},
      {id: "monto", etiqueta: "Monto de todos los meses", tipo: "monto", min: 0, ayuda: "Vacío si no llega todos los meses."}, {id: "propio", etiqueta: "Monto solo en " + MB.nombreMes(m).toLowerCase(), tipo: "monto", min: 0, ayuda: "Reemplaza al de todos los meses en este mes."}, {id: "activo", etiqueta: "Está vigente", tipo: "si"}], x, r => {
      const meses = Object.assign({}, v.meses);
      if (r.propio === null) { delete meses[m]; } else { meses[m] = r.propio; }
      delete r.propio;
      A.guardar("ingresos_plan", Object.assign(r, {meses, monto: r.monto || 0}));
    }, v.id ? {borrar: () => MB.borrarConDeshacer("ingresos_plan", v.id, "Ingreso previsto borrado")} : {});
  }

  // ---------------------------------------------------------------- Los que se repiten
  V.recurrentes = function () {
    const C = A.C(), l = C.t("recurrentes").slice().sort((a, b) => (a.dia || 99) - (b.dia || 99)), pen = C.pendientes(C.mesHoy), puede = A.puede("recurrentes");
    return h("div", {clase: "vista"}, MB.seccion("Por pagar en " + MB.nombreMes(C.mesHoy, false).toLowerCase(), null, pen.length ? MB.listaPendientes(C, pen, 30) : h("p", {clase: "tenue", texto: C.mesHoy < C.inicio() ? "El plan empieza en " + MB.nombreMes(C.inicio()).toLowerCase() + "." : "Todo lo de este mes está anotado."})),
      MB.seccion("Se repiten cada mes", puede ? {texto: "Agregar", hacer: () => recurrente({})} : null, h("p", {clase: "tenue", texto: "Los gastos fijos del presupuesto aparecen solos en la lista de arriba. Aquí van los demás: suscripciones, clases, cuotas."}),
        l.length ? h("div", {clase: "lista"}, l.map(x => h("button", {type: "button", clase: "gasto", "al-click": () => recurrente(x)}, MB.iconoCat(C.buscar("categorias", x.categoria_id)), h("span", {clase: "gasto__texto"}, h("b", {texto: x.descripcion}), h("small", {texto: (x.activo === 0 ? "En pausa" : x.dia ? "El " + x.dia + " de cada mes" : "Cada mes") + (x.hasta ? ", hasta " + MB.nombreMes(x.hasta).toLowerCase() : "")})), h("span", {clase: "gasto__monto", texto: x.monto ? MB.dinero(x.monto, x.moneda) : "Varía"})))) : null));
  };
  function recurrente(v) {
    if (!A.puede("recurrentes")) { return; }
    const C = A.C();
    MB.formulario(v.id ? "Gasto que se repite" : "Nuevo gasto que se repite", [{id: "descripcion", etiqueta: "Descripción", tipo: "texto", obligatorio: true}, {id: "monto", etiqueta: "Monto", tipo: "monto", min: 0, ayuda: "Vacío si cambia cada mes."}, {id: "moneda", etiqueta: "Moneda", tipo: "opcion", opciones: [["CRC", "Colones"], ["USD", "Dólares"]]},
      {id: "categoria_id", etiqueta: "Categoría", tipo: "categoria", filtro: c => c.papel !== "reserva"}, {id: "persona_id", etiqueta: "Pagado por", tipo: "persona"}, {id: "dia", etiqueta: "Día del mes", tipo: "numero", min: 1, max: 31}, {id: "forma_pago", etiqueta: "Forma de pago", tipo: "opcion", opciones: MB.FORMAS.map(x => [x, x])}, {id: "hasta", etiqueta: "Último mes", tipo: "mes", ayuda: "Vacío si no tiene final."}, {id: "activo", etiqueta: "Está vigente", tipo: "si"}],
    Object.assign({moneda: "CRC", activo: 1, desde: C.mesHoy, persona_id: (MB.yo() || {}).id}, v), r => { A.guardar("recurrentes", r); }, v.id ? {borrar: () => MB.borrarConDeshacer("recurrentes", v.id, "Se quitó de los que se repiten")} : {});
  }

  // ---------------------------------------------------------------- Hábitos y reunión
  V.habitos = function () {
    const C = A.C(), l = C.mesesHabito().reverse(), r = C.racha(), m = C.mesHoy, x = C.habito(m), puede = A.puede("habitos"), dias = MB.diasDelMes(m), primer = (MB.aFecha(m + "-01").getDay() + 6) % 7;
    const fila = (ok, t, detalle, hacer) => h(hacer ? "button" : "div", {type: hacer ? "button" : null, clase: "habito" + (ok ? " habito--ok" : ""), "aria-pressed": hacer ? String(ok) : null, "al-click": hacer}, h("span", {clase: "habito__marca"}, ok ? icono("ok", 18) : null), h("span", null, h("b", {texto: t}), h("small", {texto: detalle})));
    const alternar = pid => puede ? () => { const a = Object.assign({}, x.fila.aparto); a[pid] = !a[pid]; A.guardar("habitos", {id: m, aparto: a}); } : null;
    return h("div", {clase: "vista"},
      h("div", {clase: "cifras"}, h("div", null, h("b", {texto: r.actual + (r.actual === 1 ? " mes" : " meses")}), h("span", {texto: "de racha"})), h("div", null, h("b", {texto: String(r.completados)}), h("span", {texto: r.completados === 1 ? "mes completo" : "meses completos"}))),
      MB.seccion(MB.nombreMes(m), null, h("div", {clase: "calendario", role: "img", "aria-label": x.dias.size + " días anotados de " + x.transcurridos}, ["L", "K", "M", "J", "V", "S", "D"].map(d => h("span", {clase: "calendario__d", texto: d})), Array.from({length: primer}, () => h("span")), Array.from({length: dias}, (_, i) => { const f = m + "-" + String(i + 1).padStart(2, "0"); return h("span", {clase: x.dias.has(f) ? "si" : f <= C.hoy && x.transcurridos ? "no" : "", texto: String(i + 1)}); })),
        h("div", {clase: "habitos"}, fila(x.anoto, "Anotar los gastos", x.transcurridos ? x.dias.size + " de " + x.transcurridos + " días. Se cumple con 9 de cada 10." : "Empieza a contar en " + MB.nombreMes(C.inicio()).toLowerCase() + "."), C.adultos().map(p => fila(!!(x.fila.aparto || {})[p.id], (p.corto || p.nombre) + " apartó lo del mes", "El día de pago, ahorro primero.", alternar(p.id))), fila(x.reunion, "Reunión de 20 minutos", "El último domingo del mes.", () => ir("#/reunion")), fila(x.intacto, "El fondo de emergencia siguió intacto", x.intacto ? "Sin retiros este mes." : "Hubo un retiro este mes."))),
      h("a", {clase: "boton", href: "#/reunion", texto: "Abrir la reunión del mes"}),
      l.length > 1 ? MB.seccion("Meses anteriores", null, h("div", {clase: "lista"}, l.slice(1).map(y => h("a", {clase: "gasto", href: "#/reunion?mes=" + y.mes}, h("span", {clase: "habito__marca" + (y.completo ? " lleno" : "")}, y.completo ? icono("ok", 18) : null), h("span", {clase: "gasto__texto"}, h("b", {texto: MB.nombreMes(y.mes)}), h("small", {texto: y.completo ? "Completo" : "Faltó " + [[y.anoto, "anotar"], [y.aparto, "apartar"], [y.reunion, "la reunión"], [y.intacto, "dejar el fondo intacto"]].filter(z => !z[0]).map(z => z[1]).join(", ")}), y.fila.decision ? h("small", {texto: "Decisión: " + y.fila.decision}) : null))))) : null,
      l.length > 2 && r.actual === 0 ? h("p", {clase: "nota-aviso", texto: "Dos meses sin completar es la señal de que el método pesa demasiado. Cambien una sola cosa este mes."}) : null);
  };

  let reunionReloj = null;
  V.reunion = function (p) {
    const C = A.C(), m = p.mes || C.mesHoy, M = C.mes(m), x = C.habito(m).fila, puede = A.puede("habitos"), et = C.etapas();
    const pasados = M.filas.filter(f => !["Metas", "Reservas"].includes(f.cat.grupo) && f.queda < -0.5).sort((a, b) => a.queda - b.queda).slice(0, 5);
    const ahorrados = M.filas.filter(f => f.cat.grupo === "Variables" && f.queda > 0 && f.real > 0).sort((a, b) => b.queda - a.queda).slice(0, 3);
    const previa = C.habito(MB.sumarMeses(m, -1)).fila.decision;
    const reloj = h("span", {clase: "num reloj", texto: "20:00"}), boton = h("button", {type: "button", clase: "boton boton--segundo", texto: "Empezar"});
    boton.addEventListener("click", () => {
      if (reunionReloj) { clearInterval(reunionReloj); reunionReloj = null; boton.textContent = "Empezar"; reloj.textContent = "20:00"; return; }
      const fin = Date.now() + 20 * 60000;
      boton.textContent = "Detener";
      reunionReloj = setInterval(() => {
        const s = Math.max(0, Math.round((fin - Date.now()) / 1000));
        reloj.textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
        if (!s || !reloj.isConnected) { clearInterval(reunionReloj); reunionReloj = null; boton.textContent = "Empezar"; if (!s && navigator.vibrate) { navigator.vibrate([200, 100, 200]); } }
      }, 500);
    });
    const decision = h("textarea", {clase: "campo", rows: 2, "aria-label": "La decisión del mes", placeholder: "Una sola decisión, y quién la hace", valor: x.decision || "", disabled: !puede});
    return h("div", {clase: "vista"}, MB.selectorMes(m, y => ir("#/reunion?mes=" + y)), h("section", {clase: "cuadro cuadro--fila"}, h("div", null, h("h2", {texto: "Reunión del mes"}), h("p", {clase: "tenue", texto: "Cuatro partes de cinco minutos"})), h("div", {clase: "botones"}, reloj, boton)),
      h("ol", {clase: "guion"},
        h("li", null, h("h3", {texto: "Lo que sí salió"}), h("p", {texto: "Cada quien dice una cosa que le salió bien en el mes."}), ahorrados.length ? h("p", {clase: "tenue", texto: "Quedó dinero en " + ahorrados.map(f => f.cat.nombre + " (" + colones(f.queda) + ")").join(", ") + "."}) : null, previa ? h("p", null, h("b", {texto: "La decisión anterior: "}), previa) : null),
        h("li", null, h("h3", {texto: "Las cifras"}), h("dl", {clase: "reparto"}, [["Ingreso", M.ingreso.total, null], ["Gasto real", M.gastoReal, M.gastoPlan], ["Apartado para metas", M.apartadoReal, M.apartadoPlan], ["Fondo de emergencia", C.fondo().saldo, null]].map(([t, v, pl]) => h("div", null, h("dt", null, t, pl !== null ? h("small", {texto: "Plan " + colones(pl)}) : null), h("dd", {texto: colones(v)})))), h("p", {clase: "tenue", texto: et.actual ? "Van en la etapa " + et.actual + ": " + ETAPAS[et.actual - 1][0].toLowerCase() + "." : ""})),
        h("li", null, h("h3", {texto: "Lo que se pasó"}), pasados.length ? h("div", {clase: "lista"}, pasados.map(f => h("a", {clase: "renglon", href: "#/categoria?id=" + f.cat.id + "&mes=" + m}, MB.iconoCat(f.cat), h("span", {clase: "renglon__cuerpo"}, h("span", {clase: "renglon__linea"}, h("b", {texto: f.cat.nombre}), h("span", {clase: "num mal", texto: "+" + colones(-f.queda)})))))) : h("p", {texto: "Ninguna categoría se pasó del plan."}), h("p", {clase: "tenue", texto: "Se busca la causa: no se anotó, no estaba previsto o no se apartó."})),
        h("li", null, h("h3", {texto: "Una decisión para el mes que viene"}), decision)),
      puede ? h("button", {type: "button", clase: "boton", texto: x.reunion ? "Guardar cambios" : "Terminar la reunión", "al-click": () => { A.guardar("habitos", {id: m, reunion: 1, decision: decision.value.trim()}); MB.avisar("Reunión de " + MB.nombreMes(m, false).toLowerCase() + " hecha"); ir("#/habitos"); }}) : null);
  };

  // ---------------------------------------------------------------- Mesadas
  const RUBROS = [["gastar", "Gastar"], ["ahorrar", "Ahorrar para mi meta"], ["compartir", "Compartir"]];
  V.mesadas = function (p) {
    const C = A.C(), js = C.jovenes(), u = A.usuario() || {};
    if (!js.length) { return MB.vacio("Aquí va la mesada de los hijos, con su plan y su registro.", "Agregar a un hijo", () => ir("#/personas")); }
    const pid = js.some(x => x.id === p.quien) ? p.quien : js.some(x => x.id === u.persona_id) ? u.persona_id : js[0].id, x = C.mesada(pid), a = x.actual, puede = u.rol !== "joven" || u.persona_id === pid;
    return h("div", {clase: "vista"}, js.length > 1 ? MB.pestanas(js.map(j => [j.id, j.corto || j.nombre]), pid, q => ir("#/mesadas?quien=" + q), "Mesada de") : null,
      a ? [h("section", {clase: "cuadro"}, h("p", {clase: "tenue", texto: "Me queda para gastar"}), h("p", {clase: "cifra-media", texto: colones((a.gastar || 0) - x.usado.gastar)}), h("p", {clase: "tenue", texto: (a.nombre || MB.nombreMes(a.desde.slice(0, 7))) + ": mesada de " + colones(a.monto || 0)}),
        RUBROS.map(([k, t]) => h("div", {clase: "rubro"}, h("span", {clase: "renglon__linea"}, h("b", {texto: t}), h("span", {clase: "num", texto: colones(x.usado[k]) + " de " + colones(a[k] || 0)})), MB.barra(x.usado[k], a[k] || 0, k !== "gastar"))),
        Math.abs(x.sinNombre) > 0.5 ? h("p", {clase: "mal", texto: x.sinNombre > 0 ? "Falta darle nombre a " + colones(x.sinNombre) : "El plan pasa la mesada por " + colones(-x.sinNombre)}) : null,
        puede ? h("div", {clase: "botones botones--inicio"}, h("button", {type: "button", clase: "boton", texto: "Anotar", "al-click": () => MB.anotarMesada(pid)}), h("button", {type: "button", clase: "boton boton--segundo", texto: "Cambiar el plan", "al-click": () => periodo(pid, a)}), h("button", {type: "button", clase: "boton boton--segundo", texto: "Otro período", "al-click": () => periodo(pid, null)})) : null),
      MB.seccion("Mi meta", puede ? {texto: x.meta ? "Cambiar" : "Agregar", hacer: () => metaMesada(pid, x.meta)} : null, x.meta ? [h("div", {clase: "rubro"}, h("span", {clase: "renglon__linea"}, h("b", {texto: x.meta.nombre}), h("span", {clase: "num", texto: colones(x.ahorrado) + " de " + colones(x.meta.costo || 0)})), MB.barra(x.ahorrado, x.meta.costo || 0, true)), h("p", {clase: "tenue", texto: !x.falta ? "Ya alcanza." : a.ahorrar ? "Con lo del plan, faltan " + Math.ceil(x.falta / a.ahorrar) + " períodos." : "Con algo en Ahorrar se empieza a acercar."})] : h("p", {clase: "tenue", texto: "Una meta con nombre y precio se cumple antes."})),
      MB.seccion("Mi registro", null, x.movs.length ? h("div", {clase: "lista"}, x.movs.map(g => h("button", {type: "button", clase: "gasto", "al-click": () => puede && MB.anotarMesada(pid, g)}, h("span", {clase: "gasto__texto"}, h("b", {texto: g.descripcion || RUBROS.find(r => r[0] === g.rubro)[1]}), h("small", {texto: RUBROS.find(r => r[0] === g.rubro)[1] + ", " + MB.fechaCorta(g.fecha)})), h("span", {clase: "gasto__monto", texto: colones(g.monto)})))) : h("p", {clase: "tenue", texto: "Una línea por cada vez que se usa dinero de la mesada."}))] :
        MB.vacio("Todavía no hay una mesada anotada. Se reparte en gastar, ahorrar y compartir.", puede ? "Empezar" : null, () => periodo(pid, null)));
  };
  function periodo(pid, v) {
    const C = A.C(), x = C.mesada(pid), previo = x.actual;
    const base = v || (previo ? {monto: previo.monto, gastar: previo.gastar, ahorrar: previo.ahorrar, compartir: previo.compartir} : {});
    MB.formulario(v ? "Plan de la mesada" : "Período nuevo", [{id: "nombre", etiqueta: "Período", tipo: "texto", ejemplo: "Enero, primera quincena"}, {id: "desde", etiqueta: "Empieza", tipo: "fecha", obligatorio: true}, {id: "monto", etiqueta: "Mesada (₡)", tipo: "monto", obligatorio: true, min: 0}].concat(RUBROS.map(([k, t]) => ({id: k, etiqueta: t, tipo: "monto", min: 0}))),
      Object.assign({persona_id: pid, desde: C.hoy, nombre: v ? "" : MB.nombreMes(C.mesHoy, false)}, base), r => {
        const s = (r.gastar || 0) + (r.ahorrar || 0) + (r.compartir || 0);
        if (Math.abs(s - r.monto) > 0.5) { throw new Error("Las tres partes suman " + colones(s) + " y la mesada es " + colones(r.monto)); }
        const l = [["mesadas", r]];
        // Al empezar otro período, lo ahorrado en el anterior pasa a la meta
        if (!v && x.meta && x.usado.ahorrar && r.desde > previo.desde) { l.push(["mesada_metas", {id: x.meta.id, persona_id: pid, ahorrado: x.ahorrado}]); }
        A.guardarVarios(l);
      });
  }
  function metaMesada(pid, v) {
    MB.formulario("Mi meta", [{id: "nombre", etiqueta: "Qué quiero", tipo: "texto", obligatorio: true}, {id: "costo", etiqueta: "Cuánto cuesta (₡)", tipo: "monto", obligatorio: true, min: 1}, {id: "ahorrado", etiqueta: "Ya tengo ahorrado (₡)", tipo: "monto", min: 0, ayuda: "Sin contar lo del período actual."}, {id: "lograda", etiqueta: "Ya la cumplí", tipo: "si"}], Object.assign({persona_id: pid}, v), r => { A.guardar("mesada_metas", r); });
  }
  MB.anotarMesada = function (pid, v) {
    const C = A.C(), x = C.mesada(pid);
    if (!x.actual) { return periodo(pid, null); }
    MB.formulario(v ? "Cambiar" : "Anotar en la mesada", [{id: "monto", etiqueta: "Monto (₡)", tipo: "monto", obligatorio: true, min: 1}, {id: "descripcion", etiqueta: "Qué pagué", tipo: "texto"}, {id: "rubro", etiqueta: "De cuál parte", tipo: "opcion", opciones: RUBROS}, {id: "fecha", etiqueta: "Fecha", tipo: "fecha", obligatorio: true}],
      Object.assign({persona_id: pid, mesada_id: x.actual.id, fecha: C.hoy, rubro: "gastar"}, v), r => { A.guardar("mesada_movs", r); }, v ? {borrar: () => MB.borrarConDeshacer("mesada_movs", v.id, "Borrado")} : {});
  };

  // ---------------------------------------------------------------- Informes
  V.informes = function (p) {
    const C = A.C(), m = p.mes || C.mesHoy, M = C.mes(m), prev = C.mes(MB.sumarMeses(m, -1)), que = p.que || "mes", r = C.ritmo(m);
    const hacia = o => ir("#/informes?" + new URLSearchParams(Object.assign({mes: m, que}, o)));
    const gs = M.filas.filter(f => !["Metas", "Reservas"].includes(f.cat.grupo) && f.real > 0).sort((a, b) => b.real - a.real), tope = gs.length ? gs[0].real : 1;
    const barras = l => h("div", {clase: "lista"}, l.map(x => h(x.ruta ? "a" : "div", {clase: "barra-fila", href: x.ruta}, h("span", {clase: "renglon__linea"}, h("b", {texto: x.nombre}), h("span", {clase: "num", texto: colones(x.valor)})), h("span", {clase: "medidor"}, h("i", {estilo: {width: x.valor / x.tope * 100 + "%"}})), x.detalle ? h("small", {texto: x.detalle}) : null)));
    let cuerpo;
    if (que === "mes") {
      const dif = M.gastoReal - prev.gastoReal, comercios = {};
      C.gastosMes(m).forEach(g => { const c = C.buscar("categorias", g.categoria_id); if (g.descripcion && !(c && c.grupo === "Metas")) { const k = MB.plano(g.descripcion), x = comercios[k] || (comercios[k] = {nombre: g.descripcion, valor: 0, n: 0}); x.valor += C.crc(g); x.n++; } });
      const top = Object.values(comercios).sort((a, b) => b.valor - a.valor).slice(0, 6);
      const pagos = MB.FORMAS.map(x => ({nombre: x, valor: suma(C.gastosMes(m).filter(g => g.forma_pago === x && (C.buscar("categorias", g.categoria_id) || {}).grupo !== "Metas"), C.crc)})).filter(x => x.valor), tp = Math.max(1, ...pagos.map(x => x.valor));
      cuerpo = [h("section", {clase: "cuadro"}, h("p", {clase: "tenue", texto: "Gasto real"}), h("p", {clase: "cifra-media", texto: colones(M.gastoReal)}), MB.barra(M.gastoReal, M.gastoPlan),
        h("p", {clase: "tenue", texto: "Plan " + colones(M.gastoPlan) + (prev.gastoReal ? ". " + (dif >= 0 ? colones(dif) + " más" : colones(-dif) + " menos") + " que en " + MB.nombreMes(MB.sumarMeses(m, -1), false).toLowerCase() : "") + "."}),
        m === C.mesHoy && r.proyeccion ? h("p", null, "A este paso, los gastos variables cerrarían el mes en ", h("b", {texto: colones(r.proyeccion)}), ", " + (r.proyeccion > r.plan ? colones(r.proyeccion - r.plan) + " por encima del plan." : "dentro del plan.")) : null),
      MB.seccion("En qué se fue", null, gs.length ? barras(gs.map(f => ({nombre: f.cat.nombre, valor: f.real, tope, ruta: "#/categoria?id=" + f.cat.id + "&mes=" + m, detalle: MB.porciento(f.real / (M.gastoReal || 1)) + " del gasto"}))) : h("p", {clase: "tenue", texto: "Todavía no hay gastos en este mes."})),
      top.length ? MB.seccion("Donde más se gastó", null, barras(top.map(x => ({nombre: x.nombre, valor: x.valor, tope: top[0].valor, detalle: x.n + (x.n === 1 ? " vez" : " veces")})))) : null,
      pagos.length ? MB.seccion("Por forma de pago", null, barras(pagos.map(x => Object.assign(x, {tope: tp})))) : null];
    } else if (que === "anio") {
      const anio = m.slice(0, 4), l = Array.from({length: 12}, (_, i) => anio + "-" + String(i + 1).padStart(2, "0")).map(x => [x, C.mes(x)]), hasta = l.filter(([x]) => x <= C.mesHoy && x >= C.inicio());
      const ruta = x => "#/informes?que=mes&mes=" + x;
      cuerpo = [MB.seccion("Gasto de " + anio, null, MB.columnas(l.map(([x, y]) => ({nombre: MB.mesCorto(x).slice(0, 1), valor: y.gastoReal, plan: x >= C.inicio() ? y.gastoPlan : 0, resaltar: x === m, detalle: [MB.nombreMes(x), "Real " + colones(y.gastoReal), "Plan " + colones(y.gastoPlan)]})), {etiqueta: "Gasto real y plan de cada mes"}), h("p", {clase: "leyenda"}, h("span", null, h("i", {clase: "marca marca--col"}), "Real"), h("span", null, h("i", {clase: "marca marca--plan"}), "Plan"))),
        MB.seccion("Apartado para metas", null, MB.columnas(l.map(([x, y]) => ({nombre: MB.mesCorto(x).slice(0, 1), valor: y.apartadoReal, plan: x >= C.inicio() ? y.apartadoPlan : 0, resaltar: x === m, detalle: [MB.nombreMes(x), "Real " + colones(y.apartadoReal), "Plan " + colones(y.apartadoPlan)]})), {etiqueta: "Dinero apartado y plan de cada mes"})),
        MB.seccion("Mes a mes", null, h("div", {clase: "tabla-caja"}, h("table", null, h("thead", null, h("tr", null, ["Mes", "Ingreso", "Gasto", "Apartado", "Queda"].map(t => h("th", {texto: t})))), h("tbody", null, hasta.length ? hasta.map(([x, y]) => { const q = y.ingreso.total - y.gastoReal - y.apartadoReal - y.grupos[3].plan; return h("tr", null, h("th", null, h("a", {href: ruta(x), texto: MB.mesCorto(x)})), h("td", {texto: MB.corto(y.ingreso.total)}), h("td", {texto: MB.corto(y.gastoReal)}), h("td", {texto: MB.corto(y.apartadoReal)}), h("td", {clase: q < 0 ? "mal" : "", texto: MB.corto(q)})); }) : h("tr", null, h("td", {colspan: 5, texto: "El año todavía no empieza."}))))), h("p", {clase: "tenue", texto: "Queda: ingreso menos gasto, apartado y la reserva de gastos anuales."}))];
    } else {
      cuerpo = C.adultos().map(q => {
        const t = suma(M.grupos.slice(0, 3), g => suma(g.filas, f => f.persona[q.id] || 0)), re = suma(M.grupos.slice(0, 3), g => suma(g.filas, f => f.realPersona[q.id] || 0)), a = M.grupos[4], ap = suma(a.filas, f => f.persona[q.id] || 0), ar = suma(a.filas, f => f.realPersona[q.id] || 0);
        return h("section", {clase: "cuadro"}, h("h2", null, h("i", {clase: "punto", "data-color": q.color}), q.nombre), h("dl", {clase: "reparto"}, h("div", null, h("dt", {texto: "Ingreso"}), h("dd", {texto: colones(M.ingreso.persona[q.id] || 0)})), h("div", null, h("dt", null, "Cubrió de la casa", h("small", {texto: "Le toca " + colones(t)})), h("dd", {texto: colones(re)}), MB.barra(re, t, true)), h("div", null, h("dt", null, "Apartó para las metas", h("small", {texto: "Le toca " + colones(ap)})), h("dd", {texto: colones(ar)}), MB.barra(ar, ap, true))));
      });
    }
    return h("div", {clase: "vista"}, MB.selectorMes(m, x => hacia({mes: x})), MB.pestanas([["mes", "Mes"], ["anio", "Año"], ["persona", "Por persona"]], que, x => hacia({que: x}), "Informe"), cuerpo);
  };
})(MB);
