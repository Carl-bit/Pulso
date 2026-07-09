import type {
  DataProvider,
  Participant,
  Presentation,
  PublicSlide,
  QuizConfig,
  RecordEvent,
  ResponseAnswer,
  ResponseRecord,
  Session,
  Slide,
  SlideConfig,
  SlideType,
  SubscribeOptions,
  Unsubscribe,
  User,
} from "../types";
import { defaultConfig } from "../defaults";
import { mockDb, newId, type ChangeEvent, type Collection } from "./db";
import { FIXTURE_USER } from "./fixtures";
import { SessionSimulator } from "./simulator";

const AUTH_KEY = "pulso_mock_auth";

// Tunable via .env.development to exercise error states in the UI (0 = off).
const ERROR_RATE = Number(import.meta.env.VITE_MOCK_ERROR_RATE ?? 0);
const SIMULATE_RECONNECTS = ERROR_RATE > 0;

const rand = (min: number, max: number) => min + Math.random() * (max - min);

const delay = () => new Promise((r) => setTimeout(r, rand(100, 400)));

async function simulate(op: string): Promise<void> {
  await delay();
  if (Math.random() < ERROR_RATE) {
    throw new Error(`Fallo simulado de red (${op}). Intenta de nuevo.`);
  }
}

const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // no 0/O/1/I

function generateCode(): string {
  let code = "";
  do {
    code = Array.from({ length: 6 }, () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]).join("");
  } while ((mockDb.get("sessions") as Session[]).some((s) => s.code === code && s.status !== "ended"));
  return code;
}

function computeQuizPoints(config: QuizConfig, session: Session): number {
  const startedAt = session.slideStartedAt ? new Date(session.slideStartedAt).getTime() : Date.now();
  const remaining = Math.max(0, config.timeLimit - (Date.now() - startedAt) / 1000);
  return Math.round(1000 * (0.5 + 0.5 * (remaining / config.timeLimit)));
}

export class MockProvider implements DataProvider {
  private simulators = new Map<string, SessionSimulator>();

  // --- Auth (accepts any credentials) ---

  async login(email: string, _password: string): Promise<User> {
    await simulate("login");
    const user: User = email.toLowerCase() === FIXTURE_USER.email
      ? FIXTURE_USER
      : { id: "user_" + email.toLowerCase(), email, name: email.split("@")[0] };
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
    return user;
  }

  async register(name: string, email: string, _password: string): Promise<User> {
    await simulate("register");
    const user: User = { id: newId("user"), email, name };
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
    return user;
  }

  async logout(): Promise<void> {
    await delay();
    localStorage.removeItem(AUTH_KEY);
  }

  currentUser(): User | null {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }

  private requireUser(): User {
    const user = this.currentUser();
    if (!user) throw new Error("No autenticado");
    return user;
  }

  // --- Presentations ---

  async listPresentations(): Promise<Presentation[]> {
    await simulate("listPresentations");
    const user = this.requireUser();
    return (mockDb.get("presentations") as Presentation[])
      .filter((p) => p.owner === user.id || p.owner === FIXTURE_USER.id)
      .sort((a, b) => b.updated.localeCompare(a.updated));
  }

  async getPresentation(id: string): Promise<Presentation> {
    await simulate("getPresentation");
    const p = mockDb.find("presentations", id) as Presentation | undefined;
    if (!p) throw new Error("Presentación no encontrada");
    return p;
  }

  async createPresentation(data: { title: string; description?: string }): Promise<Presentation> {
    await simulate("createPresentation");
    const user = this.requireUser();
    const now = new Date().toISOString();
    const presentation: Presentation = {
      id: newId("pres"),
      owner: user.id,
      title: data.title,
      description: data.description ?? "",
      created: now,
      updated: now,
    };
    mockDb.insert("presentations", presentation);
    // Start with a title slide so the editor never opens empty.
    mockDb.insert("slides", {
      id: newId("sl"),
      presentation: presentation.id,
      order: 0,
      type: "content",
      config: { title: data.title, body: data.description ?? "" },
    });
    return presentation;
  }

