import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Link, useParams } from "react-router-dom";
import { Leaderboard } from "../components/Leaderboard";
import { slideRegistry } from "../components/slides/registry";
import { PulsoMark, Spinner } from "../components/ui";
import {
  useServices,
  type ConnectionStatus,
  type Participant,
  type ResponseRecord,
  type Session,
  type Slide,
} from "../services";

export default function Present() {
  const { sessionId = "" } = useParams();
  const services = useServices();

  const [session, setSession] = useState<Session | null>(null);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [responses, setResponses] = useState<ResponseRecord[]>([]);
  const [connection, setConnection] = useState<ConnectionStatus>("connected");
  const [error, setError] = useState<string | null>(null);
  const [showRanking, setShowRanking] = useState(false);
  const [busy, setBusy] = useState(false);
  const slidesLoaded = useRef(false);

  // Fetch everything; also re-run on every reconnect (stream complements the
  // fetch, it never replaces it).
  const refetch = useCallback(async () => {
    try {
      const s = await services.getSession(sessionId);
      setSession(s);
      if (!slidesLoaded.current) {
        setSlides(await services.listSlides(s.presentation));
        slidesLoaded.current = true;
      }
      const [parts, resps] = await Promise.all([
        services.listParticipants(sessionId),
        services.listResponses(sessionId),
      ]);
      setParticipants(parts);
      setResponses(resps);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cargar la sesión");
    }
  }, [services, sessionId]);

  useEffect(() => {
    void refetch();
    const onStatus = (status: ConnectionStatus) => {
      setConnection(status);
      if (status === "connected") void refetch();
    };
    const offSession = services.subscribeSession(sessionId, (e) => setSession(e.record), { onStatus });
    const offResponses = services.subscribeResponses(sessionId, (e) => {
      if (e.action === "create") {
        setResponses((all) => (all.some((r) => r.id === e.record.id) ? all : [...all, e.record]));
      }
    });
    const offParticipants = services.subscribeParticipants(sessionId, (e) => {
      setParticipants((all) => {
        const rest = all.filter((p) => p.id !== e.record.id);
        return e.action === "delete" ? rest : [...rest, e.record].sort((a, b) => a.created.localeCompare(b.created));
      });
    });
    return () => {
      offSession();
      offResponses();
      offParticipants();
    };
  }, [services, sessionId, refetch]);

  const currentIndex = useMemo(
    () => slides.findIndex((s) => s.id === session?.currentSlide),
    [slides, session?.currentSlide],
  );
  const current = currentIndex >= 0 ? slides[currentIndex] : null;
  const kit = current ? slideRegistry[current.type] : null;

  const answeredCurrent = current ? responses.filter((r) => r.slide === current.id).length : 0;
  const joinUrl = session ? `${window.location.origin}/join/${session.code}` : "";
  const prettyCode = session ? `${session.code.slice(0, 3)} ${session.code.slice(3)}` : "";

  const act = async (fn: () => Promise<Session>) => {
    setBusy(true);
    try {
      setSession(await fn());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "La acción falló");
    } finally {
      setBusy(false);
    }
  };

  const goTo = (index: number) => {
    const target = slides[index];
    if (target && session) void act(() => services.setCurrentSlide(session.id, target.id));
    setShowRanking(false);
  };

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-night text-faint">
        {error ?? (
          <span className="flex items-center gap-2">
            <Spinner /> Preparando la sesión…
          </span>
        )}
      </div>
    );
  }

  const controlBtn =
    "rounded-[10px] px-4 py-2.5 text-[13.5px] font-bold disabled:opacity-40 transition";

  return (
    <div className="flex h-screen flex-col bg-night">
      {/* Top bar */}
      <header className="flex flex-none items-center gap-4 px-5 py-3">
        <Link to="/app">
          <PulsoMark size={30} />
        </Link>
        <div className="text-[13px] font-semibold text-faint">
          PIN <span className="font-display text-[15px] font-extrabold tracking-widest text-white">{prettyCode}</span>
        </div>
        <div className="text-[13px] text-faint">
          👥 <span className="font-bold text-white">{participants.length}</span>
        </div>
        {session.status === "active" && current && current.type !== "content" && (
          <div className="rounded-full bg-night-2 px-3.5 py-1.5 text-[12.5px] font-semibold text-mint">
            Respondieron {answeredCurrent} de {participants.length}
          </div>
        )}
        <div className="flex-1" />
        {connection === "reconnecting" && (
          <div className="flex items-center gap-2 rounded-full bg-amber/20 px-3.5 py-1.5 text-[12.5px] font-bold text-amber">
            <Spinner className="size-3" /> Reconectando…
          </div>
        )}
        {error && <div className="text-[12.5px] font-semibold text-rose">{error}</div>}
        {session.status === "active" && (
          <div className="text-[13px] text-faint">
            {currentIndex + 1} / {slides.length}
          </div>
        )}
      </header>

      {/* Stage */}
      <main className="relative min-h-0 flex-1 px-5">
        {session.status === "lobby" && (
          <div className="flex h-full flex-col items-center justify-center gap-8">
            <div className="text-center">
              <div className="text-[15px] font-semibold text-faint">
                Entra en <span className="font-bold text-white">{window.location.host}</span> con el PIN
              </div>
              <div className="font-display mt-2 text-[clamp(48px,8vw,96px)] font-extrabold tracking-[0.12em] text-white">
                {prettyCode}
              </div>
            </div>
            <div className="rounded-2xl bg-white p-4">
              <QRCodeSVG value={joinUrl} size={180} />
            </div>
            <div className="flex max-w-[720px] flex-wrap items-center justify-center gap-2 px-6">
              {participants.length === 0 && (
                <span className="text-sm text-faint">Esperando participantes…</span>
              )}
              {participants.map((p) => (
                <span
                  key={p.id}
                  className="animate-rise rounded-full bg-night-2 px-4 py-2 text-sm font-bold text-white"
                >
                  {p.nickname}
                </span>
              ))}
            </div>
          </div>
        )}

        {session.status === "active" && current && kit && (
          <div className="mx-auto h-full max-w-[1200px] overflow-hidden rounded-xl">
            <kit.Presenter slide={current} session={session} responses={responses} participants={participants} />
          </div>
        )}

        {session.status === "ended" && (
          <div className="flex h-full flex-col items-center justify-center gap-8">
            <div className="text-center">
              <div className="text-5xl">🏆</div>
              <div className="font-display mt-3 text-[34px] font-extrabold text-white">Sesión finalizada</div>
              <div className="mt-1 text-[15px] text-faint">
                {participants.length} participantes · {responses.length} respuestas
              </div>
            </div>
            <div className="w-full max-w-[480px]">
              <Leaderboard participants={participants} />
            </div>
            <Link to="/app" className="text-sm font-bold text-mint hover:underline">
              ← Volver al dashboard
            </Link>
          </div>
        )}

        {/* Ranking overlay */}
        {showRanking && session.status === "active" && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-6 bg-night/95 px-6">
            <div className="font-display text-[30px] font-extrabold text-white">Ranking en vivo</div>
            <div className="w-full max-w-[480px]">
              <Leaderboard participants={participants} />
            </div>
          </div>
        )}
      </main>

      {/* Controls */}
      <footer className="flex flex-none items-center justify-center gap-2.5 px-5 py-4">
        {session.status === "lobby" && (
          <button
            onClick={() => void act(() => services.startSession(session.id))}
            disabled={busy || participants.length === 0}
            className={`${controlBtn} bg-mint px-10 py-3.5 text-base text-mint-ink hover:brightness-105`}
          >
            ▶ Iniciar sesión
          </button>
        )}

        {session.status === "active" && (
          <>
            <button onClick={() => goTo(currentIndex - 1)} disabled={busy || currentIndex <= 0} className={`${controlBtn} bg-night-2 text-white hover:bg-night-3`}>
              ← Anterior
            </button>
            <button onClick={() => goTo(currentIndex + 1)} disabled={busy || currentIndex >= slides.length - 1} className={`${controlBtn} bg-night-2 text-white hover:bg-night-3`}>
              Siguiente →
            </button>
            {current && current.type !== "content" && (
              <button
                onClick={() => void act(() => services.setAcceptingResponses(session.id, !session.acceptingResponses))}
                disabled={busy || session.revealed}
                className={`${controlBtn} ${
                  session.acceptingResponses
                    ? "bg-amber text-amber-ink hover:brightness-105"
                    : "bg-night-2 text-white hover:bg-night-3"
                }`}
              >
                {session.acceptingResponses ? "Cerrar respuestas" : "Abrir respuestas"}
              </button>
            )}
            {current?.type === "quiz" && !session.revealed && (
              <button
                onClick={() => void act(() => services.revealAnswer(session.id))}
                disabled={busy}
                className={`${controlBtn} bg-primary text-white hover:bg-primary-deep`}
              >
                Revelar respuesta
              </button>
            )}
            <button
              onClick={() => setShowRanking((v) => !v)}
              className={`${controlBtn} ${showRanking ? "bg-mint text-mint-ink" : "bg-night-2 text-white hover:bg-night-3"}`}
            >
              🏆 Ranking
            </button>
            <button
              onClick={() => {
                if (window.confirm("¿Finalizar la sesión para todos?")) {
                  void act(() => services.endSession(session.id));
                }
              }}
              disabled={busy}
              className={`${controlBtn} bg-rose/20 text-rose hover:bg-rose hover:text-white`}
            >
              Finalizar
            </button>
          </>
        )}
      </footer>
    </div>
  );
}
