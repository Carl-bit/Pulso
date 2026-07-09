import { Bar, BarChart, Cell, ResponsiveContainer, XAxis, YAxis } from "recharts";
import type { RatingConfig } from "../../services";
import { inputClass } from "../ui";
import { ratingStats } from "./shared";
import type { SlideAudienceProps, SlideEditorProps, SlidePresenterProps } from "./slidekit";

const maxFor = (mode: RatingConfig["mode"]) => (mode === "nps" ? 10 : 5);
const minFor = (mode: RatingConfig["mode"]) => (mode === "nps" ? 0 : 1);

function Editor({ config, onChange }: SlideEditorProps) {
  const c = config as RatingConfig;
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
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-muted">Tipo de escala</span>
        <select
          className={inputClass}
          value={c.mode}
          onChange={(e) => onChange({ ...c, mode: e.target.value as RatingConfig["mode"] })}
        >
          <option value="scale">Escala 1 a 5</option>
          <option value="nps">NPS (0 a 10)</option>
        </select>
      </label>
    </div>
  );
}

function Presenter({ slide, responses }: SlidePresenterProps) {
  const c = slide.config as RatingConfig;
  const max = maxFor(c.mode);
  const min = minFor(c.mode);
  const { dist, average, total } = ratingStats(
    responses.filter((r) => r.slide === slide.id),
    max,
  );
  const data = [];
  for (let v = min; v <= max; v += 1) data.push({ value: String(v), count: dist[v] });
  const barColor = (v: number) =>
    c.mode === "nps"
      ? v <= 6
        ? "#c95d63"
        : v <= 8
          ? "#e0a43c"
          : "#7cc4a0"
      : v <= 2
        ? "#3d4c5c"
        : v === 3
          ? "#5b9bd5"
          : v === 4
            ? "#7cc4a0"
            : "#2a6fdb";

  return (
    <div className="flex h-full w-full flex-col items-center gap-[3%] bg-ink p-[5%]">
      <div className="font-display text-center text-[clamp(22px,3vw,40px)] font-bold text-white">
        {c.question}
      </div>
      <div className="flex items-baseline gap-3">
        <span className="font-display text-[clamp(40px,6vw,84px)] font-extrabold text-mint">
          {total ? average.toFixed(1) : "–"}
        </span>
        <span className="text-[clamp(13px,1.4vw,18px)] text-faint">
          promedio · {total} respuestas
        </span>
      </div>
      <div className="min-h-0 w-[80%] flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
            <XAxis dataKey="value" stroke="#8fa1b3" tickLine={false} axisLine={false} />
            <YAxis hide allowDecimals={false} />
            <Bar dataKey="count" radius={[6, 6, 0, 0]} isAnimationActive={false}>
              {data.map((d) => (
                <Cell key={d.value} fill={barColor(Number(d.value))} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Audience({ slide, myResponse, submitting, onSubmit }: SlideAudienceProps) {
  const c = slide.config as RatingConfig;
  const max = maxFor(c.mode);
  const min = minFor(c.mode);

  if (myResponse) {
    const value = myResponse.answer.kind === "rating" ? myResponse.answer.value : null;
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-7 text-center">
        <div className="font-display text-5xl font-extrabold text-mint">{value}</div>
        <div className="font-display text-xl font-extrabold text-white">¡Gracias por tu opinión!</div>
        <div className="text-sm text-faint">El promedio se actualiza en la pantalla grande.</div>
      </div>
    );
  }

  const values = [];
  for (let v = min; v <= max; v += 1) values.push(v);

  return (
    <div className="flex flex-1 flex-col gap-5 p-5">
      <div className="font-display text-xl font-bold leading-snug text-white">{c.question}</div>
      {c.mode === "scale" ? (
        <div className="flex flex-1 items-center justify-center gap-3">
          {values.map((v) => (
            <button
              key={v}
              disabled={submitting}
              onClick={() => onSubmit({ kind: "rating", value: v })}
              className="flex size-14 items-center justify-center rounded-2xl bg-night-2 font-display text-xl font-extrabold text-white transition active:scale-90 hover:bg-primary disabled:opacity-50"
            >
              {v}
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-center gap-3">
          <div className="grid grid-cols-6 gap-2">
            {values.map((v) => (
              <button
                key={v}
                disabled={submitting}
                onClick={() => onSubmit({ kind: "rating", value: v })}
                className="flex h-14 items-center justify-center rounded-xl bg-night-2 font-display text-lg font-extrabold text-white transition active:scale-90 hover:bg-primary disabled:opacity-50"
              >
                {v}
              </button>
            ))}
          </div>
          <div className="flex justify-between text-[11.5px] text-faint">
            <span>Nada probable</span>
            <span>Muy probable</span>
          </div>
        </div>
      )}
    </div>
  );
}

export const RatingSlideKit = { Editor, Presenter, Audience };
