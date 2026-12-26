/* La hoja para anotar un gasto: es la pantalla que más se usa, así que todo cabe sin bajar y con una mano. */
(function (MB) {
  "use strict";
  const {h, icono} = MB, A = MB.A;
  const FORMAS = ["Efectivo", "Tarjeta", "Transferencia", "En línea"];
  const recordar = {
    leer(k) { try { return localStorage.getItem("mb-" + k); } catch (e) { return null; } },
    poner(k, v) { try { localStorage.setItem("mb-" + k, v); } catch (e) { /* sin almacenamiento */ } }
  };
  MB.recordar = recordar;
  MB.FORMAS = FORMAS;

  function yo() {
    const C = A.C(), u = A.usuario(), p = u && u.persona_id && C.buscar("personas", u.persona_id);
    if (p) { return p; }
    return C.buscar("personas", recordar.leer("persona")) || C.adultos()[0] || null;
  }
  MB.yo = yo;

  function frecuentes(C, n) {
    const desde = MB.sumarDias(C.hoy, -90), cuenta = {};
    C.t("gastos").forEach(g => { if (g.fecha >= desde) { cuenta[g.categoria_id] = (cuenta[g.categoria_id] || 0) + 1; } });
    const base = ["carrito", "gasolina", "plato", "pan", "auto", "pastilla", "boleto"];
    const l = C.categorias().filter(c => c.grupo === "Variables" || cuenta[c.id]).filter(c => c.papel !== "reserva");
    return l.sort((a, b) => (cuenta[b.id] || 0) - (cuenta[a.id] || 0) || (base.indexOf(a.icono) + 99) % 99 - (base.indexOf(b.icono) + 99) % 99).slice(0, n);
  }
  function opcionesCategoria(C) {
    const m = C.mes(C.mesHoy);
    return C.categorias().filter(c => c.papel !== "reserva").map(c => {
      const f = m.filas.find(x => x.cat.id === c.id);
      return {valor: c.id, texto: c.nombre, icono: c.icono, grupo: c.grupo === "Metas" ? "Apartar para las metas" : c.grupo, detalle: f && f.plan ? (f.queda >= 0 ? "Quedan " + MB.colones(f.queda) : "Se pasó " + MB.colones(-f.queda)) : null};
    });
  }

  MB.anotar = function (previo) {
    const C = A.C(), u = A.usuario();
    previo = previo || {};
    if (u && u.rol === "joven") {
      if (previo.id) { return MB.avisar("Este gasto lo cambia un adulto"); }
      return MB.anotarMesada(u.persona_id);
    }
    const nuevo = !previo.id, quien = yo();
    const v = Object.assign({fecha: C.hoy, moneda: "CRC", persona_id: quien && quien.rol === "adulto" ? quien.id : (C.adultos()[0] || {}).id,
      forma_pago: recordar.leer("forma") || "Tarjeta", descripcion: "", nota: ""}, previo);
    let expr = v.monto ? String(v.monto).replace(".", ",") : "", tocada = !!v.categoria_id, partes = [], repetir = false, mas = !!(v.nota || v.recibo_id || v.anual_id || v.proyecto_id), guardando = false;
    const monto = () => MB.calcular(expr.replace(/(\d),(\d)/g, "$1,$2"));
    const e = {};
    let hoja;

    function pintarMonto() {
      const n = monto(), op = /[+\-×÷]/.test(expr);
      const bonito = expr.replace(/\d+(,\d*)?/g, x => { const [a, b] = x.split(","); return MB.miles(Number(a)) + (b !== undefined ? "," + b : ""); });
      e.monto.replaceChildren(h("button", {type: "button", clase: "moneda", "aria-label": "Cambiar entre colones y dólares", "al-click": () => { v.moneda = v.moneda === "USD" ? "CRC" : "USD"; pintarMonto(); }}, v.moneda === "USD" ? "$" : "₡"),
        h("output", {clase: "monto__cifra" + (bonito.length > 11 ? " monto__cifra--larga" : "")}, bonito || "0"),
        h("button", {type: "button", clase: "redondo", "aria-label": "Borrar un número", "al-click": () => tecla("borrar")}, icono("borrador")),
        h("small", null, op && !isNaN(n) ? "= " + MB.dinero(n, v.moneda) : v.moneda === "USD" && n ? MB.colones(n * (v.tc || C.tc())) : ""));
      pintarPartes();
    }
    function tecla(k) {
      if (k === "borrar") { expr = expr.slice(0, -1); }
      else if (/[+\-×÷]/.test(k)) { if (expr) { expr = expr.replace(/[+\-×÷]$/, "") + k; } }
      else {
        const num = expr.match(/[\d,]*$/)[0];
        if (k === "," && (num.includes(",") || !num)) { return; }
        if (/,\d\d$/.test(num) || (num + k).replace(",", "").length > 11) { return; }
        if (k === "000" && !num) { return; }
        expr = (num === "0" && k !== "," ? expr.slice(0, -1) : expr) + k;
      }
      pintarMonto();
    }
    function pintarCategorias() {
      const l = frecuentes(C, 7), sel = C.buscar("categorias", v.categoria_id);
      if (sel && !l.includes(sel)) { l.pop(); l.unshift(sel); }
      e.cats.replaceChildren(...l.map(c => h("button", {type: "button", clase: "cat", "aria-pressed": String(c.id === v.categoria_id), "al-click": () => { v.categoria_id = c.id === v.categoria_id ? null : c.id; tocada = true; pintarCategorias(); }},
        MB.iconoCat(c), h("span", {texto: c.nombre}))),
        h("button", {type: "button", clase: "cat", "al-click": async () => {
          const r = await MB.escoger("Categoría", opcionesCategoria(C), v.categoria_id);
          if (r) { v.categoria_id = r; tocada = true; pintarCategorias(); }
        }}, h("span", {clase: "ficha"}, icono("puntos")), h("span", {texto: "Todas"})));
      if (sel && sel.papel === "proyectos" && C.t("proyectos").length && !mas) { mas = true; }
      pintarMas();
    }
    function pintarDatos() {
      const p = C.buscar("personas", v.persona_id);
      const ficha = (ic, t, hacer, nombre) => h("button", {type: "button", clase: "dato", "aria-label": nombre + ": " + t, "al-click": hacer}, ic, h("span", {texto: t}));
      e.fecha = h("input", {type: "date", clase: "dato__fecha", valor: v.fecha, max: MB.sumarDias(C.hoy, 366), tabindex: -1, "aria-hidden": "true", "al-change": x => { if (x.target.value) { v.fecha = x.target.value; pintarDatos(); } }});
      e.datos.replaceChildren(
        h("span", {clase: "dato__caja"}, ficha(icono("hoy", 18), MB.fechaCorta(v.fecha), async () => {
          const r = await MB.escoger("Fecha", [0, 1, 2, 3, 4, 5, 6].map(i => { const f = MB.sumarDias(C.hoy, -i); return {valor: f, texto: MB.nombreDia(f)}; }).concat({valor: "otra", texto: "Otra fecha", icono: "calendario"}), v.fecha);
          if (r === "otra") { try { e.fecha.showPicker(); } catch (x) { e.fecha.classList.add("dato__fecha--visible"); e.fecha.focus(); } }
          else if (r) { v.fecha = r; pintarDatos(); }
        }, "Fecha"), e.fecha),
        ficha(h("i", {clase: "punto", "data-color": p ? p.color : null}), v.persona_id === "*" ? "Los dos" : p ? p.corto || p.nombre : "¿Quién?", async () => {
          const l = C.adultos().map(x => ({valor: x.id, texto: x.nombre}));
          if (nuevo && l.length > 1) { l.push({valor: "*", texto: "Entre los dos", detalle: "Con la parte que cada quien cubre en esa categoría"}); }
          const r = await MB.escoger("Pagado por", l, v.persona_id);
          if (r) { v.persona_id = r; pintarDatos(); }
        }, "Pagado por"),
        ficha(icono("etiqueta", 18), v.forma_pago || "Forma", async () => {
          const r = await MB.escoger("Forma de pago", FORMAS.map(x => ({valor: x, texto: x})), v.forma_pago);
          if (r) { v.forma_pago = r; pintarDatos(); }
        }, "Forma de pago"),
        h("button", {type: "button", clase: "dato", "aria-expanded": String(mas), "al-click": () => { mas = !mas; pintarDatos(); pintarMas(); if (mas) { e.mas.scrollIntoView({block: "nearest"}); } }}, h("span", {texto: mas ? "Menos" : "Más"})));
    }
    function pintarPartes() {
      if (!e.partes) { return; }
      const total = monto() || 0, resto = total - partes.reduce((s, x) => s + (x.monto || 0), 0);
      e.partes.replaceChildren(...partes.map((x, i) => h("div", {clase: "parte"},
        h("button", {type: "button", clase: "campo parte__cat", "al-click": async () => { const r = await MB.escoger("Categoría", opcionesCategoria(C), x.categoria_id); if (r) { x.categoria_id = r; pintarPartes(); } }},
          x.categoria_id ? C.buscar("categorias", x.categoria_id).nombre : "Escoger categoría"),
        h("input", {clase: "campo", inputmode: "decimal", "aria-label": "Monto de esta parte", placeholder: "Monto", valor: x.monto ? MB.miles(x.monto) : "", "al-change": ev => { const n = MB.leerNumero(ev.target.value); x.monto = isNaN(n) ? 0 : n; pintarPartes(); }}),
        h("button", {type: "button", clase: "redondo", "aria-label": "Quitar esta parte", "al-click": () => { partes.splice(i, 1); pintarPartes(); }}, icono("x", 18)))),
        partes.length ? h("small", {clase: resto <= 0 ? "error" : "", texto: resto > 0 ? "En la categoría principal quedan " + MB.dinero(resto, v.moneda) : "Las partes suman más que el total"}) : "");
    }
    function pintarMas() {
      e.mas.hidden = !mas;
      if (!mas) { return; }
      const cat = C.buscar("categorias", v.categoria_id);
      const anuales = C.t("anuales").slice().sort((a, b) => (a.orden || 0) - (b.orden || 0));
      e.partes = h("div", {clase: "partes"});
      e.foto = h("div", {clase: "recibo"});
      const elegirFoto = async ev => {
        const f = ev.target.files[0];
        if (!f) { return; }
        try { v.recibo_id = await A.guardarFoto(f); pintarFoto(); } catch (x) { MB.avisar("Esa foto no se pudo leer. Pruebe con otra."); }
      };
      const pintarFoto = async () => {
        if (!v.recibo_id) {
          e.foto.replaceChildren(h("label", {clase: "boton boton--segundo"}, icono("camara", 20), "Foto del recibo", h("input", {type: "file", accept: "image/*", clase: "sr", "al-change": elegirFoto})));
          return;
        }
        const u = await A.urlFoto(v.recibo_id);
        e.foto.replaceChildren(u ? h("button", {type: "button", clase: "recibo__foto", "aria-label": "Ver el recibo", "al-click": () => MB.verFoto(u)}, h("img", {src: u, alt: "Recibo"})) : h("small", {texto: "El recibo está en otro teléfono"}),
          h("button", {type: "button", clase: "boton boton--segundo", texto: "Quitar foto", "al-click": () => { v.recibo_id = null; pintarFoto(); }}));
      };
      e.mas.replaceChildren(h("div", {clase: "linea"}, h("label", {for: "g-nota", texto: "Nota"}), h("input", {id: "g-nota", clase: "campo", valor: v.nota || "", autocomplete: "off", "al-input": x => { v.nota = x.target.value; }})),
        cat && cat.papel === "proyectos" ? h("div", {clase: "linea"}, h("label", {for: "g-pro", texto: "Para cuál proyecto"}), h("select", {id: "g-pro", clase: "campo", valor: v.proyecto_id || "", "al-change": x => { v.proyecto_id = x.target.value || null; }},
          h("option", {value: "", texto: "Todavía sin decidir"}), C.t("proyectos").map(p => h("option", {value: p.id, texto: p.nombre})))) : null,
        anuales.length && (!cat || cat.grupo !== "Metas") ? h("div", {clase: "linea"}, h("label", {for: "g-anu", texto: "¿Sale del fondo de gastos anuales?"}), h("select", {id: "g-anu", clase: "campo", valor: v.anual_id || "", "al-change": x => { v.anual_id = x.target.value || null; }},
          h("option", {value: "", texto: "No, es del mes"}), anuales.map(a => h("option", {value: a.id, texto: a.concepto})))) : null,
        e.foto,
        nuevo ? h("div", {clase: "botones botones--inicio"}, h("button", {type: "button", clase: "boton boton--segundo", texto: "Dividir en categorías", "al-click": () => { partes.push({categoria_id: null, monto: 0}); pintarPartes(); }}),
          h("button", {type: "button", clase: "boton boton--segundo", "aria-pressed": String(repetir), "al-click": x => { repetir = !repetir; x.currentTarget.setAttribute("aria-pressed", String(repetir)); }}, icono("repetir", 18), "Se repite cada mes")) : null,
        e.partes);
      pintarFoto(); pintarPartes();
    }
    function leerFrase() {
      /* "super 25 mil ayer": llena lo que encuentre y deja la descripción limpia */
      const s = e.desc.value.trim();
      if (!s) { v.descripcion = ""; return; }
      if (nuevo && !monto() && /\d/.test(s)) {
        const r = MB.interpretar(s, C);
        if (r.monto) {
          expr = String(r.monto).replace(".", ","); v.moneda = r.moneda;
          ["fecha", "forma_pago", "persona_id"].forEach(k => { if (r[k]) { v[k] = r[k]; } });
          if (r.categoria_id && !tocada) { v.categoria_id = r.categoria_id; }
          e.desc.value = r.descripcion || "";
          pintarMonto(); pintarDatos(); pintarCategorias();
        }
      }
      v.descripcion = e.desc.value.trim();
    }
    function guardar(otro) {
      if (guardando) { return; }
      leerFrase();
      const n = monto();
      if (!(n > 0)) { return MB.avisar("Falta el monto"); }
      if (v.persona_id !== "*" && !C.buscar("personas", v.persona_id)) { return MB.avisar("Falta quién pagó"); }
      const suma = partes.reduce((s, x) => s + x.monto, 0);
      if (partes.some(x => !x.categoria_id || !(x.monto > 0)) || (partes.length && suma >= n)) { return MB.avisar("Revise las partes: cada una lleva categoría y monto, y suman menos que el total"); }
      const base = Object.assign({}, v, {tc: v.moneda === "USD" ? v.tc || C.tc() : null});
      const cat0 = C.buscar("categorias", v.categoria_id);
      if (!cat0 || cat0.papel !== "proyectos") { base.proyecto_id = null; }
      if (cat0 && cat0.grupo === "Metas") { base.anual_id = null; }
      let lineas = [Object.assign({}, base, {monto: Math.round((n - suma) * 100) / 100})].concat(partes.map(x => Object.assign({}, base, {categoria_id: x.categoria_id, monto: x.monto, proyecto_id: null})));
      if (v.persona_id === "*") {
        lineas = lineas.flatMap(l => {
          const c = C.buscar("categorias", l.categoria_id), cent = l.moneda === "USD" ? 100 : 1, r = C.repartir(Math.round(l.monto * cent), c && c.partes);
          return Object.entries(r).filter(x => x[1] > 0).map(([p, m]) => Object.assign({}, l, {persona_id: p, monto: m / cent}));
        });
      }
      if (lineas.length > 1) { const lote = MB.nuevoId(); lineas.forEach(l => { l.lote_id = lote; }); }
      const lista = lineas.map(l => ["gastos", l]);
      if (repetir) {
        const id = MB.nuevoId();
        lista.push(["recurrentes", {id, descripcion: v.descripcion || (cat0 ? cat0.nombre : "Gasto"), categoria_id: v.categoria_id, persona_id: v.persona_id === "*" ? lineas[0].persona_id : v.persona_id, monto: n, moneda: v.moneda,
          dia: Number(v.fecha.slice(8)), forma_pago: v.forma_pago, activo: 1, desde: v.fecha.slice(0, 7)}]);
        lineas[0].recurrente_id = id;
      }
      let hechas;
      try { hechas = A.guardarVarios(lista); } catch (x) { return MB.avisar(x.message); }
      guardando = true;
      recordar.poner("forma", v.forma_pago);
      if (v.persona_id !== "*") { recordar.poner("persona", v.persona_id); }
      if (navigator.vibrate) { navigator.vibrate(12); }
      const D = A.C(), f = cat0 && D.mes(v.fecha.slice(0, 7)).filas.find(x => x.cat.id === cat0.id);
      const queda = v.anual_id ? "Sale del fondo anual." : !cat0 ? "Le falta la categoría." : cat0.grupo === "Metas" ? "Apartado para " + cat0.nombre + "." : f && f.plan ? (f.queda >= 0 ? "Quedan " + MB.colones(f.queda) + " en " + cat0.nombre + "." : cat0.nombre + " se pasó " + MB.colones(-f.queda) + ".") : "";
      const ids = hechas.slice(0, lineas.length).map(x => x.id), rec = repetir ? hechas[hechas.length - 1].id : null;
      hoja.cerrar().then(() => {
        MB.avisar((nuevo ? "Anotado. " : "Guardado. ") + queda, nuevo ? {texto: "Deshacer", hacer: () => { A.borrar("gastos", ids); if (rec) { A.borrar("recurrentes", rec); } }} : null);
        if (otro) { MB.anotar({fecha: v.fecha, persona_id: v.persona_id === "*" ? undefined : v.persona_id}); }
      });
    }

    const claves = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "-", "000", "0", ",", "+"];
    const sugeridas = Array.from(new Set(C.t("gastos").slice().sort((a, b) => a.fecha < b.fecha ? 1 : -1).map(g => g.descripcion).filter(Boolean))).slice(0, 60);
    e.desc = h("input", {clase: "campo", id: "g-desc", list: "g-sug", autocomplete: "off", autocapitalize: "sentences", enterkeyhint: "done", placeholder: "Ej.: super 25 mil ayer", "aria-label": "Descripción", valor: v.descripcion || "",
      "al-input": () => { if (!tocada) { const c = MB.sugerirCategoria(MB.interpretar(e.desc.value, C).descripcion || "", C); if (c !== v.categoria_id && (c || v.categoria_id)) { v.categoria_id = c; pintarCategorias(); } } },
      "al-change": leerFrase, "al-keydown": x => { if (x.key === "Enter") { x.preventDefault(); leerFrase(); e.desc.blur(); } }});
    e.monto = h("div", {clase: "monto"}); e.cats = h("div", {clase: "cats"}); e.datos = h("div", {clase: "datos"}); e.mas = h("div", {clase: "mas"});
    hoja = MB.abrirHoja(nuevo ? "Anotar gasto" : "Cambiar gasto", h("div", {clase: "hoja__cuerpo anotar"}, e.monto, e.desc, h("datalist", {id: "g-sug"}, sugeridas.map(x => h("option", {value: x}))), e.cats, e.datos, e.mas,
      h("div", {clase: "teclado"}, claves.map(k => h("button", {type: "button", clase: /[+\-×÷]/.test(k) ? "tecla tecla--op" : "tecla", "aria-label": {"+": "más", "-": "menos", "×": "por", "÷": "entre", ",": "coma"}[k], texto: k === "-" ? "−" : k, "al-click": () => tecla(k)}))),
      h("div", {clase: "botones anotar__pie"},
        nuevo ? null : h("button", {type: "button", clase: "redondo redondo--mal", "aria-label": "Borrar gasto", "al-click": async () => { await hoja.cerrar(); MB.borrarConDeshacer("gastos", v.id, "Gasto borrado"); }}, icono("borrar")),
        h("button", {type: "button", clase: "boton boton--segundo", texto: nuevo ? "Y otro" : "Repetir hoy", "al-click": nuevo ? () => guardar(true) : async () => { await hoja.cerrar(); const c = Object.assign({}, previo); ["id", "rev", "editado", "editado_por", "recibo_id", "lote_id", "recurrente_id", "tc"].forEach(k => delete c[k]); c.fecha = C.hoy; MB.anotar(c); }}),
        h("button", {type: "button", clase: "boton boton--lleno", texto: "Guardar", "al-click": () => guardar(false)}))), {clase: "hoja--anotar"});
    hoja.d.addEventListener("keydown", x => {
      if (x.target.matches("input, select, textarea") || x.ctrlKey || x.metaKey) { return; }
      const k = {"*": "×", "/": "÷", ".": ",", Backspace: "borrar"}[x.key] || x.key;
      if (claves.includes(k) || k === "borrar") { x.preventDefault(); tecla(k); }
      if (x.key === "Enter" && !x.target.matches("button")) { guardar(false); }
    });
    pintarMonto(); pintarDatos(); pintarCategorias();
    hoja.d.querySelector(".monto").tabIndex = -1; hoja.d.querySelector(".monto").focus();
  };

  MB.verFoto = u => MB.abrirHoja("Recibo", h("div", {clase: "hoja__cuerpo"}, h("img", {src: u, alt: "Recibo", clase: "foto-grande"})), {clase: "hoja--alta"});

  /* Un ingreso que llegó */
  MB.anotarIngreso = function (previo) {
    const C = A.C(), p = previo || {}, q = yo();
    const planes = C.t("ingresos_plan").filter(x => x.activo !== 0);
    MB.formulario(p.id ? "Cambiar ingreso" : "Anotar ingreso", [
      {id: "monto", etiqueta: "Monto", tipo: "monto", obligatorio: true, min: 0.01}, {id: "moneda", etiqueta: "Moneda", tipo: "opcion", opciones: [["CRC", "Colones"], ["USD", "Dólares"]]},
      {id: "tc", etiqueta: "Tipo de cambio de ese día", tipo: "numero", min: 1, si: v => v.moneda === "USD"},
      {id: "persona_id", etiqueta: "Quién lo recibió", tipo: "persona"}, {id: "fecha", etiqueta: "Fecha", tipo: "fecha", obligatorio: true},
      {id: "plan_id", etiqueta: "Corresponde a", tipo: "opcion", vacio: "Un ingreso que no estaba previsto", opciones: planes.map(x => [x.id, x.nombre + " (" + ((C.buscar("personas", x.persona_id) || {}).corto || "") + ")"]),
        ayuda: "Lo que no estaba previsto se suma al dinero para repartir del mes."},
      {id: "descripcion", etiqueta: "Descripción", tipo: "texto"}],
    Object.assign({fecha: C.hoy, moneda: "CRC", tc: C.tc(), persona_id: q && q.id}, p), r => {
      if (r.moneda !== "USD") { r.tc = null; }
      A.guardar("ingresos", r);
      setTimeout(() => MB.avisar(r.plan_id ? "Ingreso anotado" : "Ingreso anotado. Hoy es buen día para repartirlo.", {texto: "Repartir", hacer: () => { location.hash = "#/apartar"; }}), 50);
    }, p.id ? {borrar: () => MB.borrarConDeshacer("ingresos", p.id, "Ingreso borrado")} : {});
  };
})(MB);
