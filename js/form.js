/* ══════════════════════════════════════════════════════════════════════════
   form.js · EL FORMULARIO DE CONTACTO

   POR QUÉ EXISTE. El formulario era un POST nativo a api.web3forms.com. Eso
   SACA a la persona de solmil.com.mx: el navegador navega al dominio de
   Web3Forms y ahí se topa con la verificación anti-bots de Cloudflare
   ("Verificación de seguridad en curso"). Nunca llega a gracias.html y solo
   puede volver con el botón atrás. Comprobado en un navegador real el
   2026-07-29: quien llenaba el formulario acababa en una pantalla ajena.

   Ahora se envía por `fetch`: la persona NO se mueve de la página, y el
   resultado se le dice ahí mismo. Si algo falla, ve el correo para escribir
   directo en vez de un error que no entiende.

   ⛔ El botón NUNCA debe convertirse en un `mailto:`: en webmail (Gmail,
      Outlook.com) un mailto no hace nada al pulsarlo y el mensaje se pierde
      en silencio, justo cuando alguien quería contratarnos.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var CORREO = 'info@solmil.com.mx';
  /* Mientras la llave siga siendo el texto de ejemplo, ni se intenta el envío:
     se le dice a la persona que escriba al correo. Vale más un mensaje honesto
     que un error de un dominio que no reconoce. */
  var SIN_LLAVE = /^PEGA-AQUI/i;

  var form = document.querySelector('.form[action*="web3forms"]');
  if (!form) return;

  var boton  = form.querySelector('button[type="submit"]');
  var llave  = form.querySelector('[name="access_key"]');
  var etiqueta = boton ? boton.innerHTML : 'Enviar';

  // El aviso se crea aquí y no en el HTML: si el JS no corre, no queda un
  // hueco vacío en la página.
  var aviso = document.createElement('p');
  aviso.className = 'form-aviso';
  aviso.setAttribute('role', 'status');
  aviso.setAttribute('aria-live', 'polite');
  aviso.hidden = true;
  // Justo DEBAJO DEL BOTÓN, no al final del formulario: al final queda después
  // del texto legal y quien acaba de pulsar Enviar no lo ve.
  if (boton && boton.parentNode === form) form.insertBefore(aviso, boton.nextSibling);
  else form.appendChild(aviso);

  function decir(tipo, html) {
    aviso.className = 'form-aviso form-aviso--' + tipo;
    aviso.innerHTML = html;
    aviso.hidden = false;
  }

  function ocupado(si) {
    if (!boton) return;
    boton.disabled = si;
    boton.innerHTML = si ? 'Enviando…' : etiqueta;
  }

  var correoHtml = '<a href="mailto:' + CORREO + '">' + CORREO + '</a>';

  form.addEventListener('submit', function (e) {
    e.preventDefault();                 // pase lo que pase, no se sale del sitio
    if (!form.reportValidity()) return;

    if (!llave || SIN_LLAVE.test(llave.value)) {
      decir('error', 'El formulario todavía no está conectado. Escríbenos a ' +
                     correoHtml + ' y te respondemos igual.');
      return;
    }

    aviso.hidden = true;
    ocupado(true);

    var datos = {};
    new FormData(form).forEach(function (v, k) { datos[k] = v; });
    delete datos.redirect;              // el redirect lo hacemos nosotros

    fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(datos)
    })
      .then(function (r) { return r.json().catch(function () { return { success: r.ok }; }); })
      .then(function (d) {
        if (d && d.success) {
          form.reset();
          location.href = 'gracias.html';
        } else {
          ocupado(false);
          decir('error', 'No pudimos enviarlo. Escríbenos a ' + correoHtml +
                         ' y lo resolvemos por ahí.');
        }
      })
      .catch(function () {
        ocupado(false);
        decir('error', 'Parece que se cayó la conexión. Puedes intentar de nuevo o ' +
                       'escribirnos a ' + correoHtml + '.');
      });
  });
})();
