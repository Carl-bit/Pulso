import { useEffect, useRef, useState } from "react";
import cloud from "d3-cloud";

interface PlacedWord {
  text: string;
  size: number;
  x: number;
  y: number;
  color: string;
}

const CLOUD_COLORS = ["#7cc4a0", "#5b9bd5", "#ffffff", "#e0a43c", "#8fa1b3"];

export function WordCloudChart({ words }: { words: { text: string; count: number }[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [placed, setPlaced] = useState<PlacedWord[]>([]);
  const [box, setBox] = useState({ w: 600, h: 340 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      setBox({ w: el.clientWidth, h: el.clientHeight });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!words.length || box.w === 0) {
      setPlaced([]);
      return;
    }
    const max = words[0].count;
    const layout = cloud()
      .size([box.w, box.h])
      .words(words.slice(0, 40).map((w) => ({ text: w.text, count: w.count })))
      .padding(6)
      .rotate(0)
      .font("Sora")
      .fontWeight(700)
      .fontSize((d) => {
        const count = (d as { count: number }).count;
        return 16 + (count / max) * Math.min(52, box.h / 6);
      })
      .on("end", (out) => {
        setPlaced(
          out.map((d, i) => ({
            text: d.text ?? "",
            size: d.size ?? 16,
            x: d.x ?? 0,
            y: d.y ?? 0,
            color: CLOUD_COLORS[i % CLOUD_COLORS.length],
          })),
        );
      });
    layout.start();
    return () => {
      layout.stop();
    };
  }, [words, box]);

  return (
    <div ref={containerRef} className="h-full w-full">
      <svg width={box.w} height={box.h}>
        <g transform={`translate(${box.w / 2},${box.h / 2})`}>
          {placed.map((w) => (
            <text
              key={w.text}
              textAnchor="middle"
              transform={`translate(${w.x},${w.y})`}
              className="transition-all duration-500"
              style={{
                fontFamily: "Sora, sans-serif",
                fontWeight: 700,
                fontSize: w.size,
                fill: w.color,
              }}
            >
              {w.text}
            </text>
          ))}
        </g>
      </svg>
    </div>
  );
}