  async updatePresentation(
    id: string,
    patch: Partial<Pick<Presentation, "title" | "description">>,
  ): Promise<Presentation> {
    await simulate("updatePresentation");
    return mockDb.update("presentations", id, { ...patch, updated: new Date().toISOString() }) as Presentation;
  }

  async duplicatePresentation(id: string): Promise<Presentation> {
    await simulate("duplicatePresentation");
    const original = await this.getPresentation(id);
    const now = new Date().toISOString();
    const copy: Presentation = {
      ...original,
      id: newId("pres"),
      title: `${original.title} (copia)`,
      created: now,
      updated: now,
    };
    mockDb.insert("presentations", copy);
    const slides = (mockDb.get("slides") as Slide[]).filter((s) => s.presentation === id);
    for (const slide of slides) {
      mockDb.insert("slides", { ...structuredClone(slide), id: newId("sl"), presentation: copy.id });
    }
    return copy;
  }

  async deletePresentation(id: string): Promise<void> {
    await simulate("deletePresentation");
    for (const slide of (mockDb.get("slides") as Slide[]).filter((s) => s.presentation === id)) {
      mockDb.remove("slides", slide.id);
    }
    mockDb.remove("presentations", id);
  }

  // --- Slides ---

  async listSlides(presentationId: string): Promise<Slide[]> {
    await simulate("listSlides");
    return (mockDb.get("slides") as Slide[])
      .filter((s) => s.presentation === presentationId)
      .sort((a, b) => a.order - b.order);
  }

  async createSlide(presentationId: string, type: SlideType, afterOrder?: number): Promise<Slide> {
    await simulate("createSlide");
    const siblings = (mockDb.get("slides") as Slide[])
      .filter((s) => s.presentation === presentationId)
      .sort((a, b) => a.order - b.order);
    const insertAt = afterOrder === undefined ? siblings.length : afterOrder + 1;
    const slide: Slide = {
      id: newId("sl"),
      presentation: presentationId,
      order: insertAt,
      type,
      config: defaultConfig(type),
    };
    for (const s of siblings.filter((s) => s.order >= insertAt)) {
      mockDb.update("slides", s.id, { order: s.order + 1 });
    }
    mockDb.insert("slides", slide);
    return slide;
  }

  async updateSlide(id: string, patch: { config?: SlideConfig }): Promise<Slide> {
    await simulate("updateSlide");
    return mockDb.update("slides", id, patch) as Slide;
  }

  async deleteSlide(id: string): Promise<void> {
    await simulate("deleteSlide");
    mockDb.remove("slides", id);
  }

  async duplicateSlide(id: string): Promise<Slide> {
    await simulate("duplicateSlide");
    const original = mockDb.find("slides", id) as Slide | undefined;
    if (!original) throw new Error("Diapositiva no encontrada");
    const copy: Slide = { ...structuredClone(original), id: newId("sl"), order: original.order + 1 };
    const siblings = (mockDb.get("slides") as Slide[]).filter(
      (s) => s.presentation === original.presentation && s.order > original.order,
    );
    for (const s of siblings) mockDb.update("slides", s.id, { order: s.order + 1 });
    mockDb.insert("slides", copy);
    return copy;
  }

  async reorderSlides(presentationId: string, orderedIds: string[]): Promise<Slide[]> {
    await simulate("reorderSlides");
    orderedIds.forEach((id, index) => {
      mockDb.update("slides", id, { order: index });
    });
    return this.listSlides(presentationId);
  }

  // --- Sessions (presenter) ---

  async createSession(presentationId: string): Promise<Session> {
    await simulate("createSession");
    const session: Session = {
      id: newId("sess"),
      presentation: presentationId,
      code: generateCode(),
      status: "lobby",
      currentSlide: null,
      acceptingResponses: false,
      slideStartedAt: null,
      revealed: false,
      created: new Date().toISOString(),
    };
    mockDb.insert("sessions", session);
    // Simulated audience lives in the presenter's tab.
    this.simulators.set(session.id, new SessionSimulator(session.id));
    return session;
  }

