# Joshua Medina — Portfolio

Portafolio estático en inglés de **Lighting TD / Compositor / Technical Artist / Pipeline TD**, con una edición española del caso AOVGuard. HTML, CSS y JavaScript sin compilación, CMS, backend ni dependencias de ejecución. Roboto se sirve en WOFF2 con respaldo TTF del paquete de Joshua.

La versión publicada está en https://joshmedinag.github.io/. La revisión del **17 de octubre de 2026** se validó primero en local; Joshua autorizó después su publicación.

## Vista previa local

En PowerShell:

```powershell
Set-Location C:\Joshua_Portfolio
python -m http.server 4173 --bind 127.0.0.1
```

Abre http://127.0.0.1:4173/. Si `python` no existe, utiliza `py`. Detén el servidor con `Ctrl+C`. Las páginas de proyecto se abren directamente, por ejemplo http://127.0.0.1:4173/projects/aovguard.html.

## Recorridos y contenido

- La portada presenta a Joshua como Lighting TD · Compositor · Technical Artist. About y el pie incluyen Pipeline TD. Indica disponibilidad para trabajo presencial o remoto en el Reino Unido.
- Shots lleva a `#work`, Unreal abre Broken Horizons y Technical art lleva a `#pipeline-lab`. Siguen Showreel, About, CV y Contact. Cada caso tiene su propio `#contact` con LinkedIn.
- El carrusel de portada abre con Venator y permite seleccionar Spaceship, R2-D2, Vi y Zelda. Las miniaturas, el teclado y el gesto horizontal cambian el fotograma y su enlace. En Zelda se usa el fotograma 72 de la v09. El encuadre conserva la altura del plano para mostrar las manos y la espada.
- El reel de diciembre de 2026 dura 3:32. El reproductor nativo usa el MP4 local, el póster WebP y los doce capítulos de lighting-td-reel.vtt. Los enlaces de cada capítulo funcionan sin JavaScript. Vimeo 1259070680 ofrece una segunda opción de reproducción.
- Lighting & Compositing presenta Venator, Spaceship, R2-D2, Vi on Guard y Zelda. La última ficha incorpora el comparador interactivo del fotograma 72. Broken Horizons abre More Work.
- [Technical Art & Pipeline](index.html#pipeline-lab) abre con [The Golden Triforce](projects/raytracer.html), seguida de AOVGuard, FarmFlow y Asset Publisher & Loader. La tarjeta del raytracer compara la malla con el oro terminado.
- AOVGuard conserva `projects/aovguard.html` en inglés y añade `projects/aovguard-es.html` en español, con enlaces de idioma que funcionan sin JavaScript. La candidata 1.4.0rc1 presenta la evidencia del 19 de octubre de 2026, cinco imágenes con procedencia y la revisión manual de Windows explícitamente pendiente. No se traduce el resto del portafolio.
- More Work es un desplegable HTML nativo con seis estudios: Broken Horizons, RenderMan, Norwegian Lakeside, Snowbound Environment, Going Merry y Cinematography. Se puede abrir sin JavaScript. Los filtros solo afectan a las tarjetas de este desplegable.
- Las URLs `?category=lighting`, `?category=rendering` y `?category=cinematography` abren y filtran More Work. `?category=pipeline` lleva al recorrido técnico. El índice contiene quince proyectos y una edición adicional de AOVGuard en español.
- El comparador de portada permite examinar la luz principal, el relleno y el resultado final. Los cinco proyectos destacados tienen controles propios para revisar pases, versiones y detalles.
- Las galerías abren imágenes originales con flechas, Escape y restauración del foco. El menú móvil soporta teclado y Escape.
- Email me abre mailto; Copy email copia con confirmación de 1,8 segundos solo tras éxito. La dirección permanece como texto seleccionable; sin JavaScript el botón de copiar está oculto y mailto sigue funcionando.

## Configuración compartida

`js/site-config.js` contiene correo público, GitHub, LinkedIn, Vimeo y reel. `js/main.js` actualiza los elementos marcados sin reconstruir la navegación o el contacto. Si cambian datos públicos, actualiza también los respaldos HTML para mantenerlos disponibles sin JavaScript.

Los headers y footers se mantienen como HTML estático en la portada y los quince casos, más la edición española de AOVGuard; no se descargan con fetch. Esta duplicación pequeña es deliberada. `tools/verify_portfolio.cjs` comprueba su coherencia, enlaces, identidad y recorridos. No se añade un sistema de plantillas ni build para generar las páginas.

El CV principal de cine es `assets/documents/Joshua_Medina_Lighting_TD_CV.pdf`. Su enlace al reel abre `/#showreel`. La versión de tiempo real está disponible como alternativa en `#cv`. El CV de animación está en Vi on Guard.

## Material y fidelidad

Consulta `images/ASSETS.md` para procedencia y `REVIEW_2026-10-17.md` para la revisión histórica. `srcset` y `sizes` seleccionan variantes WebP de `images/thumbs/`. Las galerías conservan enlaces a los originales. Los vídeos secundarios con `data-poster` cargan su póster grande al acercarse a la pantalla. Broken Horizons y Going Merry ofrecen vídeo a 720p hasta 760 px de ancho y acceso directo a 1080p.

- Venator usa la composición v23 en la portada, el plano final y los dos breakdowns. El estudio de la ciudad compara las versiones v22 y v23. Station / Moon usa los recursos v61 y el desglose del fotograma 634. Vi on Guard mantiene la comparación sincronizada, los créditos y el CV de animación.
- R2-D2 documenta ingestión, assembly, OSL, iluminación RenderMan y acabado Nuke; el modelado del asset no se atribuye a Joshua.
- Zelda and the Master Sword presenta la animación, el sombreado aiToon, la iluminación y la composición. La entrega v09 incluye el plano de 6 s, el reel de 15 s y el breakdown de 22 s a 24 fps. La portada compara el fotograma 72 con la luz principal, el relleno y la composición final. El caso incluye doce imágenes descargables, el detalle de la hoja, la comparación de Light Wrap y el PDF en inglés. Los créditos distinguen la autoría del plano de los modelos y texturas de partida.
- Broken Horizons conserva vídeo, evidencia de Unreal y créditos de equipo. Snowbound abre con el plano final antes del proceso.
- Cinematography utiliza Vimeo 1230422221 y catorce capturas del MP4 original; no las capturas de pantalla de referencia. Roles confirmados: Director / Cinematographer / Camera Operator.
- AOVGuard y FarmFlow presentan evidencia fechada: sus cifras de pruebas y cobertura son resultados documentados de las herramientas, no pruebas ejecutadas al revisar la web. FarmFlow separa Maya/Arnold verificado, cola/Qube simulado y adaptadores pendientes.
- La actualización visual de AOVGuard usa capturas Qt offscreen del wheel instalado y vistas de documentación con Edge headless del 19 de octubre. La ilustración de outliers es una reproducción JSON del 13 de octubre, no una nueva decodificación. Maya corresponde a un solo frame; Venator a 144 masters. No se afirma revisión manual aprobada, evaluación con participantes ni versión estable 1.4.0. El PDF público conserva estos límites.
- [The Golden Triforce](projects/raytracer.html) presenta mi motor en Python, Numba y OpenCL. El reel dura 10 s, el desglose 26 s y la vuelta limpia 8,67 s. Los videos web son H.264 a 1080p y 30 fps.
- En [los siete pases](projects/raytracer.html#passes) se puede abrir cada PNG de 3840 × 2160. La [guía de imágenes](images/ASSETS.md#the-golden-triforce) documenta los recortes y los fotogramas. Las cifras de 256 muestras y 258,8 s pertenecen al ensayo en CPU a 1080p de septiembre de 2026.

MSc Computer Animation & Visual Effects, Bournemouth University: **completado**, confirmado por Joshua el 17 de octubre de 2026. No implica experiencia profesional en un estudio.

## Estructura

```text
index.html                   Portada y quince accesos de proyecto
projects/*.html              Quince casos, más AOVGuard en español; URLs preservadas
css/style.css                Reglas base y componentes históricos compartidos
css/site-system.css          Tokens, navegación, contacto y medios compartidos
css/home-experience.css      Composición editorial de la portada
css/project-experience.css   Casos de estudio y galerías
css/aovguard-case.css        Idiomas, estado y evidencia del caso AOVGuard
css/shot-comparison.css      Presentación de los comparadores de planos
js/site-config.js            Datos públicos confirmados
js/main.js                   Menú, filtros y configuración
js/site-experience.js        Navegación, copiado e imágenes ampliadas
js/video-experience.js       Vimeo bajo demanda, errores y vídeos locales
js/home-experience.js        Selector de planos, teclado del catálogo y reel
js/shot-comparison.js        Comparación de etapas y vista de detalle
js/poster-loading.js         Carga diferida de pósteres de vídeo
assets/fonts/roboto/         Roboto local
assets/documents/            CV y documentos públicos autorizados
assets/video/               Copias web optimizadas; originales conservados aparte
images/                     Material real y miniaturas
tools/verify_portfolio.cjs   Pruebas reproducibles de recorridos críticos
tools/measure_portfolio.cjs  Medición local de imágenes por página y densidad
404.html                    Recuperación de URL desconocida
robots.txt / sitemap.xml    Descubrimiento y rutas canónicas
.nojekyll                   Publicación estática directa en GitHub Pages
```

## Verificación

Para comparar la transferencia de imágenes antes y después de desplazarse, ejecuta `node tools/measure_portfolio.cjs local` con el servidor y la URL indicados abajo. El informe incluye tres mediciones por página a 390, 768 y 1440 píxeles CSS, con densidades 3, 2 y 1 respectivamente. Puedes usar `PORTFOLIO_DPR` para fijar una sola densidad. Los resultados se guardan en `.verification/measurements/` o en la carpeta de `PORTFOLIO_VERIFICATION_OUTPUT`. La medición excluye los vídeos y las solicitudes externas.

Con servidor local activo y Node/Playwright ya disponibles:

```powershell
$env:PORTFOLIO_BASE_URL = 'http://127.0.0.1:4173'
node tools/verify_portfolio.cjs
```

El script permite configurar la ruta existente de Playwright y el navegador con `PORTFOLIO_PLAYWRIGHT_PATH` y `PORTFOLIO_BROWSER_PATH`; no instala paquetes. Resultados y capturas se guardan en `.verification/20261017-audit/`, ignorado por Git. Las pruebas permiten el MP4 local para verificar la reproducción y los capítulos. Simulan Vimeo y el portapapeles sin enviar correo ni alterar los datos del usuario.

Para comprobar la actualización bilingüe sin sobrescribir la evidencia anterior:

```powershell
$env:PORTFOLIO_VERIFICATION_OUTPUT = '.verification/20261019-aovguard/full'
node tools/verify_portfolio.cjs
$env:PORTFOLIO_VERIFICATION_OUTPUT = '.verification/20261019-aovguard/case'
node tools/verify_aovguard_update.cjs
```

La segunda prueba comprueba idioma, cifras, advertencias metodológicas, recursos, galería, teclado, versiones sin JavaScript y anchos de 320 a 1440 px. Son comprobaciones del sitio, no nuevas ejecuciones del analizador EXR ni certificación de accesibilidad.

Resultado local del 19 de octubre de 2026: **17 comprobaciones generales y 17 específicas de AOVGuard aprobadas**, con 90 configuraciones de página/ancho en la regresión general y 12 configuraciones bilingües adicionales en la prueba del caso. Los 169 recursos locales comprobados respondieron correctamente. Los resultados finales están en `.verification/20261019-aovguard/full-final/` y `case-final/`; no sobrescriben la revisión del 17 de octubre. Las imágenes y el PDF copiados coinciden con los hashes del paquete visual verificado.

La revisión visual conservó la tipografía Roboto y la identidad existente, y ajustó únicamente la longitud de las notas de verificación. El aviso mecánico de color `#333` corresponde a reglas de impresión, no al color calculado en pantalla de los textos revisados; las comprobaciones de contraste de esos textos y del estado pendiente pasan en ambos idiomas. No se ejecutó Lighthouse porque no está disponible en el runtime; Firefox y WebKit tampoco están instalados. Los resultados corresponden a Edge Chromium headless, no a pruebas de campo ni a una certificación WCAG.

Una prueba de interfaz con Vimeo simulado no acredita reproducción real ni permisos de inserción. Las mediciones locales sin throttling no son Core Web Vitals de campo ni certifican WCAG. No se incorpora analítica ni seguimiento.

## Publicación

GitHub Pages está conectado a `main` del repositorio Joshmedinag/Joshmedinag.github.io. Los cambios se revisan localmente y solo se publican tras autorización expresa. Joshua autorizó el 23 de octubre de 2026 la publicación del nuevo caso Zelda, las mejoras de presentación del portafolio y la actualización bilingüe de AOVGuard, y reiteró la publicación el 26 de octubre. La publicación se realiza mediante un push a `main` y se comprueba en el sitio público. No ejecutar generadores antiguos de placeholders sobre el material final.

## Asset Publisher & Loader — 26 October 2026

Nuevo caso inglés en `projects/asset-publisher.html`, accesible desde Technical Art & Pipeline. Incluye ocho capturas de la interfaz 0.10.1 sin cursor brillante, una explicación de arquitectura y recuperación, y el paquete del caso de estudio. Las capturas originales y las pruebas de Maya/Katana se conservan en el proyecto de la herramienta; las cifras documentadas no son pruebas ejecutadas por la web. El recorrido Zelda actual está acotado al frame 1 sobre NTFS local. SMB permanece pendiente y se indican las pausas nativas.

El proyecto se publicó inicialmente desde una copia aislada de la versión pública para preservar las ediciones locales pendientes en `C:/Joshua_Portfolio`. Esa incorporación se conserva al integrar la publicación del resto de las revisiones autorizadas del portafolio.
