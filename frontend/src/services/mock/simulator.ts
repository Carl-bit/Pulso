import type { Participant, QuizConfig, ResponseAnswer, Session, Slide } from "../types";
import { mockDb, newId } from "./db";
import { BOT_NICKNAMES, BOT_WORDS } from "./fixtures";

// Simulated audience: runs in the presenter's tab for sessions created there.
// Bots join the lobby every 1.5-3s and answer the current slide every 1-3s.

const MAX_BOTS = 8;

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

function computeQuizPoints(config: QuizConfig, session: Session): number {
  const startedAt = session.slideStartedAt ? new Date(session.slideStartedAt).getTime() : Date.now();
  const elapsed = (Date.now() - startedAt) / 1000;
  const remaining = Math.max(0, config.timeLimit - elapsed);
  // Base 1000 scaled by speed: floor 500 for a correct answer at the buzzer.
  return Math.round(1000 * (0.5 + 0.5 * (remaining / config.timeLimit)));
}

function botAnswer(slide: Slide, session: Session): { answer: ResponseAnswer; isCorrect: boolean | null; points: number } | null {
  switch (slide.type) {
    case "poll": {
      const config = slide.config as { options: string[] };
      return {
        answer: { kind: "option", optionIndex: Math.floor(Math.random() * config.options.length) },
        isCorrect: null,
        points: 0,
      };
    }
    case "quiz": {
      const config = slide.config as QuizConfig;
      // Bots lean correct (~65%) so the reveal chart looks plausible.
      const correct = Math.random() < 0.65;
      const wrong = () => {
        const others = config.options.map((_, i) => i).filter((i) => i !== config.correctIndex);
        return pick(others);
      };
      const optionIndex = correct ? config.correctIndex : wrong();
      const isCorrect = optionIndex === config.correctIndex;
      return {
        answer: { kind: "option", optionIndex },
        isCorrect,
        points: isCorrect ? computeQuizPoints(config, session) : 0,
      };
    }
    case "wordcloud": {
      const count = 1 + Math.floor(Math.random() * 2);
      const words = Array.from({ length: count }, () => pick(BOT_WORDS));
      return { answer: { kind: "words", words: [...new Set(words)] }, isCorrect: null, points: 0 };
    }
    case "rating": {
      const config = slide.config as { mode: "scale" | "nps" };
      const value =
        config.mode === "nps"
          ? Math.min(10, Math.max(0, Math.round(rand(5, 11))))
          : Math.min(5, Math.max(1, Math.round(rand(2.6, 5.4))));
      return { answer: { kind: "rating", value }, isCorrect: null, points: 0 };
    }
    default:
      return null; // content slides take no responses
  }
}

export class SessionSimulator {
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private stopped = false;
  private sessionId: string;

  constructor(sessionId: string) {
    this.sessionId = sessionId;
    this.scheduleJoin();
    this.scheduleAnswer();
  }

  stop() {
    this.stopped = true;
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
  }

  private later(ms: number, fn: () => void) {
    const t = setTimeout(() => {
      this.timers.delete(t);
      if (!this.stopped) fn();
    }, ms);
    this.timers.add(t);
  }

  private session(): Session | undefined {
    return mockDb.find("sessions", this.sessionId) as Session | undefined;
  }

  private bots(): Participant[] {
    return (mockDb.get("participants") as Participant[]).filter(
      (p) => p.session === this.sessionId && p.id.startsWith("bot_"),
    );
  }

  private scheduleJoin() {
    this.later(rand(1500, 3000), () => {
      const session = this.session();
      if (session && session.status !== "ended") {
        const bots = this.bots();
        if (bots.length < MAX_BOTS) {
          const nickname = BOT_NICKNAMES[bots.length % BOT_NICKNAMES.length];
          mockDb.insert("participants", {
            id: newId("bot"),
            session: this.sessionId,
            nickname,
            score: 0,
            created: new Date().toISOString(),
          });
        }
      }
      if (!this.stopped && (!session || session.status !== "ended")) this.scheduleJoin();
    });
  }

  private scheduleAnswer() {
    this.later(rand(1000, 3000), () => {
      const session = this.session();
      if (!session || session.status === "ended") return;
      if (session.status === "active" && session.acceptingResponses && session.currentSlide) {
        const slide = mockDb.find("slides", session.currentSlide) as Slide | undefined;
        if (slide && slide.type !== "content") {
          const responses = mockDb.get("responses");
          const pending = this.bots().filter(
            (b) => !responses.some((r) => r.slide === slide.id && r.participant === b.id),
          );
          if (pending.length > 0) {
            const bot = pick(pending);
            const result = botAnswer(slide, session);
            if (result) {
              mockDb.insert("responses", {
                id: newId("resp"),
                session: this.sessionId,
                slide: slide.id,
                participant: bot.id,
                answer: result.answer,
                isCorrect: result.isCorrect,
                points: result.points,
                created: new Date().toISOString(),
              });
              if (result.points > 0) {
                mockDb.update("participants", bot.id, { score: bot.score + result.points });
              }
            }
          }
        }
      }
      this.scheduleAnswer();
    });
  }
}
