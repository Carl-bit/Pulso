import { inputClass } from "../ui";
import { optionStyle } from "./shared";

export function OptionListEditor({
  options,
  onChange,
  correctIndex,
  onCorrectChange,
}: {
  options: string[];
  onChange: (options: string[]) => void;
  /** Provided only for quiz: enables the "correct answer" radio column. */
  correctIndex?: number;
  onCorrectChange?: (index: number) => void;
}) {
  const isQuiz = onCorrectChange !== undefined;
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-semibold text-muted">
        Opciones{isQuiz ? " (marca la correcta)" : ""}
      </span>
      {options.map((option, i) => (
        <div key={i} className="flex items-center gap-2">
          {isQuiz && (
            <input
              type="radio"
              name="correct-option"
              className="size-4 accent-success"
              checked={correctIndex === i}
              onChange={() => onCorrectChange(i)}
              title="Respuesta correcta"
            />
          )}
          <span className="size-3 flex-none rounded" style={{ background: optionStyle(i).bg }} />
          <input
            className={`${inputClass} py-2`}
            value={option}
            onChange={(e) => {
              const next = [...options];
              next[i] = e.target.value;
              onChange(next);
            }}
          />
          <button
            className="px-1 text-faint hover:text-rose disabled:opacity-30"
            disabled={options.length <= 2}
            onClick={() => {
              const next = options.filter((_, idx) => idx !== i);
              onChange(next);
              if (isQuiz && correctIndex !== undefined && correctIndex >= next.length) {
                onCorrectChange(0);
              }
            }}
            title="Eliminar opción"
          >
            ✕
          </button>
        </div>
      ))}
      <button
        className="self-start text-[13px] font-semibold text-primary hover:text-primary-deep disabled:opacity-40"
        disabled={options.length >= 6}
        onClick={() => onChange([...options, `Opción ${options.length + 1}`])}
      >
        + Añadir opción
      </button>
    </div>
  );
}
