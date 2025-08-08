import React from "react";

function formatNumber(n: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(n);
}

export default function EtgChart({
  width = 800,
  height = 300,
  data,
  thresholds = [500, 100],
  margin = { top: 20, right: 20, bottom: 30, left: 50 },
}: {
  width?: number;
  height?: number;
  data: { time: Date; hoursSinceEnd: number; etgNgMl: number; isTest?: boolean }[];
  thresholds?: number[];
  margin?: { top: number; right: number; bottom: number; left: number };
}) {
  if (!data || data.length === 0) return null;

  const xs = data.map((d) => d.hoursSinceEnd);
  const ys = data.map((d) => d.etgNgMl);
  const xMin = Math.min(0, ...xs);
  const xMax = Math.max(...xs);
  const yMax = Math.max(...ys, ...thresholds) * 1.1;

  const w = width - margin.left - margin.right;
  const h = height - margin.top - margin.bottom;

  const xScale = (x: number) => margin.left + ((x - xMin) / (xMax - xMin || 1)) * w;
  const yScale = (y: number) => margin.top + (1 - y / (yMax || 1)) * h;

  const path = data.map((d, i) => `${i ? "L" : "M"} ${xScale(d.hoursSinceEnd)} ${yScale(d.etgNgMl)}`).join(" ");

  const xTicks: number[] = [];
  const tickCount = 6;
  for (let i = 0; i <= tickCount; i++) xTicks.push(xMin + (i * (xMax - xMin)) / tickCount);

  return (
    <svg width={width} height={height} className="bg-white border rounded">
      <g>
        <line x1={margin.left} y1={height - margin.bottom} x2={width - margin.right} y2={height - margin.bottom} stroke="#888" />
        <line x1={margin.left} y1={margin.top} x2={margin.left} y2={height - margin.bottom} stroke="#888" />

        {xTicks.map((t, i) => (
          <g key={i}>
            <line x1={xScale(t)} y1={height - margin.bottom} x2={xScale(t)} y2={height - margin.bottom + 6} stroke="#888" />
            <text x={xScale(t)} y={height - margin.bottom + 18} textAnchor="middle" fontSize="10">{formatNumber(t)}h</text>
          </g>
        ))}

        {[0, ...thresholds, yMax].map((t, i) => (
          <g key={i}>
            <line x1={margin.left - 6} y1={yScale(t)} x2={margin.left} y2={yScale(t)} stroke="#888" />
            <text x={margin.left - 8} y={yScale(t) + 3} textAnchor="end" fontSize="10">{formatNumber(t)}</text>
          </g>
        ))}
      </g>

      {thresholds.map((thr, i) => (
        <g key={thr}>
          <line x1={margin.left} y1={yScale(thr)} x2={width - margin.right} y2={yScale(thr)} stroke={i === 0 ? "#d9534f" : "#f0ad4e"} strokeDasharray="4,3" />
          <text x={width - margin.right - 4} y={yScale(thr) - 4} textAnchor="end" fontSize="10" fill={i === 0 ? "#d9534f" : "#f0ad4e"}>{thr} ng/mL</text>
        </g>
      ))}

      <path d={path} fill="none" stroke="#007bff" strokeWidth="2" />

      {data.map((d, i) => (
        <g key={i}>
          <circle cx={xScale(d.hoursSinceEnd)} cy={yScale(d.etgNgMl)} r={d.isTest ? 4 : 3} fill={d.isTest ? "#28a745" : "#007bff"} />
        </g>
      ))}

      <text x={width / 2} y={height - 5} textAnchor="middle" fontSize="11">Hours since end of drinking</text>
      <text x={15} y={height / 2} textAnchor="middle" fontSize="11" transform={`rotate(-90 15 ${height / 2})`}>Estimated EtG (ng/mL)</text>
    </svg>
  );
}
