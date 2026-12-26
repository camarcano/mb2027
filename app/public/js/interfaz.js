/* Piezas de la pantalla que usan todas las vistas: hojas que suben desde abajo, avisos, formularios y gráficas. */
(function (MB) {
  "use strict";
  const {h, svg, icono} = MB;

  // ---------------------------------------------------------------- Avisos
  let caja = null, relojAviso = null;
  function avisar(texto, accion) {
    /* accion: {texto, hacer}. El aviso va por encima de las hojas abiertas. */
    if (!caja) { caja = h("div", {clase: "aviso-flota", role: "status", popover: "manual"}); document.body.append(caja); }
    caja.replaceChildren(h("span", {texto}), accion ? h("button", {type: "button", texto: accion.texto, "al-click": () => { cerrar(); accion.hacer(); }}) : "");
    const cerrar = () => { try { caja.hidePopover(); } catch (e) { /* ya estaba cerrado */ } };
    cerrar();
    try { caja.showPopover(); } catch (e) { /* sin popover: queda dentro de la página */ }
    clearTimeout(relojAviso);
    relojAviso = setTimeout(cerrar, accion ? 7000 : 3800);
  }

  // ---------------------------------------------------------------- Hojas (el botón Atrás del teléfono las cierra)
  const hojas = [];
  function abrirHoja(titulo, contenido, opciones) {
    opciones = opciones || {};
    const d = h("dialog", {clase: "hoja" + (opciones.clase ? " " + opciones.clase : ""), "aria-label": titulo});
    let resolver;
    const hoja = {d, cerrada: new Promise(r => { resolver = r; }), alCerrar: opciones.alCerrar};
    hoja.cerrar = () => {
      if (hojas.includes(hoja)) {
        history.back();
        // Si el navegador no avisa del regreso (pasa dentro de algunos marcos), se cierra igual
        setTimeout(() => { const i = hojas.indexOf(hoja); if (i >= 0) { hojas.splice(i).reverse().forEach(x => x._quitar()); } }, 600);
      }
      return hoja.cerrada;
    };
    hoja._quitar = () => { d.close(); d.remove(); if (hoja.alCerrar) { hoja.alCerrar(); } resolver(); };
    d.append(h("header", {clase: "hoja__cabeza"}, h("h2", {texto: titulo}),
      h("button", {clase: "redondo", type: "button", "aria-label": "Cerrar", "al-click": hoja.cerrar}, icono("x"))),
      typeof contenido === "function" ? contenido(hoja) : contenido);
    d.addEventListener("cancel", e => { e.preventDefault(); hoja.cerrar(); });
    d.addEventListener("click", e => { if (e.target === d) { hoja.cerrar(); } });
    document.body.append(d);
    d.showModal();
    hojas.push(hoja);
    history.pushState({hojas: hojas.length}, "");
    return hoja;
  }
  addEventListener("popstate", e => {
    const quedan = (e.state && e.state.hojas) || 0;
    while (hojas.length > quedan) { hojas.pop()._quitar(); }
  });

  function confirmar(texto, boton) {
    return new Promise(listo => {
      let si = false;
      abrirHoja("Confirmar", hoja => h("div", {clase: "hoja__cuerpo"}, h("p", {texto}),
        h("div", {clase: "botones"}, h("button", {clase: "boton boton--segundo", type: "button", texto: "Cancelar", "al-click": hoja.cerrar}),
          h("button", {clase: "boton boton--mal", type: "button", texto: boton, "al-click": () => { si = true; hoja.cerrar(); }}))),
      {clase: "hoja--corta", alCerrar: () => listo(si)});
    });
  }

  function escoger(titulo, opciones, actual) {
    /* opciones: [{valor, texto, detalle, icono, grupo}]. Devuelve el valor o undefined si se cierra. */
    return new Promise(listo => {
      let r;
      abrirHoja(titulo, hoja => {
        const lista = h("div", {clase: "opciones"});
        const pintar = q => {
          let grupo = null;
          const hijos = [];
          opciones.filter(o => !q || MB.plano(o.texto).includes(q)).forEach(o => {
            if (o.grupo && o.grupo !== grupo) { grupo = o.grupo; hijos.push(h("h3", {texto: grupo})); }
            hijos.push(h("button", {type: "button", clase: "opcion", "aria-pressed": String(o.valor === actual), "al-click": () => { r = {v: o.valor}; hoja.cerrar(); }},
              o.icono ? h("span", {clase: "ficha"}, icono(o.icono)) : null, h("span", {clase: "opcion__texto"}, o.texto, o.detalle ? h("small", {texto: o.detalle}) : null),
              o.valor === actual ? icono("ok") : null));
          });
          lista.replaceChildren(...(hijos.length ? hijos : [h("p", {clase: "vacio", texto: "Nada con ese nombre."})]));
        };
        pintar("");
        return h("div", {clase: "hoja__cuerpo"}, opciones.length > 9 ? h("input", {clase: "campo", type: "search", placeholder: "Buscar", "aria-label": "Buscar", "al-input": e => pintar(MB.plano(e.target.value))}) : null, lista);
      }, {alCerrar: () => listo(r && r.v)});
    });
  }

  // ---------------------------------------------------------------- Formularios
  /* campos: [{id, etiqueta, tipo, opciones, ayuda, obligatorio, min, max, si(valores)}]
     tipos: texto, largo, monto, numero, porcentaje, fecha, mes, opcion, si, clave, categoria, persona */
  function opcionesDe(c) {
    const C = MB.A.C();
    if (c.tipo === "persona") { return (c.todas ? C.personas() : C.adultos()).map(p => [p.id, p.nombre]); }
    if (c.tipo === "categoria") { return C.categorias().filter(x => !c.filtro || c.filtro(x)).map(x => [x.id, x.nombre]); }
    return c.opciones;
  }
  function formulario(titulo, campos, valores, alGuardar, extra) {
    extra = extra || {};
    return abrirHoja(titulo, hoja => {
      const v = Object.assign({}, valores), entradas = {};
      const error = h("p", {clase: "error", role: "alert", hidden: true});
      const cajas = campos.map(c => {
        let e;
        const at = {id: "c-" + c.id, clase: "campo", name: c.id};
        const val = v[c.id];
        if (["opcion", "persona", "categoria"].includes(c.tipo)) {
          e = h("select", Object.assign(at, {valor: val === null || val === undefined ? "" : val}), c.vacio ? h("option", {value: "", texto: c.vacio}) : null,
            opcionesDe(c).map(([a, b]) => h("option", {value: a, texto: b})));
          if (e.selectedIndex < 0) { e.selectedIndex = 0; }
        } else if (c.tipo === "si") {
          e = h("input", {id: at.id, type: "checkbox", clase: "interruptor", role: "switch"}); e.checked = !!val;
        } else if (c.tipo === "largo") { e = h("textarea", Object.assign(at, {rows: 3, valor: val || ""}));
        } else {
          const num = ["monto", "numero", "porcentaje"].includes(c.tipo);
          e = h("input", Object.assign(at, {type: {fecha: "date", mes: "month", clave: "password"}[c.tipo] || "text", inputmode: num ? "decimal" : null, autocomplete: c.autocompletar || "off",
            placeholder: c.ejemplo, valor: val === null || val === undefined ? "" : c.tipo === "porcentaje" ? String(Math.round(val * 1000) / 10).replace(".", ",") : num ? String(val).replace(".", ",") : val}));
          if (c.tipo === "monto") {
            const poner = () => { const n = MB.leerNumero(e.value); if (!isNaN(n)) { e.value = n % 1 ? String(n).replace(".", ",") : MB.miles(n); } };
            poner(); e.addEventListener("blur", poner);
          }
        }
        entradas[c.id] = e;
        const caja = h("div", {clase: "linea" + (c.tipo === "si" ? " linea--si" : "")}, h("label", {for: at.id, texto: c.etiqueta}), e, c.ayuda ? h("small", {texto: c.ayuda}) : null);
        return [c, caja];
      });
      const leer = c => {
        const e = entradas[c.id];
        if (c.tipo === "si") { return e.checked ? 1 : 0; }
        const s = e.value.trim();
        if (["monto", "numero", "porcentaje"].includes(c.tipo)) {
          if (!s) { return null; }
          const n = MB.leerNumero(s);
          return c.tipo === "porcentaje" ? n / 100 : n;
        }
        return s || null;
      };
      const mostrar = () => { const a = {}; campos.forEach(c => { a[c.id] = leer(c); }); cajas.forEach(([c, caja]) => { caja.hidden = !!c.si && !c.si(a); }); };
      const boton = h("button", {clase: "boton", type: "submit", texto: extra.boton || "Guardar"});
      const f = h("form", {clase: "hoja__cuerpo formulario", novalidate: true, "al-input": mostrar, "al-submit": async ev => {
        ev.preventDefault();
        const r = Object.assign({}, valores);
        try {
          campos.forEach(c => {
            const caja = cajas.find(x => x[0] === c)[1], x = leer(c);
            if (caja.hidden) { return; }
            if (c.obligatorio && (x === null || x === "")) { entradas[c.id].focus(); throw new Error("Falta: " + c.etiqueta.toLowerCase()); }
            if (typeof x === "number" && (isNaN(x) || (c.min !== undefined && x < c.min) || (c.max !== undefined && x > c.max))) { entradas[c.id].focus(); throw new Error("Revise: " + c.etiqueta.toLowerCase()); }
            r[c.id] = x;
          });
          boton.disabled = true;
          await alGuardar(r);
          hoja.cerrar();
        } catch (e) { error.textContent = e.message; error.hidden = false; boton.disabled = false; }
      }}, extra.antes || null, cajas.map(x => x[1]), extra.despues || null, error, h("div", {clase: "botones"},
        extra.borrar ? h("button", {clase: "boton boton--segundo boton--borrar", type: "button", "al-click": async () => { await hoja.cerrar(); extra.borrar(); }}, icono("borrar", 18), extra.textoBorrar || "Borrar") : null, boton));
      mostrar();
      return f;
    }, {clase: extra.clase});
  }
  function borrarConDeshacer(t, ids, texto) {
    const deshacer = MB.A.borrar(t, ids);
    avisar(texto, {texto: "Deshacer", hacer: deshacer});
  }

  // ---------------------------------------------------------------- Piezas pequeñas
  function iconoCat(c, clase) { return h("span", {clase: "ficha " + (clase || ""), "data-grupo": c ? c.grupo : null}, icono(c ? c.icono : "etiqueta")); }
  function barra(real, plan, meta) {
    /* Lo lleno es lo real; la marca es el plan. meta: pasarse es bueno. */
    const tope = Math.max(plan, real, 1), pasado = !meta && real > plan + 0.5;
    return h("span", {clase: "medidor" + (pasado ? " medidor--pasado" : meta ? " medidor--meta" : ""), role: "img", "aria-label": MB.porciento(plan ? real / plan : 0) + " del plan"},
      h("i", {estilo: {width: real / tope * 100 + "%"}}), pasado ? h("b", {estilo: {left: plan / tope * 100 + "%"}}) : null);
  }
  function selectorMes(mes, alCambiar) {
    return h("div", {clase: "mes"}, h("button", {clase: "redondo", type: "button", "aria-label": "Mes anterior", "al-click": () => alCambiar(MB.sumarMeses(mes, -1))}, icono("volver")),
      h("button", {clase: "mes__nombre", type: "button", "al-click": () => alCambiar(MB.hoy().slice(0, 7)), title: "Volver al mes actual"}, MB.nombreMes(mes)),
      h("button", {clase: "redondo", type: "button", "aria-label": "Mes siguiente", "al-click": () => alCambiar(MB.sumarMeses(mes, 1))}, icono("sigue")));
  }
  function pestanas(opciones, actual, alCambiar, nombre) {
    return h("div", {clase: "pestanas", role: "group", "aria-label": nombre || "Ver"}, opciones.map(([v, t]) =>
      h("button", {type: "button", "aria-pressed": String(v === actual), "al-click": () => alCambiar(v)}, t)));
  }
  function vacio(texto, boton, hacer) { return h("div", {clase: "vacio"}, h("p", {texto}), boton ? h("button", {clase: "boton boton--segundo", type: "button", texto: boton, "al-click": hacer}) : null); }
  function seccion(titulo, enlace, ...hijos) {
    return h("section", {clase: "seccion"}, h("div", {clase: "seccion__cabeza"}, h("h2", {texto: titulo}),
      enlace ? (enlace.ruta ? h("a", {href: enlace.ruta, texto: enlace.texto}) : h("button", {clase: "enlace", type: "button", texto: enlace.texto, "al-click": enlace.hacer})) : null), hijos);
  }
  function filaGasto(g, C, conFecha) {
    const c = C.buscar("categorias", g.categoria_id), p = C.buscar("personas", g.persona_id);
    const detalle = [g.descripcion && c ? c.nombre : c ? null : "Sin categoría", conFecha ? MB.fechaCorta(g.fecha).toLowerCase() : null, g.anual_id ? "del fondo anual" : null].filter(Boolean).join(", ");
    return h("button", {type: "button", clase: "gasto", "al-click": () => MB.anotar(g)}, iconoCat(c),
      h("span", {clase: "gasto__texto"}, h("b", {texto: g.descripcion || (c ? c.nombre : "Gasto")}), h("small", null, p ? h("i", {clase: "punto", "data-color": p.color}) : null, p ? p.corto || p.nombre : "", detalle ? (p ? ", " : "") + detalle : "", g.recibo_id ? icono("camara", 14) : null)),
      h("span", {clase: "gasto__monto"}, MB.dinero(g.monto, g.moneda), g.moneda === "USD" ? h("small", {texto: MB.colones(C.crc(g))}) : null));
  }

  // ---------------------------------------------------------------- Gráficas
  function globo(marco, x, y, lineas) {
    let g = marco.querySelector(".globo");
    if (!g) { g = h("div", {clase: "globo", "aria-hidden": "true"}); marco.append(g); }
    g.replaceChildren(...lineas.map((l, i) => h(i ? "span" : "b", {texto: l})));
    g.hidden = false;
    const w = marco.clientWidth, a = g.offsetWidth;
    g.style.left = Math.max(0, Math.min(w - a, x * w - a / 2)) + "px";
    g.style.top = Math.max(0, y - g.offsetHeight - 8) + "px";
  }
  function escala(max) {
    if (max <= 0) { return {tope: 1, pasos: [0]}; }
    const e = Math.pow(10, Math.floor(Math.log10(max / 3))), b = max / 3 / e, paso = (b <= 1 ? 1 : b <= 2 ? 2 : b <= 2.5 ? 2.5 : b <= 5 ? 5 : 10) * e;
    const n = Math.ceil(max / paso);
    return {tope: n * paso, pasos: Array.from({length: n + 1}, (_, i) => i * paso)};
  }
  const AN = 360, IZQ = 46;
  function lienzo(alto, etiqueta) { return svg("svg", {viewBox: `0 0 ${AN} ${alto}`, class: "grafica", role: "img", "aria-label": etiqueta}); }
  function ejes(s, e, alto, abajo) {
    const y = v => 10 + (alto - abajo - 10) * (1 - v / e.tope);
    e.pasos.forEach(v => { s.append(svg("line", {x1: IZQ, x2: AN, y1: y(v), y2: y(v), class: v ? "g-linea" : "g-eje"}), svg("text", {x: IZQ - 6, y: y(v) + 3.5, "text-anchor": "end", class: "g-texto"}, MB.corto(v).replace("₡", ""))); });
    return y;
  }
  function columnas(datos, op) {
    /* datos: [{nombre, valor, plan, detalle}]. La columna es lo real; la raya, el plan. */
    const alto = 190, s = lienzo(alto, op.etiqueta), e = escala(Math.max(1, ...datos.map(d => Math.max(d.valor || 0, d.plan || 0)))), y = ejes(s, e, alto, 22);
    const paso = (AN - IZQ) / datos.length, an = Math.min(22, paso * 0.62), marco = h("div", {clase: "marco"}, s);
    datos.forEach((d, i) => {
      const cx = IZQ + paso * (i + 0.5), alt = y(0) - y(d.valor || 0), r = Math.min(4, alt, an / 2);
      if (alt > 0) { s.append(svg("path", {d: `M${cx - an / 2} ${y(0)}v${-(alt - r)}q0 ${-r} ${r} ${-r}h${an - 2 * r}q${r} 0 ${r} ${r}v${alt - r}z`, class: "g-col" + (d.resaltar ? " g-col--hoy" : "")})); }
      if (d.plan) { s.append(svg("line", {x1: cx - paso * 0.42, x2: cx + paso * 0.42, y1: y(d.plan), y2: y(d.plan), class: "g-plan"})); }
      s.append(svg("text", {x: cx, y: alto - 6, "text-anchor": "middle", class: "g-texto"}, d.nombre));
      const ver = () => globo(marco, cx / AN, y(Math.max(d.valor || 0, d.plan || 0)) / AN * marco.clientWidth, d.detalle);
      s.append(svg("rect", {x: cx - paso / 2, y: 0, width: paso, height: alto, fill: "transparent", "al-pointerenter": ver, "al-click": ver}));
    });
    marco.addEventListener("pointerleave", () => { const g = marco.querySelector(".globo"); if (g) { g.hidden = true; } });
    return marco;
  }
  function linea(datos, op) {
    /* datos: [{nombre, valor|null, detalle}], metas: [{valor, nombre}] */
    const alto = 190, s = lienzo(alto, op.etiqueta), metas = op.metas || [];
    const e = escala(Math.max(1, ...datos.map(d => d.valor || 0), ...metas.map(m => m.valor))), y = ejes(s, e, alto, 22);
    const paso = (AN - IZQ) / datos.length, x = i => IZQ + paso * (i + 0.5), marco = h("div", {clase: "marco"}, s);
    metas.forEach(m => s.append(svg("line", {x1: IZQ, x2: AN, y1: y(m.valor), y2: y(m.valor), class: "g-plan"}), svg("text", {x: AN, y: y(m.valor) - 4, "text-anchor": "end", class: "g-texto"}, m.nombre)));
    const p = datos.map((d, i) => [d, i]).filter(([d]) => d.valor !== null);
    if (p.length > 1) { s.append(svg("polyline", {points: p.map(([d, i]) => x(i) + "," + y(d.valor)).join(" "), class: "g-serie"})); }
    p.forEach(([d, i]) => s.append(svg("circle", {cx: x(i), cy: y(d.valor), r: 4, class: "g-punto"})));
    datos.forEach((d, i) => {
      s.append(svg("text", {x: x(i), y: alto - 6, "text-anchor": "middle", class: "g-texto"}, d.nombre));
      if (d.valor === null) { return; }
      const ver = () => globo(marco, x(i) / AN, y(d.valor) / AN * marco.clientWidth, d.detalle);
      s.append(svg("rect", {x: x(i) - paso / 2, y: 0, width: paso, height: alto, fill: "transparent", "al-pointerenter": ver, "al-click": ver}));
    });
    marco.addEventListener("pointerleave", () => { const g = marco.querySelector(".globo"); if (g) { g.hidden = true; } });
    return marco;
  }

  function descargar(nombre, texto, tipo) {
    const u = URL.createObjectURL(new Blob([texto], {type: tipo}));
    const a = h("a", {href: u, download: nombre});
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 10000);
  }

  Object.assign(MB, {avisar, abrirHoja, confirmar, escoger, formulario, borrarConDeshacer, iconoCat, barra, selectorMes, pestanas, vacio, seccion, filaGasto, columnas, linea, descargar, hayHoja: () => hojas.length > 0});
})(MB);
