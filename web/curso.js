/* Curso de finanzas en familia. Perfiles, rutas, diapositivas y ejercicios corregidos al momento. */
(function () {
  "use strict";
  var D = window.DATOS, h = MB.h, vaciar = MB.vaciar;
  var CLAVE = "mb.curso.v1", PARA_APROBAR = 0.8;
  var raiz = document.getElementById("app");
  var nombreBarra = document.getElementById("barra-persona");
  var guardado = MB.Almacen.cargar(CLAVE) || {perfiles: [], actual: null};
  var sesion = null;                      // estado de la lección abierta
  var cambiar = function () {};           // lo fija el ejercicio abierto: avisa que ya hay respuesta
  var directo = MB.parametros();          // ?persona=2&leccion=3 abre directo en una pantalla (solo al iniciar)

  // ---------------------------------------------------------------- Datos guardados
  function guardar() { MB.Almacen.guardar(CLAVE, guardado); }

  D.personas.forEach(function (p) {
    if (!guardado.perfiles.some(function (x) { return x.id === p.id; })) {
      guardado.perfiles.push({id: p.id, nombre: p.nombre, ruta: p.ruta, progreso: {}});
    }
  });
  guardar();

  function perfil(id) { return guardado.perfiles.filter(function (x) { return x.id === id; })[0]; }
  function rutaDe(p) { return D.rutas.filter(function (r) { return r.id === p.ruta; })[0]; }
  function notaDe(p, l) { return p.progreso[l.id] || {ok: 0, total: 0}; }
  function aprobada(p, l) { var n = notaDe(p, l); return n.total > 0 && n.ok / n.total >= PARA_APROBAR; }
  function avance(p) {
    var r = rutaDe(p), n = r.lecciones.filter(function (l) { return aprobada(p, l); }).length;
    return {n: n, total: r.lecciones.length};
  }
  function pintar(nodo) {
    vaciar(raiz);
    raiz.appendChild(nodo);
    window.scrollTo(0, 0);
  }
  function cabeceraLeccion(s, texto) {
    return h("div", {clase: "leccion__cabecera"},
             h("p", null, h("a", {href: "#/ruta/" + s.p.id, texto: "← " + s.r.nombre})),
             h("div", {clase: "leccion__titulo-chico", texto: texto}),
             h("h1", {texto: s.l.titulo}),
             MB.barraProgreso(100 * s.paso / s.pasos));
  }

  // ---------------------------------------------------------------- Portada
  function portada() {
    var nombre, rutaNueva, agregar;
    function validar() { agregar.disabled = !nombre.value.trim(); }
    nombreBarra.textContent = "";
    document.title = D.titulo;
    nombre = h("input", {clase: "campo", "aria-label": "Nombre", maxlength: 40, placeholder: "Escribe tu nombre",
                         autocomplete: "off"});
    rutaNueva = h("select", {clase: "campo", "aria-label": "Ruta"},
                  D.rutas.map(function (r) { return h("option", {value: r.id, texto: r.nombre + " · " + r.para}); }));
    agregar = h("button", {clase: "boton", type: "button", texto: "Empezar", desactivado: true});
    nombre.addEventListener("input", validar);
    agregar.addEventListener("click", function () {
      var id = "p" + Date.now().toString(36);
      guardado.perfiles.push({id: id, nombre: nombre.value.trim(), ruta: rutaNueva.value, progreso: {}});
      guardar();
      location.hash = "#/ruta/" + id;
    });
    pintar(h("div", null,
             h("h1", {clase: "portada__titulo", texto: D.titulo}),
             h("p", {clase: "portada__intro", texto: D.portada}),
             h("div", {clase: "casa"},
               h("span", {clase: "casa__etiqueta", texto: "Cómo se maneja el dinero en esta casa"}),
               h("ul", {clase: "puntos"}, D.en_casa.map(function (t) { return h("li", {texto: t}); }))),
             h("h2", {estilo: "margin-top: 28px;", texto: "¿Quién está aprendiendo?"}),
             h("div", {clase: "personas"}, guardado.perfiles.map(function (p) {
               var a = avance(p);
               return h("a", {clase: "ficha", href: "#/ruta/" + p.id},
                        h("div", {clase: "ficha__titulo", texto: p.nombre}),
                        h("div", {clase: "ficha__texto", texto: rutaDe(p).nombre}),
                        h("div", {clase: "ficha__pie"},
                          h("span", {clase: "pill " + (a.n === a.total ? "pill--ok" : "pill--acento"),
                                     texto: a.n + " de " + a.total + " lecciones"}),
                          h("span", {texto: "Entrar →"})));
             })),
             h("div", {clase: "tarjeta nueva"},
               h("h3", {texto: "Otra persona"}),
               h("p", {clase: "chico tinta-2", texto: "Un familiar, un amigo o alguien que quiera repetir una ruta desde cero."}),
               h("div", {clase: "nueva__filas"}, nombre, rutaNueva, agregar)),
             h("p", {clase: "chico tinta-2", estilo: "margin-top: 16px;", texto: D.nota_guardado})));
  }

  // ---------------------------------------------------------------- Ruta
  function ruta(idPerfil) {
    var p = perfil(idPerfil);
    if (!p) { location.hash = "#/"; return; }
    var r = rutaDe(p), a = avance(p), borrar;
    sesion = null;
    nombreBarra.textContent = p.nombre;
    document.title = r.nombre + " · " + D.titulo;
    borrar = h("button", {clase: "boton boton--fantasma", type: "button", texto: "Borrar mi avance"});
    borrar.addEventListener("click", function () {
      if (window.confirm("¿Borrar el avance de " + p.nombre + " en esta ruta?")) {
        p.progreso = {};
        guardar();
        pintarRuta();
      }
    });
    function pintarRuta() {
      pintar(h("div", null,
               h("p", null, h("a", {href: "#/", texto: "← Todos los que están aprendiendo"})),
               h("div", {clase: "ruta__cabecera"},
                 h("div", null,
                   h("div", {clase: "chico tinta-2", texto: r.para}),
                   h("h1", {texto: r.nombre}),
                   h("p", {texto: r.descripcion})),
                 h("div", {clase: "ruta__avance"},
                   h("div", {clase: "chico tinta-2", texto: "Lecciones aprobadas: " + a.n + " de " + a.total}),
                   MB.barraProgreso(100 * a.n / a.total))),
               h("div", {clase: "lista-lecciones"}, r.lecciones.map(function (l) {
                 var n = notaDe(p, l), ap = aprobada(p, l);
                 return h("a", {clase: "ficha ficha--lista", href: "#/leccion/" + p.id + "/" + l.numero},
                          h("span", {clase: "numero " + (ap ? "numero--ok" : ""), texto: ap ? "✓" : String(l.numero)}),
                          h("span", {clase: "ficha__titulo", texto: l.titulo}),
                          h("span", {clase: "pill " + (ap ? "pill--ok" : n.total ? "pill--realce" : ""), texto: ap ? "Aprobada" :
                                     (n.total ? (n.ok + " de " + n.total) : (l.ejercicios.length + " ejercicios"))}),
                          h("span", {clase: "ficha__detalle", texto: l.resumen}));
               })),
               h("div", {clase: "ruta__pie"},
                 h("p", {clase: "chico tinta-2", texto: "Una lección queda aprobada con el 80 % de los ejercicios. Se puede repetir las veces que haga falta."}),
                 Object.keys(p.progreso).length ? borrar : null)));
    }
    pintarRuta();
  }

  // ---------------------------------------------------------------- Ejercicios
  /* Cada ejercicio entrega un control: nodo, listo(), revisar() y marcar(). */

  function ejercicioOm(e) {
    var orden = MB.mezclar(e.opciones.map(function (_, i) { return i; })), elegido = -1, botones = [];
    var ctr = {
      listo: function () { return elegido >= 0; },
      revisar: function () { return orden[elegido] === e.respuesta; },
      marcar: function () {
        botones.forEach(function (b, i) {
          b.disabled = true;
          if (orden[i] === e.respuesta) { b.classList.add("correcta"); }
          else if (i === elegido) { b.classList.add("incorrecta"); }
        });
      }
    };
    botones = orden.map(function (orig, i) {
      return h("button", {clase: "opcion", type: "button", "al-click": function () {
        elegido = i;
        botones.forEach(function (b, j) { b.classList.toggle("elegida", j === i); });
        cambiar();
      }}, h("span", {clase: "opcion__marca", "aria-hidden": "true"}), e.opciones[orig]);
    });
    ctr.nodo = h("div", {clase: "opciones"}, botones);
    return ctr;
  }

  function ejercicioVf(e) {
    var elegido = null, botones = [];
    var ctr = {
      listo: function () { return elegido !== null; },
      revisar: function () { return elegido === e.respuesta; },
      marcar: function () {
        botones.forEach(function (b) {
          b.disabled = true;
          if (b.dataset.v === String(e.respuesta)) { b.classList.add("correcta"); }
          else if (b.dataset.v === String(elegido)) { b.classList.add("incorrecta"); }
        });
      }
    };
    botones = [true, false].map(function (v) {
      return h("button", {clase: "opcion opcion--vf", type: "button", datos: {v: String(v)},
                          texto: v ? "Verdadero" : "Falso", "al-click": function () {
        elegido = v;
        botones.forEach(function (b) { b.classList.toggle("elegida", b.dataset.v === String(v)); });
        cambiar();
      }});
    });
    ctr.nodo = h("div", {clase: "opciones"}, botones);
    return ctr;
  }

  function ejercicioOrdenar(e) {
    var orden = MB.mezclar(e.orden.map(function (_, i) { return i; })), puestas = [], fichas = [], pozo, zona;
    var ctr = {
      listo: function () { return puestas.length === orden.length; },
      revisar: function () { return puestas.every(function (orig, i) { return orig === i; }); },
      marcar: function () {
        puestas.forEach(function (orig, i) {
          fichas[orig].classList.add(orig === i ? "tarjeta-orden--bien" : "tarjeta-orden--mal");
        });
        fichas.forEach(function (f) { f.disabled = true; });
      }
    };
    function refrescar() {
      vaciar(pozo);
      vaciar(zona);
      orden.forEach(function (orig) {
        if (puestas.indexOf(orig) < 0) {
          fichas[orig].classList.remove("tarjeta-orden--puesta");
          fichas[orig].firstChild.textContent = "";
          pozo.appendChild(fichas[orig]);
        }
      });
      puestas.forEach(function (orig, i) {
        fichas[orig].classList.add("tarjeta-orden--puesta");
        fichas[orig].firstChild.textContent = String(i + 1);
        zona.appendChild(fichas[orig]);
      });
      pozo.classList.toggle("ordenar__zona--vacia", pozo.children.length === 0);
      zona.classList.toggle("ordenar__zona--vacia", puestas.length === 0);
      cambiar();
    }
    fichas = e.orden.map(function (texto, orig) {
      return h("button", {clase: "tarjeta-orden", type: "button", "al-click": function () {
        var i = puestas.indexOf(orig);
        if (i >= 0) { puestas.splice(i, 1); } else { puestas.push(orig); }
        refrescar();
      }}, h("span", {clase: "tarjeta-orden__n", "aria-hidden": "true"}), h("span", {texto: texto}));
    });
    pozo = h("div", {clase: "ordenar__zona ordenar__zona--vacia", "data-vacio": "Aquí aparecen las tarjetas"});
    zona = h("div", {clase: "ordenar__zona ordenar__zona--vacia", "data-vacio": "Todavía ninguna"});
    refrescar();
    ctr.nodo = h("div", {clase: "ordenar"},
                 h("div", {clase: "ordenar__titulo", texto: "Las tarjetas, sin orden. Tócalas en el orden correcto."}), pozo,
                 h("div", {clase: "ordenar__titulo", texto: "Tu orden. Toca una tarjeta puesta para devolverla."}), zona);
    return ctr;
  }

  function ejercicioCifra(e) {
    var botonRevisar = null;
    var entrada = h("input", {clase: "campo", inputmode: "decimal", autocomplete: "off", maxlength: 20,
                              placeholder: "Escribe la cifra", "aria-label": "Tu respuesta"});
    var ctr = {
      listo: function () { return !isNaN(MB.leerNumero(entrada.value)); },
      revisar: function () { return MB.cercano(MB.leerNumero(entrada.value), e.respuesta); },
      marcar: function () {
        entrada.disabled = true;
        entrada.classList.add(ctr.revisar() ? "campo--bien" : "campo--mal");
      },
      fijarBoton: function (b) { botonRevisar = b; }
    };
    entrada.addEventListener("input", function () { cambiar(); });
    entrada.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" && ctr.listo() && botonRevisar && !botonRevisar.disabled) { botonRevisar.click(); }
    });
    ctr.nodo = h("div", {clase: "entrada"}, entrada, e.unidad ? h("span", {clase: "entrada__unidad", texto: e.unidad}) : null);
    return ctr;
  }

  function ejercicioCanastos(e) {
    var pendientes = e.items.map(function (_, i) { return i; }), colocados = {}, chips = [], canastos = [], actual;
    var ctr = {
      listo: function () { return pendientes.length === 0; },
      revisar: function () { return e.items.every(function (it, i) { return colocados[i] === it[1]; }); },
      marcar: function () {
        e.items.forEach(function (it, i) {
          chips[i].classList.add(colocados[i] === it[1] ? "chip--bien" : "chip--mal");
          chips[i].title = it[2] || "";
        });
      }
    };
    function refrescar() {
      // Se muestran todas las tarjetas pendientes: la primera es la que se clasifica
      vaciar(actual);
      pendientes.forEach(function (i, k) {
        var nodo = h("span", {clase: "chip " + (k === 0 ? "chip--actual" : ""), texto: e.items[i][0]});
        if (k > 0) {
          nodo.style.cursor = "pointer";
          nodo.addEventListener("click", function () {
            pendientes.splice(k, 1);
            pendientes.unshift(i);
            refrescar();
          });
        }
        actual.appendChild(nodo);
      });
      if (!pendientes.length) {
        actual.appendChild(h("span", {clase: "chico tinta-2", texto: "Todo clasificado. Toca una tarjeta para devolverla."}));
      }
      e.canastos.forEach(function (_, k) {
        vaciar(canastos[k]);
        Object.keys(colocados).map(Number).sort(function (a, b) { return a - b; }).forEach(function (i) {
          if (colocados[i] === k) { canastos[k].appendChild(chips[i]); }
        });
        canastos[k].parentNode.classList.toggle("canasto--actual", pendientes.length > 0);
      });
      cambiar();
    }
    chips = e.items.map(function (it, i) {
      return h("button", {clase: "chip", type: "button", texto: it[0], "al-click": function (ev) {
        ev.stopPropagation();
        if (i in colocados) { delete colocados[i]; pendientes.push(i); refrescar(); }
      }});
    });
    actual = h("div", {clase: "ordenar__zona", estilo: "min-height: 50px;"});
    ctr.nodo = h("div", {clase: "canastos"},
                 h("div", {clase: "ordenar__titulo", texto: "Lo que vas a clasificar (toca el canasto donde va):"}), actual,
                 e.canastos.map(function (nombre, k) {
                   var cosas = h("div", {clase: "canasto__cosas"});
                   canastos[k] = cosas;
                   return h("button", {clase: "canasto", type: "button", "al-click": function () {
                     if (pendientes.length) { colocados[pendientes.shift()] = k; refrescar(); }
                   }}, h("span", {clase: "canasto__titulo", texto: nombre}), cosas);
                 }));
    refrescar();
    return ctr;
  }

  function ejercicioDeslizar(e) {
    var paso = (e.unidad === "%") ? 1 : 1000, valores = e.etiquetas.map(function () { return 0; });
    var salidas = [], filas = [], unidad = (e.unidad === "%") ? MB.porcentaje : MB.colones;
    var total = h("div", {clase: "deslizar__total"}, h("span", {texto: "Suma"}), h("output", null));
    function suma() { return valores.reduce(function (a, b) { return a + b; }, 0); }
    function cumplidos() {
      return (e.limites || []).filter(function (x) {
        return valores[x.barra] < x.min - 1e-9 || valores[x.barra] > x.max + 1e-9;
      });
    }
    var ctr = {
      listo: function () { return Math.abs(suma() - e.meta) <= 0.01; },
      revisar: function () { return Math.abs(suma() - e.meta) <= 0.01 && cumplidos().length === 0; },
      marcar: function () {
        cumplidos().forEach(function (x) {
          filas[x.barra].appendChild(h("div", {clase: "deslizar__aviso", texto: x.aviso}));
        });
      }
    };
    function refrescar() {
      salidas.forEach(function (o, i) { o.textContent = unidad(valores[i]); });
      total.lastChild.textContent = unidad(suma()) + " de " + unidad(e.meta);
      cambiar();
    }
    ctr.nodo = h("div", {clase: "deslizar"},
                 e.etiquetas.map(function (etiqueta, i) {
                   var salida = h("output", null), fila;
                   salidas.push(salida);
                   fila = h("div", {clase: "deslizar__fila"},
                            h("label", {clase: "deslizar__etiqueta"}, h("span", {texto: etiqueta}), salida),
                            h("input", {type: "range", min: 0, max: e.meta, step: paso, value: "0",
                                        "aria-label": etiqueta, "al-input": function (ev) {
                              valores[i] = Number(ev.target.value);
                              refrescar();
                            }}));
                   filas.push(fila);
                   return fila;
                 }),
                 total);
    refrescar();
    return ctr;
  }

  var CREAR = {om: ejercicioOm, vf: ejercicioVf, ordenar: ejercicioOrdenar, cifra: ejercicioCifra,
               canastos: ejercicioCanastos, deslizar: ejercicioDeslizar};

  // ---------------------------------------------------------------- Lección
  function abrirLeccion(idPerfil, numero) {
    var p = perfil(idPerfil), r = p && rutaDe(p), l = r && r.lecciones.filter(function (x) { return x.numero === numero; })[0];
    if (!l) { location.hash = "#/"; return; }
    sesion = {p: p, r: r, l: l, fase: "dia", d: 0, e: 0, ok: 0, control: null, revisado: false, resultado: null,
              pasos: l.diapositivas.length + l.ejercicios.length + 1, paso: 1};
    nombreBarra.textContent = p.nombre;
    document.title = "Lección " + l.numero + ". " + l.titulo + " · " + D.titulo;
    pintarLeccion();
  }

  function siguientePaso() {
    var s = sesion;
    if (s.fase === "dia" && s.d < s.l.diapositivas.length - 1) { s.d += 1; }
    else if (s.fase === "dia") { s.fase = "ejercicio"; s.e = 0; }
    else { return; }
    pintarLeccion();
  }
  function pasoAnterior() {
    var s = sesion;
    if (s.fase !== "dia" || s.d === 0) { return; }
    s.d -= 1;
    pintarLeccion();
  }

  function pintarLeccion() {
    var s = sesion, l = s.l, nD = l.diapositivas.length, nE = l.ejercicios.length, cab, siguiente;
    cambiar = function () {};
    if (s.fase === "dia") {
      s.paso = s.d + 1;
      cab = cabeceraLeccion(s, "Lección " + l.numero + " de " + s.r.lecciones.length + " · Idea " + (s.d + 1) + " de " + nD);
      pintar(h("div", null, cab,
               h("div", {clase: "tarjeta escenario"}, Diapositivas.render(l.diapositivas[s.d])),
               h("div", {clase: "nav-diapositivas"},
                 s.d > 0 ? h("button", {clase: "boton boton--fantasma", type: "button", "al-click": pasoAnterior},
                             MB.icono("volver"), "Anterior") : h("span"),
                 h("span", {clase: "nav-diapositivas__cuenta", texto: (s.d + 1) + " de " + nD}),
                 h("button", {clase: "boton boton--fin", type: "button", "al-click": siguientePaso},
                   s.d === nD - 1 ? "A los ejercicios" : "Siguiente", MB.icono("flecha"))),
               h("div", {clase: "puntos-nav", "aria-hidden": "true"},
                 l.diapositivas.map(function (_, i) { return h("span", {clase: i === s.d ? "actual" : (i < s.d ? "vista" : "")}); }))));
      return;
    }

    if (s.fase === "ejercicio") {
      var e = l.ejercicios[s.e], revisar, abajo, ok;
      var cab = cabeceraLeccion(s, "Lección " + l.numero + " de " + s.r.lecciones.length + " · Ejercicio " + (s.e + 1) + " de " + nE);
      s.paso = nD + s.e + 1;
      if (!s.control) { s.control = CREAR[e.tipo](e); s.revisado = false; }
      revisar = h("button", {clase: "boton", type: "button", texto: "Revisar", desactivado: !s.control.listo()});
      if (s.control.fijarBoton) { s.control.fijarBoton(revisar); }
      cambiar = function () { if (!s.revisado) { revisar.disabled = !s.control.listo(); } };
      revisar.addEventListener("click", function () {
        ok = s.control.revisar();
        s.control.marcar();
        s.revisado = true;
        if (ok) { s.ok += 1; }
        s.resultado = h("div", {clase: "resultado resultado--" + (ok ? "ok" : "mal"), role: "status"},
                        MB.icono(ok ? "ok" : "mal"),
                        h("div", null,
                          h("div", {clase: "resultado__titulo", texto: ok ? "¡Correcto!" : "Casi. Revisa esto:"}),
                          h("div", {clase: "resultado__texto"}, h("p", {texto: e.explicacion}))));
        pintarLeccion();
      });
      siguiente = h("button", {clase: "boton", type: "button", "al-click": function () {
        if (s.e < nE - 1) { s.e += 1; s.control = null; s.revisado = false; s.fase = "ejercicio"; }
        else { s.fase = "final"; }
        pintarLeccion();
      }}, s.e < nE - 1 ? "Siguiente" : "Ver mi resultado", MB.icono("flecha"));
      abajo = s.revisado
        ? h("div", null, s.resultado, h("div", {clase: "botones botones--fin", estilo: "margin-top: 14px;"}, siguiente))
        : h("div", {clase: "botones botones--fin", estilo: "margin-top: 18px;"}, revisar);
      pintar(h("div", null, cab,
               h("div", {clase: "tarjeta"},
                 h("div", {clase: "ejercicio__cabecera"},
                   h("span", {clase: "pill pill--acento", texto: "Ejercicio " + (s.e + 1) + " de " + nE}),
                   h("span", {clase: "chico tinta-2", texto: s.ok + " correctas hasta ahora"})),
                 h("p", {clase: "pregunta", texto: e.pregunta}),
                 s.control.nodo, abajo)));
      return;
    }

    // Final
    var pct = s.ok / nE, ap = pct >= PARA_APROBAR, anterior = notaDe(s.p, l), necesitan = Math.ceil(nE * PARA_APROBAR);
    var cab = cabeceraLeccion(s, "Lección " + l.numero + " de " + s.r.lecciones.length + " · Resultado");
    s.paso = s.pasos;
    s.p.progreso[l.id] = {ok: Math.max(anterior.ok, s.ok), total: nE};
    guardar();
    pintar(h("div", null, cab,
             h("div", {clase: "tarjeta centrado"},
               h("div", {clase: "final__cifra", texto: MB.porcentaje(100 * pct)}),
               h("h2", {texto: ap ? "Lección aprobada" : "Casi: te faltó poco"}),
               h("p", {texto: s.ok + " de " + nE + " ejercicios correctos." + (ap ? "" :
                     " Para aprobar hacen falta " + necesitan + " de " + nE + " (el 80 %). Lee las explicaciones y vuelve a intentarlo: cada vuelta cuenta con lo que ya aprendiste.")})),
             h("div", {clase: "final__tareas"},
               h("div", {clase: "tarjeta"}, h("h3", null, MB.icono("casa"), "Tu tarea en el libro"), h("p", {texto: l.tarea})),
               h("div", {clase: "tarjeta"}, h("h3", null, MB.icono("moneda"), "Para conversar en familia"),
                h("p", {texto: l.conversar}))),
             h("div", {clase: "botones"},
               h("a", {clase: "boton", href: "#/ruta/" + s.p.id}, MB.icono("volver"), "Volver a mi ruta"),
               h("button", {clase: "boton boton--segundo", type: "button", "al-click": function () {
                 s.fase = "ejercicio"; s.e = 0; s.ok = 0; s.control = null; s.revisado = false; pintarLeccion();
               }}, MB.icono("repetir"), "Repetir los ejercicios"))));
  }

  // ---------------------------------------------------------------- Teclado
  document.addEventListener("keydown", function (ev) {
    var etiqueta = ev.target.tagName;
    if (!sesion || sesion.fase !== "dia") { return; }
    if (ev.altKey || ev.ctrlKey || ev.metaKey) { return; }
    if (etiqueta === "INPUT" || etiqueta === "BUTTON" || etiqueta === "A" || etiqueta === "SELECT") { return; }
    if (ev.key === "ArrowRight" || ev.key === "PageDown" || ev.key === " ") { ev.preventDefault(); siguientePaso(); }
    else if (ev.key === "ArrowLeft" || ev.key === "PageUp") { ev.preventDefault(); pasoAnterior(); }
  });

  // ---------------------------------------------------------------- Rutas de la página (#/...)
  function leer() {
    var m, per;
    if (directo && directo.persona) {
      per = D.personas[Number(directo.persona) - 1];
      m = directo;
      directo = null;
      if (per) { abrirLeccion(per.id, Number(m.leccion) || 1); return; }
    }
    m = location.hash.match(/^#\/ruta\/(.+)$/);
    if (m) { ruta(decodeURIComponent(m[1])); return; }
    m = location.hash.match(/^#\/leccion\/([^/]+)\/(\d+)$/);
    if (m) { abrirLeccion(decodeURIComponent(m[1]), Number(m[2])); return; }
    sesion = null;
    portada();
  }

  window.addEventListener("hashchange", leer);
  leer();
})();
