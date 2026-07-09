# ROADMAP - PULSO

Estado: [ ] pendiente, [~] en curso, [x] hecho.
Metodologia: design-first. UI completa contra mock (Fases 0-1), backend despues (Fases 2-4).
Regla: no iniciar una fase sin cerrar los criterios de la anterior.

## FASE 0 - Infraestructura, scaffold y capa mock

- [x] Repo git con estructura de CLAUDE.md (backend/, frontend/, infra/) + .gitignore
      (pocketbase.exe, pb_data_local/, node_modules, dist, .env*)
- [x] Backend local Windows: descargar pocketbase.exe en backend/, arrancar con flags
      de CLAUDE.md, crear superuser, verificar Admin UI local
- [x] VPS: docker-compose.yml con pulso-pb-dev (8092, 8091 lo ocupa ntfy) y
      pulso-pb-prod (8090, profile prod), volumenes separados, pb_hooks/pb_migrations
      montados desde el repo
- [x] Cloudflare Tunnel: api-dev.DOMINIO -> 8092 (prod espera a Fase 6)
- [x] Frontend: scaffold Vite + React 18 + TS + Tailwind v4 + router + zustand
- [x] Capa de servicios: interfaz DataProvider + adapter mock (fixtures de 2
      presentaciones de ejemplo con los 5 types, latencia y realtime simulados;
      sync entre pestanas via localStorage + BroadcastChannel)
- [x] Wireframes: hechos en Claude Design (proyecto Pulso) en vez de Excalidraw

Criterio de salida: pnpm dev levanta la app con VITE_DATA_SOURCE=mock y el
sandbox local de PB responde en 127.0.0.1:8090 (aunque aun no se use).

## FASE 1 - Maqueta UI completa (design-first, 100% mock)

- [x] Landing / con input de codigo + estados de error (codigo invalido)
- [x] Auth fake (el mock acepta cualquier credencial) + guard de rutas /app/*
- [x] /app: listar/crear/duplicar/eliminar presentaciones
- [x] /app/editor/:id: lista de slides con drag para reordenar, preview central,
      panel de edicion por type. Los 5 types editables: content, poll, quiz
      (opciones + correcta + tiempo), wordcloud, rating (1-5 y NPS)
- [x] /app/present/:sessionId: lobby con QR + codigo + participantes llegando
      (simulados), controles (iniciar, anterior/siguiente, abrir/cerrar respuestas,
      revelar quiz, finalizar), graficos vivos con datos mock streaming:
      barras (poll/quiz), nube (wordcloud), promedio+distribucion (rating),
      leaderboard top 5 animado, contador respondieron X de Y
- [x] /join/:code: nickname, sala de espera, render del slide actual por type,
      envio de respuesta, countdown de quiz, feedback tras revelacion,
      estados: respuestas cerradas, sesion finalizada, reconectando
- [x] Estilo definitivo: tema audiencia mobile-first, tema presentador proyector
      (paleta y tipografia Sora del proyecto de Claude Design, versiones A)

Criterio de salida: demo clickeable de punta a punta (crear -> presentar ->
participar en otra pestana) sin una linea de backend real.

## FASE 2 - Backend nucleo (schema, auth, CRUD)

- [~] Migraciones: presentations + slides con API rules (users es la coleccion auth
      built-in). Aplicadas y verificadas en LOCAL; falta git pull + restart en VPS dev
- [x] Adapter pb: auth real (authWithPassword, registro, persistencia authStore, logout)
- [~] Adapter pb: CRUD presentations/slides completo. Imagenes: campo file en schema
      listo, falta UI de subida (la toolbar del editor sigue siendo esqueleto)
- [x] Script/seed: pnpm seed (tsx) puebla cualquier instancia con los fixtures del mock;
      probado en local. Para dev: PB_URL=https://api-dev.DOMINIO
- [~] Swap por env: pnpm dev:pb usa .env.pb (VITE_DATA_SOURCE=pb, URL local);
      falta validar contra api-dev tras aplicar migraciones en el VPS

Criterio de salida: dashboard y editor operan identicos en mock y en pb
(local y api-dev), sin cambios en componentes.

## FASE 3 - Sesiones en vivo reales

- [ ] Migraciones sessions/participants/responses + API rules
- [ ] Hooks (desarrollados en local con hot-reload): code unico, validacion de
      responses (activa, slide vigente, accepting, unicidad), slide_started_at
      al avanzar, endpoint slide-public sanitizado
- [ ] Adapter pb: suscripciones SSE (session, responses, participants) con
      refetch al (re)conectar
- [ ] present y join conectados a datos reales, poll completo end-to-end
- [ ] Prueba multi-dispositivo contra api-dev: PC + 2 celulares, con corte de
      wifi simulado en un celular

Criterio de salida: sesion real con poll funcionando en 3+ dispositivos sin
refrescos manuales.

## FASE 4 - Logica server de tipos restantes

- [ ] Hook quiz: is_correct + points server-side (base 1000 * factor rapidez con
      slide_started_at), actualizar score; revelacion controlada; verificar que
      la correcta jamas viaja antes de revelar
- [ ] Leaderboard real (top 5 por score) tras cada quiz y al final
- [ ] Hook wordcloud: sanitizar input (max 30 chars, sin urls, max 3 envios)
- [ ] Rating/NPS con agregados reales
- [ ] Rate limiting en creacion publica (participants, responses)

Criterio de salida: los 5 types funcionan en una misma sesion real de prueba.

## FASE 5 - Historial y export

- [ ] Historial de sesiones por presentacion (fecha, participantes, estado)
- [ ] Vista de resultados de sesion finalizada (mismos componentes, modo estatico)
- [ ] Export CSV de responses (nickname, slide, type, answer, is_correct, points, created)
- [ ] Comparativa simple entre sesiones de la misma presentacion

Criterio de salida: descargar CSV de una sesion vieja y ver sus graficos.

## FASE 6 - Pulido y salida a produccion

- [ ] Auditoria de API rules coleccion por coleccion (fugas de datos)
- [ ] Bundle /join < 150KB gz (visualizer + code splitting), prueba 3G throttled
- [ ] Estados de error finales y reintentos automaticos en audiencia
- [ ] Backups automaticos de pb_data_prod (cron, rotacion 7 dias, fuera del contenedor)
- [ ] Build frontend + Caddy/nginx, tunnels app.DOMINIO y api.DOMINIO
- [ ] Migrar schema a prod (git pull + restart), smoke test completo

Criterio de salida: sesion real con usuarios externos usando solo URLs de produccion.

## FASE 7 - Post-MVP (solo investigacion, no implementar)

Objetivo local-first: los datos del presentador viven en SU maquina (archivo SQLite),
cero nube; la audiencia se conecta por la red local del lugar.
- [ ] Spike Tauri + PocketBase sidecar: la app arranca PB en localhost, sirve el
      mismo build del frontend, y el QR codifica http://IP_LAN:PUERTO/join/CODE
- [ ] Casos: colegio sin internet, ejecucion desde USB, descubrimiento de IP LAN
- [ ] Self-paced mode, plantillas por nicho, reportes PDF
