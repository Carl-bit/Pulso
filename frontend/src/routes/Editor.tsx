import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { slideRegistry, SLIDE_TYPES } from "../components/slides/registry";
import { ErrorBanner, Modal, PulsoMark, Spinner } from "../components/ui";
import {
  useServices,
  type Presentation,
  type Session,
  type Slide,
  type SlideConfig,
  type SlideType,
} from "../services";

type EditorTab = "pres" | "banco" | "res";

/** Static session used to render slide previews without live data. */
const PREVIEW_SESSION: Session = {
  id: "preview",
  presentation: "preview",
  code: "······",
  status: "active",
  currentSlide: null,
  acceptingResponses: false,
  slideStartedAt: null,
  revealed: false,
  created: "",
};

// Google-Slides-like toolbar: skeleton only, wired up in fases posteriores.
const TOOLBAR_ACTIONS = ["↺", "↻", "|", "T Texto", "▢ Forma", "🖼 Imagen", "Fondo", "Tema", "Transición"];

function Thumbnail({ slide }: { slide: Slide }) {
  const kit = slideRegistry[slide.type];
  const config = slide.config as { title?: string; question?: string };
  const isQuestion = slide.type !== "content";
  return (
    <div
      className={`relative flex aspect-video w-full flex-col items-center justify-center gap-1 overflow-hidden rounded-[7px] p-1.5 ${
        isQuestion ? "bg-quiz-night" : "bg-ink"
      }`}
    >
      <div className="line-clamp-3 text-center text-[9px] font-bold leading-tight text-white">
        {config.title ?? config.question ?? kit.label}
      </div>
      {isQuestion && (
        <div className="absolute right-1 top-1 rounded bg-mint px-1 py-0.5 text-[8px] font-extrabold text-mint-ink">
          {kit.badge}
        </div>
      )}
    </div>
  );
}

