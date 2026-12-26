/* Más, ajustes, personas, categorías, usuarios, datos y papelera. */
(function (MB) {
  "use strict";
  const {h, icono, colones} = MB, A = MB.A, V = MB.vistas;
  const ir = r => { location.hash = r; };

  V.mas = function () {
    const u = A.usuario() || {}, joven = u.rol === "joven";
    const l = [["Cada mes", [["#/informes", "barras", "Informes", "En qué se fue, el año y por persona"], ["#/ingresos", "moneda", "Ingresos", "Lo previsto y lo que llegó"], ["#/recurrentes", "repetir", "Por pagar", "Fijos y los que se repiten"], ["#/habitos", "ok", "Hábitos y reunión", "La racha y la reunión de 20 minutos"]]],
      ["El plan", [["#/plan", "escudo", "Plan en cinco etapas", "Fondo, reparto y proyectos"], ["#/anuales", "calendario", "Gastos anuales", "Marchamo, útiles, regalos"], ["#/mesadas", "mochila", "Mesadas", "El plan y el registro de los hijos"]]],
      ["La aplicación", [joven ? null : ["#/categorias", "etiqueta", "Categorías", "Nombres, partes y dibujos"], joven ? null : ["#/datos", "bajar", "Llevar y traer datos", "Libro de Excel, respaldo y papelera"], ["#/ajustes", "engrane", "Ajustes", "Tipo de cambio, personas, tema y usuarios"]]]];
    return h("div", {clase: "vista"}, l.map(([t, f]) => h("section", {clase: "seccion"}, h("h2", {texto: t}), h("div", {clase: "lista"}, f.filter(Boolean).map(x => h("a", {clase: "gasto", href: x[0]}, h("span", {clase: "ficha"}, icono(x[1])), h("span", {clase: "gasto__texto"}, h("b", {texto: x[2]}), h("small", {texto: x[3]})), icono("sigue", 18)))))));
  };

  // ---------------------------------------------------------------- Ajustes
  V.ajustes = function () {
    const C = A.C(), u = A.usuario() || {}, puede = A.puede("ajustes"), tema = MB.recordar.leer("tema") || "auto";
    const fila = (t, d, hacer) => h("button", {type: "button", clase: "gasto", "al-click": hacer}, h("span", {clase: "gasto__texto"}, h("b", {texto: t}), h("small", {texto: d})), icono("sigue", 18));
    return h("div", {clase: "vista"},
      puede ? MB.seccion("De la casa", null, h("div", {clase: "lista"},
        fila("Tipo de cambio", "₡" + String(C.tc()).replace(".", ",") + " por dólar", () => MB.formulario("Tipo de cambio", [{id: "valor", etiqueta: "Colones por dólar", tipo: "numero", obligatorio: true, min: 1, ayuda: "Se usa en el plan y en lo que se anote desde ahora. Lo ya anotado conserva el de su día."}], {valor: C.tc()}, r => { A.guardar("ajustes", {id: "tipo_cambio", valor: r.valor}); })),
        fila("Primer mes del plan", MB.nombreMes(C.inicio()), () => MB.formulario("Primer mes del plan", [{id: "valor", etiqueta: "Mes", tipo: "mes", obligatorio: true, ayuda: "Desde aquí cuentan los hábitos y el fondo de gastos anuales."}], {valor: C.inicio()}, r => { if (!/^\d{4}-\d\d$/.test(r.valor)) { throw new Error("Escriba el mes como 2027-01"); } A.guardar("ajustes", {id: "inicio", valor: r.valor}); })),
        fila("Personas", C.personas().map(p => p.corto || p.nombre).join(", ") || "Nadie todavía", () => ir("#/personas")))) : null,
      MB.seccion("En este teléfono", null, h("div", {clase: "linea"}, h("span", {texto: "Colores"}), MB.pestanas([["auto", "Como el teléfono"], ["claro", "Claro"], ["oscuro", "Oscuro"]], tema, x => { MB.recordar.poner("tema", x); MB.ponerTema(); MB.repintar(); }, "Colores")),
        h("div", {clase: "lista"}, MB.instalable ? fila("Instalar en el teléfono", "Queda con su propio ícono y abre sin conexión", MB.instalar) : null,
          fila(MB.oculto.si ? "Mostrar los montos" : "Ocultar los montos", "Útil para enseñar la pantalla fuera de casa", MB.alternarMontos))),
      A.DEMO ? h("p", {clase: "nota-aviso", texto: "Esta es la versión de prueba: las cifras son inventadas y lo que anote queda solo en este navegador."}) :
        MB.seccion("Su usuario", null, h("p", {clase: "tenue", texto: "Entró como " + u.usuario + "."}), h("div", {clase: "lista"}, u.rol === "admin" ? fila("Usuarios", "Quién puede entrar", () => ir("#/usuarios")) : null, fila("Cambiar la clave", "Cierra la sesión en los demás equipos", cambiarClave),
          fila("Salir", "Borra los datos de este teléfono; en el servidor quedan guardados", async () => {
            await A.sincronizar();
            const n = A.pendientes();
            if (n && !(await MB.confirmar("Hay " + n + (n === 1 ? " cambio que todavía no llega" : " cambios que todavía no llegan") + " al servidor. Si sale ahora, se pierden.", "Salir y perderlos"))) { return; }
            try { await A.salir(); ir("#/hoy"); MB.repintar(); } catch (e) { MB.avisar(e.message); }
          }))));
  };
  function cambiarClave() {
    MB.formulario("Cambiar la clave", [{id: "actual", etiqueta: "Clave actual", tipo: "clave", obligatorio: true, autocompletar: "current-password"}, {id: "nueva", etiqueta: "Clave nueva", tipo: "clave", obligatorio: true, autocompletar: "new-password", ayuda: "Mínimo 8 caracteres."}], {}, async r => { await A.pedir("clave", {actual: r.actual, nueva: r.nueva}); setTimeout(() => MB.avisar("Clave cambiada"), 50); });
  }

  // ---------------------------------------------------------------- Personas
  V.personas = function () {
    const C = A.C(), l = A.todas("personas").filter(p => !p.borrado).sort((a, b) => (a.orden || 0) - (b.orden || 0));
    return h("div", {clase: "vista"}, MB.seccion("Personas de la casa", A.puede("personas") ? {texto: "Agregar", hacer: () => persona({})} : null, h("p", {clase: "tenue", texto: "Los adultos aportan y pagan; los hijos llevan su mesada."}),
      h("div", {clase: "lista"}, l.map(p => h("button", {type: "button", clase: "gasto", "al-click": () => persona(p)}, h("i", {clase: "punto punto--grande", "data-color": p.color}), h("span", {clase: "gasto__texto"}, h("b", {texto: p.nombre}), h("small", {texto: (p.rol === "adulto" ? "Adulto" : "Hijo o hija") + (p.activa === 0 ? ", ya no participa" : "")})))))));
  };
  function persona(v) {
    if (!A.puede("personas")) { return; }
    const n = A.C().t("personas").length;
    MB.formulario(v.id ? "Persona" : "Persona nueva", [{id: "nombre", etiqueta: "Nombre", tipo: "texto", obligatorio: true}, {id: "corto", etiqueta: "Nombre corto", tipo: "texto", ayuda: "Para los espacios angostos."}, {id: "rol", etiqueta: "Es", tipo: "opcion", opciones: [["adulto", "Adulto"], ["joven", "Hijo o hija"]]},
      {id: "color", etiqueta: "Color", tipo: "opcion", opciones: [[1, "Azul"], [2, "Naranja"], [3, "Verde"], [4, "Amarillo"]]}, {id: "activa", etiqueta: "Participa en el presupuesto", tipo: "si"}], Object.assign({rol: "adulto", activa: 1, color: n % 4 + 1, orden: n}, v), r => { r.color = Number(r.color); r.corto = r.corto || r.nombre.split(" ")[0].slice(0, 20); A.guardar("personas", r); });
  }

  // ---------------------------------------------------------------- Categorías
  V.categorias = function () {
    const C = A.C(), arch = C.t("categorias").filter(c => c.archivada);
    const fila = c => h("button", {type: "button", clase: "gasto", "al-click": () => categoria(c)}, MB.iconoCat(c), h("span", {clase: "gasto__texto"}, h("b", {texto: c.nombre}), h("small", {texto: c.grupo === "Metas" ? "Meta" : (c.esencial ? "Esencial. " : "") + C.adultos().map(p => (p.corto || p.nombre) + " " + MB.porciento((c.partes || {})[p.id] || 0)).join(", ")})), icono("sigue", 18));
    return h("div", {clase: "vista"}, MB.GRUPOS.map(g => MB.seccion(g, A.puede("categorias") && g !== "Reservas" ? {texto: "Agregar", hacer: () => categoria({grupo: g})} : null, h("div", {clase: "lista"}, C.categorias(g).map(fila)))), arch.length ? h("details", {clase: "seccion"}, h("summary", {texto: "Archivadas (" + arch.length + ")"}), h("div", {clase: "lista"}, arch.map(fila))) : null);
  };
  function categoria(v) {
    if (!A.puede("categorias")) { return; }
    const C = A.C(), meta = v.grupo === "Metas", ads = C.adultos(), x = Object.assign({icono: "etiqueta", papel: "normal", orden: 90, esencial: 0, colones: 0, dolares: 0, archivada: 0}, v);
    ads.forEach(p => { x["p" + p.id] = v.partes ? Number(v.partes[p.id] || 0) : 1 / ads.length; });
    let dibujo = x.icono;
    const dibujos = h("div", {clase: "dibujos", role: "group", "aria-label": "Dibujo"}, MB.ICONOS_CATEGORIA.map(i => h("button", {type: "button", "aria-label": i, "aria-pressed": String(i === dibujo), "al-click": e => { dibujo = i; dibujos.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b === e.currentTarget))); }}, icono(i))));
    const usos = v.id ? C.t("gastos").filter(g => g.categoria_id === v.id).length : 0, especial = ["reserva", "fondo", "proyectos"].includes(v.papel);
    MB.formulario(v.id ? "Categoría" : "Categoría nueva", [{id: "nombre", etiqueta: "Nombre", tipo: "texto", obligatorio: true}, {id: "grupo", etiqueta: "Grupo", tipo: "opcion", opciones: MB.GRUPOS.slice(0, 3).map(g => [g, g]), si: () => !meta && !especial},
      {id: "colones", etiqueta: "Plan de cada mes (₡)", tipo: "monto", min: 0, si: () => !meta && !v.id}, {id: "esencial", etiqueta: "Es esencial", tipo: "si", ayuda: "Cuenta para el tamaño del fondo de emergencia.", si: () => !meta && !especial},
      {id: "dia", etiqueta: "Día en que se paga", tipo: "numero", min: 1, max: 31, ayuda: "Para que avise. Puede quedar vacío.", si: a => ["Fijos", "Deducciones"].includes(a.grupo) && !especial}, {id: "para", etiqueta: "Para qué es", tipo: "texto", si: () => meta}]
      .concat(meta ? [] : ads.map(p => ({id: "p" + p.id, etiqueta: "Parte de " + (p.corto || p.nombre) + " (%)", tipo: "porcentaje", min: 0, max: 1}))).concat(v.id && !especial ? [{id: "archivada", etiqueta: "Archivar", tipo: "si", ayuda: "Deja de aparecer; lo anotado se conserva."}] : []), x, r => {
      const f = Object.assign({}, r, {icono: dibujo});
      if (!meta) {
        f.partes = {};
        let s = 0;
        ads.forEach(p => { f.partes[p.id] = r["p" + p.id] || 0; s += f.partes[p.id]; });
        if (ads.length && Math.abs(s - 1) > 0.0005) { throw new Error("Las partes suman " + MB.porciento(s) + " y deben sumar 100 %"); }
      } else {
        f.papel = v.papel || "meta";
        if (v.id && f.archivada && ((v.pct_a || 0) > 0 || (v.pct_b || 0) > 0)) { throw new Error("Antes de archivarla, pónganle 0 % en el reparto del Plan"); }
        if (!v.id) { f.pct_a = 0; f.pct_b = 0; f.orden = 99; }
      }
      ads.forEach(p => delete f["p" + p.id]);
      A.guardar("categorias", f);
    }, Object.assign({despues: h("div", {clase: "linea"}, h("span", {texto: "Dibujo"}), dibujos)}, v.id && !usos && !especial && !((v.pct_a || 0) + (v.pct_b || 0)) ? {borrar: () => MB.borrarConDeshacer("categorias", v.id, "Categoría borrada")} : {}));
  }

  // ---------------------------------------------------------------- Usuarios
  V.usuarios = function () {
    const caja = h("div", {clase: "lista"}, h("p", {clase: "tenue", texto: "Cargando…"})), C = A.C(), ROL = {admin: "Coordina: puede todo", adulto: "Adulto: anota y cambia el plan", joven: "Hijo o hija: ve todo y anota en su mesada"};
    const cargar = () => A.pedir("usuarios", null, {method: "GET"}).then(r => caja.replaceChildren(...r.usuarios.map(u => h("button", {type: "button", clase: "gasto", "al-click": () => usuario(u)}, h("span", {clase: "ficha"}, icono("persona")), h("span", {clase: "gasto__texto"}, h("b", {texto: u.usuario}), h("small", {texto: (Number(u.activo) ? ROL[u.rol] : "Sin acceso") + (u.persona_id && C.buscar("personas", u.persona_id) ? ". " + C.buscar("personas", u.persona_id).nombre : "")})))))).catch(e => caja.replaceChildren(h("p", {clase: "mal", texto: e.message})));
    function usuario(v) {
      MB.formulario(v.id ? "Usuario" : "Usuario nuevo", [{id: "usuario", etiqueta: "Usuario", tipo: "texto", obligatorio: true, ayuda: "Sin espacios."}, {id: "clave", etiqueta: v.id ? "Clave nueva (vacía para no cambiarla)" : "Clave", tipo: "clave", obligatorio: !v.id, autocompletar: "new-password", ayuda: "Mínimo 8 caracteres."}, {id: "rol", etiqueta: "Qué puede hacer", tipo: "opcion", opciones: Object.entries(ROL)}, {id: "persona_id", etiqueta: "Quién es", tipo: "persona", todas: true, vacio: "Nadie en particular"}, {id: "activo", etiqueta: "Puede entrar", tipo: "si"}],
        Object.assign({rol: "adulto", activo: 1}, v, {clave: null, activo: v.id ? Number(v.activo) : 1}), async r => { await A.pedir("usuario", {id: v.id || 0, usuario: r.usuario, clave: r.clave || "", rol: r.rol, persona_id: r.persona_id, activo: r.activo}); cargar(); });
    }
    cargar();
    return h("div", {clase: "vista"}, MB.seccion("Usuarios", {texto: "Agregar", hacer: () => usuario({})}, caja));
  };

  // ---------------------------------------------------------------- Datos: libro, respaldo, papelera
  const ENCABEZADO = ["Fecha", "Descripción", "Categoría", "Pagado por", "Monto (₡)", "Monto ($)", "Forma de pago", "Nota"];
  function lineasLibro(gastos) {
    const C = A.C(), seguro = t => { t = String(t || "").replace(/[\t\r\n]+/g, " "); return /^[=+\-@]/.test(t) ? "'" + t : t; }, num = n => String(n).replace(".", ",");
    return gastos.filter(g => !g.anual_id).sort((a, b) => a.fecha < b.fecha ? -1 : 1).map(g => { const c = C.buscar("categorias", g.categoria_id), p = C.buscar("personas", g.persona_id); return [g.fecha.split("-").reverse().join("/"), seguro(g.descripcion || (c ? c.nombre : "")), c ? c.nombre : "", p ? p.nombre : "", g.moneda === "CRC" ? num(g.monto) : "", g.moneda === "USD" ? num(g.monto) : "", g.forma_pago || "", seguro(g.nota)]; });
  }
  MB.llevarAlLibro = function (gastos) {
    const l = lineasLibro(gastos.slice()), sin = gastos.length - l.length;
    if (!l.length) { return MB.avisar("No hay gastos para llevar"); }
    MB.abrirHoja("Llevar al libro", hoja => h("div", {clase: "hoja__cuerpo"}, h("p", {texto: "Son " + l.length + " líneas con las mismas ocho columnas del registro. En la hoja del mes, toque la primera celda amarilla vacía de Fecha y pegue."}), sin ? h("p", {clase: "tenue", texto: "Quedan fuera " + sin + " que salieron del fondo de gastos anuales: en el libro van en su propia hoja."}) : null,
      h("div", {clase: "botones"}, A.DEMO ? null : h("button", {type: "button", clase: "boton boton--segundo", texto: "Bajar como CSV", "al-click": () => { const q = x => '"' + x.replace(/"/g, '""') + '"'; MB.descargar("registro.csv", "\ufeff" + [ENCABEZADO].concat(l).map(f => f.map(q).join(";")).join("\r\n"), "text/csv"); hoja.cerrar(); }}),
        h("button", {type: "button", clase: "boton", texto: "Copiar", "al-click": async () => { const t = l.map(f => f.join("\t")).join("\n"); try { await navigator.clipboard.writeText(t); } catch (e) { const a = h("textarea", {valor: t}); hoja.d.append(a); a.select(); document.execCommand("copy"); a.remove(); } await hoja.cerrar(); MB.avisar("Copiado. Ya se puede pegar en el libro."); }}))), {clase: "hoja--corta"});
  };
  MB.leerDelLibro = function (texto) {
    /* Líneas copiadas del registro del libro: ocho columnas separadas por tabulador */
    const C = A.C(), buenas = [], malas = [];
    const ya = new Set(C.t("gastos").map(g => [g.fecha, g.monto, g.moneda, MB.plano(g.descripcion)].join("|")));
    let repetidas = 0;
    texto.split(/\r?\n/).forEach((r, i) => {
      if (!r.trim()) { return; }
      const c = r.split("\t").map(x => x.trim()), f = (c[0] || "").match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
      if (/^fecha$/i.test(c[0])) { return; }
      const crc = MB.leerNumero(c[4] || ""), usd = MB.leerNumero(c[5] || ""), cat = C.t("categorias").find(x => MB.plano(x.nombre) === MB.plano(c[2])), per = C.t("personas").find(x => MB.plano(x.nombre) === MB.plano(c[3]));
      const fecha = f && Number(f[2]) >= 1 && Number(f[2]) <= 12 && Number(f[1]) >= 1 && Number(f[1]) <= MB.diasDelMes(f[3] + "-" + f[2].padStart(2, "0")) ? f[3] + "-" + f[2].padStart(2, "0") + "-" + f[1].padStart(2, "0") : null;
      if (!fecha || (isNaN(crc) && isNaN(usd)) || !cat || !per) { malas.push(i + 1); return; }
      [[crc, "CRC"], [usd, "USD"]].forEach(([n, moneda]) => {
        if (isNaN(n) || n <= 0) { return; }
        const g = {fecha, descripcion: c[1] || "", categoria_id: cat.id, persona_id: per.id, monto: n, moneda, tc: moneda === "USD" ? C.tc() : null, forma_pago: c[6] || null, nota: c[7] || null};
        const k = [fecha, n, moneda, MB.plano(g.descripcion)].join("|");
        if (ya.has(k)) { repetidas++; } else { buenas.push(g); }
      });
    });
    return {buenas, malas, repetidas};
  };
  V.datos = function () {
    const C = A.C(), pap = A.todas("gastos").filter(g => g.borrado).sort((a, b) => b.editado - a.editado).slice(0, 50), u = A.usuario() || {};
    const archivo = h("input", {type: "file", accept: "application/json,.json", clase: "sr", "al-change": async e => {
      const f = e.target.files[0];
      e.target.value = "";
      if (!f) { return; }
      try {
        const j = JSON.parse(await f.text());
        if (j.tipo !== "mb2027" || !j.tablas) { throw new Error(); }
        const l = Object.entries(j.tablas).flatMap(([t, fs]) => fs.map(x => { const y = Object.assign({}, x); delete y.rev; return [t, y]; }));
        if (!(await MB.confirmar("El respaldo es del " + String(j.fecha).slice(0, 10).split("-").reverse().join("/") + " y trae " + l.length + " líneas. Las que ya existen vuelven a como estaban ese día.", "Traer el respaldo"))) { return; }
        A.guardarVarios(l);
        MB.avisar("Respaldo recuperado");
      } catch (x) { MB.avisar("Ese archivo no es un respaldo de esta aplicación"); }
    }});
    return h("div", {clase: "vista"},
      MB.seccion("Con el libro de Excel", null, h("p", {texto: "Los gastos se pueden copiar de aquí al registro del libro, y del libro para acá."}), h("div", {clase: "botones botones--inicio"}, h("button", {type: "button", clase: "boton boton--segundo", texto: "Llevar " + MB.nombreMes(C.mesHoy, false).toLowerCase(), "al-click": () => MB.llevarAlLibro(C.gastosMes(C.mesHoy))}),
        h("button", {type: "button", clase: "boton boton--segundo", texto: "Traer del libro", "al-click": () => MB.formulario("Traer del libro", [{id: "t", etiqueta: "Copie las líneas del registro en Excel y péguelas aquí", tipo: "largo", obligatorio: true}], {}, r => {
          const x = MB.leerDelLibro(r.t);
          if (x.malas.length) { throw new Error("Revise " + (x.malas.length === 1 ? "la línea " : "las líneas ") + x.malas.slice(0, 8).join(", ") + ": falta fecha, monto, categoría o persona"); }
          if (x.buenas.length) { A.guardarVarios(x.buenas.map(g => ["gastos", g])); }
          setTimeout(() => MB.avisar(x.buenas.length + " gastos traídos" + (x.repetidas ? ". " + x.repetidas + " ya estaban" : "")), 50);
        }, {boton: "Traer"})}))),
      A.DEMO ? null : MB.seccion("Respaldo", null, h("p", {texto: "Un archivo con todo lo anotado, menos las fotos de los recibos. El servidor además guarda el suyo cada noche."}), h("div", {clase: "botones botones--inicio"}, h("button", {type: "button", clase: "boton boton--segundo", texto: "Bajar respaldo", "al-click": () => { const t = {}; ["ajustes", "personas", "categorias", "presupuestos", "gastos", "ingresos", "ingresos_plan", "recurrentes", "anuales", "proyectos", "retiros", "habitos", "mesadas", "mesada_movs", "mesada_metas"].forEach(x => { t[x] = A.todas(x); }); MB.descargar("mb2027-" + C.hoy + ".json", JSON.stringify({tipo: "mb2027", fecha: C.hoy, tablas: t}), "application/json"); }}),
        u.rol === "admin" ? h("label", {clase: "boton boton--segundo"}, "Traer respaldo", archivo) : null)),
      A.DEMO ? MB.seccion("Prueba", null, h("button", {type: "button", clase: "boton boton--segundo", texto: "Empezar la prueba de nuevo", "al-click": async () => { if (await MB.confirmar("Se borra lo que anotó en esta prueba y vuelven los datos de ejemplo.", "Empezar de nuevo")) { await A.limpiar(); location.reload(); } }})) : null,
      MB.seccion("Papelera", null, pap.length ? h("div", {clase: "lista"}, pap.map(g => h("button", {type: "button", clase: "gasto", "al-click": () => { A.guardar("gastos", {id: g.id, borrado: 0}); MB.avisar("Gasto recuperado"); }}, MB.iconoCat(C.buscar("categorias", g.categoria_id)), h("span", {clase: "gasto__texto"}, h("b", {texto: g.descripcion || "Gasto"}), h("small", {texto: MB.fechaCorta(g.fecha) + ". Tocar para recuperar"})), h("span", {clase: "gasto__monto", texto: MB.dinero(g.monto, g.moneda)})))) : h("p", {clase: "tenue", texto: "Lo que se borra queda aquí y se puede recuperar."})));
  };
})(MB);
