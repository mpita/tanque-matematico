# Tanque Matemático 3D

[Jugar en GitHub Pages](https://mpita.github.io/tanque-matematico/)

Juego de multiplicación para practicar las tablas del 1 al 10, sin reloj ni cuentas. Funciona en ordenador, móvil y tableta. Si el dispositivo no admite WebGL, se puede seguir jugando con los botones o el teclado.

## Primera misión

1. Cambia de mundo con las flechas. La paleta abre los accesorios del tanque.
2. Elige un nivel y después las tablas. Al cambiar de nivel se selecciona una colección recomendada. Para practicar una única tabla también puedes abrir **Mi mapa** y tocar el número de su fila.
3. Con **Elegir**, toca un objetivo o un botón. En el ordenador también puedes pulsar del 1 al 4 según la posición. Con **Escribir**, introduce la respuesta y pulsa Intro o el botón de disparo.
4. Si necesitas ayuda, pulsa **Pista**. Por ejemplo, para 3 × 4 forma tres filas de cuatro fichas. Cuenta 4, 8 y 12. Pulsa **Ver 4 × 3** para comparar las dos formas de agrupar las mismas doce fichas.

| Nivel | Retos | Opciones al elegir | Ayuda automática |
|---|---:|---:|---|
| Explorador | 8 | 3 | Tras el primer fallo. Muestra los grupos en los retos nuevos si hay espacio. |
| Aventurero | 10 | 4 | Tras el segundo fallo. |
| Maestro | 12 | 4 | Tras el segundo fallo. |

### Cómo se aprende

- El juego prioriza las operaciones poco practicadas o difíciles. Las preguntas nuevas evitan repetirse hasta agotar las combinaciones de las tablas seleccionadas.
- Cada operación resuelta suma estrellas. Las rachas y su bonificación requieren acertar a la primera sin abrir la pista.
- Las operaciones que requirieron ayuda o más de un intento vuelven después de dos preguntas intermedias si queda espacio en la misión. Al terminar puedes repasarlas en una ronda corta, una vez cada una.
- El resumen indica cuántas resolviste sin ayuda. **Mi mapa** muestra la precisión sobre todos los intentos y la evolución de cada multiplicación. El verde requiere tres aciertos consecutivos sin ayuda y al menos un 85 % de precisión. El porcentaje de una tabla resume los niveles de sus diez operaciones.
- El sonido y la voz se controlan por separado. La lectura requiere una voz local en español. Las animaciones respetan la preferencia del dispositivo de reducir el movimiento.

### Privacidad

Las preferencias, las estrellas y las estadísticas se guardan en el navegador de este dispositivo. Borrar los datos del sitio borra el progreso. Si el navegador bloquea el almacenamiento, puedes jugar durante la sesión. El juego no pide nombres, no usa analítica y no transmite el progreso. Consulta la [revisión de seguridad y sus límites](SEGURIDAD.md).

## Desarrollo

React, Three.js, TypeScript y Vite. Usa Node.js 24 para reproducir el entorno de integración continua.

```bash
npm ci --ignore-scripts
npm run dev
npm test
npm audit --audit-level=high
npm run build
npm run preview
```

El [servidor de desarrollo](http://127.0.0.1:5173/tanque-matematico/) admite recarga en caliente. La política de seguridad se incorpora en la compilación. Prueba la [versión de producción](http://localhost:4173/tanque-matematico/) con `npm run preview`.

## Publicación

El [flujo de GitHub Actions](.github/workflows/deploy.yml) valida las solicitudes de cambios hacia `main`. Solo una actualización de `main` puede publicar el contenido de `dist/`. En los ajustes de Pages debe estar seleccionado GitHub Actions. La ruta `/tanque-matematico/` está en `vite.config.ts` y se comprueba en `tests/pages.mjs`.

Las licencias de Fredoka y Nunito están en [public/licenses](public/licenses).
