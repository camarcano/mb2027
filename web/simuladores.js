/* Práctica con simuladores: armazón común, ayudas y los dos primeros simuladores.
   Los demás van en simuladores2.js y se registran igual: SIM.identificador = {nombre, resumen, crear}.
   crear() devuelve {entradas, resultados}: las entradas se dibujan una sola vez y los resultados se redibujan. */
var Sim = {
  h: null, D: null, C: null, CLAVE: "mb.sim.v1", activos: [],
  color: function (n) { return "var(--serie-" + n + ")"; },
  leer: function (clave, porDefecto) {
    var v = MB.Almacen.cargar(Sim.CLAVE);
    return (v && v[clave] !== undefined) ? v[clave] : porDefecto;
  },
  guardar: function (clave, valor) {
    var v = MB.Almacen.cargar(Sim.CLAVE) || {};
    v[clave] = valor;
    MB.Almacen.guardar(Sim.CLAVE, v);
  },
  grafica: function (tipo, op) {
    var g = Graficas[tipo](op);
    Sim.activos.push(g);
    return g;
  },
  /* Se llama antes de redibujar resultados: quita las gráficas anteriores y sus escuchas. */
  limpiar: function () {
    Sim.activos.forEach(function (g) { g.destruir(); });
    Sim.activos = [];
  },

  /* Casilla para escribir una cifra. Acepta puntos, comas o espacios. */
  /* Con `suelto` devuelve solo la casilla (para usar dentro de una tabla). */
  numero: function (etiqueta, valor, alCambiar, unidad, decimales, suelto) {
    var h = Sim.h, actual = valor;
    function texto(v) { return decimales ? MB.decimal(v, decimales) : MB.miles(v); }
    var input = h("input", {clase: "campo", inputmode: "decimal", autocomplete: "off", value: texto(valor), "aria-label": etiqueta});
    function aceptar() {
      var v = MB.leerNumero(input.value), bueno = !isNaN(v) && v >= 0;
      input.setAttribute("aria-invalid", bueno ? "false" : "true");
      input.classList.toggle("campo--mal", !bueno);
      if (bueno) { actual = v; alCambiar(v); }
    }
    input.addEventListener("input", aceptar);
    input.addEventListener("blur", function () {
      input.value = texto(actual);
      input.classList.remove("campo--mal");
      input.setAttribute("aria-invalid", "false");
    });
    return {nodo: suelto ? input : h("label", {clase: "campo-numero"},
                       h("span", {clase: "campo-numero__etiqueta", texto: etiqueta}),
                       h("div", {clase: "entrada"}, input, unidad ? h("span", {clase: "entrada__unidad", texto: unidad}) : null)),
            valor: function () { return actual; },
            fijar: function (v) { actual = v; input.value = texto(v); }};
  },

  /* Deslizador de 0 a máximo, de uno en uno */
  deslizador: function (etiqueta, valor, maximo, alCambiar, nota) {
    var h = Sim.h, actual = valor, salida = h("output", null), lado = h("small", null);
    var input = h("input", {type: "range", min: 0, max: maximo, step: 1, value: String(valor), "aria-label": etiqueta});
    function refrescar() { salida.textContent = actual + " %"; lado.textContent = nota(actual); }
    function fijar(v) { actual = v; input.value = String(v); refrescar(); }
    input.addEventListener("input", function () { fijar(Number(input.value)); alCambiar(actual); });
    refrescar();
    return {nodo: h("label", {clase: "deslizador"},
                     h("span", {clase: "deslizador__etiqueta"}, h("span", {texto: etiqueta}), salida),
                     h("span", {clase: "deslizador__fila"}, input, lado)),
            fijar: fijar, refrescar: refrescar};
  },

  /* Botones para escoger una opción */
  eleccion: function (opciones, inicial, alElegir) {
    var h = Sim.h, activo = inicial;
    var botones = opciones.map(function (o) {
      return h("button", {type: "button", datos: {id: o.id}, texto: o.texto, "al-click": function () {
        activo = o.id; pintar(); alElegir(o.id);
      }});
    });
    function pintar() {
      botones.forEach(function (b) {
        var si = b.dataset.id === String(activo);
        b.classList.toggle("elegido", si);
        b.setAttribute("aria-pressed", si ? "true" : "false");
      });
    }
    pintar();
    return {nodo: h("div", {clase: "elecciones", role: "group"}, botones), id: function () { return activo; }};
  },

  /* Losa de resultado: etiqueta, valor y nota */
  losa: function (etiqueta, valor, nota, cumplida) {
    return Sim.h("div", {clase: "losa" + (cumplida ? " losa--cumplida" : "")},
                 Sim.h("div", {clase: "losa__etiqueta", texto: etiqueta}),
                 Sim.h("div", {clase: "losa__valor", texto: valor}),
                 nota ? Sim.h("div", {clase: "losa__nota", texto: nota}) : null);
  },

  tarjeta: function (titulo, cuerpo) {
    return Sim.h("div", {clase: "tarjeta"},
                 titulo ? Sim.h("h3", {estilo: "margin-bottom: 10px;", texto: titulo}) : null, cuerpo);
  },

  /* "En 5 meses" / "En 1 mes" / "En 3 semanas"; vacío si no hay dato. */
  enMeses: function (n, que) {
    que = que || "mes";
    if (n === null || n === undefined) { return ""; }
    return "En " + n + " " + que + (n === 1 ? "" : (que === "mes" ? "es" : "s"));
  }
};
var SIM = {};

