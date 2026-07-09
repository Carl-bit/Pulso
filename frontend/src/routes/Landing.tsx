import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Logo, Spinner } from "../components/ui";
import { useServices } from "../services";

function DemoCard() {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % 3), 4000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="relative rounded-[18px] border border-ink/10 bg-white p-4 shadow-[0_24px_60px_rgba(22,35,46,.1)]">
      <div className="mx-1.5 h-3.5 rounded-t-lg bg-gradient-to-b from-night-3 to-ink" />
      <div className="relative mx-1.5 flex aspect-[16/8] flex-col items-center justify-center gap-4 overflow-hidden rounded-b-xl bg-ink p-8">
        {idx === 0 && (
          <div className="animate-rise flex w-full flex-col items-center gap-4">
            <div className="font-display text-center text-[clamp(18px,2.6vw,30px)] font-bold text-white">
              ¿Cuál es la capital de Australia?
            </div>
            <div className="grid w-[70%] grid-cols-2 gap-3">
              {[
                ["Sídney", "31%", "bg-primary text-white"],
                ["Canberra", "54%", "bg-mint text-mint-ink"],
                ["Melbourne", "11%", "bg-night-3 text-white"],
                ["Perth", "4%", "bg-night-3 text-white"],
              ].map(([label, pct, cls]) => (
                <div key={label} className={`flex justify-between rounded-lg px-4 py-3 text-sm font-semibold ${cls}`}>
                  <span>{label}</span>
                  <span className="opacity-75">{pct}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-4 text-[13px] text-faint">
              <span>👥 42 respuestas</span>
              <span>PIN 483 920</span>
            </div>
          </div>
        )}
        {idx === 1 && (
          <div className="animate-rise flex w-full flex-col items-center gap-4">
            <div className="font-display text-center text-[clamp(18px,2.6vw,30px)] font-bold text-white">
              ¿Qué palabra define esta clase?
            </div>
            <div className="flex max-w-[70%] flex-wrap items-center justify-center gap-3 font-display">
              <span className="text-3xl font-extrabold text-mint">participación</span>
              <span className="text-xl font-bold text-[#5b9bd5]">energía</span>
              <span className="text-base font-semibold text-faint">atención</span>
              <span className="text-2xl font-bold text-white">juego</span>
              <span className="text-lg font-semibold text-amber">feedback</span>
            </div>
            <div className="text-[13px] text-faint">☁️ Nube de palabras · 38 aportes</div>
          </div>
        )}
        {idx === 2 && (
          <div className="animate-rise flex w-full flex-col items-center gap-4">
            <div className="font-display text-center text-[clamp(18px,2.6vw,30px)] font-bold text-white">
              ¿Qué tan claro quedó el tema?
            </div>
            <div className="flex h-24 w-[60%] items-end justify-center gap-3">
              {[
                [18, "#3d4c5c"],
                [30, "#3d4c5c"],
                [48, "#5b9bd5"],
                [86, "#7cc4a0"],
                [64, "#2a6fdb"],
              ].map(([h, color], i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="w-full rounded-t-md" style={{ height: h as number, background: color as string }} />
                  <span className="text-xs text-faint">{i + 1}</span>
                </div>
              ))}
            </div>
            <div className="text-[13px] text-faint">📏 Escala · promedio 3,9</div>
          </div>
        )}
        <div className="absolute bottom-3 flex gap-2">
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              className="size-2 rounded-full"
              style={{ background: idx === i ? "#7cc4a0" : "#3d4c5c" }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const services = useServices();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const join = async () => {
    if (code.trim().length < 4) {
      setError("Ingresa el código de 6 caracteres");
      return;
    }
    setChecking(true);
    setError(null);
    try {
      const session = await services.getSessionByCode(code);
      navigate(`/join/${session.code}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Código inválido");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-[1100px] items-center justify-between px-8 py-5">
        <Logo />
        <nav className="flex items-center gap-6 text-sm font-medium">
          <a href="#como" className="text-muted hover:text-ink">
            Cómo funciona
          </a>
          <a href="#pin" className="text-muted hover:text-ink">
            Unirse con PIN
          </a>
          <Link to="/login" className="text-ink">
            Iniciar sesión
          </Link>
          <Link
            to="/login?mode=register"
            className="rounded-[9px] bg-primary px-4.5 py-2.5 font-semibold text-white hover:bg-primary-deep"
          >
            Crear cuenta
          </Link>
        </nav>
      </header>

      <section className="mx-auto flex max-w-[860px] flex-col items-center gap-5 px-8 pb-10 pt-16 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-success-soft px-3.5 py-1.5 text-[13px] font-semibold text-success">
          <span className="size-[7px] rounded-full bg-success" />
          Presentaciones que responden a tu audiencia
        </div>
        <h1 className="font-display m-0 text-[clamp(38px,6vw,58px)] font-extrabold leading-[1.08] tracking-tight text-balance">
          Donde enseñar
          <br />
          no tenga límites.
        </h1>
        <p className="m-0 max-w-[560px] text-lg leading-relaxed text-muted text-pretty">
          Pulso une tus diapositivas, preguntas interactivas y resultados en un solo proyecto. Tu
          audiencia participa desde su teléfono, tú ves todo en tiempo real.
        </p>

        <div id="pin" className="mt-2 flex w-full max-w-[460px] flex-col items-stretch gap-2">
          <div className="flex gap-2.5">
            <input
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setError(null);
              }}
              onKeyDown={(e) => e.key === "Enter" && join()}
              maxLength={6}
              placeholder="PIN de la sesión"
              className={`min-w-0 flex-1 rounded-[11px] border bg-white px-5 py-3.5 text-center font-display text-lg font-bold tracking-[0.3em] uppercase outline-none placeholder:font-sans placeholder:text-base placeholder:font-normal placeholder:tracking-normal placeholder:text-faint focus:ring-[3px] focus:ring-primary/15 ${
                error ? "border-rose" : "border-ink/15 focus:border-primary"
              }`}
            />
            <button
              onClick={join}
              disabled={checking}
              className="rounded-[11px] bg-primary px-7 text-base font-semibold text-white hover:bg-primary-deep disabled:opacity-60"
            >
              {checking ? <Spinner /> : "Unirse"}
            </button>
          </div>
          {error && <div className="text-left text-[13px] font-semibold text-rose">{error}</div>}
        </div>

        <Link
          to="/login"
          className="rounded-[11px] bg-ink px-7 py-3.5 text-base font-semibold text-white hover:bg-night-2"
        >
          Soy presentador: empezar gratis
        </Link>
      </section>

      <section className="mx-auto max-w-[900px] px-8 pb-10">
        <DemoCard />
      </section>

      <section id="como" className="mx-auto max-w-[1000px] px-8 py-14">
        <div className="font-display text-center text-[28px] font-bold tracking-tight">
          Un proyecto, tres piezas
        </div>
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              icon: "🖥",
              bg: "bg-primary-soft",
              title: "Presentación",
              body: "Crea diapositivas como ya sabes hacerlo, e inserta preguntas entre medio.",
            },
            {
              icon: "❓",
              bg: "bg-success-soft",
              title: "Preguntas en vivo",
              body: "Quiz con puntaje, encuestas, escalas y nubes de palabras respondidas desde el teléfono.",
            },
            {
              icon: "📊",
              bg: "bg-primary-soft",
              title: "Resultados",
              body: "Cada sesión guarda sus datos por separado. Gráficos en tiempo real y ranking.",
            },
          ].map((f) => (
            <div key={f.title} className="flex flex-col gap-2.5 rounded-[14px] border border-ink/10 bg-white p-6">
              <div className={`flex size-10 items-center justify-center rounded-[11px] text-xl ${f.bg}`}>{f.icon}</div>
              <div className="font-display text-[17px] font-bold">{f.title}</div>
              <div className="text-sm leading-relaxed text-muted text-pretty">{f.body}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1000px] px-8 pb-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[18px] bg-ink p-11 md:flex-row md:items-center">
          <div>
            <div className="font-display text-[26px] font-bold tracking-tight text-white">
              Tu próxima clase puede tener pulso.
            </div>
            <div className="mt-2 text-[15px] text-faint">Gratis para empezar. Sin instalar nada.</div>
          </div>
          <Link
            to="/login?mode=register"
            className="flex-none rounded-[11px] bg-mint px-7 py-3.5 text-base font-bold text-mint-ink hover:brightness-105"
          >
            Crear cuenta
          </Link>
        </div>
        <div className="mt-7 text-center text-[13px] text-faint">© 2026 Pulso</div>
      </section>
    </div>
  );
}
