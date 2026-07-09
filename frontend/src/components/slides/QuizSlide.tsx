import type { QuizConfig } from "../../services";
import { inputClass } from "../ui";
import { OptionBars } from "./OptionBars";
import { OptionListEditor } from "./OptionListEditor";
import { countByOption, optionStyle } from "./shared";
import type { SlideAudienceProps, SlideEditorProps, SlidePresenterProps } from "./slidekit";
import { useCountdown } from "./useCountdown";

const TIME_OPTIONS = [10, 15, 20, 30, 60];

function Editor({ config, onChange }: SlideEditorProps) {
  const c = config as QuizConfig;
  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-muted">Pregunta</span>
        <input
          className={inputClass}
          value={c.question}
          onChange={(e) => onChange({ ...c, question: e.target.value })}
        />
      </label>
      <OptionListEditor
        options={c.options}
        onChange={(options) => onChange({ ...c, options })}
        correctIndex={c.correctIndex}
        onCorrectChange={(correctIndex) => onChange({ ...c, correctIndex })}
      />
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-muted">Límite de tiempo</span>
        <select
          className={inputClass}
          value={c.timeLimit}
          onChange={(e) => onChange({ ...c, timeLimit: Number(e.target.value) })}
        >
          {TIME_OPTIONS.map((t) => (
            <option key={t} value={t}>
              {t} segundos
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function CountdownBadge({ seconds }: { seconds: number }) {
  return (
    <div
      className={`flex size-[clamp(44px,5vw,68px)] flex-none items-center justify-center rounded-full font-display text-[clamp(16px,2vw,26px)] font-extrabold ${
        seconds > 5 ? "bg-amber text-amber-ink" : "bg-rose text-white"
      }`}
    >
      {seconds}
    </div>
  );
}

function Presenter({ slide, session, responses }: SlidePresenterProps) {
  const c = slide.config as QuizConfig;
  const left = useCountdown(session.slideStartedAt, c.timeLimit);
  const counts = countByOption(
    responses.filter((r) => r.slide === slide.id),
    c.options.length,
  );
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-[4%] bg-quiz-night p-[5%]">
      <div className="flex w-full items-center justify-between gap-4">
        <span className="rounded-md bg-mint/20 px-3 py-1.5 text-[clamp(10px,1vw,13px)] font-extrabold tracking-widest text-mint">
          QUIZ
        </span>
        {!session.revealed && <CountdownBadge seconds={left} />}
      </div>
      <div className="font-display text-center text-[clamp(22px,3vw,40px)] font-bold text-white">
        {c.question}
      </div>
      <div className="w-[86%]">
        <OptionBars
          options={c.options}
          counts={counts}
          revealIndex={session.revealed ? c.correctIndex : undefined}
        />
      </div>
      {!session.revealed && (
        <div className="text-[clamp(12px,1.2vw,15px)] text-faint">
          Las barras no delatan la correcta hasta revelar
        </div>
      )}
    </div>
  );
}

function Audience({ slide, session, myResponse, submitting, onSubmit }: SlideAudienceProps) {
  const c = slide.config as QuizConfig;
  const left = useCountdown(session.slideStartedAt, c.timeLimit);
  const timeUp = left <= 0;

  // After reveal: personal feedback (the correct index only exists client-side
  // post-reveal, delivered by the sanitized public slide).
  if (session.revealed && myResponse) {
    const correct = myResponse.isCorrect === true;
    return (
      <div
        className={`flex flex-1 flex-col items-center justify-center gap-4 p-7 text-center ${correct ? "bg-quiz-night" : ""}`}
      >
        <div
          className={`flex size-20 items-center justify-center rounded-full text-4xl ${
            correct ? "bg-mint" : "bg-rose text-white"
          }`}
        >
          {correct ? "✓" : "✗"}
        </div>
        <div className="font-display text-[26px] font-extrabold text-white">
          {correct ? "¡Correcto!" : "Incorrecto"}
        </div>
        {correct && (
          <div className="rounded-xl bg-mint/15 px-6 py-3 text-lg font-bold text-mint">
            + {myResponse.points} pts
          </div>
        )}
        {slide.correctIndex !== undefined && !correct && (
          <div className="text-sm text-faint">
            La correcta era: <span className="font-bold text-mint">{c.options[slide.correctIndex]}</span>
          </div>
        )}
      </div>
    );
  }

  if (session.revealed && !myResponse) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-7 text-center">
        <div className="text-4xl">⏱</div>
        <div className="font-display text-xl font-extrabold text-white">No alcanzaste a responder</div>
        {slide.correctIndex !== undefined && (
          <div className="text-sm text-faint">
            La correcta era: <span className="font-bold text-mint">{c.options[slide.correctIndex]}</span>
          </div>
        )}
      </div>
    );
  }

  if (myResponse) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-7 text-center">
        <div className="text-4xl">🤞</div>
        <div className="font-display text-xl font-extrabold text-white">Respuesta enviada</div>
        <div className="text-sm text-faint">Espera la revelación…</div>
      </div>
    );
  }

  if (timeUp) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-7 text-center">
        <div className="text-4xl">⏱</div>
        <div className="font-display text-xl font-extrabold text-white">¡Se acabó el tiempo!</div>
        <div className="text-sm text-faint">Espera la revelación en la pantalla grande.</div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-4 p-5">
      <div className="flex items-center justify-between">
        <div className="text-[12.5px] font-semibold text-faint">
          Pregunta {slide.order + 1} de {slide.total}
        </div>
        <CountdownBadge seconds={left} />
      </div>
      <div className="font-display text-xl font-bold leading-snug text-white">{c.question}</div>
      <div className="grid flex-1 grid-cols-2 content-stretch gap-2.5">
        {c.options.map((option, i) => {
          const style = optionStyle(i);
          return (
            <button
              key={i}
              disabled={submitting}
              onClick={() => onSubmit({ kind: "option", optionIndex: i })}
              className="flex min-h-24 items-center justify-center rounded-2xl p-3 text-center text-[15px] font-bold transition active:scale-95 disabled:opacity-60"
              style={{ background: style.bg, color: style.fg }}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const QuizSlideKit = { Editor, Presenter, Audience };
