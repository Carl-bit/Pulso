// Domain types + DataProvider interface. Components and stores consume ONLY
// this interface (via useServices()), never the PocketBase SDK directly.

export type SlideType = "content" | "poll" | "quiz" | "wordcloud" | "rating";

export interface ContentConfig {
  title: string;
  body: string;
}

export interface PollConfig {
  question: string;
  options: string[];
}

export interface QuizConfig {
  question: string;
  options: string[];
  /** Index in options. NEVER sent to the audience before reveal. */
  correctIndex: number;
  /** Seconds. */
  timeLimit: number;
}

export interface WordcloudConfig {
  question: string;
  /** Max submissions per participant. */
  maxWords: number;
}

export interface RatingConfig {
  question: string;
  /** "scale" is 1-5, "nps" is 0-10. */
  mode: "scale" | "nps";
}

export type SlideConfig =
  | ContentConfig
  | PollConfig
  | QuizConfig
  | WordcloudConfig
  | RatingConfig;

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface Presentation {
  id: string;
  owner: string;
  title: string;
  description: string;
  created: string;
  updated: string;
}

export interface Slide {
  id: string;
  presentation: string;
  order: number;
  type: SlideType;
  config: SlideConfig;
}

/**
 * Audience-facing slide: for quiz slides, correctIndex is stripped until the
 * presenter reveals (mirrors the future GET /api/pulso/slide-public hook).
 */
export interface PublicSlide {
  id: string;
  type: SlideType;
  order: number;
  total: number;
  config: SlideConfig;
  /** Present only after reveal, for quiz slides. */
  correctIndex?: number;
}

export type SessionStatus = "lobby" | "active" | "ended";

export interface Session {
  id: string;
  presentation: string;
  code: string;
  status: SessionStatus;
  currentSlide: string | null;
  acceptingResponses: boolean;
  slideStartedAt: string | null;
  /**
   * Quiz reveal flag for the current slide. Mock-only for now: Fase 3 must
   * decide how this lands in the PB schema (field or derived signal).
   */
  revealed: boolean;
  created: string;
}

export interface Participant {
  id: string;
  session: string;
  nickname: string;
  score: number;
  created: string;
}

export type ResponseAnswer =
  | { kind: "option"; optionIndex: number }
  | { kind: "words"; words: string[] }
  | { kind: "rating"; value: number };

export interface ResponseRecord {
  id: string;
  session: string;
  slide: string;
  participant: string;
  answer: ResponseAnswer;
  isCorrect: boolean | null;
  points: number;
  created: string;
}

// ---------------------------------------------------------------------------
// Subscriptions: callback-based, mirroring PocketBase SSE semantics.
// The stream complements, never replaces, the fetch: consumers must refetch
// state on (re)connect.
// ---------------------------------------------------------------------------

export type Unsubscribe = () => void;

export type ConnectionStatus = "connected" | "reconnecting";

export interface SubscribeOptions {
  /** Fired on connect/reconnect transitions; refetch state on "connected". */
  onStatus?: (status: ConnectionStatus) => void;
}

export type RecordEvent<T> = { action: "create" | "update" | "delete"; record: T };

// ---------------------------------------------------------------------------

export interface DataProvider {
  // Auth (presenters only; the audience never has an account)
  login(email: string, password: string): Promise<User>;
  register(name: string, email: string, password: string): Promise<User>;
  logout(): Promise<void>;
  currentUser(): User | null;

  // Presentations (owner CRUD)
  listPresentations(): Promise<Presentation[]>;
  getPresentation(id: string): Promise<Presentation>;
  createPresentation(data: { title: string; description?: string }): Promise<Presentation>;
  updatePresentation(id: string, patch: Partial<Pick<Presentation, "title" | "description">>): Promise<Presentation>;
  duplicatePresentation(id: string): Promise<Presentation>;
  deletePresentation(id: string): Promise<void>;

  // Slides
  listSlides(presentationId: string): Promise<Slide[]>;
  createSlide(presentationId: string, type: SlideType, afterOrder?: number): Promise<Slide>;
  updateSlide(id: string, patch: { config?: SlideConfig }): Promise<Slide>;
  deleteSlide(id: string): Promise<void>;
  duplicateSlide(id: string): Promise<Slide>;
  reorderSlides(presentationId: string, orderedIds: string[]): Promise<Slide[]>;

  // Sessions (presenter side)
  createSession(presentationId: string): Promise<Session>;
  getSession(id: string): Promise<Session>;
  startSession(id: string): Promise<Session>;
  setCurrentSlide(id: string, slideId: string): Promise<Session>;
  setAcceptingResponses(id: string, accepting: boolean): Promise<Session>;
  revealAnswer(id: string): Promise<Session>;
  endSession(id: string): Promise<Session>;
  /** Sessions of a presentation, newest first (dashboard metadata). */
  listSessions(presentationId: string): Promise<Session[]>;

  // Audience
  getSessionByCode(code: string): Promise<Session>;
  joinSession(code: string, nickname: string): Promise<Participant>;
  /** Sanitized current slide for the audience (no quiz answer pre-reveal). */
  getPublicSlide(sessionId: string): Promise<PublicSlide | null>;
  submitResponse(data: {
    sessionId: string;
    slideId: string;
    participantId: string;
    answer: ResponseAnswer;
  }): Promise<ResponseRecord>;

  // Shared reads
  listParticipants(sessionId: string): Promise<Participant[]>;
  listResponses(sessionId: string, slideId?: string): Promise<ResponseRecord[]>;

  // Realtime
  subscribeSession(sessionId: string, cb: (e: RecordEvent<Session>) => void, opts?: SubscribeOptions): Unsubscribe;
  subscribeResponses(sessionId: string, cb: (e: RecordEvent<ResponseRecord>) => void, opts?: SubscribeOptions): Unsubscribe;
  subscribeParticipants(sessionId: string, cb: (e: RecordEvent<Participant>) => void, opts?: SubscribeOptions): Unsubscribe;
}
