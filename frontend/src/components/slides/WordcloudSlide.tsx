import { useState } from "react";
import type { WordcloudConfig } from "../../services";
import { inputClass } from "../ui";
import { wordFrequencies } from "./shared";
import type { SlideAudienceProps, SlideEditorProps, SlidePresenterProps } from "./slidekit";
import { WordCloudChart } from "./WordCloudChart";

function Editor({ config, onChange }: SlideEditorProps) {
  const c = config as WordcloudConfig;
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
        <span className="text-xs font-semibold text-muted">Palabras por participante</span>
        <select
          className={inputClass}
          value={c.maxWords}
          onChange={(e) => onChange({ ...c, maxWords: Number(e.target.value) })}
        >
          {[1, 2, 3].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function Presenter({ slide, responses }: SlidePresenterProps) {
  const c = slide.config as WordcloudConfig;
  const words = wordFrequencies(responses.filter((r) => r.slide === slide.id));
  return (
    <div className="flex h-full w-full flex-col items-center bg-ink p-[4%]">
      <div className="font-display text-center text-[clamp(22px,3vw,40px)] font-bold text-white">
        {c.question}
      </div>
      <div className="min-h-0 w-full flex-1">
        {words.length === 0 ? (
          <div className="flex h-full items-center justify-center text-[clamp(14px,1.5vw,20px)] text-faint">
            ☁️ Esperando las primeras palabras…
          </div>
        ) : (
          <WordCloudChart words={words} />
        )}
      </div>
    </div>
  );
}

function Audience({ slide, myResponse, submitting, onSubmit }: SlideAudienceProps) {
  const c = slide.config as WordcloudConfig;
  const [words, setWords] = useState<string[]>([]);
  const [draft, setDraft] = useState("");

  if (myResponse) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-7 text-center">
        <div className="text-4xl">☁️</div>
        <div className="font-display text-xl font-extrabold text-white">¡Palabras enviadas!</div>
        <div className="text-sm text-faint">Mira cómo crece la nube en la pantalla grande.</div>
      </div>
    );
  }

  const addDraft = () => {
    const word = draft.trim().slice(0, 30);
    if (!word || words.includes(word.toLowerCase()) || words.length >= c.maxWords) return;
    setWords([...words, word.toLowerCase()]);
    setDraft("");
  };

  return (
    <div className="flex flex-1 flex-col gap-4 p-5">
      <div className="font-display text-xl font-bold leading-snug text-white">{c.question}</div>
      <div className="text-[12.5px] text-faint">Hasta {c.maxWords} palabras · máx. 30 caracteres</div>
      <div className="flex gap-2">
        <input
          className="min-w-0 flex-1 rounded-xl border-[1.5px] border-primary bg-night-2 px-4 py-3 text-base font-semibold text-white outline-none placeholder:text-faint"
          placeholder="Escribe una palabra…"
          value={draft}
          maxLength={30}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addDraft()}
        />
        <button
          onClick={addDraft}
          disabled={words.length >= c.maxWords || !draft.trim()}
          className="rounded-xl bg-night-2 px-4 font-bold text-mint disabled:opacity-40"
        >
          +
        </button>
      </div>
      {words.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {words.map((word) => (
            <span
              key={word}
              className="flex items-center gap-2 rounded-full bg-night-2 px-3.5 py-1.5 text-sm font-semibold text-white"
            >
              {word}
              <button className="text-faint" onClick={() => setWords(words.filter((w) => w !== word))}>
                ✕
              </button>
            </span>
          ))}
        </div>
      )}
      <button
        disabled={words.length === 0 || submitting}
        onClick={() => onSubmit({ kind: "words", words })}
        className="mt-auto rounded-[14px] bg-primary py-4 text-base font-bold text-white active:scale-[.98] disabled:opacity-40"
      >
        Enviar {words.length > 0 ? `(${words.length})` : ""}
      </button>
    </div>
  );
}

export const WordcloudSlideKit = { Editor, Presenter, Audience };
