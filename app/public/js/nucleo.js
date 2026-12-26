/* Funciones de base: formato, fechas, lectura de montos y constructor de nodos.
   La primera parte no toca la pantalla: se prueba sola en node. */
var MB = (function () {
  "use strict";

  // ---------------------------------------------------------------- Formato
  function miles(n) {
    const s = String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+$)/g, ".");
    return (Math.round(n) < 0 ? "-" : "") + s;
  }
  const oculto = {si: false};
  function colones(n) { return oculto.si ? "₡•••" : (Math.round(n) < 0 ? "−₡" : "₡") + miles(Math.abs(n)); }
  function dolares(n) {
    if (oculto.si) { return "$•••"; }
    const a = Math.abs(n), c = Math.round((a - Math.floor(a)) * 100);
    const entero = c === 100 ? Math.floor(a) + 1 : Math.floor(a);
    return (n < 0 ? "−$" : "$") + miles(entero) + (c % 100 ? "," + String(c).padStart(2, "0") : "");
  }
  function dinero(n, moneda) { return moneda === "USD" ? dolares(n) : colones(n); }
  /* Para las gráficas y los espacios angostos: ₡1,3 M, ₡250 mil */
  function corto(n) {
    if (oculto.si) { return "•••"; }
    const a = Math.abs(n), s = n < 0 ? "−" : "";
    if (a >= 999500) { return s + "₡" + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(".", ",").replace(",0", "") + " M"; }
    if (a >= 1000) { return s + "₡" + Math.round(a / 1000) + " mil"; }
    return s + "₡" + Math.round(a);
  }
  function porciento(f) { return Math.round(f * 100) + " %"; }

  function leerNumero(texto) {
    /* Acepta 1234567, 1.234.567, 1,234,567, ₡1.234.567, 12,5 o 12.5 */
    const t = String(texto).replace(/[₡$\s\u00a0]/g, "").replace(/,/g, ".");
    if (!/^-?\d*(\.\d+)*$/.test(t) || !/\d/.test(t)) { return NaN; }
    const p = t.split(".");
    if (p.length === 1) { return Number(t); }
    const ultimo = p[p.length - 1];
    if (ultimo.length !== 3 || p[0] === "0" || p[0] === "") { return Number(p.slice(0, -1).join("") + "." + ultimo); }
    return Number(p.join(""));
  }

  function calcular(expresion) {
    /* "12.500+3000x2" del teclado: suma, resta, multiplica y divide, con el orden de siempre. Sin eval. */
    const fichas = String(expresion).replace(/\s/g, "").match(/[\d.,]+|[+\-×÷]/g) || [];
    const numeros = [], ops = [];
    let toca = true;
    for (const f of fichas) {
      if (/[\d]/.test(f)) {
        let v = leerNumero(f);
        if (isNaN(v)) { return NaN; }
        const op = ops[ops.length - 1];
        if (!toca) { return NaN; }
        if (numeros.length && (op === "×" || op === "÷")) {
          ops.pop();
          v = op === "×" ? numeros.pop() * v : numeros.pop() / v;
        }
        numeros.push(v); toca = false;
      } else if (!toca) { ops.push(f); toca = true; }
    }
    if (toca && ops.length) { ops.pop(); }          // un signo al final todavía no cuenta
    if (!numeros.length) { return 0; }
    let r = numeros[0];
    ops.forEach((op, i) => { r = op === "+" ? r + numeros[i + 1] : r - numeros[i + 1]; });
    return isFinite(r) ? Math.round(r * 100) / 100 : NaN;
  }

  // ---------------------------------------------------------------- Fechas: siempre texto AAAA-MM-DD, sin zonas horarias
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const dos = n => String(n).padStart(2, "0");
  function hoy() { const d = new Date(); return d.getFullYear() + "-" + dos(d.getMonth() + 1) + "-" + dos(d.getDate()); }
  function aFecha(f) { const p = f.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2] || 1, 12); }
  function deFecha(d) { return d.getFullYear() + "-" + dos(d.getMonth() + 1) + "-" + dos(d.getDate()); }
  function sumarDias(f, n) { const d = aFecha(f); d.setDate(d.getDate() + n); return deFecha(d); }
  function sumarMeses(mes, n) {
    const p = mes.split("-").map(Number), t = p[0] * 12 + p[1] - 1 + n;
    return Math.floor(t / 12) + "-" + dos(t % 12 + 1);
  }
  function diasDelMes(mes) { const p = mes.split("-").map(Number); return new Date(p[0], p[1], 0).getDate(); }
  function mesDe(f) { return f.slice(0, 7); }
  const mayuscula = t => t.charAt(0).toUpperCase() + t.slice(1);
  function nombreMes(mes, conAnio) {
    const p = mes.split("-").map(Number);
    return mayuscula(MESES[p[1] - 1]) + (conAnio === false ? "" : " " + p[0]);
  }
  function mesCorto(mes) { return mayuscula(MESES[Number(mes.slice(5, 7)) - 1].slice(0, 3)); }
  function nombreDia(f, ref) {
    ref = ref || hoy();
    if (f === ref) { return "Hoy"; }
    if (f === sumarDias(ref, -1)) { return "Ayer"; }
    const d = aFecha(f);
    return mayuscula(DIAS[d.getDay()]) + " " + d.getDate() + " de " + MESES[d.getMonth()] +
      (f.slice(0, 4) !== ref.slice(0, 4) ? " de " + f.slice(0, 4) : "");
  }
  function fechaCorta(f, ref) {
    ref = ref || hoy();
    if (f === ref) { return "Hoy"; }
    if (f === sumarDias(ref, -1)) { return "Ayer"; }
    return Number(f.slice(8)) + " " + mesCorto(f).toLowerCase() + (f.slice(0, 4) !== ref.slice(0, 4) ? " " + f.slice(0, 4) : "");
  }

  // ---------------------------------------------------------------- Texto
  function plano(t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); }

  function nuevoId() {
    /* randomUUID solo existe en https; esto sirve también en http */
    const b = new Uint8Array(16);
    crypto.getRandomValues(b);
    return Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
  }

  // ---------------------------------------------------------------- Pantalla
  function h(tag, props, ...hijos) {
    /* Crea un elemento: h("div", {clase: "tarjeta", texto: "Hola", "al-click": fn}, hijo, "texto") */
    const e = document.createElement(tag);
    for (const k in props || {}) {
      const v = props[k];
      if (v === null || v === undefined || v === false) { continue; }
      if (k === "clase") { e.className = v; }
      else if (k === "texto") { e.textContent = v; }
      else if (k === "estilo") { for (const p in v) { e.style.setProperty(p, v[p]); } }
      else if (k.startsWith("al-")) { e.addEventListener(k.slice(3), v); }
      else if (k === "valor") { e.value = v; }
      else { e.setAttribute(k, v === true ? "" : v); }
    }
    for (const x of hijos.flat(Infinity)) {
      if (x === null || x === undefined || x === false) { continue; }
      e.append(x instanceof Node ? x : String(x));
    }
    // El valor de una lista solo se puede poner cuando ya tiene sus opciones
    if (tag === "select" && props && props.valor !== undefined && props.valor !== null) { e.value = props.valor; }
    return e;
  }
  const TRAZOS = {
    casa: "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10M10 19.5V14h4v5.5", ok: "M5 12.5l4.5 4.5L19 7.5", mas: "M12 5v14M5 12h14",
    x: "M6 6l12 12M18 6 6 18", volver: "M15 5l-7 7 7 7", sigue: "M9 5l7 7-7 7", lista: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
    barras: "M5 20v-8M12 20V4M19 20v-5", puntos: "M5 12h.01M12 12h.01M19 12h.01", hoy: "M4 9h16M8 3v4M16 3v4M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z",
    calendario: "M4 9h16M8 3v4M16 3v4M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 13h3M8 16.5h6",
    buscar: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-4-4", editar: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4", borrar: "M5 7h14M10 11v6M14 11v6M7 7l1 13h8l1-13M9 7V4h6v3",
    camara: "M4 8h4l1.5-2.5h5L16 8h4v11H4zM12 10.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6", ojo: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5",
    nube: "M7 18a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.7-1A4.5 4.5 0 0 1 17 18z", sinred: "M7 18a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.7-1A4.5 4.5 0 0 1 17 18zM4 4l16 16",
    aviso: "M12 4 2.5 20h19zM12 10v4.5M12 17.3h.01", reloj: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 8v4.5l3 2", borrador: "M9 6h11v12H9l-6-6zM12 10l4 4M16 10l-4 4",
    repetir: "M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5", engrane: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2",
    bajar: "M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14", personas: "M9 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5M16 5.5a3 3 0 0 1 0 6M18 14.8c2 .7 3.5 2.5 3.5 5.2",
    persona: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4.5 20c0-4 3.5-6 7.5-6s7.5 2 7.5 6", etiqueta: "M4 4h8l8 8-8 8-8-8zM8 8h.01",
    salud: "M12 20S4 15 4 9.5A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.5C20 15 12 20 12 20M8.5 12H11l1-2 1.5 4 1-2h1.5", papel: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5",
    manos: "M12 20S4 15 4 9.5A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.5C20 15 12 20 12 20", rayo: "M13 3 5 14h6l-1 7 8-11h-6z", gota: "M12 3.5s6.5 6.5 6.5 11a6.5 6.5 0 0 1-13 0c0-4.500 6.500-11 6.500-11",
    fuego: "M12 3c1 4 6 5.500 6 11a6 6 0 0 1-12 0c0-2.500 1.500-4 2.500-5 .5 1.500 1.500 2 1.500 2 0-3 .5-6 2-8", wifi: "M3 9.500a13 13 0 0 1 18 0M6 13a8.500 8.500 0 0 1 12 0M9 16.500a4 4 0 0 1 6 0M12 20h.01",
    telefono: "M7 3h10v18H7zM11 18h2", carrito: "M3 4h2.500l2 11h10l2-8H6.500M9 19.500h.01M16 19.500h.01", pan: "M5 11a4 4 0 0 1 2-7h10a4 4 0 0 1 2 7v9H5zM10 11v5M14 11v5",
    gasolina: "M5 20V4h9v16M3.500 20h12M5 10h9M14 8l4 3v6a1.500 1.500 0 0 0 3 0v-7l-3-3", bus: "M5 5h14v12H5zM5 11h14M8 17v2.500M16 17v2.500M8 14h.01M16 14h.01",
    auto: "M4 16v-4l2-6h12l2 6v4zM4 12h16M7 16v2.500M17 16v2.500M7.500 14h.01M16.500 14h.01", libro: "M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14",
    mochila: "M6 20V11a6 6 0 0 1 12 0v9zM9.500 5V3.500h5V5M9 20v-5h6v5M9.500 10.500h5", balon: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 8.500l3.500 2.500-1.300 4H9.800l-1.300-4zM12 4v4.500M15.500 11l4-1.500M8.500 11l-4-1.500M14.200 15l2.300 3.500M9.800 15l-2.300 3.500",
    pastilla: "M8 20a5 5 0 0 1-3.500-8.500l7-7a5 5 0 0 1 7 7l-7 7A5 5 0 0 1 8 20M8 8l7 7", jabon: "M8 10h8l1 11H7zM10 10V6h4v4M12 6V3h4", llave: "M14.500 9.500 20 4M20 8V4h-4M9 10a5 5 0 1 0 5 5 5 5 0 0 0-5-5z",
    camisa: "M8 4 3 8l2.500 3.500L7 10.500V20h10v-9.500l1.500 1L21 8l-5-4c-1 2-7 2-8 0", plato: "M6 3v7a2 2 0 0 0 4 0V3M8 12v9M17 3c-2 1-3 4-3 8h3zM17 11v10", boleto: "M4 7h16v3.500a1.500 1.500 0 0 0 0 3V17H4v-3.500a1.500 1.500 0 0 0 0-3zM14 7v10",
    moneda: "M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17M14.500 9a3.500 3.500 0 1 0 0 6M11 7.500l-1.500 9M14 7.500l-1.500 9", paraguas: "M12 4a9 9 0 0 0-9 9h18a9 9 0 0 0-9-9M12 13v5.500a2 2 0 0 1-4 0M12 3v1",
    escudo: "M12 3.500 5 6v5.500c0 4.500 3 7.500 7 9 4-1.500 7-4.500 7-9V6zM9 12l2.200 2.200L15.500 10", bandera: "M6 21V4h12l-3 4 3 4H6", arbol: "M12 21v-8M12 3a5.500 5.500 0 0 0-5 8 4 4 0 0 0 5 4 4 4 0 0 0 5-4 5.500 5.500 0 0 0-5-8M12 16l3-3",
    sol: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"
  };
  const ICONOS_CATEGORIA = ["etiqueta", "casa", "rayo", "gota", "fuego", "wifi", "telefono", "carrito", "pan", "plato", "gasolina", "auto", "bus", "libro", "mochila", "balon", "pastilla",
    "salud", "manos", "jabon", "llave", "camisa", "boleto", "sol", "moneda", "papel", "persona", "personas", "paraguas", "calendario", "escudo", "bandera", "arbol"];
  const NS = "http://www.w3.org/2000/svg";
  function svg(tag, at, ...hijos) {
    const e = document.createElementNS(NS, tag);
    for (const k in at || {}) {
      if (at[k] === null || at[k] === undefined) { continue; }
      if (k.startsWith("al-")) { e.addEventListener(k.slice(3), at[k]); } else { e.setAttribute(k, at[k]); }
    }
    for (const x of hijos.flat()) { if (x !== null && x !== undefined) { e.append(x); } }
    return e;
  }
  function icono(nombre, tam) {
    return svg("svg", {viewBox: "0 0 24 24", width: tam || 22, height: tam || 22, fill: "none", stroke: "currentColor", "stroke-width": nombre === "puntos" ? 3 : 1.8,
      "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", class: "icono"}, svg("path", {d: TRAZOS[nombre] || TRAZOS.etiqueta}));
  }

  return {miles, colones, dolares, dinero, corto, porciento, oculto, leerNumero, calcular, MESES, DIAS, hoy, aFecha, deFecha, sumarDias, sumarMeses, diasDelMes,
    mesDe, nombreMes, mesCorto, nombreDia, fechaCorta, plano, mayuscula, nuevoId, h, svg, icono, ICONOS_CATEGORIA, vistas: {}};
})();
if (typeof module !== "undefined" && module.exports) { module.exports = MB; }
