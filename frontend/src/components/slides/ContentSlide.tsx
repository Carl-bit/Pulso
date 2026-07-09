import type { ContentConfig } from "../../services";
import { inputClass } from "../ui";
import type { SlideAudienceProps, SlideEditorProps, SlidePresenterProps } from "./slidekit";

function Editor({ config, onChange }: SlideEditorProps) {
  const c = config as ContentConfig;
  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-muted">Título</span>
        <input
          className={inputClass}
          value={c.title}
          onChange={(e) => onChange({ ...c, title: e.target.value })}
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-muted">Cuerpo</span>
        <textarea
          className={`${inputClass} min-h-28 resize-y`}
          value={c.body}
          onChange={(e) => onChange({ ...c, body: e.target.value })}
        />
      </label>
    </div>
  );
}

/** Shared dark 16:9 stage used by editor preview and presenter view. */
export function ContentStage({ config, compact = false }: { config: ContentConfig; compact?: boolean }) {
  return (
    <div className="relative flex h-full w-full flex-col justify-center overflow-hidden bg-ink p-[7%]">
      <div className="absolute inset-y-0 left-0 w-[10px] bg-primary" />
      <div className="absolute inset-y-0 left-[10px] w-[6px] bg-mint" />
      <div
        className={`font-display font-extrabold tracking-tight text-white ${compact ? "text-2xl" : "text-[clamp(28px,4.5vw,56px)]"}`}
      >
        {config.title || "Sin título"}
      </div>
      {config.body && (
        <div className={`mt-4 max-w-[70%] leading-relaxed text-faint ${compact ? "text-sm" : "text-[clamp(14px,1.6vw,22px)]"}`}>
          {config.body}
        </div>
      )}
    </div>
  );
}

function Presenter({ slide }: SlidePresenterProps) {
  return <ContentStage config={slide.config as ContentConfig} />;
}

function Audience({ slide }: SlideAudienceProps) {
  const c = slide.config as ContentConfig;
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-7 text-center">
      <div className="font-display text-2xl font-extrabold text-white">{c.title}</div>
      <div className="text-[14.5px] leading-relaxed text-faint">
        Mira la pantalla grande. La siguiente pregunta aparecerá aquí.
      </div>
    </div>
  );
}

export const ContentSlideKit = { Editor, Presenter, Audience };
