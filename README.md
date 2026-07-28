# solmil-web

Sitio de **SOLMIL** — soluciones de software a la medida para PyMES del sureste.

Sitio estático (HTML + CSS + JS, sin dependencias). Se publica en GitHub Pages.

## ⚠️ Está en MODO PREVIEW

Ahora mismo el sitio es **invisible para Google** a propósito, mientras se termina de pulir.
**Para lanzarlo de verdad hay tres cosas que hacer:**

1. En `index.html`, cambiar `<meta name="robots" content="noindex, nofollow">`
   por `<meta name="robots" content="index, follow, max-image-preview:large">`
2. En `robots.txt`, borrar la línea `Disallow: /` y descomentar el `Sitemap:`
3. Dar de alta el sitio en Google Search Console

Las tres están señaladas con comentarios dentro de los propios archivos.

## ⚠️ El formulario todavía no envía

Falta pegar la llave de Web3Forms en `index.html` (`access_key`). Instrucciones en
el repo del proyecto: `docs/FORMULARIO.md`.

## Estructura

```
index.html        la landing entera (Soluciones, Clientes y Contacto son anclas)
gracias.html      a donde cae el formulario tras enviarse
privacidad.html   aviso de privacidad
css/solmil.css    todo el diseño y la animación del hero
css/devices.css   frames de dispositivo — devices.css de picturepan2 (MIT)
js/sol.js         la animación del logo, conducida por el scroll
js/rig.js         el carrusel de 3 dispositivos del hero
assets/video/     los 3 clips de la app corriendo (MP4 + WebM + poster)
assets/clientes/  logos de clientes, en blanco
```

## Actualizar

```bash
git add -A && git commit -m "qué cambió" && git push
```

GitHub Pages republica solo en 1-2 minutos.

## Créditos

`css/devices.css` es un subconjunto de [devices.css](https://github.com/picturepan2/devices.css)
de Yan Zhu, bajo licencia MIT (el aviso completo va dentro del propio archivo).
