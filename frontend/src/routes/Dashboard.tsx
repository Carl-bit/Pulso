import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ErrorBanner, Logo, Modal, Spinner, btnPrimary, inputClass } from "../components/ui";
import { useServices, type Presentation } from "../services";
import { useAuthStore } from "../stores/auth";

const COVERS = [
  { bg: "#16232e", fg: "#ffffff" },
  { bg: "#eef4fd", fg: "#1d54ad" },
  { bg: "#eaf5ef", fg: "#236f4f" },
  { bg: "#2a6fdb", fg: "#ffffff" },
];

interface Meta {
  slides: number;
  sessions: number;
}

export default function Dashboard() {
  const services = useServices();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const [presentations, setPresentations] = useState<Presentation[] | null>(null);
  const [meta, setMeta] = useState<Record<string, Meta>>({});
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const list = await services.listPresentations();
      setPresentations(list);
      const entries = await Promise.all(
        list.map(async (p) => {
          const [slides, sessions] = await Promise.all([
            services.listSlides(p.id),
            services.listSessions(p.id),
          ]);
          return [p.id, { slides: slides.length, sessions: sessions.length }] as const;
        }),
      );
      setMeta(Object.fromEntries(entries));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cargar");
    }
  }, [services]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async () => {
    if (!newTitle.trim()) return;
    setBusyId("new");
    try {
      const p = await services.createPresentation({ title: newTitle.trim(), description: newDescription.trim() });
      navigate(`/app/editor/${p.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo crear");
      setBusyId(null);
      setCreating(false);
    }
  };

  const duplicate = async (id: string) => {
    setBusyId(id);
    setMenuId(null);
    try {
      await services.duplicatePresentation(id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo duplicar");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (p: Presentation) => {
    if (!window.confirm(`¿Eliminar "${p.title}"? Esta acción no se puede deshacer.`)) return;
    setBusyId(p.id);
    setMenuId(null);
    try {
      await services.deletePresentation(p.id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo eliminar");
    } finally {
      setBusyId(null);
    }
  };

  const present = async (id: string) => {
    setBusyId(id);
    try {
      const session = await services.createSession(id);
      navigate(`/app/present/${session.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo iniciar la sesión");
      setBusyId(null);
    }
  };

  const initials = (user?.name ?? "?")
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const filtered = (presentations ?? []).filter((p) =>
    p.title.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="min-h-screen" onClick={() => setMenuId(null)}>
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto flex max-w-[1100px] items-center gap-6 px-8 py-3.5">
          <Logo size={32} />
          <div className="flex max-w-[380px] flex-1 items-center gap-2 rounded-[10px] bg-canvas-2 px-3.5 py-2.5">
            <span className="text-faint">⌕</span>
            <input
              placeholder="Buscar proyectos…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-w-0 flex-1 border-none bg-transparent text-sm outline-none"
            />
          </div>
          <div className="flex-1" />
          <button
            onClick={() => setCreating(true)}
            className="flex items-center gap-1.5 rounded-[9px] bg-primary px-4.5 py-2.5 text-sm font-semibold text-white hover:bg-primary-deep"
          >
            <span className="text-base leading-none">+</span> Nuevo proyecto
          </button>
          <button
            onClick={() => void logout()}
            title={`${user?.name} · Cerrar sesión`}
            className="flex size-9 items-center justify-center rounded-full bg-mint text-sm font-bold text-mint-ink"
          >
            {initials}
          </button>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1100px] flex-col gap-8 px-8 pb-16 pt-10">
        <div>
          <div className="font-display text-[26px] font-bold tracking-tight">
            Hola, {user?.name?.split(" ")[0]}
          </div>
          <div className="mt-1 text-[14.5px] text-muted">
            {presentations
              ? `Tienes ${presentations.length} proyecto${presentations.length === 1 ? "" : "s"}.`
              : "Cargando tus proyectos…"}
          </div>
        </div>

        {error && <ErrorBanner message={error} onRetry={() => void load()} />}

        {!presentations && !error && (
          <div className="flex justify-center py-16 text-muted">
            <Spinner className="mr-2" /> Cargando…
          </div>
        )}

        {presentations && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <button
              onClick={() => setCreating(true)}
              className="flex min-h-[216px] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-primary/40 bg-primary/3 text-primary hover:border-primary hover:bg-primary/7"
            >
              <div className="flex size-12 items-center justify-center rounded-full bg-primary text-2xl font-light text-white">
                +
              </div>
              <div className="text-[15px] font-semibold">Empezar un proyecto</div>
              <div className="text-[12.5px] text-muted">Diapositivas + preguntas en vivo</div>
            </button>

            {filtered.map((p, i) => {
              const cover = COVERS[i % COVERS.length];
              const m = meta[p.id];
              return (
                <div
                  key={p.id}
                  className="relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white transition hover:border-primary hover:shadow-[0_8px_24px_rgba(42,111,219,.12)]"
                  onClick={() => navigate(`/app/editor/${p.id}`)}
                >
                  <div
                    className="relative flex h-[104px] items-center justify-center px-6"
                    style={{ background: cover.bg }}
                  >
                    <div
                      className="font-display text-center text-[17px] font-bold leading-tight"
                      style={{ color: cover.fg }}
                    >
                      {p.title}
                    </div>
                    <button
                      className="absolute right-2.5 top-2.5 rounded-md bg-white/90 px-2 py-0.5 text-sm font-bold text-night-3 hover:bg-white"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuId(menuId === p.id ? null : p.id);
                      }}
                    >
                      ⋯
                    </button>
                    {menuId === p.id && (
                      <div
                        className="absolute right-2.5 top-10 z-10 w-40 overflow-hidden rounded-xl border border-ink/10 bg-white py-1 text-sm shadow-xl"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          className="block w-full px-4 py-2 text-left hover:bg-canvas"
                          onClick={() => void duplicate(p.id)}
                        >
                          Duplicar
                        </button>
                        <button
                          className="block w-full px-4 py-2 text-left text-rose hover:bg-canvas"
                          onClick={() => void remove(p)}
                        >
                          Eliminar
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-3 px-4.5 py-4">
                    <div className="flex gap-3.5 text-[12.5px] text-muted">
                      <span>▤ {m ? `${m.slides} diapositivas` : "…"}</span>
                      <span>{m ? `${m.sessions} sesiones` : ""}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="truncate pr-2 text-[12.5px] text-faint">{p.description || "Sin descripción"}</div>
                      <button
                        className="flex-none rounded-[7px] bg-success-soft px-3 py-1.5 text-xs font-bold text-success hover:bg-success hover:text-white disabled:opacity-50"
                        disabled={busyId === p.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          void present(p.id);
                        }}
                      >
                        {busyId === p.id ? <Spinner className="size-3" /> : "Presentar ▸"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {presentations && filtered.length === 0 && search && (
          <div className="text-center text-sm text-muted">Sin resultados para "{search}".</div>
        )}
      </main>

      {creating && (
        <Modal title="Nuevo proyecto" onClose={() => setCreating(false)}>
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold">Nombre del proyecto</span>
              <input
                className={inputClass}
                placeholder="Ej: La célula y sus organelos"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void create()}
                autoFocus
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold">Descripción (opcional)</span>
              <input
                className={inputClass}
                placeholder="Curso, audiencia o contexto"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
              />
            </label>
            <button className={btnPrimary} disabled={!newTitle.trim() || busyId === "new"} onClick={() => void create()}>
              {busyId === "new" ? <Spinner /> : "Crear e ir al editor →"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
