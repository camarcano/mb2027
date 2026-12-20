/* Funciones comunes a las tres páginas. JavaScript puro, sin librerías.
   La primera parte (Cálculo y Formato) no toca la pantalla: se puede probar sola en node. */
var MB = (function () {
  "use strict";

  // ---------------------------------------------------------------- Cálculo
  function redondear(x) {
    /* Al múltiplo entero más cercano; los .5 van al par, igual que Python (para que la página y el libro coincidan). */
    var f = Math.floor(x), d = x - f;
    if (d > 0.5) { return f + 1; }
    if (d < 0.5) { return f; }
    return (f % 2 === 0) ? f : f + 1;
  }

  function repartir(disponible, porcentajes) {
    /* Como el libro: cada meta se redondea y la última recibe el ajuste, para que el mes cierre exacto. */
    var metas = [], i, suma = 0;
    for (i = 0; i < porcentajes.length - 1; i++) {
      metas.push(redondear(disponible * porcentajes[i]));
      suma += metas[i];
    }
    metas.push(disponible - suma);
    return metas;
  }

  // Las tres funciones de ahorro reciben la tasa como porcentaje al año (3 = 3 %), como se escribe en la pantalla.
  function interesCompuesto(aporte, tasaAnual, meses, inicial) {
    /* Valor de guardar `aporte` al final de cada mes, con una tasa anual efectiva. */
    var i = tasaAnual / 1200, v = inicial || 0;
    var factor = (i === 0) ? meses : (Math.pow(1 + i, meses) - 1) / i;
    return v * Math.pow(1 + i, meses) + aporte * factor;
  }

  function serieAhorro(aporte, tasaAnual, meses, inicial) {
    /* Saldo al cierre de cada mes, para dibujar la gráfica. */
    var i = tasaAnual / 1200, saldo = inicial || 0, out = [], m;
    for (m = 0; m < meses; m++) { saldo = saldo * (1 + i) + aporte; out.push(saldo); }
    return out;
  }

  function serieDeuda(monto, tasaMensual, plazo) {
    /* Saldo que se debe al cierre de cada mes, pagando la cuota fija. */
    var cuota = cuotaDeuda(monto, tasaMensual, plazo), saldo = monto, out = [], m;
    for (m = 0; m < plazo; m++) {
      saldo = saldo * (1 + tasaMensual) - cuota;
      if (saldo < 0.005) { saldo = 0; }
      out.push(saldo);
    }
    return out;
  }

  function cuotaDeuda(monto, tasaMensual, plazo) {
    if (tasaMensual === 0) { return monto / plazo; }
    return monto * tasaMensual / (1 - Math.pow(1 + tasaMensual, -plazo));
  }

  function mesesParaLlegar(meta, aporte, tasaAnual, inicial) {
    /* Meses que toma llegar a la meta; null si el aporte no alcanza o no se llega en 600 meses. */
    var i = tasaAnual / 1200, saldo = inicial || 0, m;
    if (aporte <= 0 && saldo < meta) { return null; }
    for (m = 1; m <= 600; m++) {
      saldo = saldo * (1 + i) + aporte;
      if (saldo >= meta) { return m; }
    }
    return null;
  }

  function saldoActual(mes, aporteMensual, fondoHoy) {
    return fondoHoy + aporteMensual * mes;
  }

  // ---------------------------------------------------------------- Formato
  function miles(n) {
    var s = String(Math.round(Math.abs(n))), out = "";
    while (s.length > 3) { out = "." + s.slice(-3) + out; s = s.slice(0, -3); }
    return (n < 0 ? "-" : "") + s + out;
  }
  function decimal(n, cifras) {
    return Number(n).toFixed(cifras === undefined ? 0 : cifras).replace(".", ",");
  }
  function colones(n) { return "₡" + miles(n); }
  function dolares(n) { return "$" + miles(n); }
  function porcentaje(n, cifras) { return decimal(n, cifras === undefined ? 0 : cifras) + " %"; }

  function leerNumero(texto) {
    /* Acepta 1234567, 1.234.567, 1,234,567, ₡1.234.567, 12,5 o 12.5 */
    var t = String(texto).replace(/[₡$\s  ]/g, "").replace(/,/g, ".");
    var partes = t.split("."), ultimo, i;
    if (partes.length === 1) { return t === "" || isNaN(Number(t)) ? NaN : Number(t); }
    ultimo = partes[partes.length - 1];
    if (ultimo.length !== 3 && ultimo.length > 0) {
      /* el último punto es decimal */
      for (i = 0; i < partes.length - 2; i++) { if (partes[i].length !== 3 && i > 0) { return NaN; } }
      return Number(partes.slice(0, -1).join("") + "." + ultimo);
    }
    for (i = 1; i < partes.length; i++) { if (partes[i].length !== 3) { return NaN; } }
    return Number(partes.join(""));
  }

  function cercano(respuesta, esperado) {
    if (isNaN(respuesta)) { return false; }
    if (Math.abs(esperado) < 100) { return Math.abs(respuesta - esperado) <= 0.011; }
    return Math.abs(respuesta - esperado) <= Math.max(1, Math.abs(esperado) * 0.005);
  }

  function mismaCifra(a, b, tolerancia) { return Math.abs(a - b) <= (tolerancia === undefined ? 0.5 : tolerancia); }

  // ---------------------------------------------------------------- Utilidades
  function mezclar(lista, azar) {
    var a = lista.slice(), i, j, tmp;
    azar = azar || Math.random;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor(azar() * (i + 1));
      tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function parametros() {
    /* ?persona=2&leccion=3 para abrir directo en una pantalla */
    var q = {}, partes = (location.search || "").replace(/^\?/, "").split("&"), kv, i;
    for (i = 0; i < partes.length; i++) {
      kv = partes[i].split("=");
      if (kv[0]) { q[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || "").replace(/\+/g, " ")); }
    }
    return q;
  }

  var Memoria = {};
  var Almacen = {
    cargar: function (clave) {
      try { var v = localStorage.getItem(clave); return v ? JSON.parse(v) : null; } catch (e) { return Memoria[clave] || null; }
    },
    guardar: function (clave, valor) {
      Memoria[clave] = valor;
      try { localStorage.setItem(clave, JSON.stringify(valor)); return true; } catch (e) { return false; }
    }
  };

  // ---------------------------------------------------------------- Pantalla
  function h(tag, props) {
    /* Crea un elemento: h("div", {clase: "tarjeta", texto: "Hola", "al-click": fn}, hijo, "texto") */
    var e = document.createElement(tag);
    var hijos = Array.prototype.slice.call(arguments, 2), i, k, v, d;
    if (props) {
      for (k in props) {
        if (!Object.prototype.hasOwnProperty.call(props, k)) { continue; }
        v = props[k];
        if (v === null || v === undefined || v === false) { continue; }
        if (k === "clase") { e.className = v; }
        else if (k === "texto") { e.textContent = v; }
        else if (k === "html") { e.innerHTML = v; }
        else if (k === "estilo") { e.style.cssText = v; }
        else if (k.indexOf("al-") === 0) { e.addEventListener(k.slice(3), v); }
        else if (k === "desactivado") { e.disabled = true; }
        else if (k === "marcado") { e.checked = true; }
        else if (k === "datos") { for (d in v) { e.dataset[d] = v[d]; } }
        else { e.setAttribute(k, v === true ? "" : v); }
      }
    }
    for (i = 0; i < hijos.length; i++) {
      v = hijos[i];
      if (v === null || v === undefined || v === false) { continue; }
      if (Array.isArray(v)) {
        /* una lista de hijos se agrega uno por uno */
        Array.prototype.splice.apply(hijos, [i, 1].concat(v));
        i -= 1; continue;
      }
      e.appendChild((typeof v === "string" || typeof v === "number") ? document.createTextNode(String(v)) : v);
    }
    return e;
  }

  function vaciar(e) { while (e.firstChild) { e.removeChild(e.firstChild); } }

  function vistaCifra(etiqueta, valor, pie) {
    /* Un número grande: la etiqueta, el valor y una nota */
    return h("div", {clase: "vista-cifra"},
             h("div", {clase: "vista-cifra__etiqueta chico tinta-2", texto: etiqueta}),
             h("div", {clase: "vista-cifra__valor", texto: valor}),
             pie ? h("div", {clase: "vista-cifra__pie chico tinta-2", texto: pie}) : null);
  }

  function barraProgreso(porcentaje) {
    var lleno = h("div", {clase: "barra-progreso__lleno"});
    lleno.style.width = Math.max(0, Math.min(100, porcentaje)) + "%";
    return h("div", {clase: "barra-progreso", role: "progressbar", "aria-valuenow": Math.round(porcentaje),
                     "aria-valuemin": 0, "aria-valuemax": 100}, lleno);
  }

  function icono(nombre) {
    /* Dibujos sencillos en SVG propio */
    var trazos = {
      casa: "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10M10 19.5v-5.5h4v5.5",
      ok: "M5 12.5l4.5 4.5L19 7.5",
      mal: "M7 7l10 10M17 7L7 17",
      pantalla: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
      flecha: "M5 12h14M13 6l6 6-6 6",
      volver: "M19 12H5M11 6l-6 6 6 6",
      repetir: "M4 12a8 8 0 1 0 2.6-5.9M4 4.5V9h4.5",
      moneda: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17M12 7.5v9M9.8 15.2c.5.8 1.3 1.2 2.2 1.2 1.4 0 2.5-.8 2.5-1.9s-1-1.6-2.5-1.9c-1.4-.3-2.4-.8-2.4-1.9s1-1.9 2.4-1.9c.9 0 1.7.4 2.2 1.1"
    };
    return h("span", {clase: "icono", "aria-hidden": "true", html:
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round"><path d="' + (trazos[nombre] || "") + '"/></svg>'});
  }

  return {
    redondear: redondear, repartir: repartir, interesCompuesto: interesCompuesto, serieAhorro: serieAhorro,
    serieDeuda: serieDeuda, cuotaDeuda: cuotaDeuda, mesesParaLlegar: mesesParaLlegar,
    miles: miles, decimal: decimal, colones: colones, dolares: dolares, porcentaje: porcentaje,
    leerNumero: leerNumero, cercano: cercano, mismaCifra: mismaCifra,
    mezclar: mezclar, parametros: parametros, Almacen: Almacen,
    h: h, vaciar: vaciar, vistaCifra: vistaCifra, barraProgreso: barraProgreso, icono: icono
  };
})();

if (typeof module !== "undefined" && module.exports) { module.exports = MB; }
