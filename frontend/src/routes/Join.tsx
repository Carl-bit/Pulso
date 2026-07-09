import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { slideRegistry } from "../components/slides/registry";
import { PulsoMark, Spinner } from "../components/ui";
import {
  useServices,
  type ConnectionStatus,
  type Participant,
  type PublicSlide,
  type ResponseAnswer,
  type ResponseRecord,
  type Session,
} from "../services";

type Phase = "loading" | "invalid" | "nickname" | "live";

export default function Join() {
  const { code = "" } = useParams();
  const services = useServices();
  const storageKey = `pulso_join_${code.toUpperCase()}`;

  const [phase, setPhase] = useState<Phase>("loading");
  const [session, setSession] = useState<Session | null>(null);
  const [participant, setParticipant] = useState<Participant | null>(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as Participant) : null;
    } catch {
      return null;
    }
  });
  const [nickname, setNickname] = useState("");
  const [slide, setSlide] = useState<PublicSlide | null>(null);
  const [myResponses, setMyResponses] = useState<Record<string, ResponseRecord>>({});
  const [connection, setConnection] = useState<ConnectionStatus>("connected");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [finalRank, setFinalRank] = useState<{ rank: number; total: number } | null>(null);
  const sessionRef = useRef<Session | null>(null);

  // Initial lookup by code.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const s = await services.getSessionByCode(code);
        if (cancelled) return;
        setSession(s);
        sessionRef.current = s;
        setPhase(participant && participant.session === s.id ? "live" : "nickname");
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Código inválido");
          setPhase("invalid");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, services]);

  const refetchSlide = useCallback(
    async (sessionId: string) => {
      try {
        setSlide(await services.getPublicSlide(sessionId));
      } catch {
        // transient: next session event retries
      }
    },
    [services],
  );

  // Realtime once joined: session updates drive everything.
  useEffect(() => {
    if (phase !== "live" || !session) return;
    void refetchSlide(session.id);
    const onStatus = (status: ConnectionStatus) => {
      setConnection(status);
      if (status === "connected") {
        // Refetch state on every (re)connect.
        void services
          .getSession(session.id)
          .then((s) => {
            setSession(s);
            sessionRef.current = s;
            return refetchSlide(s.id);
          })
          .catch(() => setConnection("reconnecting"));
      }
    };
    const off = services.subscribeSession(
      session.id,
      (e) => {
        const prev = sessionRef.current;
        sessionRef.current = e.record;
        setSession(e.record);
        if (!prev || prev.currentSlide !== e.record.currentSlide || prev.revealed !== e.record.revealed) {
          void refetchSlide(e.record.id);
        }
      },
      { onStatus },
    );
    return off;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, session?.id]);

  // Final ranking when the session ends.
  useEffect(() => {
    if (session?.status !== "ended" || !participant) return;
    void services.listParticipants(session.id).then((all) => {
      const sorted = [...all].sort((a, b) => b.score - a.score);
      const rank = sorted.findIndex((p) => p.id === participant.id) + 1;
      const mine = sorted.find((p) => p.id === participant.id);
      if (mine) setParticipant(mine);
      setFinalRank({ rank, total: sorted.length });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.status]);

  const join = async () => {
    if (!nickname.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const p = await services.joinSession(code, nickname);
      sessionStorage.setItem(storageKey, JSON.stringify(p));
      setParticipant(p);
      setPhase("live");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo entrar");
    } finally {
      setBusy(false);
    }
  };

  const submit = async (answer: ResponseAnswer) => {
    if (!session || !slide || !participant) return;
    setBusy(true);
    setError(null);
    try {
      const record = await services.submitResponse({
        sessionId: session.id,
        slideId: slide.id,
        participantId: participant.id,
        answer,
      });
      setMyResponses((m) => ({ ...m, [slide.id]: record }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo enviar");
    } finally {
      setBusy(false);
    }
  };

  const kit = slide ? slideRegistry[slide.type] : null;
  const myResponse = slide ? (myResponses[slide.id] ?? null) : null;

  const body = useMemo(() => {
    if (phase === "loading") {
      return (
        <div className="flex flex-1 items-center justify-center gap-2 text-faint">
          <Spinner /> Buscando la sesión…
        </div>
      );
    }

    if (phase === "invalid") {
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-7 text-center">
          <div className="text-4xl">🔍</div>
          <div className="font-display text-xl font-extrabold text-white">
            {error ?? "Código inválido"}
          </div>
          <Link to="/" className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white">
            Probar con otro PIN
          </Link>
        </div>
      );
    }

    if (phase === "nickname") {
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 p-7">
          <div className="text-center">
            <div className="font-display text-[26px] font-extrabold text-white">¿Cómo te llamas?</div>
            <div className="mt-1.5 text-sm text-faint">Así aparecerás en el ranking</div>
          </div>
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void join()}
            maxLength={24}
            placeholder="Tu nombre"
            className="w-full rounded-[14px] border-[1.5px] border-primary bg-night-2 p-4 text-center text-lg font-bold text-white outline-none placeholder:text-faint"
            autoFocus
          />
          {error && <div className="text-[13px] font-semibold text-rose">{error}</div>}
          <button
            onClick={() => void join()}
            disabled={busy || !nickname.trim()}
            className="w-full rounded-[14px] bg-primary p-4 text-base font-bold text-white active:scale-[.98] disabled:opacity-50"
          >
            {busy ? <Spinner /> : "¡Listo!"}
          </button>
        </div>
      );
    }

    // phase === "live"
    if (!session) return null;

    if (session.status === "ended") {
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-7 text-center">
          <div className="text-5xl">🏆</div>
          <div className="font-display text-[26px] font-extrabold text-white">
            {finalRank && finalRank.rank > 0 && participant && participant.score > 0
              ? `¡${finalRank.rank}º lugar!`
              : "Sesión finalizada"}
          </div>
          {participant && (
            <div className="rounded-2xl bg-night-2 px-8 py-4">
              <div className="font-display text-[34px] font-extrabold text-mint">
                {participant.score.toLocaleString("es-CL")}
              </div>
              <div className="mt-0.5 text-xs text-faint">puntos finales</div>
            </div>
          )}
          <Link
            to="/"
            className="mt-2 w-full rounded-[14px] border border-white/15 bg-night-2 p-3.5 text-sm font-bold text-white"
          >
            Salir de la sesión
          </Link>
        </div>
      );
    }

    if (session.status === "lobby") {
      const initials = (participant?.nickname ?? "?")
        .split(/\s+/)
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-7 text-center">
          <div className="font-display flex size-[76px] items-center justify-center rounded-full bg-mint text-[28px] font-extrabold text-mint-ink">
            {initials}
          </div>
          <div className="font-display text-2xl font-extrabold text-white">
            ¡Estás dentro{participant ? `, ${participant.nickname.split(" ")[0]}` : ""}!
          </div>
          <div className="text-[14.5px] leading-relaxed text-faint">
            Mira la pantalla grande.
            <br />
            La primera diapositiva aparecerá aquí.
          </div>
          <div className="mt-2 flex gap-1.5">
            <span className="size-2 animate-pulse rounded-full bg-primary" />
            <span className="size-2 animate-pulse rounded-full bg-night-3 [animation-delay:200ms]" />
            <span className="size-2 animate-pulse rounded-full bg-night-3 [animation-delay:400ms]" />
          </div>
        </div>
      );
    }

    // Active session
    if (!slide || !kit) {
      return (
        <div className="flex flex-1 items-center justify-center gap-2 text-faint">
          <Spinner /> Cargando…
        </div>
      );
    }

    const closedWithoutAnswer =
      slide.type !== "content" && !session.acceptingResponses && !session.revealed && !myResponse;
    if (closedWithoutAnswer) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-7 text-center">
          <div className="text-4xl">🔒</div>
          <div className="font-display text-xl font-extrabold text-white">Respuestas cerradas</div>
          <div className="text-sm text-faint">El presentador cerró esta pregunta.</div>
        </div>
      );
    }

    return (
      <kit.Audience
        slide={slide}
        session={session}
        myResponse={myResponse}
        submitting={busy}
        onSubmit={(answer) => void submit(answer)}
      />
    );
  }, [phase, session, slide, kit, myResponse, nickname, busy, error, participant, finalRank]); // eslint-disable-line react-hooks/exhaustive-deps

  const dark = phase === "live" || phase === "loading" || phase === "invalid" || phase === "nickname";

  return (
    <div className={`flex min-h-dvh flex-col ${dark ? "bg-night" : ""}`}>
      <header className="flex items-center justify-between px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <PulsoMark size={28} />
          <span className="font-display text-[15px] font-extrabold text-white">Pulso</span>
        </div>
        {session && (
          <span className="text-[12px] font-semibold text-faint">PIN {session.code}</span>
        )}
      </header>
      {connection === "reconnecting" && phase === "live" && (
        <div className="mx-5 flex items-center justify-center gap-2 rounded-xl bg-amber/20 px-4 py-2 text-[12.5px] font-bold text-amber">
          <Spinner className="size-3" /> Reconectando…
        </div>
      )}
      {error && phase === "live" && (
        <div className="mx-5 mt-2 rounded-xl bg-rose/15 px-4 py-2 text-center text-[12.5px] font-semibold text-rose">
          {error}
        </div>
      )}
      <div className="mx-auto flex w-full max-w-[480px] flex-1 flex-col">{body}</div>
    </div>
  );
}
