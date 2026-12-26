/* Deja la aplicación lista para abrir sin conexión. Los datos no pasan por aquí: los lleva almacen.js. */
const CAJA = "mb-pagina-1";
const ARCHIVOS = ["./", "css/app.css", "js/nucleo.js", "js/calculo.js", "js/almacen.js", "js/interfaz.js", "js/anotar.js", "js/vistas.js", "js/vistas-plan.js",
  "js/vistas-ajustes.js", "js/app.js", "manifest.webmanifest", "iconos/icono.svg", "iconos/icono-192.png", "fuentes/bricolage-latin.woff2", "fuentes/bricolage-latin-ext.woff2"];
const ESPERA = 3000;

self.addEventListener("install", e => { e.waitUntil(caches.open(CAJA).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, {cache: "reload"})))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("mb-pagina-") && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || u.pathname.endsWith("/api.php")) { return; }
  if (e.request.method === "POST" && u.pathname.endsWith("/compartir")) { e.respondWith(compartir(e.request)); return; }
  if (e.request.method !== "GET") { return; }
  e.respondWith(servir(e.request));
});
async function compartir(pedido) {
  /* Una foto compartida desde la galería o la cámara se abre como recibo de un gasto nuevo */
  try {
    const f = (await pedido.formData()).get("recibo");
    if (f && f.size) { await (await caches.open("mb-compartido")).put("recibo", new Response(f)); }
  } catch (e) { /* se abre sin la foto */ }
  return Response.redirect("./#/nuevo?compartido=1", 303);
}
async function servir(pedido) {
  /* Primero la red, para tener siempre la última versión; si tarda o no hay, lo guardado */
  const caja = await caches.open(CAJA), llave = pedido.mode === "navigate" ? "./" : pedido;
  const guardado = await caja.match(llave, {ignoreSearch: true});
  const red = fetch(pedido).then(r => { if (r.ok && r.type === "basic" && !r.redirected) { caja.put(llave, r.clone()); } return r; });
  if (!guardado) { return red; }
  return Promise.race([red.then(r => r.ok ? r : guardado).catch(() => guardado), new Promise(l => setTimeout(() => l(guardado), ESPERA))]);
}
