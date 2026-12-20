/* Simuladores 3, 4 y 5. Usa las ayudas de Sim (simuladores.js). */
(function () {
  "use strict";
  var C = Sim.C, h = Sim.h, vaciar = MB.vaciar, colones = MB.colones;

  // ================================================================ 3. Interés compuesto
  SIM.interes = {
    nombre: "Interés compuesto",
    resumen: "Dos caras: a favor, cuando ahorras; en contra, cuando debes. Mueve el aporte, la tasa o el plazo y mira cuánto pesa el interés.",
    crear: function () {
      var ej = C.ahorro_ejemplo;
      var a = {aporte: ej.aporte, anios: ej.anios, tasa: ej.tasa};
      var d = {monto: C.auto.monto_colones, tasa: C.auto.tasa_mensual, plazo: C.auto.plazo};
      var rAhorro = h("div", null), rDeuda = h("div", null), zAhorro = h("div", {clase: "pila"}), zDeuda = h("div", {clase: "pila oculto"});
      var e = {pestana: "ahorro"};

      function ahorro() {
        var meses = a.anios * 12, final = MB.interesCompuesto(a.aporte, a.tasa, meses, 0), aportado = a.aporte * meses;
        var etiquetas = ["Hoy"], valoresTienes = [0], valoresAportaste = [0], i, filas = [["Hoy", "₡0", "₡0"]];
        Sim.limpiar();
        vaciar(rAhorro);
        for (i = 1; i <= a.anios; i++) {
          etiquetas.push("Año " + i);
          valoresTienes.push(MB.interesCompuesto(a.aporte, a.tasa, i * 12, 0));
          valoresAportaste.push(a.aporte * 12 * i);
          filas.push(["Año " + i, colones(valoresAportaste[i]), colones(valoresTienes[i])]);
        }
        rAhorro.appendChild(Sim.tarjeta(null, h("div", {clase: "pila"},
          h("div", {clase: "cifra-principal", texto: colones(final)}),
          h("div", {clase: "cifra-etiqueta", texto: "es lo que tendrás después de " + a.anios + (a.anios === 1 ? " año" : " años") + ", aportando " + colones(a.aporte) + " cada mes."}))));
        rAhorro.appendChild(Sim.tarjeta("De dónde sale", h("div", {clase: "pila"},
          h("div", {clase: "losas"},
            Sim.losa("Lo que aportaste", colones(aportado), a.anios + " años × 12 cuotas"),
            Sim.losa("Lo que puso el interés", colones(final - aportado), "Sin hacer nada más que dejarlo guardado"),
            Sim.losa("El interés agregó", aportado > 0 ? MB.decimal(100 * (final - aportado) / aportado, 1) + " %" : "0 %", "Por cada ₡100 aportados")),
          h("p", {clase: "chico tinta-2", estilo: "margin: 0;", texto: "El interés compuesto es interés sobre el interés: cada mes la tasa se aplica a lo aportado y también a lo que ya había ganado. Al principio pesa poco; con los años es lo que más crece."}))));
        rAhorro.appendChild(Sim.tarjeta("Lo que aportas y lo que tienes, año a año", h("div", {clase: "pila"},
          Graficas.leyenda([{nombre: "Lo que tienes", color: Sim.color(1)}, {nombre: "Lo que aportaste", color: Sim.color(2)}]),
          Sim.grafica("linea", {etiquetas: etiquetas, formato: colones, alto: 280, titulo: "Ahorro año a año",
            series: [{nombre: "Lo que tienes", valores: valoresTienes, color: Sim.color(1)},
                     {nombre: "Lo que aportaste", valores: valoresAportaste, color: Sim.color(2)}]}).nodo,
          Graficas.tabla(["Año", "Lo que aportaste", "Lo que tienes"], filas))));
        rAhorro.appendChild(h("p", {clase: "chico tinta-2", texto: "De referencia (diciembre de 2026): una cuenta de ahorro pagaba entre " + C.tasas_ahorro.cuenta_min + " % y " + C.tasas_ahorro.cuenta_max + " % al año y un CDP en colones entre " + C.tasas_ahorro.cdp_min + " % y " + C.tasas_ahorro.cdp_max + " %. Conviene confirmar la tasa antes de decidir."}));
      }
      function deuda() {
        var cuota = MB.cuotaDeuda(d.monto, d.tasa / 100, d.plazo), total = cuota * d.plazo, intereses = total - d.monto;
        var anual = (Math.pow(1 + d.tasa / 100, 12) - 1) * 100, serie, etiquetas = [], i, filas = [];
        Sim.limpiar();
        vaciar(rDeuda);
        serie = MB.serieDeuda(d.monto, d.tasa / 100, d.plazo);
        for (i = 1; i <= d.plazo; i++) { etiquetas.push("Mes " + i); }
        for (i = 1; i <= d.plazo; i++) { if (i % Math.max(1, Math.ceil(d.plazo / 6)) === 0 || i === 1) { filas.push(["Mes " + i, colones(serie[i - 1])]); } }
        rDeuda.appendChild(Sim.tarjeta(null, h("div", {clase: "pila"},
          h("div", {clase: "cifra-principal", texto: colones(cuota)}),
          h("div", {clase: "cifra-etiqueta", texto: "es la cuota de cada mes, durante " + d.plazo + " meses, por los " + colones(d.monto) + " que pediste prestados."}))));
        rDeuda.appendChild(Sim.tarjeta("Lo que devuelve el dinero prestado", h("div", {clase: "pila"},
          h("div", {clase: "losas"},
            Sim.losa("Total que pagas", colones(total), d.plazo + " cuotas"),
            Sim.losa("Intereses", colones(intereses), d.monto > 0 ? MB.decimal(100 * intereses / d.monto, 1) + " % de lo prestado" : ""),
            Sim.losa("Tasa anual efectiva", MB.decimal(anual, 2) + " %", "La tasa del mes, dicho en términos de año")),
          h("p", {clase: "chico tinta-2", estilo: "margin: 0;", texto: "Una tasa de " + MB.decimal(d.tasa, 2) + " % al mes parece pequeña; dicho al año es " + MB.decimal(anual, 2) + " %. Por eso las deudas se miran siempre con la tasa anual efectiva."}),
          Sim.grafica("barraSegmentada", {formato: colones, partes: [
            {nombre: "Capital (lo que te prestaron)", valor: d.monto, color: Sim.color(1)},
            {nombre: "Intereses", valor: Math.max(0, intereses), color: Sim.color(2)}]}).nodo,
          h("div", {clase: "leyenda"}, h("span", {clase: "leyenda__item"}, h("i", {estilo: "background:" + Sim.color(1)}), "Capital: ", colones(d.monto)),
                    h("span", {clase: "leyenda__item"}, h("i", {estilo: "background:" + Sim.color(2)}), "Intereses: ", colones(intereses))))));
        rDeuda.appendChild(Sim.tarjeta("Cuánto debes después de cada cuota", h("div", {clase: "pila"},
          h("p", {clase: "chico tinta-2", estilo: "margin: 0;", texto: "Al principio casi toda la cuota se va en intereses y el saldo baja despacio. Por eso, si se puede, abonar extra al principio ahorra más."}),
          Sim.grafica("linea", {etiquetas: etiquetas, formato: colones, alto: 260, titulo: "Saldo debido mes a mes",
            series: [{nombre: "Lo que debes", valores: serie, color: Sim.color(1)}]}).nodo,
          Graficas.tabla(["Mes", "Lo que debes"], filas))));
      }

      var pestanas = Sim.eleccion([{id: "ahorro", texto: "Ahorro: el interés trabaja a favor"}, {id: "deuda", texto: "Deuda: el interés trabaja en contra"}], "ahorro", function (id) {
        e.pestana = id;
        zAhorro.classList.toggle("oculto", id !== "ahorro");
        zDeuda.classList.toggle("oculto", id !== "deuda");
        rAhorro.classList.toggle("oculto", id !== "ahorro");
        rDeuda.classList.toggle("oculto", id !== "deuda");
        if (id === "ahorro") { ahorro(); } else { deuda(); }
      });
      var entradaAporte = Sim.numero("Aporte al mes", a.aporte, function (v) { a.aporte = v; ahorro(); }, "₡");
      var entradaAnios = Sim.numero("Años", a.anios, function (v) { a.anios = Math.min(50, Math.max(1, Math.round(v))); ahorro(); }, undefined, 0);
      var entradaTasa = Sim.numero("Interés al año", a.tasa, function (v) { a.tasa = Math.min(100, v); ahorro(); }, "%", 1);
      zAhorro.appendChild(h("div", {clase: "pila"}, entradaAporte.nodo, entradaAnios.nodo, entradaTasa.nodo));

      var entradaMonto = Sim.numero("Monto que pediste prestado", d.monto, function (v) { d.monto = v; deuda(); }, "₡");
      var entradaTasaMes = Sim.numero("Tasa de interés al mes", d.tasa, function (v) { d.tasa = Math.min(50, v); deuda(); }, "%", 2);
      var entradaPlazo = Sim.numero("Plazo", d.plazo, function (v) { d.plazo = Math.min(600, Math.max(1, Math.round(v))); deuda(); }, "meses", 0);
      var cargarAuto = h("button", {clase: "boton boton--segundo", type: "button"}, "Cargar el caso del auto");
      cargarAuto.addEventListener("click", function () {
        d.monto = C.auto.monto_colones; d.tasa = C.auto.tasa_mensual; d.plazo = C.auto.plazo;
        entradaMonto.fijar(d.monto); entradaTasaMes.fijar(d.tasa); entradaPlazo.fijar(d.plazo);
        deuda();
      });
      zDeuda.appendChild(h("div", {clase: "pila"}, entradaMonto.nodo, entradaTasaMes.nodo, entradaPlazo.nodo, cargarAuto,
        h("p", {clase: "chico tinta-2", texto: "El caso del auto es el de la hoja Metas: " + C.auto.plazo + " cuotas de " + colones(C.auto.cuota_colones) + " por un monto financiado de " + colones(C.auto.monto_colones) + "."})));
      ahorro();
      rDeuda.classList.add("oculto");
      return {entradas: h("div", {clase: "pila"}, pestanas.nodo, zAhorro, zDeuda),
              resultados: h("div", null, rAhorro, rDeuda)};
    }
  };

  // ================================================================ 4. Gastos que sorprenden
  SIM.anuales = {
    nombre: "Gastos que sorprenden",
    resumen: "Los gastos que llegan una o dos veces al año (matrícula, seguros, marchamos) sorprenden si no se apartó nada. Agrega los tuyos y mira cuánto hay que reservar cada mes.",
    pleno: true,
    crear: function () {
      var guardado = Sim.leer("gastos", null);
      var filas = (guardado || C.anuales.map(function (g) { return {concepto: g.concepto, mes: g.mes, monto: g.monto}; }))
        .map(function (g) { return {concepto: String(g.concepto), mes: Number(g.mes), monto: Number(g.monto)}; });
      var tabla = h("table", {clase: "tabla-anuales"}), cuerpo = h("tbody"), resultados = h("div", {clase: "pila", estilo: "margin-top: 14px;"});

      function guardar() { Sim.guardar("gastos", filas); }
      function refrescar() {
        var total = 0, porMes = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], reserva, mayor = 0, i;
        filas.forEach(function (g) { total += g.monto; porMes[g.mes - 1] += g.monto; });
        reserva = Math.ceil(total / 12 / 1000) * 1000;
        for (i = 1; i < 12; i++) { if (porMes[i] > porMes[mayor]) { mayor = i; } }
        Sim.limpiar();
        vaciar(resultados);
        resultados.appendChild(Sim.tarjeta(null, h("div", {clase: "pila"},
          h("div", {clase: "cifra-principal", texto: colones(reserva)}),
          h("div", {clase: "cifra-etiqueta", texto: "es lo que hay que reservar cada mes para que los gastos de la lista no tienten las tarjetas. Se aparta igual que el alquiler o la cuota de la CCSS."}),
          h("div", {clase: "losas"},
            Sim.losa("La lista completa cuesta al año", colones(total), filas.length + (filas.length === 1 ? " gasto" : " gastos")),
            Sim.losa("El mes más cargado es " + C.meses_nombre[mayor], colones(porMes[mayor]), porMes[mayor] > reserva ? "Por encima de la reserva del mes: ahí se usa lo guardado" : "Cabe en la reserva del mes")))));
        resultados.appendChild(Sim.tarjeta("En qué mes cae cada gasto", h("div", {clase: "pila"},
          h("p", {clase: "chico tinta-2", estilo: "margin: 0;", texto: "Cada columna es un mes. La línea punteada es la reserva del mes: cuando un mes la pasa, la diferencia sale de lo ya reservado en los meses anteriores."}),
          Sim.grafica("columnas", {etiquetas: C.meses_cortos, valores: porMes, formato: colones, alto: 260, titulo: "Gastos anuales por mes",
                                   referencia: {valor: reserva, texto: "Reserva del mes: " + colones(reserva)},
                                   detalle: function (i) {
                                     var nombres = filas.filter(function (g) { return g.mes === i + 1; }).map(function (g) { return g.concepto; });
                                     return nombres.length ? nombres.join(" · ") : "Sin gastos de la lista";
                                   }}).nodo,
          Graficas.tabla(["Mes", "Gastos de la lista"], C.meses_nombre.map(function (n, i) { return [n, colones(porMes[i])]; })))));
      }
      function pintarFilas() {
        var num = 0;
        vaciar(cuerpo);
        filas.forEach(function (g, i) {
          num += 1;
          var concepto = h("input", {clase: "campo", value: g.concepto, "aria-label": "Concepto", maxlength: "40"});
          concepto.addEventListener("input", function () { g.concepto = concepto.value; guardar(); });
          var mes = h("select", {clase: "campo", "aria-label": "Mes"}, C.meses_nombre.map(function (n, k) {
            return h("option", {value: String(k + 1), selected: k + 1 === g.mes}, n);
          }));
          mes.addEventListener("change", function () { g.mes = Number(mes.value); guardar(); refrescar(); });
          var monto = Sim.numero("Monto", g.monto, function (v) { g.monto = v; guardar(); refrescar(); }, undefined, 0, true);
          var quitar = h("button", {clase: "boton boton--fantasma quitar", type: "button", "aria-label": "Quitar " + (g.concepto || "el gasto")}, "Quitar");
          quitar.addEventListener("click", function () { filas.splice(i, 1); guardar(); pintarFilas(); refrescar(); });
          cuerpo.appendChild(h("tr", null, h("td", null, num), h("td", null, concepto), h("td", null, mes), h("td", null, monto.nodo), h("td", null, quitar)));
        });
      }
      var agregar = h("button", {clase: "boton boton--segundo", type: "button"}, "+ Agregar un gasto");
      agregar.addEventListener("click", function () {
        filas.push({concepto: "", mes: 1, monto: 0});
        guardar(); pintarFilas(); refrescar();
        var ultimo = cuerpo.lastChild && cuerpo.lastChild.querySelector("input");
        if (ultimo) { ultimo.focus(); }
      });
      var restaurar = h("button", {clase: "boton boton--fantasma", type: "button"}, "Volver a la lista de la familia");
      restaurar.addEventListener("click", function () {
        filas = C.anuales.map(function (g) { return {concepto: g.concepto, mes: g.mes, monto: g.monto}; });
        guardar(); pintarFilas(); refrescar();
      });
      tabla.appendChild(h("thead", null, h("tr", null,
        h("th", {scope: "col"}, "#"), h("th", {scope: "col"}, "Concepto"), h("th", {scope: "col"}, "Mes"),
        h("th", {scope: "col"}, "Monto"), h("th", {scope: "col"}, h("span", {clase: "sr"}, "Quitar")))));;
      tabla.appendChild(cuerpo);
      pintarFilas();
      refrescar();
      return {unico: h("div", null, h("div", {clase: "tabla-anuales__contenedor"}, tabla),
              h("div", {clase: "botones", estilo: "margin-top: 12px;"}, agregar, restaurar), resultados)};
    }
  };

  // ================================================================ 5. Registro relámpago
  SIM.relampago = {
    nombre: "Registro relámpago",
    resumen: "Cuarenta y cinco segundos para decirle a cada gasto su categoría, como se hace en la hoja del mes. Practicar aquí hace que registrar el mes tome minutos.",
    pleno: true,
    crear: function () {
      var unico = h("div", {clase: "juego"}), DURACION = 45, CATEGORIAS = C.categorias;
      var e = null;
      function mazo() {
        return MB.mezclar(C.compras.map(function (c, i) { return i; }));
      }
      function mejores() { return Sim.leer("mejor_relampago", 0); }
      function inicio() {
        var mejor = mejores();
        vaciar(unico);
        unico.appendChild(Sim.tarjeta(null, h("div", {clase: "pila"},
          h("p", {texto: "En la hoja del mes cada línea lleva tres cosas: qué se pagó, en qué categoría va y quién lo pagó. Aquí practicamos la segunda, con el reloj en contra."}),
          h("ul", {clase: "puntos"},
            h("li", {texto: "Aparece un gasto de la vida real de esta casa. Tócale su categoría."}),
            h("li", {texto: "Cada acierto vale 10 puntos. Las respuestas seguidas suman racha."}),
            h("li", {texto: "Si te equivocas, no pasa nada: abajo aparece la categoría correcta."})),
          h("p", {clase: "tinta-2", texto: "Truco: tampoco hay que saberlo de memoria. Registrar es mirar el recibo y elegir la categoría; a la tercera línea del mes ya sale solo."}))));
        var empezar = h("button", {clase: "boton boton--grande", type: "button"}, "Empezar");
        empezar.addEventListener("click", jugar);
        unico.appendChild(h("div", {clase: "botones", estilo: "margin-top: 14px;"}, empezar,
          mejor > 0 ? h("span", {clase: "pill pill--acento"}, "Tu mejor puntaje: " + mejor) : null));
        setTimeout(function () { empezar.focus(); }, 0);
      }
      function jugar() {
        e = {cola: mazo(), actual: null, opciones: [], puntos: 0, racha: 0, aciertos: 0, total: 0, bloqueado: false, timer: null};
        vaciar(unico);
        e.tiempo = h("div", {clase: "barra-progreso juego__tiempo"}, h("div", {clase: "barra-progreso__lleno", estilo: "width: 100%; background: var(--acento);"}));
        e.marcador = h("div", {clase: "juego__marcador"});
        e.compra = h("div", {clase: "tarjeta compra"});
        e.botones = h("div", {clase: "opciones-juego", role: "group", "aria-label": "Categorías"});
        e.aviso = h("p", {clase: "juego__aviso", role: "status", "aria-live": "polite"});
        unico.appendChild(h("div", {clase: "pila"}, e.tiempo, e.marcador, e.compra, e.botones, e.aviso));
        e.fin = Date.now() + DURACION * 1000;
        e.timer = setInterval(tic, 100);
        Sim.alSalir = detener;
        siguiente();
        document.addEventListener("keydown", teclas);
      }
      /* Corta la partida (por tiempo o porque se cambió de pantalla) sin mostrar el final. */
      function detener() {
        if (e && e.timer) { clearInterval(e.timer); }
        document.removeEventListener("keydown", teclas);
        Sim.alSalir = null;
        e = null;
      }
      function tic() {
        var queda = Math.max(0, e.fin - Date.now());
        e.tiempo.firstChild.style.width = (100 * queda / (DURACION * 1000)) + "%";
        if (queda <= 0) { terminar(); }
      }
      function teclas(ev) {
        var n = Number(ev.key);
        if (e && n >= 1 && n <= 4) { ev.preventDefault(); responder(n - 1); }
      }
      function siguiente() {
        var c, distractores, i;
        if (e.cola.length === 0) { e.cola = mazo(); }
        c = C.compras[e.cola.pop()];
        e.actual = c;
        distractores = MB.mezclar(CATEGORIAS.filter(function (cat) { return cat !== c.categoria; })).slice(0, 3);
        e.opciones = MB.mezclar([c.categoria].concat(distractores));
        vaciar(e.compra);
        e.compra.appendChild(h("div", {clase: "compra__detalle", texto: c.que}));
        e.compra.appendChild(h("div", {clase: "compra__monto", texto: colones(c.monto)}));
        e.compra.appendChild(h("div", {clase: "compra__origen", texto: "Lo pagó " + c.persona + " · " + c.cuando}));
        vaciar(e.botones);
        e.opciones.forEach(function (cat, i) {
          e.botones.appendChild(h("button", {clase: "opcion", type: "button", "al-click": function () { responder(i); }}, (i + 1) + ". " + cat));
        });
        e.aviso.textContent = "";
        e.bloqueado = false;
        marcador();
      }
      function marcador() {
        var i;
        vaciar(e.marcador);
        e.marcador.appendChild(h("span", {clase: "pill pill--acento"}, e.puntos + " puntos"));
        e.marcador.appendChild(h("span", {clase: "pill"}, e.aciertos + " de " + e.total + " aciertos"));
        if (e.racha >= 2) { e.marcador.appendChild(h("span", {clase: "pill pill--realce"}, "Racha de " + e.racha)); }
      }
      function responder(i) {
        var c, correcta, acierto;
        if (!e || e.bloqueado) { return; }
        e.bloqueado = true;
        c = e.actual;
        correcta = e.opciones.indexOf(c.categoria);
        acierto = i === correcta;
        e.total += 1;
        if (acierto) { e.puntos += 10; e.aciertos += 1; e.racha += 1; } else { e.racha = 0; }
        Array.prototype.forEach.call(e.botones.children, function (b, k) {
          if (k === correcta) { b.classList.add("bien"); } else if (k === i) { b.classList.add("mal"); }
          b.disabled = true;
        });
        e.aviso.textContent = acierto ? "Bien: va en " + c.categoria + "." : "Va en " + c.categoria + ".";
        marcador();
        setTimeout(function () {
          if (!e || e.bloqueado !== true || Date.now() >= e.fin) { return; }
          siguiente();
        }, acierto ? 450 : 900);
      }
      function terminar() {
        var mejor, pct, mensaje, partida;
        if (!e) { return; }
        partida = e;
        detener();
        pct = partida.total ? Math.round(100 * partida.aciertos / partida.total) : 0;
        mejor = Math.max(mejores(), partida.puntos);
        Sim.guardar("mejor_relampago", mejor);
        if (partida.total === 0) { mensaje = "Se acabó el tiempo antes de la primera. Otra vez y más rápido."; }
        else if (pct >= 90) { mensaje = "Registras rapidísimo y casi sin equivocarte. El mes te va a tomar minutos."; }
        else if (pct >= 70) { mensaje = "Buena mano: la mayoría al primer toque. Las dudas se resuelven mirando el recibo."; }
        else { mensaje = "Todavía cuesta. No pasa nada: en el libro cada categoría está en la lista de la hoja del mes, y con el gasto real de enero se vuelve costumbre."; }
        vaciar(unico);
        unico.appendChild(h("div", {clase: "tarjeta juego__fin"},
          h("p", {clase: "chico tinta-2", estilo: "margin: 0;", texto: "Se acabó el tiempo"}),
          h("div", {clase: "cifra-principal", texto: String(partida.puntos)}),
          h("div", {clase: "cifra-etiqueta", texto: "puntos, con " + partida.aciertos + " aciertos de " + partida.total + " (" + pct + " %)"}),
          h("p", {clase: "cifra-etiqueta", texto: mensaje}),
          h("p", {clase: "chico tinta-2", estilo: "margin: 0;", texto: "En el libro esto es la hoja del mes: cada gasto se anota con su categoría, y el control del mes se hace con ese registro."})));
        var otra = h("button", {clase: "boton boton--grande", type: "button"}, "Jugar otra vez");
        otra.addEventListener("click", jugar);
        unico.appendChild(h("div", {clase: "botones", estilo: "margin-top: 14px; justify-content: center;"}, otra,
        h("button", {clase: "boton boton--fantasma", type: "button", "al-click": function () { detener(); inicio(); }}, "Salir")));
        setTimeout(function () { otra.focus(); }, 0);
      }
      inicio();
      return {unico: unico};
    }
  };

  Sim.iniciar();
})();
