/* Dibuja una diapositiva de una lección. Lo usan el curso y la presentación, para que se vean igual. */
var Diapositivas = (function () {
  "use strict";
  var h = MB.h;

  function lista(puntos) {
    if (!puntos || !puntos.length) { return null; }
    return h("ul", {clase: "puntos"}, puntos.map(function (p) { return h("li", null, p); }));
  }

  function cajas(listaCajas) {
    if (!listaCajas || !listaCajas.length) { return null; }
    return h("div", {clase: "cajas"}, listaCajas.map(function (k) {
      return h("div", {clase: "caja"},
               h("div", {clase: "caja__titulo", texto: k[0]}),
               h("div", {clase: "caja__valor", texto: k[1]}),
               k[2] ? h("div", {clase: "caja__texto", texto: k[2]}) : null);
    }));
  }

  function render(d) {
    var par;
    if (d.t === "idea") {
      return h("section", {clase: "dia"}, h("h2", {texto: d.titulo}), lista(d.puntos));
    }
    if (d.t === "texto") {
      return h("section", {clase: "dia"}, h("h2", {texto: d.titulo}),
               h("p", {clase: "dia__texto", texto: d.texto}), lista(d.puntos));
    }
    if (d.t === "cifra") {
      return h("section", {clase: "dia"}, h("h2", {texto: d.titulo}),
               h("div", {clase: "vista-cifra"},
                 h("div", {clase: "vista-cifra__valor", texto: d.cifra}),
                 h("div", {clase: "vista-cifra__pie chico tinta-2", texto: d.etiqueta})),
               cajas(d.cajas), lista(d.puntos));
    }
    if (d.t === "pasos") {
      return h("section", {clase: "dia"}, h("h2", {texto: d.titulo}),
               h("ol", {clase: "pasos"}, d.pasos.map(function (p, i) {
                 return h("li", null, h("span", {clase: "pasos__n", "aria-hidden": "true", texto: String(i + 1)}),
                          h("span", {texto: p}));
               })));
    }
    if (d.t === "comparar") {
      return h("section", {clase: "dia"}, h("h2", {texto: d.titulo}),
               h("div", {clase: "comparar"}, d.columnas.map(function (columna) {
                 var par = [];
                 (columna[1] || []).forEach(function (linea) {
                   par.push(h("dt", {texto: linea[0]}));
                   par.push(h("dd", {texto: linea[1]}));
                 });
                 return h("div", {clase: "comparar__col"}, h("h3", {texto: columna[0]}), h("dl", null, par),
                          columna[2] ? h("p", {clase: "chico tinta-2", texto: columna[2]}) : null);
               })));
    }
    if (d.t === "casa") {
      return h("section", {clase: "casa"},
               h("span", {clase: "casa__etiqueta", texto: "Así lo hacemos en casa"}),
               h("p", {clase: "casa__texto", texto: d.texto}), lista(d.puntos));
    }
    return h("section", {clase: "dia"}, h("p", {texto: JSON.stringify(d)}));
  }

  function enCasa(leccion) {
    /* La diapositiva 'Así lo hacemos en casa' de la lección */
    var d = leccion.diapositivas.filter(function (x) { return x.t === "casa"; })[0];
    return d || {t: "casa", texto: "", puntos: []};
  }

  return {render: render, enCasa: enCasa, lista: lista, cajas: cajas};
})();
