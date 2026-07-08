# CLAUDE.md - PULSO

Plataforma self-hosted de presentaciones interactivas (alternativa a Mentimeter/Kahoot).
Presentacion + interaccion de audiencia + analisis en tiempo real, en una sola interfaz.

## REGLAS DE CONDUCTA

- Responder en espanol. Codigo, comentarios y nombres en ingles.
- ASCII only en toda salida: sin em dashes, smart quotes ni bullets Unicode.
- Directo, sin preambulos ni felicitaciones. Ir al codigo.
- NO inventar APIs, flags ni metodos de PocketBase. Si no estas seguro, decir "verificar en docs" y citar pocketbase.io/docs.
- NO agregar features fuera de la fase actual del ROADMAP.md. Sugerir != implementar.
- Ante ambiguedad, preguntar antes de asumir.
- Si un cambio toca schema, generar/actualizar migracion en pb_migrations, nunca solo describirlo.
- Metodologia design-first: la UI se construye completa contra el adapter mock ANTES
  de escribir backend. Ningun componente importa pocketbase directamente.

## STACK (fijo, no proponer cambios)

- Backend: PocketBase >= 0.39 (binario Go, SQLite embebida, realtime SSE, auth, Admin UI)
- Logica servidor: pb_hooks en JS (plugin JS VM incluido en binario prebuilt)
- Frontend: React 18 + Vite + TypeScript + Tailwind CSS
- Estado: Zustand. Datos remotos: SDK oficial `pocketbase` (js-sdk) via capa de servicios
- Graficos: Recharts. Nube de palabras: d3-cloud. QR: qrcode.react
- Infra: Docker Compose en VPS (Ubuntu), Cloudflare Tunnel
- Post-MVP escritorio: Tauri (Rust) + PocketBase como sidecar en LAN, datos locales. NO Electron.

## AMBIENTES (3)

1. LOCAL (Windows, maquina de trabajo)
   - pocketbase.exe dentro de backend/ (gitignoreado el binario y pb_data_local/).
   - Comando: .\pocketbase.exe serve --dir=pb_data_local --hooksDir=pb_hooks --migrationsDir=pb_migrations
   - Hooks con hot-reload (--hooksWatch activo por defecto): guardar un .pb.js recarga solo.
   - Datos de juguete, desechables. Aqui se desarrollan hooks y se cambia schema.
   - Admin UI local: http://127.0.0.1:8090/_/

2. DEV (VPS, integracion)
   - Contenedor pulso-pb-dev -> puerto 127.0.0.1:8092 (8091 lo ocupa ntfy en el VPS).
   - Repo clonado en /var/data/pulso/Pulso (disco sda4 con espacio; / esta al 95%).
   - Volumen: pb_data_dev/ dentro del repo (gitignoreado), montado relativo desde infra/.
   - pb_hooks/ y pb_migrations/ montados desde el repo clonado en el VPS.
   - Uso: datos compartidos de prueba y pruebas con celulares reales via tunnel
     (api-dev.DOMINIO). Los telefonos NO alcanzan el localhost de Windows.

3. PROD (VPS)
   - Contenedor pulso-pb-prod -> puerto 127.0.0.1:8090, volumen pb_data_prod/ del repo.
   - Frontend build estatico servido por Caddy/nginx en contenedor.
   - Tunnel: api.DOMINIO (backend), app.DOMINIO (frontend).

Variables frontend:
- VITE_DATA_SOURCE = mock | pb
- VITE_PB_URL = http://127.0.0.1:8090 (local) | https://api-dev.DOMINIO | https://api.DOMINIO

Gestion de BD: Admin UI de PocketBase (local o api-dev.DOMINIO/_/). Cero instalacion extra.
Fallback consola: docker exec -it pulso-pb-dev sh -> sqlite3 /pb_data/data.db

## CAPA DE SERVICIOS (patron central del frontend)

src/services/
  types.ts        # interfaz DataProvider + tipos de dominio
  mock/           # fixtures JSON, latencia simulada, realtime falso con timers
  pb/             # implementacion real con js-sdk (singleton en lib/pb.ts)
  index.ts        # factory segun VITE_DATA_SOURCE

Reglas:
- Componentes y stores consumen SOLO la interfaz (useServices()), jamas el sdk directo.
- El mock simula: latencia 100-400ms, llegada de respuestas cada 1-3s en sesion activa,
  participantes sumandose al lobby, errores ocasionales (para construir estados de error).
- Los fixtures del mock son la semilla oficial para poblar DEV cuando exista backend.

## FLUJO SCHEMA (LOCAL -> DEV -> PROD)

1. Cambios de schema SIEMPRE en la Admin UI LOCAL.
2. Automigrate (default) genera archivos en pb_migrations/.
3. Commit + push. En VPS: git pull + docker restart pulso-pb-dev (aplica al arrancar).
4. Prod igual, solo en deploys. NUNCA editar schema directo en VPS (dev ni prod).
5. Hooks: mismo flujo git; en VPS requieren restart del contenedor (no hay watch en prod).

