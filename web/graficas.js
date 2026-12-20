/* Gráficas en SVG propio: línea con puntero, columnas y barra segmentada.
   Formas y marcas según la guía de gráficos: líneas de 2 px, columnas de hasta 24 px con la punta
   redondeada, rejilla de un pelo, textos en tinta (nunca en el color de la serie) y tabla de datos. */
var Graficas = (function () {
  "use strict";
  var h = MB.h, NS = "http://www.w3.org/2000/svg";

  function s(tag, atributos, texto) {
    var e = document.createElementNS(NS, tag), k;
    for (k in atributos) { if (atributos[k] !== null && atributos[k] !== undefined) { e.setAttribute(k, atributos[k]); } }
    if (texto !== null && texto !== undefined) { e.textContent = texto; }
    return e;
  }
  function vaciarSvg(svg) { while (svg.firstChild) { svg.removeChild(svg.firstChild); } }

  function ejes(maximo) {
    /* Divisiones redondas (1, 2, 2.5 o 5 por una potencia de diez) con el menor aire por encima del máximo */
    var mejor = null, n, paso, mag, r, redondo;
    for (n = 3; n <= 6; n++) {
      paso = maximo / n;
      mag = Math.pow(10, Math.floor(Math.log10(paso) + 1e-9));
      r = paso / mag;
      redondo = (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * mag;
      if (redondo * n >= maximo && (!mejor || redondo * n < mejor.top)) { mejor = {paso: redondo, top: redondo * n}; }
    }
    if (!mejor) { return {paso: maximo, top: maximo, valores: [0, maximo]}; }
    mejor.valores = [];
    for (n = 0; n <= mejor.top + 1e-6 * mejor.paso; n += mejor.paso) { mejor.valores.push(n); }
    return mejor;
  }

  function compacto(v) {
    /* Cifra corta para el eje: 250 mil, 2,5 M */
    var a = Math.abs(v);
    if (a >= 1e6) { return MB.decimal(v / 1e6, Math.abs(a % 1e6) > 1 ? 1 : 0) + " M"; }
    if (a >= 1000) { return MB.decimal(v / 1000, Math.abs(a % 1000) > 1 ? 1 : 0) + " mil"; }
    return String(Math.round(v));
  }

  function tabla(cabeceras, filas) {
    return h("details", {clase: "tabla-datos"}, h("summary", {texto: "Ver los datos en tabla"}),
             h("table", null,
               h("thead", null, h("tr", null, cabeceras.map(function (c) { return h("th", {scope: "col", texto: c}); }))),
               h("tbody", null, filas.map(function (f) {
                 return h("tr", null, f.map(function (c, i) { return h(i === 0 ? "th" : "td", i === 0 ? {scope: "row"} : null, c); }));
               }))));
  }

  function leyenda(series) {
    return h("div", {clase: "leyenda"}, series.map(function (ser) {
      return h("span", {clase: "leyenda__item"}, h("i", {estilo: "background:" + ser.color}), ser.nombre);
    }));
  }

  function textoAncho(texto) { return String(texto).length * 7 + 2; }

  /* Cada gráfica se redibuja al cambiar el tamaño; cuando su dueño la quita de la pantalla llama a lo que
     esto devuelve, para no dejar escuchas sueltas en la ventana. */
  function seguirTamano(nodo, dibujar) {
    var observador = (window.ResizeObserver) ? new ResizeObserver(dibujar) : null;
    if (observador) { observador.observe(nodo); }
    window.addEventListener("resize", dibujar);
    return function () {
      window.removeEventListener("resize", dibujar);
      if (observador) { observador.disconnect(); }
    };
  }

  // ---------------------------------------------------------------- Línea
  /* op = {etiquetas, series: [{nombre, valores, color}], formato, meta: {valor, texto}, alto, titulo} */
  function linea(op) {
    var caja = h("div", {clase: "graf"}), svg = s("svg", {class: "graf__svg", role: "img", "aria-label": op.titulo || "Gráfica"}),
        punta = h("div", {clase: "graf__tooltip", "aria-hidden": "true"}), guia = s("g"), marcas = s("g"), zona = s("rect"),
        geo = null, destruir = null;
    caja.appendChild(svg);
    caja.appendChild(punta);

    function dibujar() {
      var ancho = caja.clientWidth || 320, alto = op.alto || 260, n = op.etiquetas.length, series = op.series;
      var maximo = 0, m = {arr: 14, der: 20, aba: 26, izq: 58}, ej, X, Y, cada, cada2 = Infinity, i, k, prev, finales, anchoFin = 0;
      series.forEach(function (ser) { ser.valores.forEach(function (v) { if (v > maximo) { maximo = v; } }); });
      if (op.meta) { maximo = Math.max(maximo, op.meta.valor); }
      if (maximo <= 0) { maximo = 1; }
      ej = ejes(maximo * 1.04);
      // sitio para la etiqueta del final de cada línea
      series.forEach(function (ser) { anchoFin = Math.max(anchoFin, textoAncho(op.formato(ser.valores[n - 1]))); });
      m.der = Math.max(m.der, anchoFin + 16);
      X = function (i) { return m.izq + (ancho - m.izq - m.der) * (n > 1 ? i / (n - 1) : 0.5); };
      Y = function (v) { return m.arr + (alto - m.arr - m.aba) * (1 - v / ej.top); };
      geo = {X: X, Y: Y, m: m, ancho: ancho, alto: alto, n: n, series: series, op: op};
      vaciarSvg(svg);
      svg.setAttribute("viewBox", "0 0 " + ancho + " " + alto);
      svg.setAttribute("height", alto);
      ej.valores.forEach(function (v) {
        if (v > 0) { svg.appendChild(s("line", {x1: m.izq, x2: ancho - m.der, y1: Y(v), y2: Y(v), class: "graf__linea"})); }
        svg.appendChild(s("text", {x: m.izq - 8, y: Y(v) + 4, class: "graf__texto", "text-anchor": "end"}, compacto(v)));
      });
      svg.appendChild(s("line", {x1: m.izq, x2: ancho - m.der, y1: Y(0), y2: Y(0), class: "graf__eje"}));
      // Etiquetas del eje separadas por lo menos 56 px, en pasos redondos (10, 20, 12 meses...)
      cada = Math.max(1, Math.ceil(n * 56 / Math.max(60, ancho - m.izq - m.der)));
      [1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30, 60, 120].forEach(function (paso) { if (paso >= cada && paso < cada2) { cada2 = paso; } });
      cada = cada2;
      prev = null;
      for (i = 0; i < n; i += cada) {
        svg.appendChild(s("text", {x: X(i), y: alto - 6, class: "graf__texto", "text-anchor": "middle"}, op.etiquetas[i]));
        prev = i;
      }
      if (n - 1 - cada >= 0 && prev !== n - 1 && X(n - 1) - X(prev) > 44) {
        svg.appendChild(s("text", {x: X(n - 1), y: alto - 6, class: "graf__texto", "text-anchor": "end"}, op.etiquetas[n - 1]));
      }
      if (op.meta) {
        svg.appendChild(s("line", {x1: m.izq, x2: ancho - m.der, y1: Y(op.meta.valor), y2: Y(op.meta.valor), class: "graf__referencia"}));
        svg.appendChild(s("text", {x: ancho - m.der, y: Y(op.meta.valor) - 5, class: "graf__texto graf__texto--fuerte",
                                  "text-anchor": "end"}, op.meta.texto));
      }
      series.forEach(function (ser) {
        var d = ser.valores.map(function (v, i) { return (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1); }).join(" ");
        svg.appendChild(s("path", {d: d, fill: "none", stroke: ser.color, "stroke-width": 2, "stroke-linejoin": "round",
                                   "stroke-linecap": "round"}));
      });
      // Etiqueta solo al final de cada línea. Si dos terminan muy juntas, se queda una sola (o ninguna) y manda la leyenda.
      finales = series.map(function (ser, i) {
        return {i: i, y: Y(ser.valores[n - 1]), v: ser.valores[n - 1], texto: op.formato(ser.valores[n - 1])};
      }).sort(function (a, b) { return a.y - b.y; });
      for (k = 0; k < finales.length; k++) {
        if (k > 0 && finales[k].y - finales[k - 1].mostrada < 15) {
          if (finales[k].texto === finales[k - 1].texto && finales[k - 1].mostrada !== undefined) { continue; }   // misma cifra: una etiqueta
          break;                                                                                            // muy juntas: sin etiqueta
        }
        finales[k].mostrada = finales[k].y;
        svg.appendChild(s("circle", {cx: X(n - 1), cy: finales[k].y, r: 5, fill: series[finales[k].i].color,
                                     stroke: "var(--superficie)", "stroke-width": 2}));
        svg.appendChild(s("text", {x: X(n - 1) + 10, y: finales[k].y + 4, class: "graf__texto graf__texto--fin"}, finales[k].texto));
      }
      guia = s("g");
      marcas = s("g");
      zona = s("rect", {x: m.izq, y: m.arr, width: ancho - m.izq - m.der, height: alto - m.arr - m.aba, fill: "transparent"});
      svg.appendChild(guia);
      svg.appendChild(marcas);
      svg.appendChild(zona);
    }

    function puntero(ev) {
      var rect, px, i, k, ser;
      if (!geo) { return; }
      rect = svg.getBoundingClientRect();
      px = ev.clientX - rect.left;
      i = Math.round((px - geo.m.izq) / (geo.ancho - geo.m.izq - geo.m.der) * (geo.n - 1));
      i = Math.max(0, Math.min(geo.n - 1, i));
      while (guia.firstChild) { guia.removeChild(guia.firstChild); }
      while (marcas.firstChild) { marcas.removeChild(marcas.firstChild); }
      guia.appendChild(s("line", {x1: geo.X(i), x2: geo.X(i), y1: geo.m.arr, y2: geo.Y(0), class: "graf__cruz"}));
      geo.series.forEach(function (ser) {
        marcas.appendChild(s("circle", {cx: geo.X(i), cy: geo.Y(ser.valores[i]), r: 5, fill: ser.color,
                                        stroke: "var(--superficie)", "stroke-width": 2}));
      });
      MB.vaciar(punta);
      punta.appendChild(h("div", {clase: "graf__tooltip__titulo", texto: geo.op.etiquetas[i]}));
      geo.series.forEach(function (ser) {
        punta.appendChild(h("div", {clase: "graf__fila"},
                           h("span", null, h("i", {clase: "graf__llave", estilo: "background:" + ser.color}), ser.nombre),
                           h("b", {texto: geo.op.formato(ser.valores[i])})));
      });
      punta.classList.add("activa");
      punta.style.left = Math.max(punta.offsetWidth / 2 + 2,
                                  Math.min(geo.ancho - punta.offsetWidth / 2 - 2, geo.X(i))) + "px";
    }
    function salir() {
      punta.classList.remove("activa");
      while (guia.firstChild) { guia.removeChild(guia.firstChild); }
      while (marcas.firstChild) { marcas.removeChild(marcas.firstChild); }
    }
    svg.addEventListener("pointermove", puntero);
    svg.addEventListener("pointerdown", puntero);
    svg.addEventListener("pointerleave", salir);
    destruir = seguirTamano(caja, dibujar);
    dibujar();
    return {nodo: caja, redibujar: dibujar, destruir: destruir};
  }

  // ---------------------------------------------------------------- Columnas
  /* op = {etiquetas, valores, formato, referencia: {valor, texto}, detalle: fn(i) -> texto del aviso} */
  function columnas(op) {
    var caja = h("div", {clase: "graf"}), svg = s("svg", {class: "graf__svg", role: "img", "aria-label": op.titulo || "Gráfica"}),
        punta = h("div", {clase: "graf__tooltip", "aria-hidden": "true"}), geo = null, activa = -1, destruir = null;
    caja.appendChild(svg);
    caja.appendChild(punta);

    function dibujar() {
      var ancho = caja.clientWidth || 320, alto = op.alto || 240, n = op.valores.length, m = {arr: 22, der: 12, aba: 26, izq: 58};
      var maximo = Math.max.apply(null, op.valores.concat(op.referencia ? [op.referencia.valor] : [])), ej, X, Y;
      var tramo, anchoBarra, i, x, y, altoBarra, r, camino, mayor = 0;
      if (maximo <= 0) { maximo = 1; }
      ej = ejes(maximo * 1.04);
      tramo = (ancho - m.izq - m.der) / n;
      anchoBarra = Math.min(24, tramo * 0.6);
      X = function (i) { return m.izq + tramo * (i + 0.5); };
      Y = function (v) { return m.arr + (alto - m.arr - m.aba) * (1 - v / ej.top); };
      geo = {X: X, Y: Y, m: m, ancho: ancho, tramo: tramo, n: n, op: op};
      vaciarSvg(svg);
      svg.setAttribute("viewBox", "0 0 " + ancho + " " + alto);
      svg.setAttribute("height", alto);
      ej.valores.forEach(function (v) {
        if (v > 0) { svg.appendChild(s("line", {x1: m.izq, x2: ancho - m.der, y1: Y(v), y2: Y(v), class: "graf__linea"})); }
        svg.appendChild(s("text", {x: m.izq - 8, y: Y(v) + 4, class: "graf__texto", "text-anchor": "end"}, compacto(v)));
      });
      for (i = 0; i < n; i++) {
        if (op.valores[i] > op.valores[mayor]) { mayor = i; }
        x = X(i) - anchoBarra / 2;
        y = Y(op.valores[i]);
        altoBarra = Y(0) - y;
        r = Math.min(4, altoBarra, anchoBarra / 2);
        if (altoBarra > 0) {
          // punta redondeada y base recta
          camino = "M" + x + " " + Y(0) + "L" + x + " " + (y + r) + "Q" + x + " " + y + " " + (x + r) + " " + y +
                   "L" + (x + anchoBarra - r) + " " + y + "Q" + (x + anchoBarra) + " " + y + " " + (x + anchoBarra) + " " + (y + r) +
                   "L" + (x + anchoBarra) + " " + Y(0) + "Z";
          svg.appendChild(s("path", {d: camino, fill: op.color || "var(--serie-1)", class: "graf__columna", "data-i": i}));
        }
      }
      svg.appendChild(s("line", {x1: m.izq, x2: ancho - m.der, y1: Y(0), y2: Y(0), class: "graf__eje"}));
      for (i = 0; i < n; i++) {
        svg.appendChild(s("text", {x: X(i), y: alto - 6, class: "graf__texto", "text-anchor": "middle"}, op.etiquetas[i]));
      }
      if (op.referencia) {
        /* La etiqueta va arriba de la línea, en el extremo donde las columnas vecinas dejan más sitio */
        var anchoTexto = textoAncho(op.referencia.texto) + 8;
        function sitio(alFinal) {
          var x0 = alFinal ? ancho - m.der - anchoTexto : m.izq, x1 = x0 + anchoTexto, arriba = Y(op.referencia.valor) - 5, j;
          for (j = 0; j < n; j++) {
            if (X(j) + anchoBarra / 2 > x0 && X(j) - anchoBarra / 2 < x1) { arriba = Math.min(arriba, Y(op.valores[j]) - 6); }
          }
          return Math.max(11, arriba);
        }
        var alFinal = sitio(true) >= sitio(false);
        svg.appendChild(s("line", {x1: m.izq, x2: ancho - m.der, y1: Y(op.referencia.valor), y2: Y(op.referencia.valor), class: "graf__referencia"}));
        svg.appendChild(s("text", {x: alFinal ? ancho - m.der : m.izq, y: sitio(alFinal), class: "graf__texto graf__texto--fuerte", "text-anchor": alFinal ? "end" : "start"},
                         op.referencia.texto));
      }
      // Una sola etiqueta directa: la columna más alta
      if (op.valores[mayor] > 0) {
        svg.appendChild(s("text", {x: X(mayor), y: Y(op.valores[mayor]) - 6, class: "graf__texto graf__texto--fuerte", "text-anchor": "middle"},
                         op.formato(op.valores[mayor])));
      }
      resaltar(activa);
    }

    function resaltar(i) {
      var columnas = svg.querySelectorAll(".graf__columna"), k;
      for (k = 0; k < columnas.length; k++) { columnas[k].style.opacity = (i < 0 || Number(columnas[k].getAttribute("data-i")) === i) ? 1 : 0.55; }
    }
    function puntero(ev) {
      var rect, px, i;
      if (!geo) { return; }
      rect = svg.getBoundingClientRect();
      px = ev.clientX - rect.left;
      i = Math.floor((px - geo.m.izq) / geo.tramo);
      if (px < geo.m.izq || i < 0 || i >= geo.n) { salir(); return; }
      activa = i;
      resaltar(i);
      MB.vaciar(punta);
      punta.appendChild(h("div", {clase: "graf__tooltip__titulo", texto: geo.op.etiquetas[i]}));
      punta.appendChild(h("div", {clase: "graf__fila"}, h("b", {texto: geo.op.formato(geo.op.valores[i])})));
      if (geo.op.detalle) { punta.appendChild(h("div", {clase: "graf__detalle", texto: geo.op.detalle(i)})); }
      punta.classList.add("activa");
      punta.style.left = Math.max(punta.offsetWidth / 2 + 2,
                                  Math.min(geo.ancho - punta.offsetWidth / 2 - 2, geo.X(i))) + "px";
    }
    function salir() { activa = -1; punta.classList.remove("activa"); resaltar(-1); }
    svg.addEventListener("pointermove", puntero);
    svg.addEventListener("pointerdown", puntero);
    svg.addEventListener("pointerleave", salir);
    destruir = seguirTamano(caja, dibujar);
    dibujar();
    return {nodo: caja, redibujar: dibujar, destruir: destruir};
  }

  // ---------------------------------------------------------------- Barra segmentada (una cifra repartida en partes)
  /* op = {partes: [{nombre, valor, color}], formato} */
  function barraSegmentada(op) {
    var partes = op.partes, formato = op.formato || MB.miles;
    var total = partes.reduce(function (a, p) { return a + p.valor; }, 0);
    var barra = h("div", {clase: "barra-seg", role: "img", "aria-label": (total > 0) ? partes.map(function (p) {
      return p.nombre + ": " + formato(p.valor) + " (" + MB.porcentaje(100 * p.valor / total, 1) + ")";
    }).join("; ") : "Nada repartido"});
    function dibujar() {
      var ancho = barra.clientWidth || 300;
      MB.vaciar(barra);
      if (total <= 0) {
        barra.appendChild(h("span", {clase: "barra-seg__parte", estilo: "flex: 1; background: var(--linea);"}));
        return;
      }
      partes.forEach(function (p) {
        if (p.valor <= 0) { return; }
        var porcion = 100 * p.valor / total, texto = MB.porcentaje(porcion);
        // En porcentaje, no en píxeles: así la barra no fuerza el ancho de su columna
        // La cifra va dentro solo si cabe con holgura; si no, la lleva la leyenda y la tabla
        var cabe = ancho * porcion / 100 > textoAncho(texto) + 16;
        var bloque = h("span", {clase: "barra-seg__parte", estilo: "flex: 0 0 " + porcion.toFixed(2) + "%; background:" + p.color, title: p.nombre});
        if (cabe) { bloque.appendChild(h("span", {clase: "barra-seg__texto", texto: texto})); }
        barra.appendChild(bloque);
      });
    }
    var destruir = seguirTamano(barra, dibujar);
    dibujar();
    return {nodo: barra, redibujar: dibujar, destruir: destruir};
  }

  return {linea: linea, columnas: columnas, barraSegmentada: barraSegmentada, tabla: tabla, leyenda: leyenda,
          ejes: ejes, compacto: compacto};
})();
