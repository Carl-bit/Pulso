import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Logo, Spinner, inputClass } from "../components/ui";
import { useAuthStore } from "../stores/auth";

const FLOATING_CARDS = [
  { tag: "QUIZ", color: "#5b9bd5", text: "¿Qué organelo produce la energía?", top: "8%", left: "54%", rot: "-4deg" },
  { tag: "ENCUESTA", color: "#7cc4a0", text: "¿Tu área tiene riesgos visibles?", top: "26%", left: "72%", rot: "3deg" },
  { tag: "NUBE DE PALABRAS", color: "#e0a43c", text: "¿Qué palabra asocias a 'célula'?", top: "46%", left: "56%", rot: "2deg" },
  { tag: "ESCALA", color: "#a98ae8", text: "¿Qué tan claro quedó el tema?", top: "64%", left: "74%", rot: "-3deg" },
  { tag: "QUIZ", color: "#e08e93", text: "¿Cuándo es obligatorio el casco?", top: "82%", left: "58%", rot: "4deg" },
];

export default function Login() {
  const [params] = useSearchParams();
  const [mode, setMode] = useState<"login" | "register">(
    params.get("mode") === "register" ? "register" : "login",
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { login, register, busy, error, clearError } = useAuthStore();
  const navigate = useNavigate();

  const isLogin = mode === "login";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const ok = isLogin ? await login(email, password) : await register(name, email, password);
    if (ok) navigate("/app");
  };

  const tab = (active: boolean) =>
    `flex-1 cursor-pointer rounded-lg py-2.5 text-center text-sm font-semibold ${
      active ? "bg-white text-ink shadow-sm" : "text-muted"
    }`;

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[1fr_1.1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-ink p-12 lg:flex">
        <div className="pointer-events-none absolute inset-0">
          {FLOATING_CARDS.map((c, i) => (
            <div
              key={i}
              className="animate-float absolute max-w-[220px] rounded-xl bg-night-2 px-3.5 py-2.5"
              style={{
                top: c.top,
                left: c.left,
                border: `1px solid ${c.color}55`,
                ["--rot" as string]: c.rot,
                animationDelay: `${i * 0.8}s`,
                animationDuration: `${7 + i * 0.7}s`,
              }}
            >
              <div className="text-[10px] font-extrabold tracking-widest" style={{ color: c.color }}>
                {c.tag}
              </div>
              <div className="mt-0.5 text-[12.5px] font-semibold text-[#c8d4e0]">{c.text}</div>
            </div>
          ))}
        </div>
        <Logo light />
        <div className="flex max-w-[400px] flex-col gap-4">
          <div className="font-display text-[34px] font-bold leading-tight tracking-tight text-white text-balance">
            Donde enseñar no tenga límites.
          </div>
          <div className="text-[15px] leading-relaxed text-faint text-pretty">
            Presentaciones, preguntas en vivo y resultados de cada sesión, en un solo lugar.
          </div>
        </div>
        <Link to="/" className="text-[13px] text-muted hover:text-faint">
          ← Volver al inicio
        </Link>
      </div>

      <div className="flex items-center justify-center p-8 lg:p-12">
        <form onSubmit={submit} className="flex w-full max-w-[400px] flex-col gap-5">
          <div className="flex rounded-[11px] bg-canvas-2 p-1">
            <button type="button" className={tab(isLogin)} onClick={() => { setMode("login"); clearError(); }}>
              Iniciar sesión
            </button>
            <button type="button" className={tab(!isLogin)} onClick={() => { setMode("register"); clearError(); }}>
              Crear cuenta
            </button>
          </div>

          <div>
            <div className="font-display text-[26px] font-bold tracking-tight">
              {isLogin ? "Hola de nuevo" : "Crea tu cuenta"}
            </div>
            <div className="mt-1.5 text-sm text-muted">
              {isLogin ? "Entra para retomar tus proyectos." : "Gratis. Tu primer proyecto en minutos."}
            </div>
          </div>

          {!isLogin && (
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold">Nombre</span>
              <input
                className={inputClass}
                placeholder="Ej: Vicente Cisternas"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
          )}
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">Correo electrónico</span>
            <input
              type="email"
              className={inputClass}
              placeholder="tu@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">Contraseña</span>
            <input
              type="password"
              className={inputClass}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {error && <div className="text-[13px] font-semibold text-rose">{error}</div>}

          <button
            type="submit"
            disabled={busy}
            className="rounded-[11px] bg-primary py-3.5 text-[15px] font-semibold text-white hover:bg-primary-deep disabled:opacity-60"
          >
            {busy ? <Spinner /> : isLogin ? "Entrar" : "Crear cuenta"}
          </button>

          <div className="text-center text-[13px] text-muted">
            ¿Solo vienes a responder? <Link to="/#pin">Únete con un PIN</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
