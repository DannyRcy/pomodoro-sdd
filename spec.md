# Especificacion formal: Pomodoro SDD

**Version:** 1.0  
**Estado:** Fuente unica de verdad  
**Idioma de la interfaz:** Espanol  
**Fecha:** 2026-08-25

## 1. Proposito del sistema

La aplicacion permite gestionar una sesion de trabajo dividida en intervalos Pomodoro mediante un temporizador de Work y Short Break. Debe ofrecer controles claros, contar los intervalos Work completados y comunicar cada cambio de intervalo mediante feedback visual, sonido y cambio temporal del titulo de la pestana.

## 2. Alcance

El alcance incluye una unica vista web con:

- Temporizador Work de 25 minutos.
- Temporizador Short Break de 5 minutos.
- Controles Iniciar, Pausar y Reiniciar.
- Alternancia automatica entre Work y Short Break.
- Contador de Pomodoros completados en la sesion actual.
- Feedback visual, notificacion sonora y titulo temporal al finalizar un intervalo.

Quedan fuera del alcance: cuentas de usuario, persistencia, historial, configuracion de duraciones, intervalos Long Break, notificaciones del sistema, sincronizacion, edicion manual del tiempo, estadisticas, temas, internacionalizacion y cualquier funcionalidad no descrita en este documento.

## 3. Restricciones tecnologicas

1. La implementacion usara exclusivamente HTML5, CSS3 y JavaScript Vanilla.
2. No se usaran frameworks, librerias externas, npm, Vite, Webpack, Bootstrap, Tailwind, jQuery ni dependencias externas.
3. La aplicacion debe funcionar al abrir directamente `index.html` mediante `file://`; no puede depender de un servidor, build, modulo remoto ni proceso de instalacion.
4. El sonido se generara con Web Audio API, sin archivos de audio externos.
5. La logica del temporizador sera controlada por JavaScript y no por una animacion CSS.

## 4. Requisitos funcionales

| ID | Requisito |
| --- | --- |
| RF-01 | El modo Work comienza con 25:00, equivalente a 1500 segundos. |
| RF-02 | El modo Short Break comienza con 05:00, equivalente a 300 segundos. |
| RF-03 | Iniciar comienza o reanuda la cuenta atras. |
| RF-04 | Pausar detiene la cuenta atras sin perder el tiempo restante. |
| RF-05 | Reiniciar detiene la cuenta atras, vuelve al modo Work, establece 25:00 y pone el contador de sesion a cero. |
| RF-06 | Al completar Work, el sistema cambia automaticamente a Short Break. |
| RF-07 | Al completar Short Break, el sistema cambia automaticamente a Work. |
| RF-08 | El contador aumenta en uno exclusivamente al completar correctamente un intervalo Work. |
| RF-09 | Cada finalizacion de intervalo produce feedback visual y solicita una notificacion sonora. |
| RF-10 | El titulo de la pestana cambia temporalmente al completar un intervalo y despues se restaura. |
| RF-11 | La interfaz es responsive y semantica, y proporciona accesibilidad basica. |

## 5. Requisitos no funcionales

- **NFR-01 Exactitud:** la cuenta atras se basara en tiempo transcurrido real y no asumira que cada callback ocurre exactamente cada segundo. Se usara `performance.now()` si esta disponible, o `Date.now()` como alternativa, sin mezclar ambas referencias durante una cuenta.
- **NFR-02 Integridad:** nunca se permitira mas de un bucle de temporizador activo.
- **NFR-03 Determinismo:** una accion del usuario producira el mismo resultado observable desde cualquier estado equivalente.
- **NFR-04 Rendimiento:** la interfaz debe actualizarse sin bloquear el hilo principal ni generar trabajo continuo innecesario.
- **NFR-05 Compatibilidad:** debe funcionar en navegadores modernos con soporte para HTML5, CSS3, JavaScript y Web Audio API.
- **NFR-06 Responsive:** debe ser usable sin desplazamiento horizontal en anchos desde 320 px hasta escritorio.
- **NFR-07 Privacidad:** no se enviaran datos a ningun servicio externo y no se almacenara informacion en el navegador.

