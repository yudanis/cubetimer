"use client";

import { useMemo, useState } from "react";
import {
  buildProgressSeries,
  formatTime,
  type ProgressPoint,
  type Solve,
} from "@cubetimer/shared";

const RANGES = [
  { label: "20", value: 20 },
  { label: "50", value: 50 },
  { label: "All", value: null },
] as const;

type RangeValue = (typeof RANGES)[number]["value"];

const WIDTH = 760;
const HEIGHT = 280;
const PAD_LEFT = 68;
const PAD_RIGHT = 18;
const PAD_TOP = 18;
const PAD_BOTTOM = 38;

interface ProgressChartProps {
  solves: Solve[];
  label: string;
}

function formatDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function ProgressChart({ solves, label }: ProgressChartProps) {
  const [range, setRange] = useState<RangeValue>(50);

  const series = useMemo(() => {
    const chronological = [...solves].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt),
    );
    const selected =
      range === null ? chronological : chronological.slice(-range);
    return buildProgressSeries(selected);
  }, [solves, range]);

  const chartValues = series
    .flatMap((point) => [point.timeMs, point.ao5Ms, point.pbMs])
    .filter((value): value is number => typeof value === "number");
  const hasData = series.length > 0 && chartValues.length > 0;

  const header = (
    <div className="progressHeader">
      <div>
        <span className="label">Progress</span>
        <h2>{label} trend</h2>
      </div>
      <div className="progressRanges" role="group" aria-label="Progress range">
        {RANGES.map((option) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={range === option.value}
            onClick={() => setRange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );

  if (!hasData) {
    return (
      <section className="progress">
        {header}
        <p className="progressEmpty">
          Complete a {label} solve to start tracking progress.
        </p>
      </section>
    );
  }

  const rawMin = Math.min(...chartValues);
  const rawMax = Math.max(...chartValues);
  const valueSpan = rawMax - rawMin;
  const padding =
    valueSpan > 0 ? valueSpan * 0.08 : Math.max(rawMax * 0.05, 500);
  const yMin = Math.max(0, rawMin - padding);
  const yMax = rawMax + padding;
  const ySpan = yMax - yMin || 1;
  const plotWidth = WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = HEIGHT - PAD_TOP - PAD_BOTTOM;

  const xAt = (index: number): number =>
    series.length === 1
      ? PAD_LEFT + plotWidth / 2
      : PAD_LEFT + (index / (series.length - 1)) * plotWidth;
  const yAt = (value: number): number =>
    PAD_TOP + (1 - (value - yMin) / ySpan) * plotHeight;

  const linePath = (
    selector: (point: ProgressPoint) => number | "DNF" | null,
  ): string => {
    let path = "";
    let drawing = false;

    series.forEach((point, index) => {
      const value = selector(point);
      if (typeof value !== "number") {
        drawing = false;
        return;
      }
      path += `${drawing ? "L" : "M"}${xAt(index).toFixed(1)},${yAt(value).toFixed(1)} `;
      drawing = true;
    });

    return path.trim();
  };

  const pbStepPath = (): string => {
    let path = "";
    let started = false;

    series.forEach((point, index) => {
      if (typeof point.pbMs !== "number") {
        return;
      }
      const x = xAt(index).toFixed(1);
      const y = yAt(point.pbMs).toFixed(1);
      path += started ? `H${x} V${y} ` : `M${x},${y} `;
      started = true;
    });

    return path.trim();
  };

  const ticks = Array.from(
    { length: 4 },
    (_, index) => yMin + ((yMax - yMin) * index) / 3,
  );
  const ao5Path = linePath((point) => point.ao5Ms);
  const pbPath = pbStepPath();
  const dotRadius =
    series.length > 100 ? 1.8 : series.length > 50 ? 2.4 : 3.2;
  const firstPoint = series[0];
  const lastPoint = series[series.length - 1];
  const hasDnf = series.some((point) => point.timeMs === null);

  return (
    <section className="progress">
      {header}

      <div className="progressLegend" aria-hidden="true">
        <span className="legendItem">
          <span className="legendDot" />
          Solve
        </span>
        <span className="legendItem">
          <span className="legendLine ao5" />
          Rolling Ao5
        </span>
        <span className="legendItem">
          <span className="legendLine pb" />
          PB
        </span>
        {hasDnf ? <span className="legendNote">DNFs omitted</span> : null}
      </div>

      <svg
        className="progressChart"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`${label} progress graph showing ${series.length} solves`}
      >
        {ticks.map((tick, index) => (
          <g key={index}>
            <line
              className="gridLine"
              x1={PAD_LEFT}
              x2={WIDTH - PAD_RIGHT}
              y1={yAt(tick)}
              y2={yAt(tick)}
            />
            <text
              className="axisText"
              x={PAD_LEFT - 8}
              y={yAt(tick) + 4}
              textAnchor="end"
            >
              {formatTime(tick)}
            </text>
          </g>
        ))}

        <text
          className="axisText"
          x={PAD_LEFT}
          y={HEIGHT - 10}
          textAnchor="start"
        >
          #{firstPoint?.index ?? 1}
        </text>
        <text
          className="axisText"
          x={WIDTH - PAD_RIGHT}
          y={HEIGHT - 10}
          textAnchor="end"
        >
          #{lastPoint?.index ?? series.length}
        </text>

        {pbPath ? <path className="pbLine" d={pbPath} /> : null}
        {ao5Path ? <path className="ao5Line" d={ao5Path} /> : null}

        {series.map((point, index) => {
          if (typeof point.timeMs !== "number") {
            return null;
          }
          return (
            <circle
              key={point.id}
              className="rawPoint"
              cx={xAt(index)}
              cy={yAt(point.timeMs)}
              r={dotRadius}
            >
              <title>{`Solve #${point.index}: ${formatTime(point.timeMs)}`}</title>
            </circle>
          );
        })}
      </svg>

      <div className="progressMeta">
        <span>{firstPoint ? formatDay(firstPoint.createdAt) : "-"}</span>
        <span>{series.length} solves shown</span>
        <span>{lastPoint ? formatDay(lastPoint.createdAt) : "-"}</span>
      </div>
    </section>
  );
}
