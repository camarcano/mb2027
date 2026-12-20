/* Presentación en familia: las mismas lecciones del curso, para verlas los cuatro juntos. */
(function () {
  "use strict";
  var D = window.DATOS, h = MB.h, vaciar = MB.vaciar;
  var raiz = document.getElementById("app");
  var nombreBarra = document.getElementById("barra-persona");
  var actual = null;                 // {ruta, leccion, n}: la lección en pantalla y la diapositiva actual
  var directo = MB.parametros();     // ?persona=2&leccion=3 abre directo (solo al iniciar)

  function pintar(nodo) {
    vaciar(raiz);
    raiz.appendChild(nodo);
    document.body.classList.toggle("en-presentacion", !!actual);
    window.scrollTo(0, 0);
  }

  // ---------------------------------------------------------------- Índice
  function indice(idRuta) {
    var r = D.rutas.filter(function (x) { return x.id === idRuta; })[0] || D.rutas[0];
    actual = null;
    nombreBarra.textContent = "";
    document.title = "Presentación en familia";
    pintar(h("div", null,
             h("h1", {texto: "Presentación en familia"}),
             h("p", {clase: "portada__intro", texto: D.portada_presentacion}),
             h("nav", {clase: "indice__rutas", "aria-label": "Rutas"}, D.rutas.map(function (x) {
               return h("a", {clase: "pill " + (x.id === r.id ? "pill--activa" : ""), href: "#/indice/" + x.id,
                              texto: x.nombre});
             })),
             h("p", {clase: "chico tinta-2", estilo: "margin-top: 12px;", texto: r.descripcion}),
             h("div", {clase: "lista-lecciones"}, r.lecciones.map(function (l) {
               return h("a", {clase: "ficha ficha--lista", href: "#/" + r.id + "/" + l.numero},
                        h("span", {clase: "numero", texto: String(l.numero)}),
                        h("span", {clase: "ficha__titulo", texto: l.titulo}),
                        h("span", {clase: "pill", texto: (l.diapositivas.length + 3) + " diapositivas"}),
                        h("span", {clase: "ficha__detalle", texto: l.resumen}));
             })),
             h("div", {clase: "indice__ayuda"},
               h("span", null, h("kbd", {texto: "→"}), " o ", h("kbd", {texto: "espacio"}), " avanza; ",
                h("kbd", {texto: "←"}), " vuelve"),
               h("span", null, h("kbd", {texto: "F"}), " pantalla completa; ", h("kbd", {texto: "Esc"}), " al índice"),
               h("span", null, "En el celular: desliza o toca la pantalla."))));
  }

  // ---------------------------------------------------------------- Diapositivas
  function diapositivasDe(l, r) {
    var lista = [h("section", {clase: "pres__titulo"},
                   h("div", {clase: "leccion__titulo-chico",
                             texto: "Lección " + l.numero + " de " + r.lecciones.length + " · " + r.nombre}),
                   h("h1", {texto: l.titulo}), h("p", {clase: "pres__resumen", texto: l.resumen}))];
    lista = lista.concat(l.diapositivas.map(function (d) {
      return h("div", {clase: "tarjeta"}, Diapositivas.render(d));
    }));
    lista.push(h("div", {clase: "tarjeta pres__conversar"},
                 h("span", {clase: "casa__etiqueta", texto: "Para conversar en familia"}),
                 h("h2", {texto: l.conversar}),
                 h("div", {clase: "aviso"}, h("strong", {texto: "La tarea en el libro: "}), l.tarea)));
    lista.push(h("section", {clase: "pres__fin"},
                 h("div", {clase: "leccion__titulo-chico", texto: "Fin de la lección " + l.numero}),
                 h("h2", {texto: "¿Qué fue lo que más les quedó?"}),
                 h("p", {clase: "tinta-2", texto: "Cada quien dice una cosa que va a aplicar este mes."})));
    return lista;
  }

  function mostrar(idRuta, numero, n) {
    var r = D.rutas.filter(function (x) { return x.id === idRuta; })[0];
    var l = r && r.lecciones.filter(function (x) { return x.numero === numero; })[0];
    var diapos, total, escenario, botonAnterior, botonSiguiente;
    if (!l) { location.hash = "#/indice/" + (r ? r.id : D.rutas[0].id); return; }
    if (!actual || actual.l !== l) { actual = {r: r, l: l, diapos: diapositivasDe(l, r), n: 0}; }
    actual.n = Math.max(0, Math.min(n, actual.diapos.length - 1));
    diapos = actual.diapos;
    total = diapos.length;
    nombreBarra.textContent = r.nombre;
    document.title = "Lección " + l.numero + ". " + l.titulo + " · Presentación en familia";

    function ir(delta) {
      var nuevo = actual.n + delta;
      if (nuevo < 0 || nuevo >= total) { location.hash = "#/indice/" + r.id; return; }
      mostrar(idRuta, numero, nuevo);
    }
    function pantallaCompleta() {
      try {
        if (document.fullscreenElement) { document.exitFullscreen(); }
        else { document.documentElement.requestFullscreen(); }
      } catch (e) { /* el navegador no lo permite: se sigue en pantalla normal */ }
    }
    botonAnterior = h("button", {clase: "boton boton--segundo", type: "button", "aria-label": "Anterior",
                                 "al-click": function (ev) { ev.stopPropagation(); ir(-1); }},
                      MB.icono("volver"), h("span", {clase: "chico", texto: "Anterior"}));
    botonSiguiente = h("button", {clase: "boton", type: "button", "aria-label": "Siguiente",
                                  "al-click": function (ev) { ev.stopPropagation(); ir(1); }},
                       h("span", {clase: "chico", texto: actual.n === total - 1 ? "Al índice" : "Siguiente"}), MB.icono("flecha"));

    // Tocar a la izquierda vuelve, tocar en el resto avanza; deslizar también cambia de diapositiva
    var x0 = null;
    escenario = h("div", {clase: "pres__escenario", "al-click": function (ev) {
      if (x0 !== null && Math.abs(ev.clientX - x0) > 40) { return; }   // fue un arrastre, no un toque
      ir(ev.clientX < window.innerWidth * 0.25 ? -1 : 1);
    }, "al-touchstart": function (ev) { x0 = ev.touches[0].clientX; }}, diapos[actual.n]);
    escenario.addEventListener("touchend", function (ev) {
      var dx = ev.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 50) { ev.preventDefault(); ir(dx < 0 ? 1 : -1); }
    }, {passive: false});
    escenario.addEventListener("touchmove", function (ev) {
      // un deslizamiento vertical corto se trata como toque; uno largo, como desplazamiento
      if (x0 !== null && Math.abs(ev.touches[0].clientX - x0) > 50) { ev.preventDefault(); }
    }, {passive: false});

    var progreso = h("div", {clase: "pres__progreso", "aria-hidden": "true"}, h("div", {estilo: "width: " + (100 * (actual.n + 1) / total) + "%;"}));
    pintar(h("div", {clase: "pres"}, progreso,
             h("header", {clase: "pres__barra"},
               h("a", {clase: "boton boton--fantasma", href: "#/indice/" + r.id, texto: "Índice"}),
               h("span", {clase: "barra__titulo", texto: l.titulo}),
               h("span", {clase: "pres__cuenta", texto: (actual.n + 1) + " / " + total}),
               h("button", {clase: "boton boton--fantasma", type: "button", "aria-label": "Pantalla completa",
                            title: "Pantalla completa (tecla F)", "al-click": pantallaCompleta}, MB.icono("pantalla"))),
             escenario,
             h("div", {clase: "pres__presencia"},
               botonAnterior,
               h("div", {clase: "pres__salto", "aria-hidden": "true"},
                 diapos.map(function (_, i) { return h("button", {tabindex: -1, clase: i === actual.n ? "actual" : (i < actual.n ? "vista" : "")}); })),
               botonSiguiente)));
    escenario.scrollTop = 0;
  }

  // ---------------------------------------------------------------- Teclado
  document.addEventListener("keydown", function (ev) {
    var etiqueta = ev.target.tagName, esControl = etiqueta === "A" || etiqueta === "BUTTON";
    if (!actual || ev.altKey || ev.ctrlKey || ev.metaKey) { return; }
    if (etiqueta === "INPUT" || etiqueta === "TEXTAREA") { return; }
    function adelante() {
      if (actual.n === actual.diapos.length - 1) { location.hash = "#/indice/" + actual.r.id; }
      else { mostrar(actual.r.id, actual.l.numero, actual.n + 1); }
    }
    function atras() {
      if (actual.n === 0) { location.hash = "#/indice/" + actual.r.id; }
      else { mostrar(actual.r.id, actual.l.numero, actual.n - 1); }
    }
    if (ev.key === "ArrowRight" || ev.key === "PageDown" || ev.key === " " || (ev.key === "Enter" && !esControl)) {
      ev.preventDefault();
      adelante();
    } else if (ev.key === "ArrowLeft" || ev.key === "PageUp") {
      ev.preventDefault();
      atras();
    } else if (ev.key === "Escape") {
      if (!document.fullscreenElement) { location.hash = "#/indice/" + actual.r.id; }
    } else if (ev.key === "f" || ev.key === "F") {
      ev.preventDefault();
      try {
        if (document.fullscreenElement) { document.exitFullscreen(); } else { document.documentElement.requestFullscreen(); }
      } catch (e) { /* sin pantalla completa */ }
    }
  });

  // ---------------------------------------------------------------- Rutas de la página
  function leer() {
    var m, per;
    if (directo && directo.persona) {
      per = D.personas[Number(directo.persona) - 1];
      m = Number(directo.leccion) || 1;
      directo = null;
      if (per && per.ruta) { mostrar(per.ruta, m, 0); return; }
    }
    m = location.hash.match(/^#\/indice\/([^/]+)$/);
    if (m) { indice(decodeURIComponent(m[1])); return; }
    m = location.hash.match(/^#\/([^/]+)\/(\d+)$/);
    if (m && D.rutas.some(function (x) { return x.id === m[1]; })) {
      mostrar(decodeURIComponent(m[1]), Number(m[2]), 0);
      return;
    }
    location.hash = "#/indice/" + D.rutas[0].id;
  }

  window.addEventListener("hashchange", leer);
  leer();
})();
