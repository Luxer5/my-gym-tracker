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
  se pueden meter a mano). Cada carrera tiene su ficha: tiempo oficial, cifras clave, reparto del
  tiempo, gráfica tramo a tramo, ritmo por vuelta, conclusiones, comparación con tus tests de
  entrenamiento y con otra carrera (diferencias en cada cifra, la otra carrera superpuesta en las
  gráficas, ventaja acumulada tramo a tramo y diferencia por tramo). El listado muestra la
  evolución con el PB, de dónde viene la mejora (running, estaciones y Roxzone) y la mejora entre
  carreras.
- **Ritmos**: calculadora de velocidad (km/h) ↔ ritmo (min/km). Se escribe en cualquiera de los
  dos campos y el otro muestra la conversión; debajo, el tiempo a ese ritmo en 400 m, 1, 5, 8
  (running HYROX) y 10 km, media y maratón. Las conversiones que más uses se guardan como
  favoritas (con un nombre opcional) y se vuelven a cargar con un toque.
- Datos en tiempo real (Firestore): lo que se apunta en el móvil aparece al momento en el
  ordenador.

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

Evolución del tiempo oficial (con el PB señalado), de dónde viene la mejora (running, estaciones y
Roxzone frente a tu primera carrera) y una tarjeta por carrera, con su posición, el PB de la
división, lo que mejoró respecto a la anterior y una barra con el reparto running / estaciones /
Roxzone.

![Carreras](docs/screenshots/carreras.png)

Para importar una carrera se abre la ficha oficial y se pulsa el marcador «Importar en GYM LOG»
(se instala una vez desde esta pantalla: arrastrándolo a la barra de marcadores o, en el móvil,
pegando su código como dirección de un marcador). Es tu navegador quien lee la página que ya estás
viendo y abre GYM LOG con su texto tras el `#` de la dirección, que no llega a ningún servidor.
También se puede copiar la ficha y pegarla. La app indica cuántos tramos ha leído (y cuáles faltan)
y rellena el formulario para revisarlo.

![Importar carrera](docs/screenshots/carreras-importar.png)

La ficha de la carrera reúne todas las cifras y gráficas. Arriba se elige con qué carrera comparar
(por defecto, la anterior de la misma división; también «Sin comparar») y eso afecta a toda la
ficha:

- **Cifras**: tiempo oficial, posiciones, running, estaciones, Roxzone y mejor vuelta, cada una
  con su diferencia frente a la otra carrera.
- **Tramo a tramo**: las 16 barras con su tiempo encima (si cabe) y la otra carrera como un punto
  hueco gris en cada tramo.
- **Ritmo de running**: las 8 vueltas frente a la media, con la mejor y la peor señaladas y las
  vueltas de la otra carrera superpuestas.
- **Ventaja acumulada**: cuánto ibas por delante (verde) o por detrás (naranja) tras cada tramo,
  hasta la diferencia oficial en meta.
- **Diferencia por tramo**: barras divergentes con la cifra de cada tramo, y su tabla.

Las gráficas tienen tooltip con el valor exacto y una guía que sigue al puntero; las de tramos
tienen además su tabla.

![Ficha de una carrera](docs/screenshots/carrera.png)

### Estimador de tiempo

Parte de tu última carrera (o de la que elijas, también desde su ficha con «Estimar desde aquí»).
Con deslizadores para el running total, la Roxzone y cada estación calcula el tiempo que harías
(la cifra se desliza al nuevo valor), la diferencia con esa carrera, el nuevo reparto y la tabla
tramo a tramo. Sin tocar nada da
exactamente el tiempo oficial (absorbe los redondeos de la ficha).

![Estimador de tiempo](docs/screenshots/estimador.png)

### Ritmos

Dos campos enlazados: la velocidad en km/h (admite coma decimal) y el ritmo en minutos y segundos
por km. El último que se escribe es el de partida y el otro se rellena con la conversión; si lo
escrito no se puede convertir (segundos de más de 59, letras), lo dice debajo y deja el otro
vacío. La tabla da el tiempo a ese ritmo en las distancias habituales.

Los favoritos guardan la cifra tal como se escribió (12,5 km/h no se convierte en «4:48») y se
ordenan del más lento al más rápido, cada uno con su conversión. Al tocar uno pasa a la
calculadora y queda marcado; un ritmo que ya está guardado (en cualquiera de las dos unidades) no
se duplica. Se admiten de 2 a 40 km/h (de 30:00 a 1:30 /km).

