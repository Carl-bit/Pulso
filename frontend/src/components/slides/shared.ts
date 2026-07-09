import type { ResponseRecord } from "../../services";

/** Answer option palette (design system: blue / mint / amber / rose ...). */
export const OPTION_STYLES = [
  { bg: "#2a6fdb", fg: "#ffffff" },
  { bg: "#7cc4a0", fg: "#103121" },
  { bg: "#e0a43c", fg: "#3a2a08" },
  { bg: "#c95d63", fg: "#ffffff" },
  { bg: "#5b9bd5", fg: "#ffffff" },
  { bg: "#7a4fd0", fg: "#ffffff" },
];

export const optionStyle = (i: number) => OPTION_STYLES[i % OPTION_STYLES.length];

export function countByOption(responses: ResponseRecord[], optionCount: number): number[] {
  const counts = Array.from({ length: optionCount }, () => 0);
  for (const r of responses) {
    if (r.answer.kind === "option" && r.answer.optionIndex < optionCount) {
      counts[r.answer.optionIndex] += 1;
    }
  }
  return counts;
}

export function wordFrequencies(responses: ResponseRecord[]): { text: string; count: number }[] {
  const freq = new Map<string, number>();
  for (const r of responses) {
    if (r.answer.kind === "words") {
      for (const raw of r.answer.words) {
        const word = raw.trim().toLowerCase();
        if (word) freq.set(word, (freq.get(word) ?? 0) + 1);
      }
    }
  }
  return [...freq.entries()]
    .map(([text, count]) => ({ text, count }))
    .sort((a, b) => b.count - a.count);
}

export function ratingStats(responses: ResponseRecord[], max: number) {
  const dist = Array.from({ length: max + 1 }, () => 0); // index = value (0..max)
  let sum = 0;
  let n = 0;
  for (const r of responses) {
    if (r.answer.kind === "rating" && r.answer.value >= 0 && r.answer.value <= max) {
      dist[r.answer.value] += 1;
      sum += r.answer.value;
      n += 1;
    }
  }
  return { dist, average: n ? sum / n : 0, total: n };
}

/** Seconds left for a timed slide, given the session's slideStartedAt. */
export function secondsLeft(slideStartedAt: string | null, timeLimit: number): number {
  if (!slideStartedAt) return timeLimit;
  const elapsed = (Date.now() - new Date(slideStartedAt).getTime()) / 1000;
  return Math.max(0, Math.ceil(timeLimit - elapsed));
}
