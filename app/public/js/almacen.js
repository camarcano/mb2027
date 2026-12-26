/* Los datos viven en el teléfono y se sincronizan con el servidor cuando hay conexión.
   Todo cambio se guarda aquí primero y queda en una cola hasta que el servidor lo confirma. */
(function (MB) {
  "use strict";
  const DEMO = !!window.MB_DEMO;
  const NOMBRE_BD = DEMO ? "mb2027-demo" : "mb2027";
  const filas = {};                 // {tabla: Map(id -> fila)}
  const cola = new Map();           // "tabla/id" -> {t, id, base, n}
  let meta = {rev: 0, instancia: null, usuario: null};
  let bd = null, calculo = null, calculoDia = null, sincronizando = null, reloj = null, conteo = 0, enFila = Promise.resolve();
  const oyentes = [];
  const estado = {conexion: navigator.onLine, sesion: true, ultima: null, error: null};

  // ---------------------------------------------------------------- IndexedDB (si no se puede, se trabaja en memoria)
  function abrir() {
    return new Promise(listo => {
      let p;
      try { p = indexedDB.open(NOMBRE_BD, 1); } catch (e) { return listo(null); }
      p.onupgradeneeded = () => {
        const d = p.result;
        d.createObjectStore("filas"); d.createObjectStore("cola"); d.createObjectStore("meta"); d.createObjectStore("fotos");
      };
      p.onsuccess = () => { p.result.onversionchange = () => p.result.close(); listo(p.result); };
      p.onerror = p.onblocked = () => listo(null);
    });
  }
  function tx(almacenes, modo, f) {
    if (!bd) { return Promise.resolve(); }
    return new Promise((bien, mal) => {
      const x = bd.transaction(almacenes, modo);
      const r = f(x);
      x.oncomplete = () => bien(r && "result" in r ? r.result : r);
      x.onerror = x.onabort = () => mal(x.error || new Error("No se pudo guardar"));
    });
  }
  const leerTodo = a => tx([a], "readonly", x => x.objectStore(a).getAll()).then(r => r || []);
  const guardarMeta = () => tx(["meta"], "readwrite", x => x.objectStore("meta").put(meta, "meta"));
  function persistir(lista, llaves, quitar) {
    /* Las escrituras van en orden, una detrás de otra */
    const copias = lista.map(([t, f]) => [t, Object.assign({}, f)]);
    enFila = enFila.then(() => tx(["filas", "cola"], "readwrite", x => {
      copias.forEach(([t, f]) => x.objectStore("filas").put({t, f}, t + "/" + f.id));
      (llaves || []).forEach(k => { if (cola.has(k)) { x.objectStore("cola").put(cola.get(k), k); } });
      (quitar || []).forEach(k => { if (!cola.has(k)) { x.objectStore("cola").delete(k); } });
    })).catch(() => { estado.error = "El teléfono no dejó guardar. Revise que tenga espacio libre."; avisar(); });
    return enFila;
  }

  function tabla(t) { return filas[t] || (filas[t] = new Map()); }
  function avisar() { oyentes.forEach(f => f(estado)); }
  function cambio() { calculo = null; avisar(); }

  function C() {
    const h = MB.hoy();
    if (!calculo || calculoDia !== h) {
      const datos = {};
      for (const t in filas) { datos[t] = Array.from(filas[t].values()).filter(f => !f.borrado); }
      calculo = MB.Calculo(datos, h); calculoDia = h;
    }
    return calculo;
  }

  // ---------------------------------------------------------------- Cambios
  const DE_JOVEN = ["mesadas", "mesada_movs", "mesada_metas"];
  const puede = t => !meta.usuario || meta.usuario.rol !== "joven" || DE_JOVEN.includes(t);
  function guardarVarios(lista) {
    if (lista.some(([t]) => !puede(t))) { throw new Error("Con este usuario se anota solo en su mesada"); }
    /* lista: [[tabla, fila], ...]. Una fila sin id es nueva. Devuelve las filas como quedaron. */
    const llaves = [], hechas = lista.map(([t, nueva]) => {
      const id = nueva.id || MB.nuevoId(), previa = tabla(t).get(id) || {}, k = t + "/" + id;
      const f = Object.assign({}, previa, nueva, {id, borrado: nueva.borrado ? 1 : 0,
        editado: Math.max(Date.now(), (previa.editado || 0) + 1), editado_por: meta.usuario && meta.usuario.persona_id});
      tabla(t).set(id, f);
      if (!DEMO) { cola.set(k, {t, id, base: cola.has(k) ? cola.get(k).base : previa.rev || 0, n: ++conteo}); llaves.push(k); }
      return [t, f];
    });
    persistir(hechas, llaves);
    cambio();
    programar(600);
    return hechas.map(x => x[1]);
  }
  const guardar = (t, f) => guardarVarios([[t, f]])[0];
  function borrar(t, ids) {
    ids = [].concat(ids).filter(id => tabla(t).has(id));
    guardarVarios(ids.map(id => [t, {id, borrado: 1}]));
    return () => guardarVarios(ids.map(id => [t, {id, borrado: 0}]));
  }

  // ---------------------------------------------------------------- Servidor
  async function pedir(accion, datos, opciones) {
    const o = Object.assign({method: "POST", headers: {"X-MB": "1"}, credentials: "same-origin", cache: "no-store"}, opciones);
    if (datos !== undefined && datos !== null) { o.body = datos instanceof Blob ? datos : JSON.stringify(datos); }
    if (o.method === "GET") { delete o.body; }
    let r;
    try { r = await fetch("api.php?r=" + accion, o); } catch (e) { throw Object.assign(new Error("No hay conexión con el servidor"), {red: true}); }
    let j = null;
    try { j = await r.json(); } catch (e) { /* no era JSON */ }
    if (!r.ok || !j) { throw Object.assign(new Error((j && j.error) || "El servidor no respondió bien (" + r.status + ")"), {codigo: r.status}); }
    return j;
  }

  function programar(ms) {
    if (DEMO) { return; }
    clearTimeout(reloj);
    reloj = setTimeout(() => sincronizar(), ms);
  }

  function sincronizar() {
    if (DEMO || !meta.usuario) { return Promise.resolve(); }
    if (!sincronizando) {
      sincronizando = tanda().then(() => { estado.error = null; estado.conexion = true; estado.ultima = Date.now(); }, e => {
        if (e.red) { estado.conexion = false; }
        else if (e.codigo === 401) { estado.sesion = false; }
        else { estado.error = e.message; }
      }).then(() => { sincronizando = null; avisar(); });
      avisar();
    }
    return sincronizando;
  }

  async function tanda() {
    await subirFotos();
    let vueltas = 0, otra;
    do {
      otra = false;
      const envio = Array.from(cola.entries()).slice(0, 400).map(([k, c]) => ({k, n: c.n, c: {t: c.t, id: c.id, base: c.base, d: tabla(c.t).get(c.id)}}));
      const r = await pedir("sync", {desde: meta.rev, cambios: envio.map(x => x.c)});
      const avisos = [];
      if (meta.instancia && r.instancia !== meta.instancia) {
        // La base del servidor es otra (se instaló de nuevo): se baja completa. Lo que está en la cola se conserva.
        for (const t in filas) { for (const id of filas[t].keys()) { if (!cola.has(t + "/" + id)) { filas[t].delete(id); } } }
        await tx(["filas"], "readwrite", x => x.objectStore("filas").clear());
        cola.forEach(c => { c.base = 0; });
        meta.instancia = r.instancia; meta.rev = 0;
        await persistir(Array.from(cola.values()).map(c => [c.t, tabla(c.t).get(c.id)]), Array.from(cola.keys()));
        await guardarMeta();
        otra = true;
        continue;
      }
      const rechazos = new Map(r.rechazados.map(x => [x.t + "/" + x.id, x.motivo]));
      const listos = [];
      envio.forEach(x => { if (cola.has(x.k) && cola.get(x.k).n === x.n) { cola.delete(x.k); listos.push(x.k); } });
      const recibidas = [], tocadas = [];
      for (const t in r.tablas) {
        for (const f of r.tablas[t]) {
          const k = t + "/" + f.id;
          if (cola.has(k)) {
            // Hay un cambio todavía más nuevo en este teléfono: se conserva y se envía en la próxima vuelta
            if (f.editado <= (tabla(t).get(f.id) || {}).editado) { cola.get(k).base = f.rev; tocadas.push(k); }
            continue;
          }
          tabla(t).set(f.id, f); recibidas.push([t, f]);
        }
      }
      const huerfanas = [];
      rechazos.forEach((motivo, k) => {
        if (motivo !== "conflicto") { avisos.push(motivo); }
        const [t, id] = [k.slice(0, k.indexOf("/")), k.slice(k.indexOf("/") + 1)];
        const f = filas[t] && filas[t].get(id);
        if (f && !f.rev && !cola.has(k)) { filas[t].delete(id); huerfanas.push(k); }
      });
      if (huerfanas.length) { await tx(["filas"], "readwrite", x => { huerfanas.forEach(k => x.objectStore("filas").delete(k)); }); }
      meta.rev = r.rev; meta.instancia = r.instancia; meta.usuario = r.usuario;
      await persistir(recibidas, tocadas, listos);
      await guardarMeta();
      if (recibidas.length || huerfanas.length) { calculo = null; }
      if (avisos.length && MB.avisar) { MB.avisar("Un cambio no se guardó: " + avisos[0]); }
      if (Array.from(rechazos.values()).includes("conflicto") && MB.avisar) { MB.avisar("Alguien más había cambiado esa línea después. Quedó la versión más reciente."); }
    } while ((cola.size || otra) && ++vueltas < 50);
  }

  // ---------------------------------------------------------------- Fotos de recibos
  const fotosMemoria = new Map(), urls = new Map();
  async function reducir(archivo) {
    /* Se reduce antes de subir; al volver a dibujarla también se van la ubicación y los demás datos de la cámara */
    const img = await createImageBitmap(archivo, {imageOrientation: "from-image"});
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return new Promise((bien, mal) => c.toBlob(b => b ? bien(b) : mal(new Error("No se pudo leer la foto")), "image/jpeg", 0.8));
  }
  async function guardarFoto(archivo) {
    const blob = await reducir(archivo), id = MB.nuevoId();
    fotosMemoria.set(id, blob);
    await tx(["fotos"], "readwrite", x => x.objectStore("fotos").put({id, blob, subida: false}, id)).catch(() => 0);
    return id;
  }
  async function subirFotos() {
    const l = await leerTodo("fotos");
    for (const f of l.filter(x => !x.subida)) {
      try { await pedir("recibo&id=" + f.id, f.blob); } catch (e) {
        if (e.red || e.codigo === 401 || e.codigo >= 500) { throw e; }
        if (MB.avisar) { MB.avisar(e.message); }
      }
      // Ya está en el servidor: en el teléfono se guarda hasta que haga falta espacio
      await tx(["fotos"], "readwrite", x => x.objectStore("fotos").put(Object.assign(f, {subida: true}), f.id));
    }
  }
  async function urlFoto(id) {
    if (urls.has(id)) { return urls.get(id); }
    let blob = fotosMemoria.get(id);
    if (!blob) { const f = await tx(["fotos"], "readonly", x => x.objectStore("fotos").get(id)); blob = f && f.blob; }
    if (!blob && DEMO) { return null; }
    const u = blob ? URL.createObjectURL(blob) : "api.php?r=recibo&id=" + id;
    urls.set(id, u);
    return u;
  }

  // ---------------------------------------------------------------- Entrar y salir
  async function limpiar() {
    for (const t in filas) { delete filas[t]; }
    cola.clear(); fotosMemoria.clear(); urls.clear();
    meta = {rev: 0, instancia: null, usuario: null};
    calculo = null;
    await enFila;
    await tx(["filas", "cola", "meta", "fotos"], "readwrite", x => { ["filas", "cola", "meta", "fotos"].forEach(a => x.objectStore(a).clear()); });
  }
  async function entrar(usuario, clave) {
    const r = await pedir("entrar", {usuario, clave});
    if (meta.usuario && meta.usuario.usuario !== r.usuario.usuario) { await limpiar(); }
    meta.usuario = r.usuario; estado.sesion = true;
    await guardarMeta();
    await sincronizar();
    if (estado.error) { throw new Error(estado.error); }
  }
  async function salir() {
    await pedir("salir", {});
    await limpiar();
    estado.sesion = true;
    avisar();
  }

  async function iniciar() {
    bd = await abrir();
    try {
      (await leerTodo("filas")).forEach(x => tabla(x.t).set(x.f.id, x.f));
      (await leerTodo("cola")).forEach(x => { conteo = Math.max(conteo, x.n); cola.set(x.t + "/" + x.id, x); });
      meta = (await tx(["meta"], "readonly", x => x.objectStore("meta").get("meta"))) || meta;
    } catch (e) { /* se empieza de cero y se baja del servidor */ }
    if (DEMO) {
      meta.usuario = {usuario: "prueba", rol: "admin", persona_id: null};
      if (!tabla("personas").size) { cargarSemilla(window.MB_DEMO()); }
      return;
    }
    if (navigator.storage && navigator.storage.persist) { navigator.storage.persist().catch(() => 0); }
    if (!meta.usuario) {
      try { const r = await pedir("estado", null, {method: "GET"}); if (r.usuario) { meta.usuario = r.usuario; await guardarMeta(); await sincronizar(); } } catch (e) { estado.conexion = !e.red; }
    } else { sincronizar(); }
    addEventListener("online", () => sincronizar());
    addEventListener("offline", () => { estado.conexion = false; avisar(); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { sincronizar(); } });
    setInterval(() => { if (!document.hidden) { sincronizar(); } }, 45000);
  }
  function cargarSemilla(s) {
    const l = [];
    for (const t in s) { s[t].forEach(f => { const x = Object.assign({borrado: 0, editado: 1}, f); tabla(t).set(x.id, x); l.push([t, x]); }); }
    persistir(l); calculo = null;
  }

  MB.A = {C, puede, guardar, guardarVarios, borrar, sincronizar, pedir, iniciar, entrar, salir, limpiar, cargarSemilla, guardarFoto, urlFoto, estado, DEMO,
    todas: t => Array.from(tabla(t).values()), pendientes: () => cola.size, ocupado: () => !!sincronizando, usuario: () => meta.usuario,
    alCambiar: f => oyentes.push(f), terminarDeGuardar: () => enFila};
})(MB);