![Ritmos](docs/screenshots/ritmos.png)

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
    │   ├── plates.ts      discos que hay que montar para un peso y con qué se carga cada ejercicio
    │   ├── progression.ts puntos de la evolución de una marca (de más es mejor o de menos es mejor)
    │   ├── lanes.ts       tests uno contra otro: hasta dónde llega cada uno cuando acaba el mejor
    │   ├── hyrox.ts       estaciones en orden de carrera, agrupación por parámetro, mejoras, récords
    │   ├── run-tests.ts   tests de carrera (VAM, Jim Vance 30'): zonas de ritmo y FC, progreso
    │   ├── race.ts        carreras: tramos, reparto, ritmo, conclusiones, comparaciones, PB
    │   ├── race-import.ts lectura del resultado oficial pegado (por etiquetas, tolerante)
    │   ├── race-forms.ts  formulario de revisión de una carrera
    │   ├── paces.ts       calculadora de ritmos: km/h ↔ min/km, tiempos por distancia, favoritos
    │   ├── sparkline.ts   trazado de las minigráficas de tendencia
    │   ├── forms.ts       validación de los formularios (y de la calculadora de ritmos)
    │   └── format.ts      fechas (día local), mm:ss, h:mm:ss, ritmos, diferencias
    ├── core/
    │   ├── models.ts      tipos de los documentos de Firestore
    │   ├── auth/          AuthGateway (abstracta) → Firebase | memoria
    │   ├── data/          TrainingRepository (abstracta) → Firestore | memoria + datos de demo
    │   ├── state/         TrainingStore: datos de la sesión en signals
    │   ├── services/      avisos (toasts), confirmación, títulos, tema de las gráficas y con qué se
    │   │                  carga cada ejercicio (en el dispositivo)
    │   └── providers.ts   elige el backend según el entorno
    ├── shared/            lista y ficha (`listDetail`), evolución, tests por calles, marca superada,
    │                      modal, resumen, barra segmentada, gráfica (Chart.js) y sus plugins, cifras
    │                      que cuentan, barra con discos, marca que se desliza, minigráfica,
    │                      esqueletos de carga, toasts, pipes
    └── features/
        ├── login/         acceso con Google
        ├── shell/         cabecera, secciones (barra inferior en el móvil) y pantalla activa
        ├── gym/           lista, ficha de ejercicio, porcentajes, formularios y GymActions
        ├── hyrox/         lista, ficha de estación y de test de carrera, colores de las zonas,
        │                  formularios y HyroxActions
        ├── carreras/      listado, importación, ficha, configuración de gráficas y RaceActions
        └── ritmos/        calculadora de ritmos con sus favoritos y PaceActions
```

La evolución de Gym y Hyrox y las minigráficas son SVG propio (`shared/progress-line.component.ts`).
Las de Carreras usan Chart.js, que se carga solo con esa pestaña (no pesa en el arranque). Sus colores están validados para el fondo oscuro, con separación suficiente también con
daltonismo. Las cifras sobre las barras, las notas en los puntos y la guía bajo el puntero son
plugins propios (`shared/chart-plugins.ts`), sin dependencias nuevas.

- **Diseño «Telemetría»**: grafito neutro, una sola letra variable (Archivo, servida desde la propia
  web) que se ensancha con el peso, y el color puesto por los discos de competición. El lima queda
  para la marca y el botón principal de cada pantalla.
- **Movimiento**: los discos entran en la barra al cambiar el peso (solo los nuevos), las filas en
  cascada, los tests salen a la vez por sus calles y llegan cada uno a su ritmo, las cifras
  principales cuentan hasta su valor y la opción elegida se desliza de una a otra. Todo usa los tokens `--dur-*` / `--ease-*` de `styles.css` y, si el sistema pide
  «reducir movimiento», se ve directamente el estado final (también en las gráficas).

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
- **CI** (`.github/workflows/ci.yml`): formato, unitarios, build, reglas y E2E en cada push.

## Claude Code

`CLAUDE.md` resume las convenciones. En `.claude/`: hooks (confirmación antes de desplegar,
lockfile protegido y Prettier tras cada edición), skills `/nueva-seccion` y `/deploy-rules`, y el
agente `firestore-rules-reviewer`. `.mcp.json` añade los servidores MCP de Angular CLI y Firebase.
