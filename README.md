# Pulso

Plataforma **self-hosted** de presentaciones interactivas, alternativa a Mentimeter o Kahoot: el presentador muestra sus diapositivas y la audiencia responde en vivo desde el celular (encuestas, quiz, nube de palabras y evaluaciones), con los resultados actualizándose en tiempo real.

> **Proyecto personal de aprendizaje (2026), en desarrollo.** Lo uso para practicar una metodología *design-first*: construir primero toda la interfaz contra datos simulados y recién después el backend real.

## Estado actual

| Fase | Contenido | Estado |
|---|---|---|
| 0 | Infraestructura, scaffold y capa de datos simulados | Completa |
| 1 | Maqueta completa de la interfaz (100% con datos simulados) | Completa |
| 2 | Backend núcleo: esquema, autenticación y CRUD | En curso |
| 3 | Sesiones en vivo reales (tiempo real) | Pendiente |
| 4 | Lógica de servidor para los tipos de diapositiva | Pendiente |
| 5 | Historial y exportación | Pendiente |
| 6 | Pulido y salida a producción | Pendiente |

Hoy la aplicación ya se puede recorrer de punta a punta con datos simulados: crear una presentación, presentarla y participar desde otra pestaña. El detalle está en [`ROADMAP.md`](ROADMAP.md).

## Funcionalidades de la interfaz

- Ingreso de la audiencia con un código o un **QR**, sin crear cuenta.
- Editor con 5 tipos de diapositiva: contenido, encuesta, quiz (con respuesta correcta y tiempo), nube de palabras y evaluación (1 a 5 y NPS).
- Modo presentador con sala de espera, controles de la sesión y gráficos en vivo.
- Leaderboard animado para los quiz.
- Temas separados: audiencia (pensado para celular) y presentador (pensado para proyector).

## Arquitectura

La interfaz nunca habla directo con el backend: pasa por una **capa de servicios** con dos implementaciones intercambiables por variable de entorno, una simulada (`mock`) y una real (`pb`, PocketBase). Así la UI se pudo terminar antes de que existiera el backend, sin cambiar componentes después.

```
React (componentes) -> capa de servicios -> adapter mock (datos simulados)
                                         -> adapter pb   (PocketBase: auth, datos, tiempo real)
```

## Tecnologías

| Capa | Tecnología |
|---|---|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, Zustand |
| Gráficos | Recharts, d3-cloud, qrcode.react |
| Backend | PocketBase (SQLite embebida, autenticación, tiempo real por SSE, hooks en JS) |
| Infra | Docker Compose en VPS, Cloudflare Tunnel |

## Cómo ejecutarlo

```bash
cd frontend
pnpm install
pnpm dev          # con datos simulados (VITE_DATA_SOURCE=mock)
pnpm dev:pb       # contra una instancia local de PocketBase
```

## Qué estoy aprendiendo

- Diseñar contratos de datos antes de construir el backend.
- Separar la interfaz de la fuente de datos con el patrón adapter.
- Trabajar con tiempo real (suscripciones) y con múltiples ambientes (local, desarrollo y producción).