  async getSession(id: string): Promise<Session> {
    await simulate("getSession");
    const session = mockDb.find("sessions", id) as Session | undefined;
    if (!session) throw new Error("Sesión no encontrada");
    return session;
  }

  async startSession(id: string): Promise<Session> {
    await simulate("startSession");
    const slides = await this.listSlides((await this.getSession(id)).presentation);
    const first = slides[0];
    if (!first) throw new Error("La presentación no tiene diapositivas");
    return mockDb.update("sessions", id, {
      status: "active",
      currentSlide: first.id,
      acceptingResponses: first.type !== "content",
      slideStartedAt: new Date().toISOString(),
      revealed: false,
    }) as Session;
  }

  async setCurrentSlide(id: string, slideId: string): Promise<Session> {
    await simulate("setCurrentSlide");
    const slide = mockDb.find("slides", slideId) as Slide | undefined;
    return mockDb.update("sessions", id, {
      currentSlide: slideId,
      acceptingResponses: !!slide && slide.type !== "content",
      slideStartedAt: new Date().toISOString(),
      revealed: false,
    }) as Session;
  }

  async setAcceptingResponses(id: string, accepting: boolean): Promise<Session> {
    await simulate("setAcceptingResponses");
    return mockDb.update("sessions", id, { acceptingResponses: accepting }) as Session;
  }

  async revealAnswer(id: string): Promise<Session> {
    await simulate("revealAnswer");
    return mockDb.update("sessions", id, { revealed: true, acceptingResponses: false }) as Session;
  }

  async endSession(id: string): Promise<Session> {
    await simulate("endSession");
    this.simulators.get(id)?.stop();
    this.simulators.delete(id);
    return mockDb.update("sessions", id, { status: "ended", acceptingResponses: false }) as Session;
  }

  async listSessions(presentationId: string): Promise<Session[]> {
    await simulate("listSessions");
    return (mockDb.get("sessions") as Session[])
      .filter((s) => s.presentation === presentationId)
      .sort((a, b) => b.created.localeCompare(a.created));
  }

  // --- Audience ---

  async getSessionByCode(code: string): Promise<Session> {
    await simulate("getSessionByCode");
    const normalized = code.trim().toUpperCase();
    const session = (mockDb.get("sessions") as Session[]).find(
      (s) => s.code === normalized && s.status !== "ended",
    );
    if (!session) throw new Error("Código inválido o sesión finalizada");
    return session;
  }

  async joinSession(code: string, nickname: string): Promise<Participant> {
    const session = await this.getSessionByCode(code);
    const participant: Participant = {
      id: newId("part"),
      session: session.id,
      nickname: nickname.trim(),
      score: 0,
      created: new Date().toISOString(),
    };
    mockDb.insert("participants", participant);
    return participant;
  }

  async getPublicSlide(sessionId: string): Promise<PublicSlide | null> {
    await simulate("getPublicSlide");
    const session = mockDb.find("sessions", sessionId) as Session | undefined;
    if (!session?.currentSlide) return null;
    const slide = mockDb.find("slides", session.currentSlide) as Slide | undefined;
    if (!slide) return null;
    const total = (mockDb.get("slides") as Slide[]).filter((s) => s.presentation === session.presentation).length;
    const publicSlide: PublicSlide = {
      id: slide.id,
      type: slide.type,
      order: slide.order,
      total,
      config: structuredClone(slide.config),
    };
    if (slide.type === "quiz") {
      // The correct answer NEVER travels to the audience before reveal.
      const { correctIndex, ...safe } = publicSlide.config as QuizConfig;
      publicSlide.config = safe as SlideConfig;
      if (session.revealed) publicSlide.correctIndex = correctIndex;
    }
    return publicSlide;
  }

