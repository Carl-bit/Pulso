import { useEffect, useState } from "react";
import { secondsLeft } from "./shared";

/** Ticking countdown derived from the session's slideStartedAt (server time). */
export function useCountdown(slideStartedAt: string | null, timeLimit: number): number {
  const [left, setLeft] = useState(() => secondsLeft(slideStartedAt, timeLimit));

  useEffect(() => {
    setLeft(secondsLeft(slideStartedAt, timeLimit));
    const timer = setInterval(() => {
      setLeft(secondsLeft(slideStartedAt, timeLimit));
    }, 250);
    return () => clearInterval(timer);
  }, [slideStartedAt, timeLimit]);

  return left;
}
