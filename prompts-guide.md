# PROMPTS-GUIDE - PULSO

Prompts secuenciales para Claude Code. Uno por sesion/fase.
CLAUDE.md y ROADMAP.md se leen automaticamente; mantenerlos al dia.
Al cerrar cada fase: "Actualiza ROADMAP.md marcando lo completado y anota en
CLAUDE.md cualquier decision que cambie convenciones."

---

## PROMPT 0.1 - Repo e infra

```
Fase 0 del ROADMAP. Genera:
1. Estructura del repo segun CLAUDE.md + .gitignore (pocketbase.exe,
   pb_data_local/, node_modules, dist, .env*).
2. infra/docker-compose.yml: pulso-pb-dev (8091) y pulso-pb-prod (8090, profile
   prod), volumenes pb_data separados, backend/pb_hooks y backend/pb_migrations
   montados en ambos, restart unless-stopped.
3. Comandos exactos para: (a) Windows: descargar pocketbase.exe en backend/,
   arrancar el sandbox local con los flags de CLAUDE.md y crear superuser;
   (b) VPS: clonar en /srv/pulso, levantar dev, superuser, ruta de Cloudflare
   Tunnel api-dev.DOMINIO -> 8091.
4. backend/pb_hooks/main.pb.js con un log de arranque para verificar carga.
No toques frontend. Lee CLAUDE.md antes de partir.
```

## PROMPT 0.2 - Scaffold frontend + capa de servicios mock

```
Fase 0. Scaffold en frontend/: Vite + React 18 + TypeScript + Tailwind +
react-router-dom + zustand + pocketbase + qrcode.react + recharts.
Implementa la capa de servicios de CLAUDE.md:
1. services/types.ts: tipos de dominio (Presentation, Slide con config por
   type, Session, Participant, Response) e interfaz DataProvider con metodos
   de auth, CRUD y suscripciones basadas en callbacks (subscribeSession,
   subscribeResponses, subscribeParticipants, todos retornan unsubscribe).
2. services/mock/: fixtures con 2 presentaciones de ejemplo cubriendo los 5
   types; latencia aleatoria 100-400ms; en sesion activa, timers que generan
   respuestas cada 1-3s y participantes nuevos en lobby; errores ocasionales
   configurables.
3. services/index.ts: factory por VITE_DATA_SOURCE (mock|pb; pb lanza
   not-implemented por ahora) + hook useServices().
4. Rutas vacias segun CLAUDE.md y .env.development de ejemplo.
Ningun componente debe importar pocketbase directo.
```

## PROMPT 1.1 - Maqueta: landing, auth, dashboard y editor

```
Fase 1, todo contra el adapter mock. Implementa:
1. / : landing con input de codigo de sesion y estado de error codigo invalido.
2. Auth fake (mock acepta todo), guard de /app/*, logout.
3. /app: listar, crear, duplicar, eliminar presentaciones.
4. /app/editor/:id: lista de slides con drag para reordenar (actualiza order),
   preview central, panel derecho de edicion segun type. Los 5 types editables:
   content (title, body, imagen), poll (question, options 2-6), quiz (opciones,
   indice correcta, time_limit), wordcloud (question, max_words), rating
   (escala 1-5 o NPS 0-10). Un componente por type en components/slides/,
   registrados en un map con variantes editor/presenter/audience (por ahora
   solo editor y preview).
Estilo definitivo con Tailwind, no placeholder.
```

## PROMPT 1.2 - Maqueta: sesion en vivo (presentador y audiencia)

```
Fase 1, todo contra mock con su realtime simulado. Implementa:
1. /app/present/:sessionId: lobby con QR (a /join/CODE) + codigo gigante +
   participantes llegando en vivo; controles: iniciar, anterior/siguiente,
   abrir/cerrar respuestas, revelar (quiz), finalizar; por type: barras
   Recharts en vivo (poll/quiz), nube d3-cloud (wordcloud), promedio +
   distribucion (rating); leaderboard top 5 animado tras quiz y al final;
   contador respondieron X de Y. Tipografia y contraste de proyector.
2. /join/:code: nickname -> sala de espera -> slide actual por type ->
   responder (botones, input corto, escala), countdown de quiz, feedback tras
   revelacion, estados: respuestas cerradas, sesion finalizada, reconectando.
   Mobile-first, sin librerias pesadas en esta ruta.
Criterio: demo clickeable completa en dos pestanas (present + join) sin backend.
```

## PROMPT 2.1 - Migraciones nucleo y auth real

```
Fase 2. Sobre el sandbox LOCAL de PocketBase:
1. Genera migraciones (backend/pb_migrations, formato JS de PB) para users,
   presentations y slides segun CLAUDE.md, con API rules CRUD solo owner.
   Si prefieres crearlas via Admin UI local, dame el paso a paso y verifica
   que automigrate genero los archivos para commit.
2. Implementa services/pb/: singleton en lib/pb.ts (VITE_PB_URL), auth real
   (registro, authWithPassword, persistencia del authStore, logout) cumpliendo
   la interfaz DataProvider.
3. Indica como aplicar las migraciones en VPS dev (git pull + restart) y como
   verificar el schema en ambas Admin UI.
```

