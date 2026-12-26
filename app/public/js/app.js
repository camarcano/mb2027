/* Arranque, navegación y marco de la pantalla. */
(function (MB) {
  "use strict";
  const {h, icono} = MB, A = MB.A;
  const TITULOS = {hoy: "Hoy", registro: "Registro", presupuesto: "Presupuesto", mas: "Más", categoria: "Categoría", apartar: "Apartar", plan: "Plan", anuales: "Gastos anuales", ingresos: "Ingresos", recurrentes: "Por pagar", habitos: "Hábitos",
    reunion: "Reunión", mesadas: "Mesadas", informes: "Informes", ajustes: "Ajustes", personas: "Personas", categorias: "Categorías", usuarios: "Usuarios", datos: "Datos"};
  const PRINCIPALES = ["hoy", "registro", "presupuesto", "mas"], PADRE = {categoria: "presupuesto", apartar: "hoy", reunion: "habitos", personas: "ajustes", usuarios: "ajustes"};
  const NAV = [["hoy", "hoy"], ["registro", "lista"], null, ["presupuesto", "barras"], ["mas", "puntos"]];
  const raiz = document.getElementById("app");
  let marco = null, rutaPintada = null, avisoInstalar = null;

  function leerRuta() {
    const [n, q] = location.hash.replace(/^#\/?/, "").split("?");
    return {nombre: MB.vistas[n] ? n : n === "nuevo" ? "nuevo" : "hoy", p: Object.fromEntries(new URLSearchParams(q || ""))};
  }
  MB.ponerTema = function () {
    const t = MB.recordar.leer("tema") || "auto", d = document.documentElement;
    if (t === "auto" && A.DEMO && d.dataset.theme) { d.dataset.tema = d.dataset.theme === "dark" ? "oscuro" : "claro"; }
    else if (t === "auto") { delete d.dataset.tema; } else { d.dataset.tema = t; }
    const oscuro = t === "oscuro" || (t === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) { m.content = oscuro ? "#0e1a17" : "#f2f6f4"; }
  };
  MB.alternarMontos = function () { MB.oculto.si = !MB.oculto.si; MB.recordar.poner("oculto", MB.oculto.si ? "1" : ""); MB.repintar(); };

  function pantallaEntrar() {
    const error = h("p", {clase: "error", role: "alert", hidden: true}), boton = h("button", {clase: "boton", type: "submit", texto: "Entrar"});
    const u = h("input", {clase: "campo", id: "e-u", name: "username", autocomplete: "username", autocapitalize: "none", required: true, valor: (A.usuario() || {}).usuario || ""}), c = h("input", {clase: "campo", id: "e-c", name: "password", type: "password", autocomplete: "current-password", required: true});
    return h("main", {clase: "entrar"}, h("form", {"al-submit": async e => {
      e.preventDefault(); boton.disabled = true; error.hidden = true;
      try { await A.entrar(u.value.trim(), c.value); marco = null; rutaPintada = null; pintar(); } catch (x) { error.textContent = x.message; error.hidden = false; boton.disabled = false; }
    }}, h("img", {src: "iconos/icono.svg", alt: "", width: 64, height: 64}), h("h1", {texto: "Presupuesto de la familia"}), A.usuario() ? h("p", {clase: "tenue", texto: "La sesión venció. Lo que anotó sin conexión sigue en este teléfono y se envía al entrar."}) : null, h("label", {for: "e-u", texto: "Usuario"}), u, h("label", {for: "e-c", texto: "Clave"}), c, error, boton));
  }

  function armarMarco() {
    const estado = h("button", {type: "button", clase: "estado", "al-click": () => {
      const n = A.pendientes(), s = A.estado;
      if (A.DEMO) { return MB.avisar("Versión de prueba: todo queda en este navegador"); }
      MB.avisar(s.error || (!s.conexion ? "Sin conexión. " + (n ? n + (n === 1 ? " cambio espera" : " cambios esperan") + " para enviarse." : "Todo está guardado.") : n ? "Enviando…" : "Todo al día"));
      A.sincronizar();
    }});
    const ojo = h("button", {type: "button", clase: "redondo", "al-click": MB.alternarMontos});
    const volver = h("button", {type: "button", clase: "redondo", "aria-label": "Volver", "al-click": () => { const n = leerRuta().nombre; location.hash = "#/" + (PADRE[n] || "mas"); }}, icono("volver"));
    marco = {estado, ojo, volver, titulo: h("h1"), cuerpo: h("main", {id: "cuerpo"}), nav: h("nav", {clase: "nav", "aria-label": "Principal"}, NAV.map(x => x ? h("a", {href: "#/" + x[0], "data-ruta": x[0]}, icono(x[1], 24), h("span", {texto: TITULOS[x[0]]})) : h("button", {type: "button", clase: "nav__mas", "aria-label": "Anotar gasto", "al-click": () => MB.anotar()}, icono("mas", 28), h("span", {texto: "Anotar gasto"}))))};
    raiz.replaceChildren(h("header", {clase: "cabeza"}, volver, marco.titulo, estado, ojo), marco.cuerpo, marco.nav);
  }
  function pintarEstado() {
    if (!marco) { return; }
    const s = A.estado, n = A.pendientes(), mal = !A.DEMO && (!s.conexion || s.error);
    marco.estado.className = "estado" + (mal ? " estado--mal" : "");
    marco.estado.replaceChildren(icono(!s.conexion && !A.DEMO ? "sinred" : s.error ? "aviso" : "nube", 20), n ? h("span", {texto: String(n)}) : "", A.DEMO ? h("span", {texto: "Prueba"}) : "");
    marco.estado.setAttribute("aria-label", A.DEMO ? "Versión de prueba" : mal ? s.error || "Sin conexión, " + n + " por enviar" : n ? n + " por enviar" : "Todo al día");
  }

  function pintar() {
    if (!A.usuario() || !A.estado.sesion) { marco = null; rutaPintada = null; raiz.replaceChildren(pantallaEntrar()); return; }
    const r = leerRuta();
    if (r.nombre === "nuevo") { history.replaceState(null, "", "#/hoy"); r.nombre = "hoy"; setTimeout(() => abrirNuevo(r.p), 0); }
    if (!marco) { armarMarco(); }
    const clave = location.hash, misma = clave === rutaPintada, y = scrollY;
    let v;
    try { v = MB.vistas[r.nombre](r.p); } catch (e) { console.error(e); v = MB.vacio("Esta pantalla no se pudo mostrar. Lo anotado está a salvo.", "Volver a Hoy", () => { location.hash = "#/hoy"; }); }
    marco.cuerpo.replaceChildren(v);
    marco.titulo.textContent = TITULOS[r.nombre];
    document.title = TITULOS[r.nombre] + " | Presupuesto";
    marco.volver.hidden = PRINCIPALES.includes(r.nombre);
    marco.ojo.setAttribute("aria-label", MB.oculto.si ? "Mostrar los montos" : "Ocultar los montos"); marco.ojo.setAttribute("aria-pressed", String(MB.oculto.si)); marco.ojo.replaceChildren(icono("ojo", 20));
    const activa = PRINCIPALES.includes(r.nombre) ? r.nombre : PADRE[r.nombre] && PRINCIPALES.includes(PADRE[r.nombre]) ? PADRE[r.nombre] : "mas";
    marco.nav.querySelectorAll("a").forEach(a => { if (a.dataset.ruta === activa) { a.setAttribute("aria-current", "page"); } else { a.removeAttribute("aria-current"); } });
    pintarEstado();
    scrollTo(0, misma ? y : 0);
    rutaPintada = clave;
  }
  MB.repintar = pintar;

  let porPintar = false;
  A.alCambiar(() => {
    if (porPintar) { return; }
    porPintar = true;
    requestAnimationFrame(() => {
      porPintar = false;
      if (!A.estado.sesion || !A.usuario() || !marco) { if (marco || !raiz.querySelector(".entrar")) { pintar(); } return; }
      pintarEstado();
      // Si alguien está escribiendo en la pantalla, no se le cambia debajo de los dedos
      const a = document.activeElement;
      if (a && marco.cuerpo.contains(a) && a.matches("input, textarea, select")) { return; }
      if (A.C() !== pintar.ultimo) { pintar.ultimo = A.C(); pintar(); }
    });
  });

  async function abrirNuevo(p) {
    const g = {};
    if (p.compartido) {
      try {
        const c = await caches.open("mb-compartido"), r = await c.match("recibo");
        if (r) { g.recibo_id = await A.guardarFoto(await r.blob()); await c.delete("recibo"); }
      } catch (e) { MB.avisar("Esa foto no se pudo leer"); }
    }
    MB.anotar(g);
  }

  addEventListener("hashchange", () => { if (location.hash !== rutaPintada) { pintar(); } });
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); avisoInstalar = e; MB.instalable = true; if (rutaPintada) { MB.repintar(); } });
  addEventListener("appinstalled", () => { MB.instalable = false; avisoInstalar = null; });
  MB.instalar = async () => { if (avisoInstalar) { avisoInstalar.prompt(); await avisoInstalar.userChoice; avisoInstalar = null; MB.instalable = false; MB.repintar(); } };
  addEventListener("keydown", e => { if (e.key === "n" && !MB.hayHoja() && marco && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.matches("input, textarea, select")) { e.preventDefault(); MB.anotar(); } });

  history.replaceState(null, "");
  MB.oculto.si = MB.recordar.leer("oculto") === "1";
  MB.ponerTema();
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", MB.ponerTema);
  if (A.DEMO) {
    // La versión de prueba puede ir dentro del marco de otra página, que pone el tema y maneja los enlaces a su manera
    new MutationObserver(MB.ponerTema).observe(document.documentElement, {attributes: true, attributeFilter: ["data-theme"]});
    document.addEventListener("click", e => { const a = e.target.closest('a[href^="#/"]'); if (a) { e.preventDefault(); location.hash = a.getAttribute("href"); } }, true);
  }
  A.iniciar().then(pintar);
  if (!A.DEMO && "serviceWorker" in navigator && window.isSecureContext) { navigator.serviceWorker.register("sw.js").catch(e => console.warn("Sin trabajador de servicio:", e.message)); }
})(MB);
