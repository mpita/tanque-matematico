# Revisión de seguridad para GitHub Pages

Alcance de la revisión del código y del paquete estático local. El juego no tiene API propia, registro, sesiones, pagos, archivos de usuario ni base de datos remota. La revisión cubre los controles de OWASP aplicables a esa arquitectura. No certifica el cumplimiento integral de ASVS ni la configuración de una cuenta de GitHub.

## Controles y comprobaciones

| Riesgo | Medida aplicada | Cómo comprobarla |
|---|---|---|
| Inyección y carga de recursos externos | React representa los valores como texto. El teclado acepta un máximo de tres dígitos. La compilación incluye una CSP de denegación por defecto, sin scripts en línea ni evaluación dinámica. Solo se admiten scripts, estilos y fuentes del origen del juego e imágenes locales o de datos. Se bloquean conexiones de la página, formularios, objetos y cambios de URL base. | Ejecutar `npm run build`. En la vista previa, comprobar la consola y las solicitudes al cambiar de mundo e iniciar una partida. |
| Privacidad infantil | Sin formularios personales, anuncios ni telemetría añadida. Fuentes locales, lectura opcional mediante voces que el navegador identifica como locales y política `no-referrer`. | Revisar las solicitudes del navegador y los campos de `src/game/storage.ts`. El alojamiento sigue recibiendo las peticiones HTTP normales. |
| Datos locales dañados o manipulados | La carga limita el tamaño, reconstruye solo los campos conocidos, comprueba los contadores, las 100 claves posibles, los mundos y los accesorios. Un error de lectura o escritura no bloquea la partida. | `npm test` comprueba datos inconsistentes, JSON corrupto y almacenamiento bloqueado. |
| Dependencias comprometidas | Versiones resueltas en el archivo de bloqueo. Instalación limpia sin scripts de instalación. Se ejecuta la auditoría de npm y un hallazgo alto o crítico bloquea la publicación. | Revisar los cambios del archivo de bloqueo y ejecutar `npm audit --audit-level=high`. Los avisos disponibles cambian con el tiempo. |
| Publicación indebida | Acciones fijadas por SHA, sin credenciales persistentes de checkout. La compilación solo puede leer el repositorio. Únicamente el trabajo de despliegue en un push a main obtiene permisos de escritura en Pages y de emisión de identidad. | Revisar `.github/workflows/deploy.yml` y los permisos efectivos del trabajo en Actions. |

## Límites y verificación del alojamiento

- El almacenamiento del navegador se comparte por origen. Otras páginas bajo el mismo origen podrían leer o alterar estas estadísticas. No guardar secretos ni usar el marcador como prueba de identidad o evaluación oficial. Para aislar el juego de otros proyectos, se puede usar un dominio exclusivo.
- La CSP incluida mediante una etiqueta meta no puede imponer `frame-ancestors`. El bloqueo de incrustación requiere una cabecera HTTP del alojamiento. Las cabeceras reales, la redirección a HTTPS y las reglas del entorno se verifican en el despliegue.
- Antes de publicar, revisar que Pages use GitHub Actions, que HTTPS esté activado y que el entorno `github-pages` restrinja las publicaciones a `main`. Proteger los cambios de esa rama y revisar periódicamente las versiones de las acciones.
- Tras publicar, abrir el sitio por HTTPS y comprobar la ruta, las fuentes, el modo 3D, las pistas, la recarga de progreso y la ausencia de errores de CSP en la consola.

## Referencias

La revisión sigue las guías de OWASP sobre [seguridad en HTML5 y almacenamiento](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html) y [política de seguridad de contenido](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html). Para la publicación se han consultado las guías de GitHub sobre [uso seguro de Actions](https://docs.github.com/en/actions/reference/security/secure-use) y [flujos de Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
