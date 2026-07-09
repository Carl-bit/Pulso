import type { Participant } from "../services";

const MEDAL = ["#f4c542", "#cfd8e0", "#d9a066"];
const ROW_H = 64;

/** Top-5 leaderboard; rows glide to their new rank via transform transitions. */
export function Leaderboard({ participants, highlightId }: { participants: Participant[]; highlightId?: string }) {
  const top = [...participants].sort((a, b) => b.score - a.score || a.created.localeCompare(b.created)).slice(0, 5);
  return (
    <div className="relative w-full" style={{ height: top.length * ROW_H }}>
      {top.map((p, rank) => (
        <div
          key={p.id}
          className="absolute inset-x-0 transition-transform duration-700 ease-out"
          style={{ transform: `translateY(${rank * ROW_H}px)` }}
        >
          <div
            className={`mx-auto flex items-center gap-4 rounded-2xl px-5 py-3.5 ${
              p.id === highlightId ? "bg-primary" : "bg-night-2"
            }`}
          >
            <div
              className="flex size-8 flex-none items-center justify-center rounded-full font-display text-sm font-extrabold"
              style={{
                background: rank < 3 ? MEDAL[rank] : "#3d4c5c",
                color: rank < 3 ? "#16232e" : "#8fa1b3",
              }}
            >
              {rank + 1}
            </div>
            <div className="flex-1 truncate text-[15px] font-bold text-white">
              {p.nickname}
              {p.id === highlightId && <span className="ml-2 text-[11px] font-semibold opacity-80">(tú)</span>}
            </div>
            <div className="font-display text-[15px] font-bold text-mint">
              {p.score.toLocaleString("es-CL")}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
