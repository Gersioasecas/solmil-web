/* ══════════════════════════════════════════════════════════════════════════
   rig.js · LA FORMACIÓN DE 3 DISPOSITIVOS DEL HÉROE
   Vive aparte de sol.js a propósito: sol.js es la física del logo (un solo rAF
   conducido por el scroll) y esto es un temporizador de 15 s. Mezclarlos haría
   ilegibles ambos.

   El ciclo, tal como lo pidió Sergio: el que está AL FRENTE se va ATRÁS-IZQUIERDA,
   y el de ATRÁS-DERECHA pasa AL FRENTE. Con el array en este orden, avanzar es
   simplemente (i+1) % 3.

   JS solo intercambia `data-slot`. TODA la geometría (posición, profundidad,
   rotación, escala, opacidad, blur, orden) vive en CSS como custom properties.
   Un atributo por dispositivo y cero estilos inline.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var SLOTS = ['front', 'back-left', 'back-right'];

  function crear(rig) {
    var devs = Array.prototype.slice.call(rig.querySelectorAll('.dev'));
    if (devs.length !== 3) return null;

    var interval = Number(rig.dataset.interval) || 15000;
    var toggle   = rig.querySelector('[data-rig-toggle]');
    var puntos   = Array.prototype.slice.call(rig.querySelectorAll('[data-rig-ir]'));
    var videos   = Array.prototype.slice.call(rig.querySelectorAll('video'));
    var mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
    var mqSmall  = matchMedia('(max-width: 900px)');

    // El MARCADO es la fuente de verdad del reparto inicial (así el HTML
    // servido ya sale correcto y no hay salto al arrancar el JS).
    var idx = devs.map(function (d) { return SLOTS.indexOf(d.dataset.slot); });
    var unicos = {}; var valido = true;
    idx.forEach(function (i) { if (i < 0 || unicos[i]) valido = false; unicos[i] = 1; });
    if (!valido) idx = devs.map(function (_, i) { return i; });

    var timer = null, onScreen = false, pausadoPorUsuario = false;
    var muerto = false, cargado = false;

    function reducido() { return mqReduce.matches; }
    function puedeCorrer() {
      return !muerto && !pausadoPorUsuario && !reducido() &&
             onScreen && document.visibilityState === 'visible';
    }

    /* preload="none" + src diferido: no se descarga un solo byte de video hasta
       que el héroe entra en pantalla. */
    function cargarFuentes() {
      if (cargado) return;
      cargado = true;
      videos.forEach(function (v) {
        if (v.src) return;
        var webm = v.dataset.srcWebm;
        if (webm && v.canPlayType && v.canPlayType('video/webm; codecs="vp9"')) {
          v.src = webm;
        } else if (v.dataset.src) {
          v.src = v.dataset.src;
        }
      });
    }

    /* En pantallas chicas solo el protagonista decodifica: 1 decode en vez de 3.
       Los de atrás quedan congelados en su frame — a ese tamaño y con la
       recesión atmosférica encima, es indistinguible. */
    function sincronizarMedia() {
      var soloFrente = mqSmall.matches;
      devs.forEach(function (dev, i) {
        var v = dev.querySelector('video');
        if (!v) return;
        var esFrente = SLOTS[idx[i]] === 'front';
        var quiere = onScreen && !reducido() && !pausadoPorUsuario &&
                     (!soloFrente || esFrente);
        if (quiere) {
          if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        } else if (!v.paused) {
          v.pause();
        }
      });
    }

    /* Un paso = un cambio de atributo por dispositivo. Nada más.
       · La geometría la interpola CSS (transition sobre transform).
       · El relevo de z-index lo hace CSS con un keyframe de un escalón,
         disparado por el propio cambio de data-slot.
       Al entrar al frente el clip vuelve a empezar: cada protagonista cuenta
       su historia COMPLETA dentro de su turno de 15 s.
       `giro` = +1 avanza (el del frente se va atrás-izquierda), −1 retrocede. */
    function paso(giro) {
      var d = giro === -1 ? -1 : 1;
      rig.setAttribute('data-cycling', '');
      for (var i = 0; i < devs.length; i++) {
        idx[i] = (idx[i] + d + SLOTS.length) % SLOTS.length;
        devs[i].dataset.slot = SLOTS[idx[i]];
        if (SLOTS[idx[i]] === 'front') {
          var v = devs[i].querySelector('video');
          if (v) { try { v.currentTime = 0; } catch (e) {} }
        }
      }
      sincronizarMedia();
      marcarPuntos();
    }

    /* Trae AL FRENTE el dispositivo `destino` por el camino más corto. */
    function irA(destino) {
      if (destino < 0 || destino >= devs.length) return;
      var vueltas = 0;
      while (SLOTS[idx[destino]] !== 'front' && vueltas < SLOTS.length) {
        paso(1); vueltas++;
      }
    }

    /* Un toque del usuario NO corta la reproducción: solo reinicia la cuenta
       de 15 s, para que el carrusel no salte justo después de que alguien
       eligió algo a mano. */
    function tocado(accion) {
      accion();
      if (puedeCorrer()) agendar();
    }

    function marcarPuntos() {
      if (!puntos.length) return;
      for (var i = 0; i < devs.length; i++) {
        var p = puntos[i];
        if (p) p.setAttribute('aria-current', SLOTS[idx[i]] === 'front' ? 'true' : 'false');
      }
    }

    /* Cadena de setTimeout, NO setInterval: setInterval sigue encolando con la
       pestaña oculta y dispara una ráfaga al volver. */
    function agendar() {
      clearTimeout(timer); timer = null;
      if (!puedeCorrer()) return;
      timer = setTimeout(function () { paso(1); agendar(); }, interval);
    }
    function parar() { clearTimeout(timer); timer = null; }

    var io = new IntersectionObserver(function (entradas) {
      onScreen = entradas[0].isIntersecting;
      if (onScreen) cargarFuentes();
      sincronizarMedia();
      if (puedeCorrer()) agendar(); else parar();
    }, { threshold: 0.15 });
    io.observe(rig);

    function alCambiarVisibilidad() {
      if (puedeCorrer()) agendar(); else parar();
      sincronizarMedia();
    }
    document.addEventListener('visibilitychange', alCambiarVisibilidad);

    function alCambiarReduce() {
      if (reducido()) { parar(); videos.forEach(function (v) { v.pause(); }); }
      else { agendar(); sincronizarMedia(); }
    }
    mqReduce.addEventListener('change', alCambiarReduce);

    function alCambiarTamano() { sincronizarMedia(); }
    mqSmall.addEventListener('change', alCambiarTamano);

    function alPulsarToggle() {
      pausadoPorUsuario = !pausadoPorUsuario;
      if (toggle) {
        toggle.textContent = pausadoPorUsuario ? 'Reanudar' : 'Pausar';
        toggle.setAttribute('aria-pressed', String(pausadoPorUsuario));
      }
      sincronizarMedia();
      if (puedeCorrer()) agendar(); else parar();
    }
    if (toggle) toggle.addEventListener('click', alPulsarToggle);

    /* ── Girar a voluntad ──────────────────────────────────────────────────
       Cuatro vías, todas equivalentes: flechas, puntos, clic en el propio
       dispositivo de atrás, y arrastre horizontal. Ninguna corta la
       reproducción: solo reinician la cuenta de 15 s. */
    var oyentes = [];
    function on(el, ev, fn, opts) {
      if (!el) return;
      el.addEventListener(ev, fn, opts);
      oyentes.push([el, ev, fn, opts]);
    }

    puntos.forEach(function (p, n) {
      on(p, 'click', function () { tocado(function () { irA(n); }); });
    });

    // Clic en un dispositivo que espera atrás → lo trae al frente.
    devs.forEach(function (dev, i) {
      on(dev, 'click', function () {
        if (SLOTS[idx[i]] === 'front' || arrastrando) return;
        tocado(function () { irA(i); });
      });
      // accesible por teclado solo cuando NO es el protagonista
      on(dev, 'keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        if (SLOTS[idx[i]] === 'front') return;
        e.preventDefault();
        tocado(function () { irA(i); });
      });
    });

    /* ── ARRASTRE ──
       Sin flechas: se agarra y se tira hacia un lado, que es como se descubre
       solo. Mientras el dedo va, la escena lo ACOMPAÑA (un salto seco no se
       siente conectado); al pasar el umbral, el carrusel gira y suelta.
       Tirar a la IZQUIERDA manda el del frente hacia atrás = avanzar. */
    var stage = rig.querySelector('.rig-stage');
    var xInicio = null, yInicio = null, arrastrando = false, decidido = false;
    var UMBRAL = 46, MINIMO = 6, SEGUIMIENTO = .34;

    function soltarEscena() {
      if (stage) stage.style.setProperty('--drag', '0px');
      rig.removeAttribute('data-arrastrando');
    }

    on(rig, 'pointerdown', function (e) {
      if (e.target.closest('.rig-ctrl')) return;   // los controles se manejan solos
      xInicio = e.clientX; yInicio = e.clientY;
      arrastrando = false; decidido = false;
    });

    on(rig, 'pointermove', function (e) {
      if (xInicio === null) return;
      var dx = e.clientX - xInicio, dy = e.clientY - yInicio;

      // Hasta que el gesto no se declara, no robamos el scroll vertical.
      if (!decidido) {
        if (Math.abs(dx) < MINIMO && Math.abs(dy) < MINIMO) return;
        if (Math.abs(dy) > Math.abs(dx)) { xInicio = null; return; }  // es scroll
        decidido = true; arrastrando = true;
        rig.setAttribute('data-arrastrando', '');
      }

      if (Math.abs(dx) >= UMBRAL) {
        var giro = dx < 0 ? 1 : -1;
        xInicio = null;
        soltarEscena();
        tocado(function () { paso(giro); });
      } else if (stage) {
        stage.style.setProperty('--drag', (dx * SEGUIMIENTO).toFixed(1) + 'px');
      }
    });

    function finArrastre() {
      xInicio = null;
      soltarEscena();
      setTimeout(function () { arrastrando = false; }, 0);
    }
    on(rig, 'pointerup', finArrastre);
    on(rig, 'pointercancel', finArrastre);
    on(rig, 'pointerleave', finArrastre);

    // Los que esperan atrás son enfocables; el del frente no es un botón.
    function refrescarFoco() {
      devs.forEach(function (dev, i) {
        var atras = SLOTS[idx[i]] !== 'front';
        dev.tabIndex = atras ? 0 : -1;
        if (atras) {
          dev.setAttribute('role', 'button');
          dev.setAttribute('aria-label', 'Ver ' + (dev.dataset.nombre || 'este dispositivo') + ' al frente');
        } else {
          dev.removeAttribute('role');
          dev.removeAttribute('aria-label');
        }
      });
    }
    var pasoBase = paso;
    paso = function (g) { pasoBase(g); refrescarFoco(); };
    refrescarFoco();
    marcarPuntos();

    // Habilitar transiciones UN frame después: si no, el primer reparto de
    // slots se animaría desde un estado sin definir.
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (!muerto) rig.setAttribute('data-ready', '');
      });
    });

    if (reducido()) videos.forEach(function (v) { v.pause(); });

    return {
      destruir: function () {
        muerto = true; parar();
        rig.removeAttribute('data-cycling');
        io.disconnect();
        document.removeEventListener('visibilitychange', alCambiarVisibilidad);
        mqReduce.removeEventListener('change', alCambiarReduce);
        mqSmall.removeEventListener('change', alCambiarTamano);
        if (toggle) toggle.removeEventListener('click', alPulsarToggle);
        oyentes.forEach(function (o) { o[0].removeEventListener(o[1], o[2], o[3]); });
        oyentes.length = 0;
        videos.forEach(function (v) { v.pause(); });
        rig.removeAttribute('data-ready');
      }
    };
  }

  var rigs = Array.prototype.slice.call(document.querySelectorAll('.rig'))
               .map(crear).filter(Boolean);
  if (rigs.length) {
    addEventListener('pagehide', function () {
      rigs.forEach(function (r) { r.destruir(); });
    }, { once: true });
  }
})();
