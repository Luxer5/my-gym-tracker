# GYM LOG — PR & Hyrox Tracker

Registro privado de entrenamiento: marcas de fuerza (PR, 3RM, 5RM) por ejercicio, tests de
las estaciones de Hyrox y tus carreras HYROX oficiales con todos sus tramos y gráficas. Cada usuario
entra con su cuenta de Google y solo ve sus datos.

![Gym](docs/screenshots/gym.png)

> Todas las capturas usan **datos simulados**: el usuario, los ejercicios, las marcas y los tiempos
> son ficticios. Se regeneran todas con un script ([Capturas](#capturas)).

## Qué hace

- **Gym**: ejercicios por categoría (Piernas, Empuje, Jalón…) en kg o lb. Cada uno tiene su ficha
  con el mejor PR, 3RM y 5RM, los porcentajes de cualquiera de ellos (del 50 al 100 % o el que se
  escriba) con los discos que hay que montar, la evolución y el historial con notas. Superar una
  marca se celebra a pantalla completa.
- **Hyrox**: tests por estación (SkiErg, RowErg, Sled Push/Pull, Farmer's Carry, Wall Balls…), en el
  orden de la carrera y agrupados por distancia/peso. Cada una tiene su ficha con la mejor marca, el
  ritmo, los tests corriendo uno contra otro, la evolución y el historial. Estaciones con nombre
  libre («Otro»).
- **Tests de carrera** (en Hyrox): Test VAM (máxima distancia en 6 minutos) y Test de Jim Vance de
  30 minutos (ritmo medio, FC de los últimos 20' y, opcionalmente, potencia). Con el último test de
  cada tipo calcula las zonas de entrenamiento con las mismas fórmulas que Hyprogram: del 65 al 95 %
  de la VAM, y las zonas Z1–Z5c de ritmo y de FC del umbral funcional. Las zonas se ven como barras
  y franjas sobre una escala común. Mejorar una marca, aquí o en una estación, se celebra como en
  Gym.
- **Carreras**: importa tus resultados oficiales de HYROX desde tu ficha de
  [results.hyrox.com](https://results.hyrox.com/) con un toque en el marcador «Importar en GYM
  LOG» (o copiándola y pegándola). La app lee los 8 runs, las 8
  estaciones, la Roxzone, el total y tus posiciones, y los deja revisables antes de guardar (también
  se pueden meter a mano). En su ficha, la carrera se repite tramo a tramo contra otra, con la
  ventaja en cada momento; debajo, el reparto del tiempo, el ritmo de cada kilómetro, la ventaja
  acumulada, la diferencia por tramo, conclusiones y la comparación con tus tests. El listado enseña
  tu mejor marca, su evolución, de dónde viene la mejora (running, estaciones y Roxzone) y la
  silueta de cada carrera. Una nueva mejor marca también se celebra. El **estimador** calcula el
  tiempo que harías moviendo cada tramo.
- **Ritmos**: calculadora de velocidad (km/h) ↔ ritmo (min/km). Se escribe en cualquiera de los
  dos campos, o se mueve la regla de velocidad, y el otro muestra la conversión; debajo, una vuelta
  a la pista a ese ritmo y el tiempo en 400 m, 1, 5, 8 (running HYROX) y 10 km, media y maratón. Las
  conversiones que más uses se guardan como favoritas (con un nombre opcional) y se vuelven a cargar
  con un toque.
- **Sin cobertura**: la app se queda guardada en el dispositivo (service worker) y los datos también,
  así que se abre y se usa sin conexión, por ejemplo en un gimnasio en un sótano. Lo que se apunta
  se ve al momento y sube solo al volver la red; la cabecera avisa con «Sin conexión» o «Subiendo…».
- **Corregir y deshacer**: cualquier registro, test o carrera se corrige con el lápiz, sin borrarlo
  y volverlo a crear. Al borrar algo, el aviso trae **Deshacer** durante unos segundos.
- **Copia de tus datos**: en «Tu cuenta» (la foto de la cabecera) se descarga todo en un JSON o cada
  sección en una tabla CSV para Excel o Numbers.
- Datos en tiempo real (Firestore): lo que se apunta en el móvil aparece al momento en el
  ordenador. Cuando sale una versión nueva de la app, un aviso ofrece cargarla.

> **Por qué se pega en vez de buscar automáticamente**: HYROX no ofrece API y reclama sus
> resultados como base de datos protegida (en octubre de 2026 envió requerimientos a las webs que
> los extraían). La app no consulta results.hyrox.com: eres tú quien abre tu ficha oficial y copia
> tus datos.

## Pantallas

### Inicio de sesión

![Inicio de sesión](docs/screenshots/login.png)

### Gym

La lista enseña cada ejercicio con su marca principal (el PR o, si no lo hay, el 3RM o el 5RM) y los
discos que lleva en miniatura; cuanto más pesa frente a las demás, más ancha es la cifra. Las
categorías la filtran. Al lado va la ficha del ejercicio elegido; en el móvil ocupa la pantalla y
«atrás» vuelve a la lista. Cada ficha tiene su dirección (`/gym?ejercicio=…`).

![Gym filtrado por categoría](docs/screenshots/gym-filtro.png)

En la ficha se elige la marca (PR, 3RM o 5RM) y el porcentaje: con la regla o los valores del 50 al
100 %, de uno en uno con los botones, o escribiendo cualquiera de 1 a 200 (admite decimales). Sale el
peso exacto y la barra montada con los discos de competición (rojo 25, azul 20, amarillo 15, verde
10…), redondeada a lo que se puede cargar: «Monta 112,5 kg: 25 + 20 + 1,25 por lado». Con qué se
carga (barra de 20 o de 15, discos sueltos, mancuernas o máquina) se deduce del nombre y se puede
cambiar; esa elección se guarda en el dispositivo, no en la cuenta. Solo calcula: no guarda registros.

![Porcentajes de una marca](docs/screenshots/gym-porcentajes.png)

El registro se apunta eligiendo el tipo, el peso, la fecha y una nota. No hay 1RM porque es lo mismo
que el PR: los que se guardaron así se ven como PR.

![Nuevo registro](docs/screenshots/gym-registro.png)

Si supera la mejor marca de su tipo, se celebra: cuánto mejora, los discos nuevos y la evolución.

![Marca superada](docs/screenshots/gym-nuevo-pr.png)

### Hyrox

La lista va en el orden de la carrera, con una fila por estación y distancia/peso: mejor marca, lo
mejorado desde el primer test y la tendencia (más rápido, más arriba). Al pulsar una se abre su ficha
(`/hyrox?test=…`), al lado en el escritorio y a pantalla completa en el móvil. «Tus tests, uno contra
otro» pone cada test en una calle y los suelta a la vez, cada uno a su ritmo: la mejor marca y los
más recientes, hasta cinco. Debajo, la evolución y el historial con notas.

![Hyrox](docs/screenshots/hyrox.png)

El formulario cambia según la estación: distancia (SkiErg, RowErg, Running), peso (Sled, Farmer's
Carry, Lunges, Wall Balls) con valores habituales o uno escrito a mano, o nada.

![Nuevo test Hyrox](docs/screenshots/hyrox-test.png)

«Registrar test», en la ficha, abre el formulario con la estación ya puesta y el cursor en el tiempo.
Si la marca mejora, lo cuenta a pantalla completa, con el nuevo test corriendo contra los anteriores:

![Nuevo récord en Hyrox](docs/screenshots/hyrox-record.png)

Los tests de carrera son las filas de «Carrera», al final de la lista. Su ficha enseña el último
resultado, la diferencia con el anterior, las zonas que salen de él, los tests en sus calles, la
evolución (en el ritmo, más rápido queda arriba), cómo se hace el test y el historial:

- **Test VAM**: VAM (km/h) = km recorridos en 6' × 10; cada zona es el ritmo al 65, 70, 85, 90 y
  95 % de la VAM, con su velocidad. La barra de cada zona mide su % de la VAM.
- **Test Jim Vance 30'**: el ritmo medio es el umbral (FTPa) y la FC media de los últimos 20' el
  LTHR. Zonas de ritmo con los límites 129, 114, 105, 100, 96 y 90 % del FTPa, y de FC con 81, 89,
  95, 99, 102 y 106 % del LTHR. Cada zona es una franja en una escala común, de más suave a más
  intensa, con la marca del umbral: se ve cuánto mide cada una y dónde cae el umbral. La potencia
  (Stryd) se guarda pero no genera zonas.

Las zonas van en una rampa de azules (de la zona más suave, oscura, a la más intensa, clara)
validada para el fondo oscuro; Z5a, Z5b y Z5c comparten el color de la zona 5.

![Tests de carrera](docs/screenshots/hyrox-carrera.png)

Todo lo que borra pide confirmación:

![Confirmación](docs/screenshots/confirmar.png)

### Carreras

Arriba, la mejor marca con su evolución y de dónde viene la mejora: running, estaciones y Roxzone
frente a tu primera carrera de esa división. Debajo, una fila por carrera con sus puestos, el PB de la
división, lo que cambió respecto a la anterior y su silueta: los ocho kilómetros hacia arriba y las
ocho estaciones hacia abajo, todas a la misma escala para compararlas de un vistazo.

![Carreras](docs/screenshots/carreras.png)

Para importar una carrera se abre la ficha oficial y se pulsa el marcador «Importar en GYM LOG»
(se instala una vez desde esta pantalla: arrastrándolo a la barra de marcadores o, en el móvil,
pegando su código como dirección de un marcador). Es tu navegador quien lee la página que ya estás
viendo y abre GYM LOG con su texto tras el `#` de la dirección, que no llega a ningún servidor.
También se puede copiar la ficha y pegarla. La app indica cuántos tramos ha leído (y cuáles faltan)
y rellena el formulario para revisarlo.

![Importar carrera](docs/screenshots/carreras-importar.png)

Si es la mejor marca de su división, lo cuenta a pantalla completa, corriendo contra la anterior:

![Nueva marca en una carrera](docs/screenshots/carrera-record.png)

La ficha empieza repitiendo la carrera en once segundos: cada kilómetro crece hacia arriba y cada
estación hacia abajo a la velocidad a la que pasaron, con el reloj, el punto por el que ibas, el de
la otra carrera y la ventaja en ese momento. Se puede parar, volver a ver o arrastrar la línea del
centro (también con las flechas del teclado) hasta cualquier punto. La Roxzone solo se conoce en
total, así que se reparte por igual entre los tramos.

En la leyenda se elige con qué carrera comparar (por defecto, la anterior de la misma división;
también «Sin comparar») y eso afecta a toda la ficha. La carrera que se mira va siempre en lima y la
otra, en gris y hueca:

- **Dónde se va el tiempo**: running, estaciones y Roxzone, cada parte con su porcentaje y lo que
  cambia.
- **Ritmo de running**: los 8 kilómetros frente a la media, con el mejor y el peor señalados y los de
  la otra carrera superpuestos.
- **Ventaja acumulada**: cuánto ibas por delante (verde) o por detrás (naranja) tras cada tramo,
  hasta la diferencia oficial en meta.
- **Diferencia por tramo**: de lo que más ganaste a lo que más perdiste.
- **Frente a tus tests**: cada tramo con tu mejor test de la misma distancia en Hyrox.

Las gráficas tienen tooltip con el valor exacto y una guía que sigue al puntero; la repetición tiene
además su tabla con todos los tramos.

![Ficha de una carrera](docs/screenshots/carrera.png)

### Estimador de tiempo

Parte de tu última carrera (o de la que elijas, también desde su ficha con «Estimar desde aquí»).
Con deslizadores para el ritmo de running, la Roxzone y cada estación calcula el tiempo que harías,
la diferencia con esa carrera, el nuevo reparto y la tabla tramo a tramo; cada deslizador marca de
dónde partía. Sin tocar nada da exactamente el tiempo oficial (absorbe los redondeos de la ficha).

![Estimador de tiempo](docs/screenshots/estimador.png)

### Ritmos

Dos campos enlazados: la velocidad en km/h (admite coma decimal) y el ritmo en minutos y segundos
por km. El último que se escribe es el de partida y el otro se rellena con la conversión; si lo
escrito no se puede convertir (segundos de más de 59, letras), lo dice debajo y deja el otro
vacío. La regla va de 6 a 20 km/h: se arrastra de medio en medio o se toca una velocidad, que ya
lleva su ritmo debajo.

A cada cambio, un punto da la vuelta a la pista de 400 m, veinte veces más deprisa que en la
realidad: cuanto más rápido es el ritmo, antes llega. Al lado, la tabla con el tiempo en las
distancias habituales.

Los favoritos guardan la cifra tal como se escribió (12,5 km/h no se convierte en «4:48») y se
ordenan del más lento al más rápido, cada uno con su conversión. Al tocar uno pasa a la
calculadora y queda marcado; un ritmo que ya está guardado (en cualquiera de las dos unidades) no
se duplica. Se admiten de 2 a 40 km/h (de 30:00 a 1:30 /km).

![Ritmos](docs/screenshots/ritmos.png)

### Tu cuenta

La foto (o la inicial) de la cabecera abre la cuenta: si todo está guardado en la nube o quedan
cambios por subir, la copia de los datos (JSON con todo o una tabla CSV por sección, con coma decimal
y tiempos `h:mm:ss`) y «Cerrar sesión». Cerrar sesión borra los datos que la app guardaba en el
dispositivo; si quedan cambios sin subir, antes avisa de que se perderían.

![Tu cuenta](docs/screenshots/cuenta.png)

### Móvil

| Gym                                                                       | Ejercicio                                                                                         | Marca superada                                                                            | Hyrox                                                                         |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| <img src="docs/screenshots/movil-gym.png" width="200" alt="Gym en móvil"> | <img src="docs/screenshots/movil-ejercicio.png" width="200" alt="Ficha de un ejercicio en móvil"> | <img src="docs/screenshots/movil-nuevo-pr.png" width="200" alt="Marca superada en móvil"> | <img src="docs/screenshots/movil-hyrox.png" width="200" alt="Hyrox en móvil"> |

| Estación                                                                                         | Carreras                                                                            | Ficha de una carrera                                                              | Ritmos                                                                          |
| ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| <img src="docs/screenshots/movil-estacion.png" width="200" alt="Ficha de una estación en móvil"> | <img src="docs/screenshots/movil-carreras.png" width="200" alt="Carreras en móvil"> | <img src="docs/screenshots/movil-carrera.png" width="200" alt="Carrera en móvil"> | <img src="docs/screenshots/movil-ritmos.png" width="200" alt="Ritmos en móvil"> |

## Arquitectura

Angular 22 sin zone.js (signals), componentes standalone `OnPush` y carga diferida por pantalla.
Misma organización que InversionDashboard:

```
src/
├── main.ts · index.html · styles.css    arranque, HTML mínimo y estilos globales
├── environments/                        Firebase real o backend en memoria según el build
├── testing/                             utilidades de los tests y textos de ejemplo pegados
└── app/
    ├── app.ts · app.config.ts · app.routes.ts
    ├── domain/            lógica pura (sin Angular), cada fichero con su spec
    │   ├── records.ts     mejores marcas PR/RM, resumen y filtros de Gym
    │   ├── percentages.ts porcentajes de una marca: valores habituales, regla y peso que corresponde
    │   ├── ruler.ts       regla de valores: sitio del cursor y altura de sus marcas
    │   ├── plates.ts      discos que hay que montar para un peso y con qué se carga cada ejercicio
    │   ├── progression.ts puntos de la evolución de una marca (de más es mejor o de menos es mejor)
    │   ├── lanes.ts       tests uno contra otro: hasta dónde llega cada uno cuando acaba el mejor
    │   ├── hyrox.ts       estaciones en orden de carrera, agrupación por parámetro, mejoras, récords
    │   ├── run-tests.ts   tests de carrera (VAM, Jim Vance 30'): zonas de ritmo y FC, progreso
    │   ├── race.ts        carreras: tramos, reparto, conclusiones, comparaciones, mejor marca
    │   ├── race-replay.ts repetición de una carrera: por dónde se iba y la ventaja en cada momento
    │   ├── race-import.ts lectura del resultado oficial pegado (por etiquetas, tolerante)
    │   ├── race-forms.ts  formulario de revisión de una carrera
    │   ├── paces.ts       calculadora de ritmos: km/h ↔ min/km, regla, tiempos por distancia, favoritos
    │   ├── sparkline.ts   trazado de las minigráficas de tendencia
    │   ├── forms.ts       validación de los formularios (y de la calculadora de ritmos), y de un
    │   │                  registro guardado al formulario para corregirlo
    │   ├── export.ts      copia de los datos: JSON completo y tablas CSV por sección
    │   └── format.ts      fechas (día local), mm:ss, h:mm:ss, ritmos, diferencias
    ├── core/
    │   ├── models.ts      tipos de los documentos de Firestore
    │   ├── auth/          AuthGateway (abstracta) → Firebase | memoria
    │   ├── data/          TrainingRepository (abstracta) → Firestore | memoria + datos de demo
    │   ├── state/         TrainingStore: datos de la sesión en signals
    │   ├── services/      avisos (toasts con acción), confirmación, títulos, tema de las gráficas,
    │   │                  con qué se carga cada ejercicio (en el dispositivo), guardado con
    │   │                  «Deshacer», cambios por subir, descargas y versiones nuevas de la app
    │   └── providers.ts   elige el backend según el entorno
    ├── shared/            lista y ficha (`listDetail`), evolución, tests por calles, marca superada,
    │                      modal, barra segmentada, gráfica (Chart.js) y sus plugins, cifras
    │                      que cuentan, barra con discos, marca que se desliza, minigráfica,
    │                      esqueletos de carga, toasts, foto de la cuenta, pipes
    └── features/
        ├── login/         acceso con Google
        ├── shell/         cabecera con el estado de la conexión, «Tu cuenta» (copia de los
        │                  datos), secciones (barra inferior en el móvil) y pantalla activa
        ├── gym/           lista, ficha de ejercicio, porcentajes, formularios y GymActions
        ├── hyrox/         lista, ficha de estación y de test de carrera, colores de las zonas,
        │                  formularios y HyroxActions
        ├── carreras/      listado con siluetas, importación, ficha con la repetición, corrección,
        │                  estimador, configuración de gráficas y RaceActions
        └── ritmos/        calculadora de ritmos, vuelta a la pista, favoritos y PaceActions
```

La evolución de cada sección y las minigráficas son SVG propio (`shared/progress-line.component.ts`) y
la repetición de una carrera, HTML y CSS. Solo la ficha de una carrera usa Chart.js, que se carga al
abrirla (no pesa en el arranque). Sus colores están validados para el fondo oscuro, con separación
suficiente también con daltonismo. Las cifras sobre las barras, las notas en los puntos y la guía bajo el puntero son
plugins propios (`shared/chart-plugins.ts`), sin dependencias nuevas.

- **Diseño «Telemetría»**: grafito neutro, una sola letra variable (Archivo, servida desde la propia
  web) que se ensancha con el peso, y el color puesto por los discos de competición. El lima queda
  para la marca y el botón principal de cada pantalla.
- **Movimiento**: los discos entran en la barra al cambiar el peso (solo los nuevos), las filas en
  cascada, los tests salen a la vez por sus calles y llegan cada uno a su ritmo, las carreras se
  repiten tramo a tramo, la pista se corre al ritmo elegido, las cifras principales cuentan hasta su valor y la opción elegida se desliza
  de una a otra. Todo usa los tokens `--dur-*` / `--ease-*` de `styles.css` y, si el sistema pide
  «reducir movimiento», se ve directamente el estado final (también en las gráficas).

- **Sin conexión**: el service worker de Angular (`ngsw-config.json`, solo en producción) guarda
  la app entera al primer arranque (la letra, solo la latina) y Firestore guarda los datos en
  IndexedDB (`persistentLocalCache`, compartida entre pestañas). Las escrituras no esperan al
  servidor: `SaveService` avisa en cuanto el cambio está en el dispositivo y añade «Se subirá cuando
  haya conexión» si no hay red; `SyncService` sabe qué queda por subir. Sin red, la sesión de Google
  no se puede comprobar: se espera como mucho 4 s (`auth-deadline.ts`) y la app abre con la que
  había. Al cerrar sesión se borra la copia local.
- **Deshacer**: borrar devuelve cómo volver a escribirlo (`Undo`), con los mismos ids; borrar un
  ejercicio se deshace con todos sus registros.
- Los componentes solo pintan; las escrituras pasan por los servicios `*Actions` (validación del
  dominio, confirmación, avisos) y el repositorio.
- El backend en memoria (`environment.e2e.ts`) no viaja en producción: `memory-backend.ts` se
  sustituye por uno vacío en el build.

## Modelo de datos (Firestore)

```
users/{uid}/exercises/{id}              { name, category, unit: 'kg'|'lb', createdAt }
users/{uid}/exercises/{id}/records/{id} { type: 'PR'|'3RM'|'5RM' ('1RM' antiguo = PR), value, date, note }
users/{uid}/hyrox/{id}                  { station, param: número|null, totalSec, date, note }
users/{uid}/runTests/{id}               { kind: 'vam'|'vance30', distanceM, paceSec, lthr, powerW
                                          (número|null según el test), date, note }
users/{uid}/races/{id}                  { event, date, division, ageGroup, athlete,
                                          runs: [8 × s], stations: [8 × s], roxzoneSec,
                                          totalSec, rankOverall, rankAgeGroup, note, createdAt }
users/{uid}/paces/{id}                  { name, unit: 'minkm'|'kmh' (en la que se escribió),
                                          paceSec (s/km, con decimales si vino de km/h),
                                          createdAt }
```

Fechas `YYYY-MM-DD` (día local); tiempos en segundos. Las estaciones de `stations` van en orden de
carrera: SkiErg, Sled Push, Sled Pull, Burpee Broad Jump, Row, Farmer's Carry, Sandbag Lunges y Wall
Balls. Ejercicios y tests siguen el modelo de la versión anterior: los datos ya guardados se siguen
viendo. Las reglas (`firestore.rules`) solo dejan a cada usuario leer y escribir lo suyo y
limitan tamaños y tipos.

## Desarrollo

Requisitos: Node 24 y npm 11; Java 21 solo para los tests de reglas.

```bash
npm install
npm start              # http://localhost:4200 contra Firebase real
npm run start:demo     # demo con datos de ejemplo en memoria (sin Firebase)
```

| Comando                     | Qué hace                                            |
| --------------------------- | --------------------------------------------------- |
| `npm test -- --watch=false` | Tests unitarios (Vitest)                            |
| `npm run e2e`               | Tests E2E con Playwright (escritorio y móvil, demo) |
| `npm run e2e:offline`       | La app instalada y sin conexión (producción, demo)  |
| `npm run test:rules`        | Reglas de Firestore en el emulador                  |
| `npm run build`             | Build de producción en `dist/gym-log/browser`       |
| `npm run format`            | Prettier                                            |
| `npm run iconos`            | Iconos PNG/ICO de la web a partir de `favicon.svg`  |

## Capturas

Las de este README salen de `docs/capturas/capturas.spec.ts` (Playwright). Se hacen siempre con la
app de demostración (backend en memoria y login simulado, nunca con Firebase ni datos reales):

```bash
npm run capturas                    # todas
npm run capturas -- -g "móvil"      # solo una parte
```

Como la demo trae pocos datos, el script da de alta antes desde la interfaz más ejercicios,
registros y tests Hyrox ficticios (en `capturas.spec.ts`: `EXERCISES`, `RECORDS` y `HYROX`), oculta
los avisos de «guardado» y comprueba que la cuenta en pantalla es la de la demo. Se hacen con
«reducir movimiento», así que cada captura es el estado final sin depender de las animaciones. Deja las PNG
(escritorio 1440×900 y móvil 390×844, a 2×) en `docs/screenshots/`. Tarda menos de un minuto.

## Despliegue

- **Web**: Netlify la compila y publica en cada push a `main` (`netlify.toml`: `npm run build`,
  carpeta `dist/gym-log/browser`, redirección de rutas a `index.html` y cabeceras de seguridad con
  política de contenido). El dominio de Netlify tiene que estar en Firebase → Authentication →
  Settings → Authorized domains.
- **Reglas de Firestore**: a mano, tras pasar los tests en el emulador (`/deploy-rules` en Claude
  Code o `npx firebase deploy --only firestore`).
- **Versiones nuevas**: el service worker descarga la nueva en segundo plano y la app avisa con
  «Hay una versión nueva de GYM LOG» y el botón «Actualizar»; también lo comprueba al volver a la
  pestaña. Si algo va mal con el service worker, quitar `"serviceWorker"` de `angular.json` no basta
  para los que ya lo tienen: hay que publicar un `ngsw-worker.js` que se desinstale
  (`safety-worker.js` de `@angular/service-worker`).
- **CI** (`.github/workflows/ci.yml`): formato, unitarios, build, reglas, E2E y la app sin conexión en
  cada push.

## Claude Code

`CLAUDE.md` resume las convenciones. En `.claude/`: hooks (confirmación antes de desplegar,
lockfile protegido y Prettier tras cada edición), skills `/nueva-seccion` y `/deploy-rules`, y el
agente `firestore-rules-reviewer`. `.mcp.json` añade los servidores MCP de Angular CLI y Firebase.