  async submitResponse(data: {
    sessionId: string;
    slideId: string;
    participantId: string;
    answer: ResponseAnswer;
  }): Promise<ResponseRecord> {
    await simulate("submitResponse");
    // Same validations the pb_hooks will enforce server-side (Fase 3).
    const session = mockDb.find("sessions", data.sessionId) as Session | undefined;
    if (!session || session.status !== "active") throw new Error("La sesión no está activa");
    if (session.currentSlide !== data.slideId) throw new Error("La diapositiva ya cambió");
    if (!session.acceptingResponses) throw new Error("Las respuestas están cerradas");
    const already = (mockDb.get("responses") as ResponseRecord[]).some(
      (r) => r.slide === data.slideId && r.participant === data.participantId,
    );
    if (already) throw new Error("Ya respondiste esta pregunta");

    const slide = mockDb.find("slides", data.slideId) as Slide | undefined;
    if (!slide) throw new Error("Diapositiva no encontrada");

    let isCorrect: boolean | null = null;
    let points = 0;
    if (slide.type === "quiz" && data.answer.kind === "option") {
      const config = slide.config as QuizConfig;
      isCorrect = data.answer.optionIndex === config.correctIndex;
      points = isCorrect ? computeQuizPoints(config, session) : 0;
    }

    const record: ResponseRecord = {
      id: newId("resp"),
      session: data.sessionId,
      slide: data.slideId,
      participant: data.participantId,
      answer: data.answer,
      isCorrect,
      points,
      created: new Date().toISOString(),
    };
    mockDb.insert("responses", record);
    if (points > 0) {
      const participant = mockDb.find("participants", data.participantId) as Participant | undefined;
      if (participant) mockDb.update("participants", participant.id, { score: participant.score + points });
    }
    return record;
  }

  // --- Shared reads ---

  async listParticipants(sessionId: string): Promise<Participant[]> {
    await simulate("listParticipants");
    return (mockDb.get("participants") as Participant[])
      .filter((p) => p.session === sessionId)
      .sort((a, b) => a.created.localeCompare(b.created));
  }

  async listResponses(sessionId: string, slideId?: string): Promise<ResponseRecord[]> {
    await simulate("listResponses");
    return (mockDb.get("responses") as ResponseRecord[]).filter(
      (r) => r.session === sessionId && (!slideId || r.slide === slideId),
    );
  }

  // --- Realtime (same callback interface as the pb adapter) ---

  private subscribe<T>(
    collection: Collection,
    match: (record: T) => boolean,
    cb: (e: RecordEvent<T>) => void,
    opts?: SubscribeOptions,
  ): Unsubscribe {
    const off = mockDb.onChange((e: ChangeEvent) => {
      if (e.collection === collection && match(e.record as T)) {
        cb({ action: e.action, record: e.record as T });
      }
    });
    opts?.onStatus?.("connected");

    // Occasionally drop and restore the fake stream so the UI exercises its
    // "reconnecting + refetch" path (PB cuts SSE at 5/30 min in real life).
    let blip: ReturnType<typeof setInterval> | undefined;
    if (SIMULATE_RECONNECTS && opts?.onStatus) {
      blip = setInterval(() => {
        if (Math.random() < 0.2) {
          opts.onStatus?.("reconnecting");
          setTimeout(() => opts.onStatus?.("connected"), rand(800, 2000));
        }
      }, 40_000);
    }
    return () => {
      off();
      if (blip) clearInterval(blip);
    };
  }

  subscribeSession(sessionId: string, cb: (e: RecordEvent<Session>) => void, opts?: SubscribeOptions): Unsubscribe {
    return this.subscribe<Session>("sessions", (s) => s.id === sessionId, cb, opts);
  }

  subscribeResponses(
    sessionId: string,
    cb: (e: RecordEvent<ResponseRecord>) => void,
    opts?: SubscribeOptions,
  ): Unsubscribe {
    return this.subscribe<ResponseRecord>("responses", (r) => r.session === sessionId, cb, opts);
  }

  subscribeParticipants(
    sessionId: string,
    cb: (e: RecordEvent<Participant>) => void,
    opts?: SubscribeOptions,
  ): Unsubscribe {
    return this.subscribe<Participant>("participants", (p) => p.session === sessionId, cb, opts);
  }
}
