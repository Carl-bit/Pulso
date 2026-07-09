import type { PollConfig } from "../../services";
import { inputClass } from "../ui";
import { OptionBars } from "./OptionBars";
import { OptionListEditor } from "./OptionListEditor";
import { countByOption, optionStyle } from "./shared";
import type { SlideAudienceProps, SlideEditorProps, SlidePresenterProps } from "./slidekit";

function Editor({ config, onChange }: SlideEditorProps) {
  const c = config as PollConfig;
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
      <OptionListEditor options={c.options} onChange={(options) => onChange({ ...c, options })} />
    </div>
  );
}

function Presenter({ slide, responses }: SlidePresenterProps) {
  const c = slide.config as PollConfig;
  const counts = countByOption(
    responses.filter((r) => r.slide === slide.id),
    c.options.length,
  );
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-[4%] bg-ink p-[5%]">
      <div className="font-display text-center text-[clamp(22px,3vw,40px)] font-bold text-white">
        {c.question}
      </div>
      <div className="w-[86%]">
        <OptionBars options={c.options} counts={counts} />
      </div>
    </div>
  );
}

function Audience({ slide, myResponse, submitting, onSubmit }: SlideAudienceProps) {
  const c = slide.config as PollConfig;
  if (myResponse) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-7 text-center">
        <div className="text-4xl">📊</div>
        <div className="font-display text-xl font-extrabold text-white">¡Respuesta enviada!</div>
        <div className="text-sm text-faint">Mira los resultados en la pantalla grande.</div>
      </div>
    );
  }
  return (
    <div className="flex flex-1 flex-col gap-4 p-5">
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

export const PollSlideKit = { Editor, Presenter, Audience };
