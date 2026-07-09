import type { Presentation, Slide, User } from "../types";

// Official seed data: these fixtures will also populate DEV once the real
// backend exists (Fase 2).

export const FIXTURE_USER: User = {
  id: "user_vicente",
  email: "vicente@pulso.app",
  name: "Vicente Cisternas",
};

const NOW = Date.now();
const daysAgo = (d: number) => new Date(NOW - d * 86_400_000).toISOString();

export const FIXTURE_PRESENTATIONS: Presentation[] = [
  {
    id: "pres_celula",
    owner: FIXTURE_USER.id,
    title: "La célula y sus organelos",
    description: "Biología · 2°B — Unidad 3. Objetivo: identificar organelos y su función.",
    created: daysAgo(21),
    updated: daysAgo(1),
  },
  {
    id: "pres_seguridad",
    owner: FIXTURE_USER.id,
    title: "Inducción de seguridad 2026",
    description: "Capacitación de ingreso: normas, EPP y reporte de incidentes.",
    created: daysAgo(40),
    updated: daysAgo(4),
  },
];

export const FIXTURE_SLIDES: Slide[] = [
  // --- La celula y sus organelos ---
  {
    id: "sl_cel_1",
    presentation: "pres_celula",
    order: 0,
    type: "content",
    config: {
      title: "La célula y sus organelos",
      body: "Biología · 2°B — Unidad 3. Objetivo: identificar organelos y su función.",
    },
  },
  {
    id: "sl_cel_2",
    presentation: "pres_celula",
    order: 1,
    type: "wordcloud",
    config: { question: "¿Qué palabra asocias a 'célula'?", maxWords: 3 },
  },
  {
    id: "sl_cel_3",
    presentation: "pres_celula",
    order: 2,
    type: "content",
    config: {
      title: "Organelos principales",
      body: "Núcleo, mitocondria, ribosomas, retículo endoplasmático y lisosomas.",
    },
  },
  {
    id: "sl_cel_4",
    presentation: "pres_celula",
    order: 3,
    type: "quiz",
    config: {
      question: "¿Qué organelo produce la energía de la célula?",
      options: ["Mitocondria", "Ribosoma", "Núcleo", "Lisosoma"],
      correctIndex: 0,
      timeLimit: 20,
    },
  },
  {
    id: "sl_cel_5",
    presentation: "pres_celula",
    order: 4,
    type: "poll",
    config: {
      question: "¿Qué tema repasamos la próxima clase?",
      options: ["Fotosíntesis", "División celular", "Tejidos", "Repaso general"],
    },
  },
  {
    id: "sl_cel_6",
    presentation: "pres_celula",
    order: 5,
    type: "rating",
    config: { question: "¿Qué tan claro quedó el tema de hoy?", mode: "scale" },
  },
  // --- Induccion de seguridad 2026 ---
  {
    id: "sl_seg_1",
    presentation: "pres_seguridad",
    order: 0,
    type: "content",
    config: {
      title: "Inducción de seguridad 2026",
      body: "Bienvenida al equipo. Hoy: normas básicas, EPP y cómo reportar incidentes.",
    },
  },
  {
    id: "sl_seg_2",
    presentation: "pres_seguridad",
    order: 1,
    type: "poll",
    config: {
      question: "¿Tu área tiene riesgos visibles hoy?",
      options: ["Sí, varios", "Alguno puntual", "Ninguno", "No estoy seguro"],
    },
  },
  {
    id: "sl_seg_3",
    presentation: "pres_seguridad",
    order: 2,
    type: "quiz",
    config: {
      question: "¿Cuándo es obligatorio el casco en bodega?",
      options: ["Siempre", "Solo con grúas operando", "Solo visitas", "Nunca"],
      correctIndex: 0,
      timeLimit: 15,
    },
  },
  {
    id: "sl_seg_4",
    presentation: "pres_seguridad",
    order: 3,
    type: "wordcloud",
    config: { question: "¿Cómo mejoramos la inducción?", maxWords: 3 },
  },
  {
    id: "sl_seg_5",
    presentation: "pres_seguridad",
    order: 4,
    type: "rating",
    config: { question: "¿Recomendarías esta capacitación?", mode: "nps" },
  },
];

/** Simulated audience members that join and answer during a live session. */
export const BOT_NICKNAMES = [
  "Camila R.",
  "Diego M.",
  "Antonia V.",
  "Matías F.",
  "Josefa C.",
  "Benjamín S.",
  "Valentina P.",
  "Tomás A.",
  "Isidora L.",
  "Lucas H.",
];

export const BOT_WORDS = [
  "vida",
  "organelos",
  "microscopio",
  "energía",
  "núcleo",
  "biología",
  "mitocondria",
  "membrana",
  "aprender",
  "equipo",
  "cuidado",
  "prevención",
];
