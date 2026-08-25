## Bitacora de prompts clave

Este proyecto se desarrollo mediante un flujo de Spec Driven Development (SDD). `spec.md` se mantuvo como fuente unica de verdad durante todo el proceso.

### 1. Generacion de la especificacion

**Prompt clave:**

> Desarrollar desde cero una aplicacion web de gestion de tiempo tipo Pomodoro utilizando exclusivamente HTML5, CSS3 y JavaScript Vanilla. Antes de generar codigo, crear una especificacion formal completa llamada `spec.md` en la raiz del repositorio.

**Restricciones principales:**

- No generar inicialmente `index.html`, `styles.css`, `script.js` ni ningun archivo ejecutable.
- Definir requisitos funcionales y no funcionales, estados, transiciones, eventos, contratos de botones, accesibilidad, responsive, errores, casos borde, criterios de aceptacion y casos de prueba.
- No utilizar frameworks, librerias externas, npm, Vite, Webpack, Bootstrap, Tailwind, jQuery ni dependencias externas.

**Resultado:** se creo `spec.md` como contrato funcional y tecnico del proyecto.

### 2. Auditoria de la especificacion

**Prompt clave:**

> Realizar una auditoria formal de `spec.md`, buscando contradicciones, ambiguedades, estados sin transicion, eventos sin comportamiento, criterios de aceptacion incompletos, casos borde no definidos, requisitos no comprobables y tecnologias prohibidas. Modificar directamente `spec.md` si fuera necesario.

**Resultado:** se precisaron el reloj de referencia, el calculo mediante `deadline`, el redondeo del tiempo, los callbacks tardios, el periodo de actualizacion, las reglas de audio, el titulo temporal, el feedback visual, la accesibilidad WCAG y las pruebas objetivas.

### 3. Implementacion de la aplicacion

**Prompt clave:**

> Implementar la aplicacion basandose exclusivamente en `spec.md`, utilizando solo HTML5, CSS3 y JavaScript Vanilla. Crear directamente los archivos necesarios y no agregar funcionalidades fuera de la especificacion.

**Restricciones principales:**

- Implementar unicamente `index.html`, `styles.css` y `script.js`.
- Mantener la aplicacion funcional al abrir directamente `index.html` mediante `file://`.
- Usar Web Audio API para el sonido, sin archivos externos.
- Implementar los estados `idle`, `running` y `paused`, las transiciones Work/Short Break, el contador y los controles definidos.

**Resultado:** se genero la interfaz semantica, responsive y accesible, junto con la logica del temporizador y sus notificaciones.

### 4. Auditoria de la implementacion

**Prompt clave:**

> Auditar estrictamente la implementacion actual contra `spec.md`, requisito por requisito, y corregir unicamente el codigo necesario para que coincida con la especificacion. No modificar `spec.md` para justificar diferencias.

**Resultado:** se detecto que la inicializacion ocurria inmediatamente en `script.js` en lugar de estar vinculada explicitamente a `DOMContentLoaded`. Se corrigio encapsulando la inicializacion y registrandola una sola vez con `{ once: true }`.

### 5. Validacion final

Se realizaron las siguientes comprobaciones durante el flujo:

- Validacion de sintaxis JavaScript con `node --check`.
- Revision de errores en HTML, CSS y JavaScript.
- Comprobacion de ausencia de frameworks, dependencias externas, imports, URLs remotas y almacenamiento.
- Verificacion de la carga directa mediante `file://`.
- Revision de estados, transiciones, contratos de botones, casos borde y criterios de aceptacion contra `spec.md`.
