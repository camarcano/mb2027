// Recorre las tres paginas en Edge sin ventana, sin conexion y a dos anchos, y lista errores y desbordes.
// Uso, desde cualquier carpeta:  node herramientas/prueba_paginas.js [ruta de la carpeta del proyecto]
// Recorre las 22 lecciones del curso contestando cada ejercicio, todas las presentaciones y los cinco simuladores.
// Sale con codigo 0 si no hay problemas. Cierra solo el Edge que abre; no toca el del usuario.
const { spawn } = require("child_process");
const fs = require("fs"), os = require("os"), path = require("path");

const EDGE = process.env.MB_EDGE || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const RAIZ = process.argv[2] || path.resolve(__dirname, "..");
const PUERTO = 9300 + Math.floor(Math.random() * 600);
const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "mb_edge_"));
const edge = spawn(EDGE, ["--headless=new", "--remote-debugging-port=" + PUERTO, "--user-data-dir=" + perfil,
  "--no-first-run", "--disable-extensions", "--window-size=1280,900", "about:blank"], { stdio: "ignore" });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const problemas = [];
function problema(donde, detalle) { problemas.push(donde + " | " + detalle); }

async function conectar() {
  for (let i = 0; i < 100; i++) {
    try {
      const lista = await (await fetch("http://127.0.0.1:" + PUERTO + "/json/list")).json();
      const pagina = lista.find((x) => x.type === "page");
      if (pagina) { return pagina.webSocketDebuggerUrl; }
    } catch (e) { /* todavia no levanta */ }
    await dormir(200);
  }
  throw new Error("Edge no respondio en el puerto " + PUERTO);
}

// Se inyecta en la pagina. __paso contesta el ejercicio abierto (como venga) y avanza al siguiente.
const CONDUCTOR = "(function () {\n" + [
  "function texto(el) { return (el.textContent || '').trim(); }",
  "function con(selector, si) { var e = [].slice.call(document.querySelectorAll(selector)), i; for (i = 0; i < e.length; i++) { if (!si || si(e[i])) { e[i].click(); return true; } } return false; }",
  "window.__paso = function () {",
  "  var resultado = document.querySelector('.resultado');",
  "  if (document.querySelector('.final__cifra')) { return 'final'; }",
  "  if (!document.querySelector('.ejercicio__cabecera')) { return (con('button', function (b) { return !b.disabled && /Siguiente|A los ejercicios/.test(texto(b)); }) ? 'dia' : 'stuck'); }",
  "  if (!resultado) {",
  "    con('.opcion');",
  "    con('.tarjeta-orden'); con('.tarjeta-orden'); con('.tarjeta-orden'); con('.tarjeta-orden'); con('.tarjeta-orden');",
  "    var n = document.querySelectorAll('.chip').length, i, k;",
  "    for (i = 0; i < n; i++) { var c = document.querySelector('.chip'); if (!c) { break; } c.click(); k = document.querySelectorAll('.canasto'); if (k.length) { k[i % k.length].click(); } }",
  "    var num = document.querySelector('.tarjeta input:not([type=range])');",
  "    if (num) { num.value = '1'; num.dispatchEvent(new Event('input', { bubbles: true })); }",
  "    [].slice.call(document.querySelectorAll('.tarjeta input[type=range]')).forEach(function (x, j) { x.value = String(j === 0 ? x.max : 0); x.dispatchEvent(new Event('input', { bubbles: true })); });",
  "    var rev = [].filter.call(document.querySelectorAll('button'), function (b) { return texto(b) === 'Revisar'; })[0];",
  "    if (rev && !rev.disabled) { rev.click(); return 'revisado'; }",
  "    return 'sin-listo';",
  "  }",
  "  return (con('button', function (b) { return !b.disabled && /Siguiente|Ver mi resultado/.test(texto(b)); }) ? 'ej' : 'stuck');",
  "};",
  "return true;"
].join("\n") + "\n})()";

