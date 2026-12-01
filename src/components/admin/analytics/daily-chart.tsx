"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { formatCount, formatDay, formatLongDay } from "./format";

/**
 * Views per day — one series, so no legend: the title names it.
 *
 * Built to the house chart spec: bars capped at 24px with a 4px rounded data
 * end and a square baseline, a 2px surface gap between neighbours, hairline
 * gridlines, values in text colours (never the bar colour). Hover or arrow-key
 * focus on any day shows its numbers; the same numbers sit in the table under
 * the chart, so nothing is hover-only.
 */

const BAR = "#b8562e"; // validated: lightness band, chroma floor, ≥3:1 on white
const H = 220;
const PAD = { top: 12, right: 8, bottom: 26, left: 40 };
const GAP = 2;

type Day = { day: string; views: number; visitors: number };

function niceStep(max: number) {
  const rough = Math.max(1, max) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const unit = rough / power;
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * power;
}

/** A path for a bar with a rounded top and a square foot on the baseline. */
function barPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(4, w / 2, h);
  const base = y + h;
  return `M${x},${base}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${base}Z`;
}

export default function DailyChart({ days, label = "Views per day" }: { days: Day[]; label?: string }) {
  const [active, setActive] = useState<number | null>(null);
  // Drawn at the frame's real pixel width so axis text stays 11px at any size.
  const [W, setW] = useState(960);
  const frameRef = useRef<HTMLDivElement>(null);
  const tableId = useId();

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(([entry]) => {
      setW(Math.max(320, Math.round(entry.contentRect.width)));
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const geometry = useMemo(() => {
    const max = Math.max(0, ...days.map((d) => d.views));
    const step = niceStep(max);
    const top = Math.max(step, Math.ceil(max / step) * step);
    const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
    const plotW = W - PAD.left - PAD.right;
    const plotH = H - PAD.top - PAD.bottom;
    const slot = plotW / Math.max(1, days.length);
    const barW = Math.max(1, Math.min(24, slot - GAP));
    const y = (v: number) => PAD.top + plotH - (v / top) * plotH;
    // Label roughly one day per 110px along the bottom.
    const every = Math.max(1, Math.ceil(days.length / Math.max(2, Math.floor(plotW / 110))));
    return { ticks, slot, barW, y, every };
  }, [days, W]);

  const { ticks, slot, barW, y, every } = geometry;
  const current = active !== null ? days[active] : null;
  const total = days.reduce((sum, d) => sum + d.views, 0);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!days.length) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const delta = event.key === "ArrowRight" ? 1 : -1;
      setActive((i) => Math.min(days.length - 1, Math.max(0, (i ?? days.length - 1) + (i === null ? 0 : delta))));
    } else if (event.key === "Escape") {
      setActive(null);
    }
  };

  // Tooltip position as a share of the frame width, kept inside the edges.
  const tipLeft =
    active !== null ? Math.min(88, Math.max(12, ((PAD.left + slot * (active + 0.5)) / W) * 100)) : 0;

  return (
    <div>
      <div
        ref={frameRef}
        role="img"
        tabIndex={0}
        aria-label={`${label}: ${formatCount(total)} views over ${days.length} days. Use the arrow keys to read each day.`}
        aria-describedby={tableId}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
        onPointerLeave={() => setActive(null)}
        className="relative rounded-lg focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:outline-none"
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" aria-hidden>
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={W - PAD.right}
                y1={y(tick)}
                y2={y(tick)}
                stroke="#ececec"
                strokeWidth={1}
                shapeRendering="crispEdges"
              />
              <text
                x={PAD.left - 8}
                y={y(tick)}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-neutral-400 text-[11px]"
              >
                {formatCount(tick)}
              </text>
            </g>
          ))}

          {days.map((d, i) => {
            const x = PAD.left + slot * i + (slot - barW) / 2;
            const top = y(d.views);
            const height = y(0) - top;
            const dimmed = active !== null && active !== i;
            return (
              <g key={d.day}>
                {height > 0 ? (
                  <path
                    d={barPath(x, top, barW, height)}
                    fill={BAR}
                    opacity={dimmed ? 0.45 : 1}
                    style={{ transition: "opacity 150ms ease" }}
                  />
                ) : null}
                {/* The whole column is the hit target, not just the painted bar. */}
                <rect
                  x={PAD.left + slot * i}
                  y={PAD.top}
                  width={slot}
                  height={y(0) - PAD.top}
                  fill="transparent"
                  onPointerEnter={() => setActive(i)}
                  onPointerDown={() => setActive(i)}
                />
                {i % every === 0 ||
                (i === days.length - 1 && i % every >= Math.ceil(every / 2)) ? (
                  <text
                    x={PAD.left + slot * (i + 0.5)}
                    y={H - 8}
                    textAnchor="middle"
                    className="fill-neutral-400 text-[11px]"
                  >
                    {formatDay(d.day)}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>

        {current ? (
          <div
            className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg border border-neutral-200 bg-white px-3 py-2 shadow-sm"
            style={{ left: `${tipLeft}%` }}
          >
            <p className="text-sm font-bold text-neutral-900 tabular-nums">
              {formatCount(current.views)} {current.views === 1 ? "view" : "views"}
            </p>
            <p className="text-xs text-neutral-500 tabular-nums">
              {formatCount(current.visitors)} {current.visitors === 1 ? "visitor" : "visitors"}
            </p>
            <p className="mt-0.5 text-[11px] text-neutral-400">{formatLongDay(current.day)}</p>
          </div>
        ) : null}
      </div>

      <details className="mt-3 text-xs text-neutral-500">
        <summary className="cursor-pointer select-none font-semibold text-neutral-600 hover:text-neutral-900">
          Show as table
        </summary>
        <table id={tableId} className="mt-3 w-full max-w-sm text-left tabular-nums">
          <thead>
            <tr className="text-neutral-500">
              <th className="py-1 font-semibold">Day (UTC)</th>
              <th className="py-1 text-right font-semibold">Views</th>
              <th className="py-1 text-right font-semibold">Visitors</th>
            </tr>
          </thead>
          <tbody>
            {[...days].reverse().map((d) => (
              <tr key={d.day} className="border-t border-neutral-100 text-neutral-700">
                <td className="py-1">{formatLongDay(d.day)}</td>
                <td className="py-1 text-right">{formatCount(d.views)}</td>
                <td className="py-1 text-right">{formatCount(d.visitors)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
