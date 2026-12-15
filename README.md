# Tanque Matemático 3D

Juego web 3D para que los niños practiquen las tablas de multiplicar pilotando un tanque.

**▶️ Jugar ahora:** https://mpita.github.io/tanque-matematico/

No necesita instalación ni cuenta: se abre en el navegador, en ordenador o tableta.

## Cómo se juega

1. **Elige tu mundo.** Cada mundo cambia el aspecto del tanque y del escenario: Reino de Bloques, Pista Champiñón, Arena Rayo, Parque Perruno, Turbo Galaxia o Arrecife Burbuja.
2. **Elige tu nivel.**

   | Nivel | Edad orientativa | Cómo es |
   |---|---|---|
   | Explorador | 7 – 8 años | 3 objetivos grandes, sin reloj y ayuda visual rápida. 8 preguntas por misión. |
   | Aventurero | 8 – 9 años | 4 objetivos en 3D y práctica inteligente de errores. 10 preguntas por misión. |
   | Maestro | 9 – 10 años | Retos rápidos, rachas turbo y modo teclado opcional. 12 preguntas por misión. |

3. **Elige las tablas** que quieres practicar (del 1 al 10, o todas).
4. **Elige cómo responder:** *Objetivos 3D* (tocar o hacer clic en el objetivo correcto) o *Modo Teclado* (escribir el resultado).
5. **¡A jugar!** Aparece una multiplicación y hay que acertar la respuesta para disparar y completar la misión.

### Lo que ayuda a aprender

- **Respuestas trampa con sentido:** las opciones incorrectas son errores típicos (por ejemplo, 6 × 8 = 56), para que el niño aprenda a distinguirlos.
- **Pista visual:** si falla, aparece una ayuda que muestra la multiplicación como filas de objetos para contarlas, como suma repetida (8 + 8 + 8…) y con un truco para recordarla.
- **Práctica inteligente:** las multiplicaciones falladas vuelven a salir más adelante en la misión hasta que se dominan.
- **Mapa de tablas:** muestra estrellas, precisión, mejor racha y misiones, y el nivel de dominio de cada multiplicación. Desde ahí se puede practicar directamente una tabla.
- **Recompensas:** cada acierto da estrellas. Con ellas se desbloquean accesorios para el tanque (bandera, estrella, antena, corona y aro).
- **Sonido y voz:** efectos de sonido y lectura en voz alta de las preguntas, que se pueden activar o desactivar.

### ¿Dónde se guarda el progreso?

Solo en el navegador del dispositivo (`localStorage`). No hay servidor, cuentas ni recogida de datos. Si se borran los datos del navegador, o se juega en otro dispositivo o navegador, el progreso empieza de cero.

## Para desarrolladores

Hecho con [React](https://react.dev), [Three.js](https://threejs.org), TypeScript y [Vite](https://vite.dev).

Requisitos: Node.js 18 o superior.

```bash
npm install
npm run dev       # servidor de desarrollo en http://localhost:5173/tanque-matematico/
npm run build     # compila la versión de producción en dist/
npm run preview   # sirve dist/ en local para probarla
```

### Estructura

```
src/
├── App.tsx                  # flujo del juego: inicio, misión y victoria
├── components/              # pantallas y ventanas (inicio, marcador, pista, mapa, victoria)
├── data/themes.ts           # mundos y accesorios del tanque
└── game/
    ├── TankScene3D.ts       # escena 3D con Three.js
    ├── mathEngine.ts        # niveles, generación de preguntas y respuestas trampa
    ├── soundEffects.ts      # efectos (Web Audio) y voz (Speech Synthesis)
    └── storage.ts           # progreso guardado en localStorage
```

### Publicación

La web se publica automáticamente en GitHub Pages con el workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), **solo cuando se suben cambios a la rama `main`**. Los pushes a otras ramas no la publican.

La ruta base del sitio (`/tanque-matematico/`) está configurada en `vite.config.ts`. Si el repositorio cambia de nombre, hay que actualizarla.