(async () => {
  const ws = new WebSocket(await conectar());
  await new Promise((r) => { ws.onopen = r; });
  let id = 0; const pendientes = {};
  let marca = "";                      // en que pantalla se esta, para ubicar cada problema
  ws.onmessage = (m) => {
    const j = JSON.parse(m.data);
    if (j.id && pendientes[j.id]) {
      const p = pendientes[j.id]; delete pendientes[j.id];
      if (j.error) { p.reject(new Error(j.error.message)); } else { p.resolve(j.result); }
      return;
    }
    const metodo = j.method || "";
    if (metodo === "Runtime.exceptionThrown") {
      const d = j.params.exceptionDetails;
      problema(marca, "excepcion: " + (d.exception && d.exception.description || d.text).slice(0, 300));
    } else if (metodo === "Runtime.consoleAPICalled" && (j.params.type === "error" || j.params.type === "assert")) {
      problema(marca, "consola: " + j.params.args.map((a) => a.value || a.description || "").join(" ").slice(0, 200));
    } else if (metodo === "Log.entryAdded" && j.params.entry.level === "error") {
      problema(marca, "log: " + j.params.entry.text.slice(0, 200));
    }
  };
  const enviar = (method, params) => new Promise((resolve, reject) => {
    const k = ++id; pendientes[k] = { resolve, reject };
    ws.send(JSON.stringify({ id: k, method, params: params || {} }));
  });
  const evaluar = async (expression) => {
    const r = await enviar("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) { throw new Error("evaluar: " + (r.exceptionDetails.exception || {}).description); }
    return r.result.value;
  };
  const tecla = async (key, code, vk) => {
    await enviar("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: vk });
    await enviar("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk });
  };
  const abrir = async (archivo, extra) => {
    marca = archivo + " " + (extra || "");
    const url = "file:///" + (RAIZ.replace(/\\/g, "/") + "/" + archivo).split("/").map(encodeURI).join("/") + (extra || "");
    await enviar("Page.navigate", { url });
    for (let i = 0; i < 100; i++) {
      await dormir(100);
      if (await evaluar("document.readyState === 'complete' && !!document.getElementById('app') && document.getElementById('app').children.length > 0")) { break; }
    }
    await dormir(150);
    await evaluar(CONDUCTOR);
  };
  const sinDesborde = async (etiqueta) => {
    const d = await evaluar("document.documentElement.scrollWidth - window.innerWidth");
    if (d > 1) { problema(marca, "desborde de " + d + " px en " + etiqueta); }
  };
  const ir = async (hash) => {
    await evaluar("void (location.hash = " + JSON.stringify(hash) + ")");
    await dormir(120);
    await evaluar(CONDUCTOR);
  };

  await enviar("Page.enable"); await enviar("Runtime.enable"); await enviar("Log.enable"); await enviar("Network.enable");
  await enviar("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });

  const cuentas = {};
  for (const ancho of [390, 1280]) {
    await enviar("Emulation.setDeviceMetricsOverride", { width: ancho, height: 850, deviceScaleFactor: 1, mobile: false });
    marca = "ancho " + ancho;

    // ---------- Curso: la ruta de cada persona, leccion por leccion
    const CURSO = "Curso_de_finanzas.html";
    await abrir(CURSO);
    let lecciones = 0, pasos = 0;
    for (const persona of await evaluar("DATOS.personas.map(function (p) { return p.id; })")) {
      const rutas = await evaluar("DATOS.rutas");
      for (const r of rutas) {
        const rutaDe = await evaluar("DATOS.personas.filter(function (p) { return p.id === " + JSON.stringify(persona) + "; })[0].ruta");
        if (r.id !== rutaDe) { continue; }
        for (const l of r.lecciones) {
          await ir("#/leccion/" + persona + "/" + l.numero);
          let sinListo = 0, atascado = 0;
          for (let k = 0; k < 120; k++) {
            const estado = await evaluar("window.__paso && window.__paso()");
            pasos += 1;
            if (estado === "final") { break; }
            if (estado === "stuck") { atascado += 1; }
            if (estado === "sin-listo") { sinListo += 1; }
            if (atascado > 2 || sinListo > 4) { problema("curso " + persona + " leccion " + l.numero, "no avanza: " + estado); break; }
            await dormir(25);
            await sinDesborde("leccion " + l.numero + " paso " + k);
          }
          await sinDesborde("leccion " + l.numero + " final");
          lecciones += 1;
        }
      }
    }
    cuentas[CURSO + " " + ancho] = { lecciones, pasos };
    await abrir(CURSO, "?persona=2&leccion=1");
    if (!/Lección 1\b/.test(await evaluar("document.title"))) { problema("curso abierto directo", "titulo: " + await evaluar("document.title")); }
    await sinDesborde("apertura directa");
    await abrir(CURSO, "?persona=4&leccion=1");
    if (!/Lección 1\b/.test(await evaluar("document.title")) || !(await evaluar("document.getElementById('barra-persona').textContent.length > 0"))) {
      problema("curso abierto directo (persona 4)", "titulo: " + await evaluar("document.title"));
    }

    // ---------- Presentacion: todas las diapositivas de las 22 lecciones
    const PRES = "Presentacion_en_familia.html";
    await abrir(PRES);
    let presentaciones = 0;
    const rutas = await evaluar("DATOS.rutas.map(function (r) { return r.id; })");
    for (const rid of rutas) {
      for (const numero of await evaluar("DATOS.rutas.filter(function (r) { return r.id === " + JSON.stringify(rid) + "; })[0].lecciones.map(function (l) { return l.numero; })")) {
        await ir("#/" + rid + "/" + numero);
        for (let k = 0; k < 40; k++) {
          await sinDesborde("ruta " + rid + " leccion " + numero + " diapositiva " + k);
          if (/^#\/indice\//.test(await evaluar("location.hash"))) { break; }
          await tecla("ArrowRight", "ArrowRight", 39);
          await dormir(40);
        }
        presentaciones += 1;
      }
    }
    await ir("#/indice/" + rutas[0]);
    await sinDesborde("indice");
    cuentas[PRES + " " + ancho] = { presentaciones };
    await abrir(PRES, "?persona=2&leccion=1");
    await dormir(200);
    // Abierta directo no escribe la direccion (#...): se comprueba que haya una diapositiva en pantalla.
    if (!(await evaluar("!!document.querySelector('.pres__escenario') && !document.querySelector('.indice__rutas')"))) {
      problema("presentacion abierta directo", "no muestra la leccion");
    }
    await sinDesborde("apertura directa");

    // ---------- Simuladores: se abren los cinco y se mueven sus controles
    const SIM = "Practica_con_simuladores.html";
    await abrir(SIM);
    let simuladores = 0;
    const enlaces = await evaluar("[].map.call(document.querySelectorAll('a[href^=\"#/sim/\"]'), function (a) { return a.getAttribute('href'); })");
    if (enlaces.length === 0) { problema("simuladores", "no hay enlaces a simuladores"); }
    for (const enlace of enlaces) {
      await ir(enlace);
      await dormir(150);
      for (let ronda = 0; ronda < 3; ronda++) {
        const botones = await evaluar("[].filter.call(document.querySelectorAll('.elecciones button'), function (b) { return !b.disabled; }).length");
        for (let b = 0; b < botones; b++) {
          await evaluar("(function () { var v = [].filter.call(document.querySelectorAll('.elecciones button'), function (x) { return !x.disabled; })[" + b + "]; if (v) { v.click(); } })()");
          await dormir(30);
        }
        await evaluar("[].slice.call(document.querySelectorAll('input[type=range]')).forEach(function (x, i) { x.value = String(i % 2 ? x.max : Math.round(x.max * " + (30 + ronda * 25) / 100 + ")); x.dispatchEvent(new Event('input', { bubbles: true })); })");
        await dormir(60);
        await sinDesborde(enlace + " ronda " + ronda);
      }
      simuladores += 1;
    }
    cuentas[SIM + " " + ancho] = { simuladores };
  }

  console.log(JSON.stringify(cuentas));
  console.log("problemas: " + problemas.length);
  for (const p of problemas.slice(0, 40)) { console.log("  " + p); }
  try { ws.close(); } catch (e) { /* ya cerrado */ }
  edge.kill();
  await dormir(800);
  try { fs.rmSync(perfil, { recursive: true, force: true }); } catch (e) { /* Edge todavia suelta el perfil */ }
  process.exit(problemas.length ? 1 : 0);
})().catch((e) => {
  console.log("FALLO del guion: " + e.message);
  try { edge.kill(); } catch (x) { /* nada */ }
  process.exit(2);
});