function AddQuestionModal({
  onPick,
  onClose,
}: {
  onPick: (type: SlideType) => void;
  onClose: () => void;
}) {
  const group = (title: string, types: SlideType[], hoverColor: string) => (
    <div>
      <div className="mb-2.5 text-xs font-extrabold tracking-widest text-faint">{title}</div>
      <div className="grid grid-cols-2 gap-2.5">
        {types.map((t) => {
          const kit = slideRegistry[t];
          return (
            <button
              key={t}
              onClick={() => onPick(t)}
              className={`flex flex-col items-center gap-2 rounded-[11px] border-[1.5px] border-ink/10 p-3.5 text-center ${hoverColor}`}
            >
              <div className="flex size-9 items-center justify-center rounded-[9px] bg-canvas-2 text-base">
                {kit.icon}
              </div>
              <div className="text-xs font-bold">{kit.label}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
  return (
    <Modal title="Añadir pregunta" onClose={onClose}>
      <div className="flex flex-col gap-5">
        {group("PRUEBA DE CONOCIMIENTOS", ["quiz"], "hover:border-primary hover:bg-primary-soft/40")}
        {group(
          "RECOPILAR OPINIONES",
          ["poll", "wordcloud", "rating"],
          "hover:border-success hover:bg-success-soft/40",
        )}
        <div className="rounded-[10px] bg-canvas-2 px-3.5 py-2.5 text-[12px] leading-relaxed text-muted">
          Más tipos (V/F, respuesta corta, puzzle…) llegan después del MVP.
        </div>
      </div>
    </Modal>
  );
}

export default function Editor() {
  const { presentationId = "" } = useParams();
  const services = useServices();
  const navigate = useNavigate();

  const [tab, setTab] = useState<EditorTab>("pres");
  const [presentation, setPresentation] = useState<Presentation | null>(null);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [sessionMeta, setSessionMeta] = useState<Record<string, number>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [typePicker, setTypePicker] = useState(false);
  const [questionModal, setQuestionModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const saveTimer = useRef<ReturnType<typeof setTimeout>>();

  const load = useCallback(async () => {
    setError(null);
    try {
      const [p, s] = await Promise.all([
        services.getPresentation(presentationId),
        services.listSlides(presentationId),
      ]);
      setPresentation(p);
      setSlides(s);
      setSelectedId((sel) => sel ?? s[0]?.id ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cargar");
    }
  }, [services, presentationId]);

  useEffect(() => {
    void load();
  }, [load]);

  // Sessions are only needed by the Resultados tab.
  useEffect(() => {
    if (tab !== "res" || sessions !== null) return;
    void (async () => {
      try {
        const list = await services.listSessions(presentationId);
        setSessions(list);
        const entries = await Promise.all(
          list.map(async (s) => [s.id, (await services.listParticipants(s.id)).length] as const),
        );
        setSessionMeta(Object.fromEntries(entries));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error al cargar sesiones");
      }
    })();
  }, [tab, sessions, services, presentationId]);

  const questionSlides = slides.filter((s) => s.type !== "content");
  const selected = slides.find((s) => s.id === selectedId) ?? null;
  const kit = selected ? slideRegistry[selected.type] : null;

  // Optimistic local edit + debounced persistence.
  const changeConfig = (config: SlideConfig) => {
    if (!selected) return;
    setSlides((all) => all.map((s) => (s.id === selected.id ? { ...s, config } : s)));
    setSaveState("saving");
    clearTimeout(saveTimer.current);
    const id = selected.id;
    saveTimer.current = setTimeout(async () => {
      try {
        await services.updateSlide(id, { config });
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    }, 600);
  };

  const addSlide = async (type: SlideType, keepTab?: EditorTab) => {
    setTypePicker(false);
    setQuestionModal(false);
    setBusy(true);
    try {
      const after = selected?.order;
      const slide = await services.createSlide(presentationId, type, after);
      setSlides(await services.listSlides(presentationId));
      setSelectedId(slide.id);
      if (keepTab) setTab(keepTab);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo crear la diapositiva");
    } finally {
      setBusy(false);
    }
  };

  const removeSlide = async () => {
    if (!selected || slides.length <= 1) return;
    setBusy(true);
    try {
      const index = slides.findIndex((s) => s.id === selected.id);
      await services.deleteSlide(selected.id);
      const fresh = await services.listSlides(presentationId);
      setSlides(fresh);
      setSelectedId(fresh[Math.max(0, index - 1)]?.id ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo eliminar");
    } finally {
      setBusy(false);
    }
  };

  const duplicateSlide = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const copy = await services.duplicateSlide(selected.id);
      setSlides(await services.listSlides(presentationId));
      setSelectedId(copy.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo duplicar");
    } finally {
      setBusy(false);
    }
  };

  const drop = async (targetIndex: number) => {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      return;
    }
    const reordered = [...slides];
    const [moved] = reordered.splice(dragIndex, 1);
    reordered.splice(targetIndex, 0, moved);
    setSlides(reordered.map((s, i) => ({ ...s, order: i })));
    setDragIndex(null);
    try {
      await services.reorderSlides(presentationId, reordered.map((s) => s.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo reordenar");
      void load();
    }
  };

  const present = async () => {
    setBusy(true);
    try {
      const session = await services.createSession(presentationId);
      navigate(`/app/present/${session.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo iniciar la sesión");
      setBusy(false);
    }
  };

  const renameTitle = (title: string) => {
    if (!presentation) return;
    setPresentation({ ...presentation, title });
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void services.updatePresentation(presentation.id, { title }).catch(() => setSaveState("error"));
    }, 600);
  };

  if (!presentation && !error) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted">
        <Spinner className="mr-2" /> Cargando editor…
      </div>
    );
  }

  const headerTab = (id: EditorTab, label: string) => (
    <button
      onClick={() => setTab(id)}
      className={`rounded-[9px] px-5 py-2 text-[13.5px] font-semibold ${
        tab === id ? "bg-ink text-white" : "text-muted hover:bg-canvas"
      }`}
    >
      {label}
    </button>
  );

  const dashedBtn =
    "w-full rounded-lg border-[1.5px] border-dashed px-2 py-2.5 text-xs font-semibold";

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-canvas-2">
      <header className="flex flex-none items-center gap-4 border-b border-ink/10 bg-white px-5 py-2.5">
        <Link to="/app">
          <PulsoMark size={30} />
        </Link>
        <div className="min-w-0">
          <input
            value={presentation?.title ?? ""}
            onChange={(e) => renameTitle(e.target.value)}
            className="w-56 truncate rounded border-none bg-transparent text-[15px] font-bold outline-none focus:bg-canvas"
          />
          <div className="text-[11.5px] text-faint">
            {saveState === "saving" && "Guardando…"}
            {saveState === "saved" && "Guardado"}
            {saveState === "error" && <span className="text-rose">Error al guardar (reintenta)</span>}
          </div>
        </div>
        <div className="flex flex-1 justify-center gap-1">
          {headerTab("pres", "▤ Presentación")}
          {headerTab("banco", "? Banco de preguntas")}
          {headerTab("res", "▦ Resultados")}
        </div>
        <button
          onClick={() => void present()}
          disabled={busy || slides.length === 0}
          className="flex items-center gap-2 rounded-[9px] bg-success px-5 py-2.5 text-[13.5px] font-bold text-white hover:bg-success-deep disabled:opacity-50"
        >
          ▶ Presentar
        </button>
      </header>

      {error && (
        <div className="p-3">
          <ErrorBanner message={error} onRetry={() => void load()} />
        </div>
      )}

      {/* ------------------------------------------------ Presentacion tab */}
      {tab === "pres" && (
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Slide toolbar (skeleton, se cablea en fases posteriores) */}
          <div className="flex flex-none items-center gap-1 border-b border-ink/10 bg-white px-4 py-1.5 text-[12.5px] font-semibold text-night-3">
            {TOOLBAR_ACTIONS.map((action, i) =>
              action === "|" ? (
                <div key={i} className="mx-1.5 h-[18px] w-px bg-ink/10" />
              ) : (
                <button
                  key={i}
                  disabled
                  title="Disponible próximamente"
                  className="cursor-not-allowed rounded-[7px] px-2.5 py-1.5 opacity-60 hover:bg-canvas"
                >
                  {action}
                </button>
              ),
            )}
          </div>

          <div className="flex min-h-0 flex-1">
            {/* Slide list */}
            <aside className="flex w-[176px] flex-none flex-col gap-2.5 overflow-y-auto border-r border-ink/10 bg-white p-3">
              {slides.map((slide, i) => (
                <div
                  key={slide.id}
                  draggable
                  onDragStart={() => setDragIndex(i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => void drop(i)}
                  onClick={() => setSelectedId(slide.id)}
                  className={`flex cursor-grab items-start gap-2 ${dragIndex === i ? "opacity-40" : ""}`}
                >
                  <div className="w-3.5 pt-0.5 text-[11px] font-semibold text-faint">{i + 1}</div>
                  <div
                    className={`flex-1 rounded-[9px] border-2 p-0 ${
                      selectedId === slide.id ? "border-primary" : "border-ink/10"
                    }`}
                  >
                    <Thumbnail slide={slide} />
                  </div>
                </div>
              ))}

              <div className="relative ml-5 flex flex-col gap-2">
                <button
                  onClick={() => setTypePicker((v) => !v)}
                  className={`${dashedBtn} border-primary/50 text-primary hover:bg-primary/5`}
                >
                  + Diapositiva
                </button>
                {typePicker && (
                  <div className="absolute left-0 top-11 z-20 w-44 overflow-hidden rounded-xl border border-ink/10 bg-white py-1 shadow-xl">
                    {SLIDE_TYPES.map((t) => (
                      <button
                        key={t.type}
                        onClick={() => void addSlide(t.type)}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-[13px] font-semibold hover:bg-canvas"
                      >
                        <span>{t.icon}</span> {t.label}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  onClick={() => setQuestionModal(true)}
                  className={`${dashedBtn} border-success/50 text-success hover:bg-success/5`}
                >
                  + Pregunta
                </button>
                <button
                  onClick={() => setTab("res")}
                  className={`${dashedBtn} border-ink/25 text-muted hover:border-primary hover:text-primary`}
                >
                  ▦ Resultados
                </button>
              </div>
            </aside>

            {/* Preview */}
            <main className="flex min-w-0 flex-1 items-center justify-center p-7">
              {selected && kit ? (
                <div className="aspect-video w-full max-w-[820px] overflow-hidden rounded-[10px] shadow-[0_12px_36px_rgba(22,35,46,.18)]">
                  <kit.Presenter slide={selected} session={PREVIEW_SESSION} responses={[]} participants={[]} />
                </div>
              ) : (
                <div className="text-sm text-muted">Selecciona o crea una diapositiva</div>
              )}
            </main>

            {/* Properties panel */}
            <aside className="flex w-[280px] flex-none flex-col gap-4 overflow-y-auto border-l border-ink/10 bg-white p-4.5">
              {selected && kit ? (
                <>
                  <div className="flex items-center justify-between">
                    <div className="text-[13.5px] font-bold">
                      {kit.icon} {kit.label}
                    </div>
                    <div className="text-[11px] text-faint">Diapositiva {selected.order + 1}</div>
                  </div>
                  <kit.Editor config={selected.config} onChange={changeConfig} />
                  <div className="mt-auto flex gap-2 pt-4">
                    <button
                      onClick={() => void removeSlide()}
                      disabled={busy || slides.length <= 1}
                      className="flex-1 rounded-[9px] border border-ink/15 py-2.5 text-[13px] font-semibold hover:border-rose hover:text-rose disabled:opacity-40"
                    >
                      Eliminar
                    </button>
                    <button
                      onClick={() => void duplicateSlide()}
                      disabled={busy}
                      className="flex-1 rounded-[9px] border border-ink/15 py-2.5 text-[13px] font-semibold hover:border-primary hover:text-primary disabled:opacity-40"
                    >
                      Duplicar
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-sm text-muted">Sin selección</div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------- Banco tab */}
      {tab === "banco" && (
        <div className="flex min-h-0 flex-1">
          <aside className="flex w-[250px] flex-none flex-col gap-2 overflow-y-auto border-r border-ink/10 bg-white p-3.5">
            <div className="text-xs font-bold tracking-widest text-faint">
              BANCO · {questionSlides.length} PREGUNTA{questionSlides.length === 1 ? "" : "S"}
            </div>
            {questionSlides.map((q) => {
              const qkit = slideRegistry[q.type];
              const config = q.config as { question?: string; timeLimit?: number };
              return (
                <button
                  key={q.id}
                  onClick={() => setSelectedId(q.id)}
                  className={`flex flex-col gap-1.5 rounded-[10px] border-2 px-3 py-2.5 text-left ${
                    selectedId === q.id ? "border-primary bg-primary-soft/40" : "border-ink/10 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-extrabold text-primary-deep">{qkit.badge}</span>
                    {config.timeLimit && <span className="text-[10.5px] text-faint">⏱ {config.timeLimit}s</span>}
                  </div>
                  <div className="text-[12.5px] font-semibold leading-snug">{config.question}</div>
                  <div className="text-[10px] font-bold text-success">
                    ✓ En la presentación (diap. {q.order + 1})
                  </div>
                </button>
              );
            })}
            {questionSlides.length === 0 && (
              <div className="rounded-[10px] bg-canvas-2 px-3 py-2.5 text-[12px] text-muted">
                Aún no hay preguntas en este proyecto.
              </div>
            )}
            <button
              onClick={() => setQuestionModal(true)}
              className="rounded-[10px] border-[1.5px] border-dashed border-primary/50 px-3 py-2.5 text-[12.5px] font-bold text-primary hover:bg-primary/5"
            >
              + Añadir pregunta
            </button>
          </aside>

          <main className="flex min-w-0 flex-1 items-center justify-center p-7">
            {selected && kit && selected.type !== "content" ? (
              <div className="flex w-full max-w-[560px] flex-col gap-4 rounded-2xl border border-ink/10 bg-white p-6">
                <div className="flex items-center justify-between">
                  <div className="text-[13.5px] font-bold">
                    {kit.icon} {kit.label}
                  </div>
                  <div className="text-[11px] text-faint">Insertada como diapositiva {selected.order + 1}</div>
                </div>
                <kit.Editor config={selected.config} onChange={changeConfig} />
                <div className="rounded-[10px] bg-success-soft px-3.5 py-2.5 text-[12px] leading-relaxed text-success-deep">
                  Esta pregunta vive dentro de la presentación. Arrástrala en la pestaña
                  Presentación para moverla de posición.
                </div>
              </div>
            ) : (
              <div className="text-center text-sm text-muted">
                Selecciona una pregunta de la lista
                <br />o crea una nueva.
              </div>
            )}
          </main>
        </div>
      )}

      {/* -------------------------------------------------- Resultados tab */}
      {tab === "res" && (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex max-w-[860px] flex-col gap-6 px-8 py-9">
            <div className="flex items-end justify-between">
              <div>
                <div className="font-display text-[22px] font-bold">Resultados de este proyecto</div>
                <div className="mt-1 text-[13.5px] text-muted">
                  {sessions === null
                    ? "Cargando sesiones…"
                    : `${sessions.length} sesión${sessions.length === 1 ? "" : "es"} · cada una guarda sus datos por separado`}
                </div>
              </div>
            </div>

            {sessions !== null && sessions.length === 0 && (
              <div className="rounded-2xl border-2 border-dashed border-ink/15 p-10 text-center text-sm text-muted">
                Todavía no presentas este proyecto. Al presionar
                <span className="font-bold text-success"> ▶ Presentar</span> se creará la primera sesión.
              </div>
            )}

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {(sessions ?? []).map((s, i) => {
                const n = (sessions?.length ?? 0) - i;
                const statusChip =
                  s.status === "ended"
                    ? { label: "Finalizada", cls: "bg-canvas-2 text-muted" }
                    : s.status === "active"
                      ? { label: "En vivo", cls: "bg-success-soft text-success" }
                      : { label: "En lobby", cls: "bg-primary-soft text-primary-deep" };
                return (
                  <div
                    key={s.id}
                    className="flex flex-col gap-3 rounded-[14px] border border-ink/10 bg-white p-5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">Sesión {n}</span>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${statusChip.cls}`}>
                        {statusChip.label}
                      </span>
                    </div>
                    <div className="flex gap-5">
                      <div>
                        <div className="font-display text-xl font-bold">{sessionMeta[s.id] ?? "…"}</div>
                        <div className="text-[11px] text-faint">participantes</div>
                      </div>
                      <div>
                        <div className="font-display text-xl font-bold tracking-wider">{s.code}</div>
                        <div className="text-[11px] text-faint">PIN</div>
                      </div>
                    </div>
                    <div className="text-[11.5px] text-faint">
                      {new Date(s.created).toLocaleString("es-CL", { dateStyle: "medium", timeStyle: "short" })}
                    </div>
                    {s.status !== "ended" ? (
                      <Link
                        to={`/app/present/${s.id}`}
                        className="text-[12.5px] font-bold text-success hover:underline"
                      >
                        Reanudar sesión →
                      </Link>
                    ) : (
                      <span
                        className="cursor-not-allowed text-[12.5px] font-semibold text-faint"
                        title="Reportes y export CSV llegan en Fase 5"
                      >
                        Ver reporte (Fase 5)
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="rounded-[12px] bg-primary-soft px-4.5 py-3.5 text-[13px] leading-relaxed text-primary-deep">
              Esqueleto de resultados: el análisis por pregunta, comparación entre sesiones y
              export CSV se construyen en Fase 5 con datos reales.
            </div>
          </div>
        </div>
      )}

      {questionModal && (
        <AddQuestionModal
          onPick={(type) => void addSlide(type, "pres")}
          onClose={() => setQuestionModal(false)}
        />
      )}
    </div>
  );
}