## PROMPT 2.2 - Adapter pb: CRUD y seed

```
Fase 2. Completa services/pb/ para presentations y slides (CRUD, reorden,
subida de imagen a PB) cumpliendo exactamente la interfaz que ya usa la UI.
Crea un script de seed (node, contra la API con superuser token o via
pb_hooks de comando) que pueble el ambiente con los fixtures del mock.
Prueba de aceptacion: con VITE_DATA_SOURCE=pb y VITE_PB_URL local, dashboard
y editor funcionan identicos a la maqueta; luego repetir contra api-dev.
Ningun componente debe haber cambiado; si un cambio parece necesario, es
sintoma de que la interfaz mock/pb divergio: corrige el adapter, no la UI.
```

## PROMPT 3.1 - Schema de sesiones y hooks

```
Fase 3. En el sandbox LOCAL (hot-reload de hooks activo):
1. Migraciones sessions (incluye slide_started_at), participants, responses
   con las API rules de CLAUDE.md.
2. Hooks: (a) create sessions -> code unico 6 chars sin 0/O/1/I;
   (b) update sessions -> si cambia current_slide, slide_started_at = now;
   (c) create responses -> validar session activa, slide == current_slide,
   accepting_responses, unicidad participant+slide, error 400 claro;
   (d) GET /api/pulso/slide-public/:sessionId -> slide actual sanitizado
   (quiz sin indice correcta).
3. Pruebas curl de cada hook contra 127.0.0.1:8090, luego pasos de deploy a
   api-dev (commit, pull, restart).
```

## PROMPT 3.2 - Realtime real en present y join

```
Fase 3. Completa services/pb/ con las suscripciones SSE del js-sdk:
subscribeSession (registro), subscribeResponses y subscribeParticipants
(coleccion con filtro por session). Reglas criticas de CLAUDE.md: refetch de
session y agregados al (re)conectar (idle 5 min / max 30 min de PB); la
audiencia obtiene el slide SOLO via slide-public. Conecta present y join
reales para el type poll end-to-end. Cierra con el plan de prueba
multi-dispositivo contra api-dev (PC + 2 celulares, corte de wifi en uno).
```

## PROMPT 4.1 - Quiz server-side

```
Fase 4. Implementa el puntaje de quiz en el hook de responses: is_correct y
points server-side (base 1000 * factor de rapidez usando slide_started_at de
la session y created del server), actualizacion de participants.score.
Presentador: boton revelar, distribucion, leaderboard top 5 real animado tras
cada quiz y al final. Audiencia: countdown, feedback solo tras revelacion.
Verificacion obligatoria: inspeccionar payloads de red de la audiencia y
confirmar que la correcta jamas viaja antes de revelar.
```

## PROMPT 4.2 - Wordcloud, rating y rate limit

```
Fase 4. Hooks: sanitizacion de wordcloud (max 30 chars, sin urls, max 3
envios por participante) y agregados de rating/NPS. Rate limiting en la
creacion publica de participants y responses (por IP y por participante,
via hook). Conecta ambos types en present y join reales. Prueba de sesion
completa con los 5 types contra api-dev.
```

## PROMPT 5.1 - Historial y export CSV

```
Fase 5. Implementa: historial de sesiones por presentacion (fecha,
participantes, estado), vista de resultados de sesion finalizada reusando
los componentes de graficos en modo estatico (fetch sin subscribe), export
CSV de responses (nickname, slide, type, answer, is_correct, points,
created) con getFullList paginado en cliente, y comparativa basica entre
sesiones de una misma presentacion.
```

## PROMPT 6.1 - Auditoria de seguridad y rendimiento

```
Fase 6. Auditoria con fixes:
1. API rules coleccion por coleccion: buscar fugas (listar responses ajenas,
   editar sessions ajenas, leer config de quiz sin sanitizar).
2. Bundle de /join con rollup-plugin-visualizer, code splitting hasta
   < 150KB gz, prueba con throttling 3G.
3. Estados de error finales en audiencia con reintento automatico.
Entrega un reporte breve de hallazgos y correcciones.
```

## PROMPT 6.2 - Deploy produccion

```
Fase 6. Prepara produccion:
1. infra/Caddyfile (o nginx) sirviendo el build + servicio en docker-compose
   (profile prod).
2. Checklist: levantar pulso-pb-prod, migraciones al arranque, superuser
   prod, tunnels api.DOMINIO y app.DOMINIO, VITE_PB_URL de build.
3. Backup diario de pb_data_prod (cron: sqlite backup + tar, rotacion 7
   dias, copia fuera del contenedor).
4. Smoke test manual post-deploy (lista de verificaciones).
```

---

## Notas de uso

- Si Claude Code propone Socket.io, Express, Postgres o Electron: rechazar,
  apuntar a la seccion STACK de CLAUDE.md.
- Si durante las Fases 2-4 la UI "necesita" cambios para integrar el backend,
  la interfaz DataProvider divergio: corregir el adapter, no los componentes.
- Cambios de schema SOLO en Admin UI local; commitear las migraciones que
  genera automigrate antes de cerrar cada sesion.
- Hooks se desarrollan en local (hot-reload); en VPS requieren restart.
