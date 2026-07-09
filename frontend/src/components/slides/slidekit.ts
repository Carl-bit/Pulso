import type { ComponentType } from "react";
import type {
  Participant,
  PublicSlide,
  ResponseAnswer,
  ResponseRecord,
  Session,
  Slide,
  SlideConfig,
  SlideType,
} from "../../services";

/** Right-panel form in the editor. */
export interface SlideEditorProps {
  config: SlideConfig;
  onChange: (config: SlideConfig) => void;
}

/** Projector view with live results. */
export interface SlidePresenterProps {
  slide: Slide;
  session: Session;
  responses: ResponseRecord[];
  participants: Participant[];
}

/** Mobile audience interaction. */
export interface SlideAudienceProps {
  slide: PublicSlide;
  session: Session;
  myResponse: ResponseRecord | null;
  submitting: boolean;
  onSubmit: (answer: ResponseAnswer) => void;
}

export interface SlideKit {
  type: SlideType;
  label: string;
  icon: string;
  /** Short badge shown on thumbnails ("QUIZ", "NUBE", ...). */
  badge: string;
  Editor: ComponentType<SlideEditorProps>;
  Presenter: ComponentType<SlidePresenterProps>;
  Audience: ComponentType<SlideAudienceProps>;
}
