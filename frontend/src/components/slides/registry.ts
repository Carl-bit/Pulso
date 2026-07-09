import type { SlideType } from "../../services";
import { ContentSlideKit } from "./ContentSlide";
import { PollSlideKit } from "./PollSlide";
import { QuizSlideKit } from "./QuizSlide";
import { RatingSlideKit } from "./RatingSlide";
import type { SlideKit } from "./slidekit";
import { WordcloudSlideKit } from "./WordcloudSlide";

/** One component per slide type, rendered dynamically from this map. */
export const slideRegistry: Record<SlideType, SlideKit> = {
  content: { type: "content", label: "Contenido", icon: "▤", badge: "", ...ContentSlideKit },
  poll: { type: "poll", label: "Encuesta", icon: "📊", badge: "ENCUESTA", ...PollSlideKit },
  quiz: { type: "quiz", label: "Quiz", icon: "🟦", badge: "QUIZ", ...QuizSlideKit },
  wordcloud: { type: "wordcloud", label: "Nube de palabras", icon: "☁️", badge: "NUBE", ...WordcloudSlideKit },
  rating: { type: "rating", label: "Escala", icon: "📏", badge: "ESCALA", ...RatingSlideKit },
};

export const SLIDE_TYPES = Object.values(slideRegistry);