(function () {
  "use strict";
  var D = window.DATOS, C = D.cifras, h = MB.h, vaciar = MB.vaciar;
  var raiz = document.getElementById("app"), nombreBarra = document.getElementById("barra-persona");
  var directo = MB.parametros();
  Sim.h = h; Sim.D = D; Sim.C = C;

  function portada() {
    var ids = Object.keys(SIM);
    nombreBarra.textContent = "";
    document.title = D.titulo;
    Sim.limpiar();
    if (Sim.alSalir) { Sim.alSalir(); Sim.alSalir = null; }
    vaciar(raiz);
    raiz.appendChild(h("div", null,
      h("h1", {texto: D.titulo}),
      h("p", {clase: "portada__intro", texto: D.portada}),
      h("div", {clase: "simuladores"}, ids.map(function (id, i) {
        return h("a", {clase: "ficha", href: "#/sim/" + id},
                 h("div", {clase: "ficha__titulo", texto: (i + 1) + ". " + SIM[id].nombre}),
                 h("div", {clase: "ficha__texto", texto: SIM[id].resumen}),
                 h("div", {clase: "ficha__pie", texto: "Abrir →"}));
      })),
      h("div", {clase: "casa", estilo: "margin-top: 18px;"},
        h("span", {clase: "casa__etiqueta", texto: "Cómo se maneja el dinero en esta casa"}),
        h("ul", {clase: "puntos"}, D.en_casa.map(function (t) { return h("li", {texto: t}); })))));
  }

  function abrir(id) {
    var s = SIM[id], partes;
    if (!s) { location.hash = "#/"; return; }
    nombreBarra.textContent = "";
    document.title = s.nombre + " · " + D.titulo;
    Sim.limpiar();
    if (Sim.alSalir) { Sim.alSalir(); Sim.alSalir = null; }
    partes = s.crear();
    vaciar(raiz);
    raiz.appendChild(h("div", null,
      h("p", null, h("a", {href: "#/", texto: "← Todos los simuladores"})),
      h("div", {clase: "sim__cabecera"}, h("h1", {texto: s.nombre}), h("p", {texto: s.resumen})),
      h("div", {clase: "panel" + (s.pleno ? " panel--pleno" : "")},
        s.pleno ? partes.unico : h("div", {clase: "panel__entradas"}, partes.entradas),
        s.pleno ? null : h("div", {clase: "panel__resultados"}, partes.resultados))));
    window.scrollTo(0, 0);
  }

  function leer() {
    var m;
    if (directo && directo.sim && SIM[directo.sim]) {
      m = directo.sim; directo = {};
      if (!location.hash) { location.hash = "#/sim/" + m; return; }
    }
    directo = {};
    m = location.hash.match(/^#\/sim\/([\w-]+)$/);
    if (m && SIM[m[1]]) { abrir(m[1]); } else { portada(); }
  }
  window.addEventListener("hashchange", leer);
  Sim.iniciar = leer;

  // ================================================================ 1. Reparte a cero
  SIM.reparte = {
    nombre: "Reparte a cero",
    resumen: "Reparte todo el dinero disponible entre las metas hasta sumar exactamente 100 %, y mira cuánto tarda en llenarse el colchón con ese aporte. En modo 'tres frascos' se reparte una mesada.",
    crear: function () {
      var nombresMetas = C.reparto.map(function (r) { return r.nombre; }), reglaMetas = C.reparto.map(function (r) { return r.pct1; });
      var nombresFrascos = ["Gastar", "Ahorrar para mi meta", "Compartir"], reglaFrascos = [55, 30, 15];
      var e = {escenario: "normal", propio: 300000, modo: "metas", pct: reglaMetas.slice(), fondoHoy: C.semilla,
               metaJoven: 180000, mesada: C.mesada_ejemplo_alta || 40000, cada: "mes"};
      var resultados = h("div", null), zonaSliders = h("div", {clase: "pila"}), suma = h("div", {clase: "suma"}),
          aviso = h("p", {clase: "aviso", role: "status"}), contexto = h("p", {clase: "chico tinta-2"}), deslizadores = [];

      function nombres() { return e.modo === "metas" ? nombresMetas : nombresFrascos; }
      function regla() { return e.modo === "metas" ? reglaMetas : reglaFrascos; }
      function disponible() {
        if (e.modo === "frascos") { return e.mesada; }
        if (e.escenario === "propio") { return e.propio; }
        return C.escenarios.filter(function (x) { return x.id === e.escenario; })[0].disponible;
      }
      function contextoDe() {
        if (e.modo === "frascos") { return "Escribe tu mesada y repártela entre los tres frascos."; }
        if (e.escenario === "propio") { return "Escribe el monto que quieres repartir."; }
        return C.escenarios.filter(function (x) { return x.id === e.escenario; })[0].nota;
      }
      function montarSliders() {
        e.pct = regla().slice();
        vaciar(zonaSliders);
        deslizadores = nombres().map(function (nombre, i) {
          var d = Sim.deslizador(nombre, e.pct[i], 100, function (v) { e.pct[i] = v; refrescar(); }, function (v) {
            return MB.colones(MB.redondear(v / 100 * disponible())) + (e.modo === "metas" ? " al mes" : " por mesada");
          });
          zonaSliders.appendChild(d.nodo);
          return d;
        });
      }
      function refrescar() {
        var disp = disponible(), t = e.pct.reduce(function (a, b) { return a + b; }, 0), metas, partes, fondo;
        Sim.limpiar();
        vaciar(resultados);
        vaciar(suma);
        suma.appendChild(h("span", {texto: "Suma"}));
        suma.appendChild(h("output", {texto: t + " % de " + MB.colones(disp)}));
        // qué entradas aplican en este modo
        grupoEscenario.classList.toggle("oculto", e.modo !== "metas");
        grupoMesada.classList.toggle("oculto", e.modo !== "frascos");
        fondoHoy.nodo.classList.toggle("oculto", e.modo !== "metas");
        propio.nodo.classList.toggle("oculto", e.modo !== "metas" || e.escenario !== "propio");
        reglaBtn.textContent = e.modo === "metas" ? "Usar la regla de la familia" : "Usar 55 · 30 · 15";
        contexto.textContent = contextoDe();
        deslizadores.forEach(function (d) { d.refrescar(); });
        if (t !== 100) {
          aviso.hidden = false;
          aviso.textContent = t < 100 ? "Te faltan " + (100 - t) + " puntos por repartir: todavía hay dinero sin nombre."
                                       : "Te pasaste por " + (t - 100) + " puntos: ese dinero no existe. Baja alguna barra.";
          suma.style.boxShadow = "inset 0 0 0 1.5px var(--mal)";
          resultados.appendChild(Sim.tarjeta("Así quedaría repartido",
            h("p", {clase: "tinta-2", estilo: "margin: 0;", texto: "Ajusta las barras hasta que la suma dé 100 %. Un presupuesto sin nombre para todo el dinero se escapa."})));
          return;
        }
        aviso.hidden = true;
        suma.style.boxShadow = "inset 0 0 0 1.5px var(--ok)";
        metas = MB.repartir(disp, e.pct.map(function (p) { return p / 100; }));
        partes = nombres().map(function (nombre, i) { return {nombre: nombre, valor: metas[i], color: Sim.color(i + 1), pct: e.pct[i]}; });
        resultados.appendChild(Sim.tarjeta(e.modo === "metas" ? "Cada colón con nombre" : "Mi mesada con nombre", h("div", {clase: "pila"},
          Sim.grafica("barraSegmentada", {partes: partes, formato: MB.colones}).nodo,
          h("div", {clase: "lista-reparto"}, partes.map(function (p) {
            return h("div", {clase: "fila-reparto"},
                     h("i", {estilo: "background:" + p.color}),
                     h("span", {clase: "fila-reparto__texto"}, h("span", {texto: p.nombre}), h("small", {texto: p.pct + " %"})),
                     h("output", {texto: MB.colones(p.valor)}));
          })))));
        if (e.modo === "metas") {
          fondo = metas[nombresMetas.indexOf("Fondo de emergencia")];
          resultados.appendChild(Sim.tarjeta("Cuánto tarda el colchón", h("div", {clase: "pila"},
            h("p", {clase: "tinta-2", texto: "Si todos los meses se aportaran esos " + MB.colones(fondo) + " al fondo, y hoy tiene " + MB.colones(e.fondoHoy) + ":"}),
            h("div", {clase: "losas"},
              Sim.losa("Etapa 3 (70 % de 3 meses)", C.etapa3 <= e.fondoHoy ? "Ya cumplida" : (Sim.enMeses(MB.mesesParaLlegar(C.etapa3, fondo, 0, e.fondoHoy)) || "No llega"), MB.colones(C.etapa3), C.etapa3 <= e.fondoHoy),
              Sim.losa("Colchón completo (3 meses)", C.meta3 <= e.fondoHoy ? "Ya cumplido" : (Sim.enMeses(MB.mesesParaLlegar(C.meta3, fondo, 0, e.fondoHoy)) || "No llega"), MB.colones(C.meta3), C.meta3 <= e.fondoHoy)),
            h("p", {clase: "chico tinta-2", estilo: "margin: 0;", texto: "El libro usa los aportes reales de cada mes: febrero, agosto y el mes del trabajo freelance adelantan el colchón."}))));
        } else {
          resultados.appendChild(Sim.tarjeta("Mi meta", h("div", {clase: "pila"},
            h("p", {clase: "tinta-2", texto: "Apartando " + MB.colones(metas[1]) + (e.cada === "mes" ? " cada mes" : " cada semana") + " para tu meta de " + MB.colones(e.metaJoven) + ":"}),
            Sim.losa("Llegas a tu meta",
                     metas[1] <= 0 ? "El frasco de ahorrar está vacío"
                                   : (Sim.enMeses(MB.mesesParaLlegar(e.metaJoven, metas[1], 0, 0), e.cada === "mes" ? "mes" : "semana") || "No llega: sube el frasco de ahorrar"),
                     "", false),
            h("p", {clase: "aviso " + (e.pct[1] >= 20 ? "aviso--ok" : ""), estilo: "margin: 0;", texto: e.pct[1] >= 20 ?
              "Bien: apartas " + e.pct[1] + " % para tu meta. La regla de la casa para empezar es 20 % o más." :
              "Para tu meta va el " + e.pct[1] + " % de la mesada. La regla de la casa para empezar es 20 % o más: prueba subir ese frasco."}))));
        }
      }

      var eleccionModo = Sim.eleccion([{id: "metas", texto: "Metas de la casa"}, {id: "frascos", texto: "Tres frascos (una mesada)"}], "metas", function (id) {
        e.modo = id; montarSliders(); refrescar();
      });
      var eleccionEsc = Sim.eleccion(C.escenarios.map(function (x) { return {id: x.id, texto: x.texto}; }).concat([{id: "propio", texto: "Un monto mío"}]), "normal", function (id) {
        e.escenario = id; refrescar();
      });
      var propio = Sim.numero("Monto a repartir", e.propio, function (v) { e.propio = v; refrescar(); }, "₡");
      var fondoHoy = Sim.numero("Fondo de emergencia que ya tengo", e.fondoHoy, function (v) { e.fondoHoy = v; refrescar(); }, "₡");
      var mesada = Sim.numero("Mi mesada", e.mesada, function (v) { e.mesada = v; refrescar(); }, "₡");
      var metaJoven = Sim.numero("Mi meta", e.metaJoven, function (v) { e.metaJoven = v; refrescar(); }, "₡");
      var eleccionCada = Sim.eleccion([{id: "mes", texto: "Me la dan cada mes"}, {id: "semana", texto: "Me la dan cada semana"}], "mes", function (id) {
        e.cada = id; refrescar();
      });
      var reglaBtn = h("button", {clase: "boton boton--segundo", type: "button"}, "Usar la regla de la familia");
      reglaBtn.addEventListener("click", function () {
        e.pct = regla().slice();
        deslizadores.forEach(function (d, i) { d.fijar(e.pct[i]); });
        refrescar();
      });
      var grupoEscenario = h("div", {clase: "pila"}, eleccionEsc.nodo, propio.nodo);
      var grupoMesada = h("div", {clase: "pila oculto"}, mesada.nodo, eleccionCada.nodo, metaJoven.nodo);

      montarSliders();
      refrescar();
      return {entradas: h("div", {clase: "pila"},
                        eleccionModo.nodo, grupoEscenario, grupoMesada, contexto, fondoHoy.nodo, zonaSliders, suma, aviso, reglaBtn),
              resultados: resultados};
    }
  };

  // ================================================================ 2. El colchón
  SIM.colchon = {
    nombre: "El colchón",
    resumen: "Cuántos meses de gasto esencial cubre hoy el fondo de emergencia, y en cuántos meses se llega a 1, 3 y 6 meses de colchón.",
    crear: function () {
      var e = {esencial: C.esencial, fondo: C.semilla, aporte: C.aporte_fondo, tasa: 3};
      var resultados = h("div", null);
      function refrescar() {
        var meses = e.fondo / e.esencial, etiquetas = ["Hoy"], serie, filas, metas, siguiente, i;
        Sim.limpiar();
        vaciar(resultados);
        for (i = 1; i <= 60; i++) { etiquetas.push("Mes " + i); }
        serie = [e.fondo].concat(MB.serieAhorro(e.aporte, e.tasa, 60, e.fondo));
        filas = [["Hoy", MB.colones(serie[0])]].concat([12, 24, 36, 48, 60].map(function (m) { return ["Mes " + m, MB.colones(serie[m])]; }));
        metas = [1, 3, 6].map(function (n) {
          var monto = e.esencial * n;
          return {n: n, monto: monto, cumplida: e.fondo >= monto,
                  meses: e.fondo >= monto ? 0 : MB.mesesParaLlegar(monto, e.aporte, e.tasa, e.fondo)};
        });
        resultados.appendChild(Sim.tarjeta(null, h("div", {clase: "pila"},
          h("div", {clase: "cifra-principal", texto: MB.decimal(meses, 1) + " meses"}),
          h("div", {clase: "cifra-etiqueta", texto: "de colchón tienes hoy: " + MB.colones(e.fondo) + " guardados entre " + MB.colones(e.esencial) + " de gasto esencial al mes."}),
          h("div", {clase: "losas"}, metas.map(function (x) {
            return Sim.losa(x.n + (x.n === 1 ? " mes de colchón" : " meses de colchón"),
                            x.cumplida ? "Cumplida" : (Sim.enMeses(x.meses) || "No llega"), MB.colones(x.monto), x.cumplida);
          })))));
        siguiente = metas.filter(function (x) { return !x.cumplida; })[0] || null;
        resultados.appendChild(Sim.tarjeta("Cómo crece el fondo, mes a mes", h("div", {clase: "pila"},
          h("p", {clase: "chico tinta-2", estilo: "margin: 0;", texto: "Con " + MB.colones(e.aporte) + " al mes" + (e.tasa > 0 ? " y un " + MB.decimal(e.tasa, 1) + " % al año" : "") + ". Pasa el dedo o el mouse por la línea para ver cada mes."}),
          Sim.grafica("linea", {etiquetas: etiquetas, series: [{nombre: "Fondo de emergencia", valores: serie, color: Sim.color(1)}],
                               formato: MB.colones, meta: siguiente ? {valor: siguiente.monto, texto: "Siguiente meta: " + siguiente.n + " meses"} : null,
                               alto: 280, titulo: "Fondo de emergencia mes a mes"}).nodo,
          Graficas.tabla(["Mes", "Fondo de emergencia"], filas))));
      }
      refrescar();
      return {entradas: h("div", {clase: "pila"},
               Sim.numero("Gasto esencial al mes", e.esencial, function (v) { e.esencial = Math.max(v, 1); refrescar(); }, "₡").nodo,
               Sim.numero("Fondo de emergencia que ya tengo", e.fondo, function (v) { e.fondo = v; refrescar(); }, "₡").nodo,
               Sim.numero("Aporte al fondo cada mes", e.aporte, function (v) { e.aporte = v; refrescar(); }, "₡").nodo,
               Sim.numero("Interés al año", e.tasa, function (v) { e.tasa = v; refrescar(); }, "%", 1).nodo,
               h("p", {clase: "chico tinta-2", texto: "El cálculo supone un aporte igual cada mes. En el libro los aportes cambian: febrero, agosto y el mes del trabajo freelance llevan más al fondo."})),
              resultados: resultados};
    }
  };
})();
