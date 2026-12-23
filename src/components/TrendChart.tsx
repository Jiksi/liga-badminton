"use client";

import React, { useState } from "react";

export interface TrendPoint {
  matchdayId: string;
  label: string;
  date: string;
  attended: boolean;
  attendancePts: number;
  matchPts: number;
  earnedPts: number;
  cumulativePts: number;
  wins: number;
  draws: number;
  losses: number;
  pointDiff: number;
}

export function TrendChart({ data }: { data: TrendPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-slate-300 text-sm text-slate-500 dark:border-slate-700">
        Belum ada data Matchday untuk grafik tren.
      </div>
    );
  }

  const width = 620;
  const height = 220;
  const padLeft = 36;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 38;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const maxCum = Math.max(5, ...data.map((d) => d.cumulativePts));
  const yTicks = 4;

  const getX = (idx: number) => {
    if (data.length === 1) return padLeft + chartW / 2;
    return padLeft + (idx / (data.length - 1)) * chartW;
  };
  const getY = (val: number) => padTop + chartH - (val / maxCum) * chartH;

  const linePath = data
    .map((d, i) => `${i === 0 ? "M" : "L"} ${getX(i)} ${getY(d.cumulativePts)}`)
    .join(" ");

  const areaPath = `${linePath} L ${getX(data.length - 1)} ${
    padTop + chartH
  } L ${getX(0)} ${padTop + chartH} Z`;

  const activePoint =
    hoveredIdx !== null ? data[hoveredIdx] : data[data.length - 1];

  return (
    <div className="space-y-3">
      {/* Interactive Summary Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-100/80 px-3.5 py-2 text-xs dark:bg-slate-900/70">
        <div className="font-semibold">
          <span className="text-emerald-500">{activePoint.label}</span>{" "}
          <span className="text-slate-500 dark:text-slate-400">
            ({activePoint.date})
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono tabular-score">
          <span>
            Kumulatif:{" "}
            <strong className="text-emerald-500">
              {activePoint.cumulativePts} pt
            </strong>
          </span>
          <span>
            Sesi ini:{" "}
            <strong className="text-amber-500">+{activePoint.earnedPts} pt</strong>{" "}
            <span className="text-slate-500">
              ({activePoint.attendancePts} hadir + {activePoint.matchPts} match)
            </span>
          </span>
          <span>
            {activePoint.wins}M-{activePoint.draws}S-{activePoint.losses}K
          </span>
        </div>
      </div>

      {/* SVG Chart */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-56 w-full min-w-[360px]"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid */}
          {Array.from({ length: yTicks + 1 }).map((_, idx) => {
            const val = Math.round((maxCum / yTicks) * idx);
            const y = getY(val);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-800"
                  strokeDasharray="4 4"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[10px]"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Area & Line */}
          <path d={areaPath} fill="url(#trendGrad)" />
          <path
            d={linePath}
            fill="none"
            stroke="#10b981"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Per-matchday earned bar indicator + dots */}
          {data.map((d, i) => {
            const x = getX(i);
            const y = getY(d.cumulativePts);
            const isHovered = hoveredIdx === i;
            return (
              <g
                key={d.matchdayId}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
                onClick={() => setHoveredIdx(i)}
              >
                {/* Invisible hit column */}
                <rect
                  x={x - 24}
                  y={padTop}
                  width={48}
                  height={chartH + 24}
                  fill="transparent"
                />

                {isHovered && (
                  <line
                    x1={x}
                    y1={padTop}
                    x2={x}
                    y2={padTop + chartH}
                    stroke="#10b981"
                    strokeOpacity="0.4"
                    strokeDasharray="3 3"
                  />
                )}

                <circle
                  cx={x}
                  cy={y}
                  r={isHovered ? 7 : 5}
                  fill={d.attended ? "#10b981" : "#64748b"}
                  stroke="#070c15"
                  strokeWidth="2.5"
                />

                <text
                  x={x}
                  y={y - 11}
                  textAnchor="middle"
                  className="fill-emerald-500 font-mono text-[10px] font-bold"
                >
                  {d.cumulativePts}
                </text>

                <text
                  x={x}
                  y={height - 16}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-semibold dark:fill-slate-400"
                >
                  {d.label}
                </text>
                <text
                  x={x}
                  y={height - 4}
                  textAnchor="middle"
                  className="fill-slate-400 text-[9px]"
                >
                  {d.date}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
