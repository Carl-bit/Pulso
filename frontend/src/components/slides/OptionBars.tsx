import { optionStyle } from "./shared";

/**
 * Live horizontal bars for poll/quiz results on the projector view.
 * revealIndex highlights the correct option and dims the rest.
 */
export function OptionBars({
  options,
  counts,
  revealIndex,
}: {
  options: string[];
  counts: number[];
  revealIndex?: number;
}) {
  const total = counts.reduce((a, b) => a + b, 0);
  return (
    <div className="flex w-full flex-col gap-3">
      {options.map((option, i) => {
        const pct = total ? Math.round((counts[i] / total) * 100) : 0;
        const revealed = revealIndex !== undefined;
        const isCorrect = revealed && i === revealIndex;
        const style = optionStyle(i);
        return (
          <div key={i} className="flex items-center gap-4">
            <div
              className={`w-[26%] truncate text-right text-[clamp(13px,1.5vw,19px)] font-semibold ${
                revealed && !isCorrect ? "text-night-3" : "text-white"
              }`}
            >
              {option} {isCorrect && <span className="text-mint">✓</span>}
            </div>
            <div className="h-[clamp(18px,2.6vw,34px)] flex-1 overflow-hidden rounded-lg bg-white/10">
              <div
                className="h-full rounded-lg transition-all duration-500"
                style={{
                  width: `${pct}%`,
                  background: revealed ? (isCorrect ? "#7cc4a0" : "#3d4c5c") : style.bg,
                }}
              />
            </div>
            <div className="w-20 text-[clamp(13px,1.5vw,19px)] font-bold text-faint">
              {counts[i]} · {pct}%
            </div>
          </div>
        );
      })}
    </div>
  );
}