## 6. Estructura de archivos esperada

La raiz debe contener estos archivos de aplicacion:

```text
/
|-- index.html
|-- styles.css
|-- script.js
`-- spec.md
```

`spec.md` es la fuente de verdad documental. Pueden existir archivos documentales del repositorio, como `readme.md`, pero no se requieren imagenes, fuentes, audio ni otros recursos y no debe existir ningun ejecutable adicional.

## 7. Modelo de estado de la aplicacion

El estado minimo sera equivalente a:

```text
mode: "work" | "short-break"
timerStatus: "idle" | "running" | "paused"
remainingSeconds: entero entre 0 y la duracion del modo actual
completedPomodoros: entero mayor o igual que 0
```

Valores iniciales obligatorios: `mode = "work"`, `timerStatus = "idle"`, `remainingSeconds = 1500` y `completedPomodoros = 0`.

El estado efimero de infraestructura puede incluir la referencia del intervalo o rafaga activa, el instante de referencia de la cuenta y la referencia del temporizador de restauracion del titulo base. Esos valores no forman parte de la sesion funcional y no deben persistirse.

## 8. Estados posibles del temporizador

- **idle:** estado inicial o resultado de una transicion; el temporizador no cuenta y `remainingSeconds` contiene la duracion completa del modo actual.
- **running:** el temporizador cuenta hacia cero.
- **paused:** el temporizador no cuenta y conserva `remainingSeconds`.

No se admite un estado `finished` persistente: llegar a cero dispara inmediatamente la finalizacion y la transicion al siguiente modo.

## 9. Estados posibles del modo Work/Short Break

- **work:** duracion total 1500 segundos; completar este modo incrementa `completedPomodoros`.
- **short-break:** duracion total 300 segundos; completar este modo no modifica el contador.

## 10. Transiciones de estado

| Estado/Evento | Resultado obligatorio |
| --- | --- |
| `idle` + Iniciar | `running`; conserva el tiempo mostrado. |
| `paused` + Iniciar | `running`; reanuda desde el tiempo conservado. |
| `running` + Iniciar | Sin cambio; no crea otro temporizador ni reinicia el tiempo. |
| `running` + Pausar | `paused`; conserva el tiempo calculado en ese instante. |
| `idle` o `paused` + Pausar | Sin cambio. |
| Cualquier estado + Reiniciar | `mode=work`, `timerStatus=idle`, `remainingSeconds=1500`, `completedPomodoros=0`. |
| `work` + finalizacion | Incrementa el contador, emite notificaciones, cambia a `short-break`, establece 300 segundos y queda `idle`. |
| `short-break` + finalizacion | Emite notificaciones, cambia a `work`, establece 1500 segundos y queda `idle`. |
| `running` + callback tardio | Recalcula con el reloj de referencia; si el plazo ha vencido, ejecuta una sola finalizacion. |
| `visibilitychange` a visible | Conserva el estado; si estaba `running`, sincroniza inmediatamente el display con el reloj de referencia. |

Al hacer una transicion automatica, el nuevo intervalo no comienza a contar por si mismo: el usuario debe pulsar Iniciar.

## 11. Contratos de los botones

- **Iniciar:** boton activable en cualquier estado. Solo cambia a `running` cuando el estado no sea `running`.
- **Pausar:** boton activable en cualquier estado. Solo pausa si el estado es `running`.
- **Reiniciar:** boton activable en cualquier estado. Ejecuta siempre el reinicio completo descrito en RF-05.

Los botones no deben duplicar acciones por eventos `click` y teclado. Un boton pulsado varias veces rapidamente debe conservar la semantica idempotente indicada.

## 12. Comportamiento exacto de Iniciar

1. Si el estado es `idle` o `paused`, se registra `deadline = now + (remainingSeconds * 1000)`, se cambia a `running` y se inicia un unico mecanismo de actualizacion. `now` debe proceder del reloj de referencia definido en NFR-01.
2. Si el estado ya es `running`, no se altera el tiempo, el modo ni el contador, y no se crea un segundo mecanismo de actualizacion.
3. Si el tiempo restante fuera cero por una condicion anomala, se procesara primero la finalizacion del intervalo y no se iniciara una cuenta invalida.

## 13. Comportamiento exacto de Pausar

Al pulsar Pausar en `running`, se sincroniza primero el tiempo y se calcula `remainingSeconds` como `max(0, ceil((deadline - now) / 1000))`. Si el plazo ya vencio, se procesa la finalizacion y no se pausa. En otro caso, se detiene el mecanismo de actualizacion y se cambia a `paused`. Pulsar Pausar en `idle` o `paused` no produce cambios ni notificaciones.

## 14. Comportamiento exacto de Reiniciar

Reiniciar detiene cualquier actualizacion activa, cancela una finalizacion pendiente, restaura el modo Work, establece 25:00, pone el contador a cero, elimina el feedback visual activo y restaura el titulo base `Pomodoro`. El resultado es `idle`. Reiniciar no produce sonido ni incrementa el contador.

## 15. Comportamiento exacto al llegar a 00:00

La finalizacion se procesa una sola vez cuando `now >= deadline`. Primero se detiene el mecanismo activo y se establece `remainingSeconds = 0`; se representa `00:00` durante esa operacion de finalizacion. Inmediatamente despues se ejecuta la transicion correspondiente de la tabla de la seccion 10, que representa la duracion completa del nuevo modo en estado `idle`. No se permiten valores negativos ni dos transiciones por el mismo intervalo. La finalizacion se identifica por la instancia activa del intervalo, de modo que un callback antiguo no pueda finalizar el intervalo nuevo.

## 16. Reglas del contador de Pomodoros

1. Empieza en cero al cargar la pagina y despues de Reiniciar.
2. Aumenta exactamente en uno al completar Work, antes de mostrar el nuevo modo.
3. No aumenta al pausar, reanudar, reiniciar, recargar la pagina ni completar Short Break.
4. Se mantiene durante la navegacion de la sesion mientras la pagina permanezca cargada.
5. Al recargar, se crea una nueva sesion con valor cero; no se usa `localStorage`, cookies ni otro almacenamiento.

## 17. Reglas de las notificaciones

Al completar cualquier intervalo, el sistema debe: activar feedback visual, intentar emitir un tono generado mediante Web Audio API y actualizar temporalmente el titulo. El tono sera una onda sinusoidal de 440 Hz con una duracion de 150 ms y volumen no superior a 0.2 en la ganancia de Web Audio. El intento de audio debe ejecutarse sin promesas sin atender ni errores no controlados. Si el navegador bloquea el contexto de audio o la reproduccion falla, la aplicacion continua funcionando y el feedback visual y el titulo siguen siendo obligatorios. No se mostrara un dialogo adicional ni se solicitara permiso externo.

## 18. Comportamiento del titulo de la pestana

El titulo base obligatorio sera `Pomodoro`, independientemente del titulo que tuviera el documento antes de inicializar la aplicacion. Al completar Work sera temporalmente `Work completado - Pomodoro`; al completar Short Break sera temporalmente `Short Break terminado - Pomodoro`. Tras exactamente 3000 ms desde la notificacion mas reciente, volvera a `Pomodoro`; una nueva finalizacion cancela la restauracion anterior y comienza un nuevo plazo de 3000 ms. Reiniciar restaura inmediatamente `Pomodoro` y cancela cualquier restauracion pendiente.

## 19. Contratos de eventos

- `DOMContentLoaded`: inicializa el estado, enlaza listeners, representa 25:00, contador 0 y controles coherentes.
- `click` en Iniciar, Pausar o Reiniciar: ejecuta exclusivamente el contrato del boton correspondiente.
- Evento de actualizacion del temporizador: un unico `setTimeout` encadenado con periodo nominal de 250 ms recalcula el tiempo con el reloj de referencia, representa el valor y detecta la finalizacion. El periodo solo controla la frecuencia de repintado; nunca determina la duracion.
- `visibilitychange`: no pausa, reinicia ni cambia el modo; al volver a ser visible, la siguiente actualizacion debe corregir el display segun el tiempo real transcurrido.
- Eventos de teclado nativos de botones: deben activar la accion nativa del boton sin listeners duplicados.

## 20. Reglas de actualizacion de la interfaz

- El tiempo se muestra siempre como `MM:SS`, con dos digitos por componente.
- El modo activo y el estado del temporizador deben ser perceptibles visualmente y mediante texto accesible.
- El contador debe reflejar el estado inmediatamente despues de completar Work.
- Los botones deben conservar dimensiones estables y tener etiquetas visibles. Permanecen habilitados en todos los estados; una accion sin efecto no produce cambio visual ni sonoro.
- El feedback visual de finalizacion se mostrara mediante una clase o atributo de estado y un mensaje textual accesible durante exactamente 3000 ms, salvo que una nueva finalizacion lo reinicie o Reiniciar lo cancele. No dependera solo del color ni impedira usar los controles.
- La representacion debe escapar cualquier entrada dinamica; no existe entrada de usuario que deba interpretarse como HTML.

## 21. Requisitos de accesibilidad

1. Usar `header`, `main`, `section` y `footer` solo cuando representen su significado.
2. Usar `button` real para cada control, con nombre accesible y foco visible.
3. Asociar el display del tiempo y del contador con etiquetas visibles.
4. Exponer cambios importantes con una region `aria-live="polite"`, sin anunciar cada segundo de forma intrusiva.
5. Mantener contraste minimo WCAG 2.1 AA de 4.5:1 para texto normal y 3:1 para texto grande y componentes de interfaz, no depender unicamente del color y respetar `prefers-reduced-motion`.
6. Permitir completar las acciones principales mediante teclado y mantener un orden de foco logico.

## 22. Requisitos responsive

- El contenido se adaptara a pantallas de 320 px o mas sin desplazamiento horizontal.
- En movil, el tiempo y los controles seran legibles y accionables con separacion suficiente.
- En escritorio, la vista se centrara en una columna de ancho limitado y el display no se estirara innecesariamente.
- No se usaran medidas que provoquen que el texto, botones o contador se solapen al cambiar el ancho.

## 23. Manejo de errores

- Fallos de Web Audio API se capturaran y no detendran el temporizador.
- La ausencia de una API opcional no impedira iniciar, pausar, reiniciar o completar intervalos.
- Errores internos no deben dejar un intervalo activo duplicado ni un contador incrementado dos veces.
- Si un callback llega tarde, se corregira usando tiempo transcurrido real.

## 24. Casos borde

- Iniciar varias veces mientras corre: una sola cuenta, sin aceleracion.
- Pausar estando pausado o idle: sin cambio.
- Reiniciar durante la cuenta: cancela el intervalo y devuelve Work 25:00, contador 0.
- Llegada exacta a 00:00: una unica finalizacion y transicion automatica.
- Work completado: contador +1, feedback, titulo de Work y Short Break pausado en 05:00.
- Short Break completado: contador intacto, feedback, titulo de descanso y Work pausado en 25:00.
- Recarga: nueva sesion Work 25:00, contador 0, sin persistencia.
- Audio bloqueado: la experiencia continua con feedback visual y titulo.
- Pestaña en segundo plano: al regresar, el display se sincroniza con el reloj real.

## 25. Criterios de aceptacion

La implementacion se acepta solo si:

1. Abriendo `index.html` directamente se carga la vista sin consola con errores propios.
2. Los tres botones cumplen exactamente sus contratos.
3. Work dura 1500 segundos y Short Break 300 segundos, incluidos cambios automaticos.
4. Cada Work completado suma uno y ningun otro evento suma.
5. Cada finalizacion activa feedback visual, intenta sonido Web Audio API y cambia el titulo temporalmente.
6. El audio bloqueado no rompe ninguna funcion.
7. Pausar, reanudar, reiniciar, recargar y ocultar la pestana respetan las reglas definidas.
8. La interfaz funciona a 320 px y en escritorio, y es operable con teclado y lector de pantalla basico.
9. No existe ninguna dependencia externa ni ningun archivo ejecutable adicional al listado.

## 26. Casos de prueba

| ID | Preparacion y accion | Resultado esperado |
| --- | --- | --- |
| CP-01 | Cargar `index.html`. | Work, 25:00, contador 0, estado idle. |
| CP-02 | Pulsar Iniciar y avanzar un reloj de prueba exactamente 2000 ms. | Estado running y `remainingSeconds=1498`, mostrado como 24:58, siempre que no se haya pulsado Pausar ni Reiniciar. |
| CP-03 | Pulsar Iniciar tres veces mientras corre. | Sigue existiendo una sola cuenta y no se altera el tiempo por los clics extra. |
| CP-04 | Iniciar y pulsar Pausar. | Estado paused y se conserva el tiempo restante. |
| CP-05 | Pulsar Pausar estando paused. | Ningun cambio ni sonido. |
| CP-06 | Reiniciar mientras corre. | Work 25:00, idle y contador 0; deja de disminuir. |
| CP-07 | Simular finalizacion de Work. | Contador aumenta 1, modo Short Break, 05:00, idle, feedback, audio intentado y titulo temporal. |
| CP-08 | Simular finalizacion de Short Break. | Modo Work, 25:00, idle y contador sin cambio; notificaciones emitidas. |
| CP-09 | Recargar despues de completar un Work. | Nueva sesion en Work 25:00 con contador 0. |
| CP-10 | Bloquear o hacer fallar Web Audio API y completar un intervalo. | No hay error no controlado; la transicion, feedback y titulo funcionan. |
| CP-11 | Ocultar la pestana durante la cuenta y volver. | El tiempo mostrado se corrige con el tiempo real transcurrido. |
| CP-12 | Navegar controles con teclado y probar 320 px. | Foco visible, acciones operables, texto legible y sin desplazamiento horizontal. |

## 27. Restricciones sobre dependencias

No se permite ninguna dependencia de ejecucion, desarrollo, CDN, fuente remota, API de terceros, paquete, importacion de modulo remoto o recurso servido externamente. Las unicas APIs del navegador permitidas son las necesarias para DOM, reloj, eventos, CSS responsive y Web Audio API.

## 28. Reglas obligatorias de implementacion

- Este documento prevalece sobre decisiones posteriores que lo contradigan.
- Deben implementarse todos los requisitos RF y NFR aplicables.
- No se deben agregar funcionalidades fuera del alcance para compensar una ambiguedad.
- El tiempo nunca puede ser negativo, saltarse una transicion ni completar dos veces el mismo intervalo.
- Unicamente la finalizacion real de Work puede incrementar el contador.
- La transicion automatica cambia de modo pero no inicia el siguiente intervalo.
- Reiniciar siempre deja una sesion limpia y no genera notificaciones.
- La implementacion debe permanecer ejecutable abriendo directamente `index.html`.
- Antes de considerar terminado el experimento SDD, deben ejecutarse los casos CP-01 a CP-12 y registrarse los fallos relevantes sin modificar este contrato de forma implicita.

## Revision de consistencia

La especificacion fue revisada contra los 28 apartados solicitados. No se identifican contradicciones funcionales: los estados `idle`, `running` y `paused` se usan de forma consistente; las transiciones automaticas dejan el siguiente intervalo pausado; el contador solo se incrementa al finalizar Work; la recarga no persiste estado; y el bloqueo de audio no afecta al resto de la aplicacion. Las decisiones necesarias para implementar el comportamiento, incluidos tiempos, redondeo, titulos, duracion del feedback, eventos y casos borde, quedan explicitamente definidas.
