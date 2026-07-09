import type { SlideConfig, SlideType } from "./types";

/** Initial config for a newly created slide (shared by every adapter). */
export function defaultConfig(type: SlideType): SlideConfig {
  switch (type) {
    case "content":
      return { title: "Nueva diapositiva", body: "" };
    case "poll":
      return { question: "Nueva encuesta", options: ["Opción 1", "Opción 2"] };
    case "quiz":
      return { question: "Nueva pregunta", options: ["Opción 1", "Opción 2"], correctIndex: 0, timeLimit: 20 };
    case "wordcloud":
      return { question: "Nueva nube de palabras", maxWords: 3 };
    case "rating":
      return { question: "Nueva escala", mode: "scale" };
  }
}
