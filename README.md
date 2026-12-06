# UASD · Proyecto Final 1: Variables Aleatorias y Procesos de Markov

Aplicación Angular (standalone + Signals) con Tailwind CSS y Chart.js para simular, visualizar y explicar el caso *markov_streaming* de la Maestría en Ciencia de Datos e IA (Universidad Autónoma de Santo Domingo).

## Requisitos

- Node.js 20+ y npm
- Angular CLI 19 (vía `npx`)

## Crear / instalar (referencia)

Si partiera de cero:

```bash
npx -y @angular/cli@19 new markov-uasd --routing --style=css --ssr=false
cd markov-uasd
npm install -D tailwindcss@3 postcss autoprefixer
npx tailwindcss init
npm install chart.js@4
```

En este repositorio las dependencias ya están declaradas:

```bash
npm install
```

## Escudo UASD

Copie el escudo oficial a:

```text
public/images/escudo-uasd.jpg
```

(o `.png`). Si falta el archivo, la cabecera muestra un fallback con la guía de ubicación.

## Ejecutar en local

```bash
npm start
# equivalente: npx ng serve --open
```

Abrir `http://localhost:4200/`.

## Build de producción

```bash
npm run build
```

## Estructura

```text
src/app/
  core/
    math/           # álgebra lineal, PRNG, VA, Markov, Monte Carlo
    models/         # tipos y caso base UASD
    services/       # SimulatorStore, batch simulation, export
  features/         # resumen, dinamica, variables, montecarlo, sensibilidad, ejes, simulacion
  shared/components # sidebar, topbar, grafo SVG, charts, escudo, matrices
  layout/           # shell con menú lateral + topbar
public/images/      # escudo-uasd.jpg|png|svg
```

## Módulos de la UI

1. **Resumen & Simulador** — KPIs, matriz `P`, grafo de estados
2. **Dinámica & Estacionaria** — `π(t)`, mezcla, olvido del inicio
3. **Variables Aleatorias & Conjunta** — PMF, FDA, covarianza, horas `H`
4. **LGN, TLC & Monte Carlo** — trayectorias, normalidad, error L1 log-log
5. **Sensibilidad & Supuestos** — churn Premium, orden 1 vs 2
6. **Mapa de los 20 Ejes** — matriz curricular interactiva
7. **Simulación & Exportación** — lotes reproducibles, CSV/JSON e informe HTML/Word

## Semilla y caso base

- Semilla por defecto: `2026`
- Horizonte: `24` meses
- Cohorte: `N = 5000`
- Botón **Restaurar Caso Base UASD** en la topbar

## Stack

Angular 19 · Tailwind CSS 3 · Chart.js 4 · TypeScript · Signals