## ESTRUCTURA DEL REPO

```
pulso/
  backend/
    pocketbase.exe     # gitignore (binario local Windows)
    pb_data_local/     # gitignore
    pb_hooks/          # logica servidor (*.pb.js)
    pb_migrations/     # migraciones autogeneradas + manuales
  frontend/
    src/
      routes/          # paginas
      components/
        slides/        # un componente por type, registrados en un map
      services/        # capa de datos (mock | pb)
      stores/          # zustand
      lib/pb.ts        # singleton cliente PocketBase (solo lo importa services/pb)
      types/
  infra/
    docker-compose.yml
    Caddyfile
  CLAUDE.md
  ROADMAP.md
  prompts-guide.md
```

## MODELO DE DATOS (colecciones PocketBase)

- users (auth): presentadores. La audiencia NO tiene cuenta.
- presentations: owner(rel users), title, description
- slides: presentation(rel), order(number), type(select: content|poll|quiz|wordcloud|rating),
  config(json). En quiz, config guarda opciones + indice correcto + tiempo limite.
- sessions: presentation(rel), code(text unico 6 chars), status(select: lobby|active|ended),
  current_slide(rel slides), accepting_responses(bool), slide_started_at(date), created
- participants: session(rel), nickname(text), score(number, default 0)
- responses: session(rel), slide(rel), participant(rel), answer(json),
  is_correct(bool), points(number), created

API rules (resumen, detalle en migraciones):
- presentations/slides: CRUD solo owner.
- sessions: create/update solo owner de la presentation. View publico (join y SSE audiencia).
- participants: create publico SI session.status != ended. View limitado a la sesion.
- responses: create publico via hook con validaciones. List solo owner de la sesion.

## FLUJOS REALTIME (SSE de PocketBase)

- Audiencia: subscribe a sessions/ID -> cambios de current_slide, status, accepting_responses.
- Presentador: subscribe a responses filtrado por session -> dashboard vivo.
- Presentador: subscribe a participants por session -> contador conectados/respondieron.

REGLAS CRITICAS DE REALTIME:
- PB corta conexiones SSE: idle timeout 5 min, maximo absoluto 30 min. El js-sdk reconecta solo.
- SIEMPRE refetch del estado (getOne de la session, agregados) al (re)conectar.
  El stream complementa, no reemplaza, el fetch.
- La respuesta correcta de un quiz NUNCA viaja al cliente de audiencia antes de revelar.
  La audiencia obtiene el slide via endpoint sanitizado.
- El adapter mock DEBE exponer la misma interfaz de suscripcion (callbacks) que el pb.

## LOGICA EN pb_hooks (server-side, anti-trampa)

- onRecordCreateRequest(responses): validar session activa + slide == current_slide +
  accepting_responses + unicidad (participant, slide). Si quiz: calcular is_correct y points
  (base + bonus por rapidez usando slide_started_at de la session vs created del server),
  actualizar participants.score.
- onRecordCreateRequest(sessions): generar code unico (6 chars, sin ambiguos 0/O/1/I).
- onRecordUpdateRequest(sessions): al cambiar current_slide, setear slide_started_at = now.
- Endpoint custom GET /api/pulso/slide-public/:sessionId -> slide actual sanitizado
  (sin respuesta correcta) para la audiencia.

## COMANDOS

Windows:
- Backend local: cd backend && .\pocketbase.exe serve --dir=pb_data_local --hooksDir=pb_hooks --migrationsDir=pb_migrations
- Frontend: pnpm dev / pnpm build / pnpm lint / pnpm typecheck

VPS (el / del VPS esta casi lleno: usar TMPDIR en sda4 al hacer build):
- Levantar: cd /var/data/pulso/Pulso && TMPDIR=/var/tmp docker compose -f infra/docker-compose.yml up -d
- Logs dev: docker logs -f pulso-pb-dev
- Restart tras pull de hooks/migraciones: docker restart pulso-pb-dev

## CONVENCIONES FRONTEND

- Rutas: / (landing + join por codigo), /join/:code (audiencia),
  /app (dashboard, auth), /app/editor/:presentationId, /app/present/:sessionId
- Vista audiencia: mobile-first, bundle minimo, funcional en 3G. Lazy load de todo lo no critico.
- Vista presentador: pensada para proyector (contraste alto, tipografia grande).
- Componentes de slide: un componente por type con variante editor/presenter/audience,
  registrados en un map, render dinamico.

## DEFINICION DE MVP (no expandir)

Incluye: auth presentador, editor por bloques, tipos content/poll/quiz/wordcloud/rating,
sesion en vivo con codigo+QR, sync de slides presenter-paced, dashboard tiempo real,
leaderboard de quiz, export CSV, historial de sesiones.
Excluye (post-MVP): self-paced, colaboracion multi-editor, plantillas premium, PDF reports,
app escritorio Tauri (local-first: PB sidecar + datos en la maquina del presentador +
audiencia por LAN), video embebido, temas custom.
