import React, { useEffect, useState } from 'react';
import { Tone, toneClasses, toneHex } from './tones';

export interface DonutSlice {
  label: string;
  value: number;
  tone: Tone;
  /** Primary formatted metric on the right of the legend, e.g. "68%" or "1,316". */
  primaryText: string;
  /** Secondary muted detail, e.g. "(968)" or "(92.1%)". */
  secondaryText?: string;
}

interface DonutChartProps {
  centerValue: string;
  centerLabel: string;
  slices: DonutSlice[];
  size?: number;
}

export const DonutChart: React.FC<DonutChartProps> = ({
  centerValue,
  centerLabel,
  slices,
  size = 114,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const strokeWidth = 17;
  const r = (size - strokeWidth - 6) / 2;
  const c = 2 * Math.PI * r;
  const total = slices.reduce((sum, s) => sum + s.value, 0) || 1;
  let acc = 0;

  const activeSlice = hoveredIdx !== null ? slices[hoveredIdx] : null;

  return (
    <div className="@container w-full min-w-0 overflow-hidden">
      <div className="flex flex-col @[265px]:flex-row items-center gap-3 w-full min-w-0">
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="animate-donut-spin overflow-visible"
            aria-hidden
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="#F1F5F9"
              strokeWidth={strokeWidth}
            />
            {slices.map((s, idx) => {
              const len = (s.value / total) * c;
              const dashOffset = -acc;
              acc += len;
              const isHovered = hoveredIdx === idx;
              const isDimmed = hoveredIdx !== null && !isHovered;
              return (
                <circle
                  key={s.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={toneHex[s.tone]}
                  strokeWidth={isHovered ? strokeWidth + 3 : strokeWidth}
                  strokeDasharray={`${mounted ? Math.max(len - 1.5, 1) : 0} ${c}`}
                  strokeDashoffset={dashOffset}
                  style={{
                    opacity: isDimmed ? 0.45 : 1,
                    transition:
                      'stroke-dasharray 820ms cubic-bezier(0.22, 1, 0.36, 1), stroke-width 200ms ease, opacity 200ms ease',
                  }}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-2">
            <span className="text-[15px] font-extrabold text-[#111C4E] leading-none tabular-nums transition-all duration-200">
              {activeSlice ? activeSlice.primaryText : centerValue}
            </span>
            <span className="text-[9.5px] font-medium text-slate-500 mt-1 truncate max-w-full transition-all duration-200">
              {activeSlice ? activeSlice.label : centerLabel}
            </span>
          </div>
        </div>

        <ul className="flex-1 min-w-0 w-full space-y-1 text-[11px]">
          {slices.length === 0 ? (
            <li className="text-slate-400 text-xs py-2 text-center @[265px]:text-left">
              No distribution data available yet.
            </li>
          ) : (
            slices.map((s, idx) => {
              const isHovered = hoveredIdx === idx;
              return (
                <li
                  key={s.label}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className={`flex items-center justify-between gap-1.5 px-1 py-1 rounded-lg min-w-0 transition-colors cursor-pointer ${
                    isHovered ? 'bg-slate-100/90' : 'hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden text-slate-700">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 transition-transform duration-200 ${
                        toneClasses[s.tone].dot
                      } ${isHovered ? 'scale-125' : ''}`}
                      aria-hidden
                    />
                    <span
                      title={s.label}
                      className={`truncate min-w-0 ${isHovered ? 'font-bold text-slate-900' : ''}`}
                    >
                      {s.label}
                    </span>
                  </span>
                  <span className="shrink-0 tabular-nums whitespace-nowrap text-right">
                    <span className="font-bold text-slate-800">{s.primaryText}</span>
                    {s.secondaryText && <span className="text-slate-400 ml-1">{s.secondaryText}</span>}
                  </span>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
};

export interface LineSeries {
  label: string;
  tone: Tone;
  values: number[];
  fill?: boolean;
}

interface LineChartProps {
  series: LineSeries[];
  xLabels: { index: number; label: string }[];
  yMax: number;
  ySteps?: number;
  height?: number;
  showLegend?: boolean;
  /** Optional callout pinned to a specific data index (e.g. Mar 15 on Dashboard). */
  callout?: {
    index: number;
    title: string;
    lines: { label: string; value: string; tone: Tone }[];
  };
}

export const LineChart: React.FC<LineChartProps> = ({
  series,
  xLabels,
  yMax,
  ySteps = 4,
  height = 175,
  showLegend = true,
  callout,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const count = series[0]?.values.length ?? 0;

  if (count === 0) {
    return (
      <div
        style={{ minHeight: height }}
        className="flex flex-col items-center justify-center rounded-xl bg-slate-50/70 border border-dashed border-slate-200 text-xs text-slate-400 font-medium px-4 text-center"
      >
        No activity recorded in this window yet.
      </div>
    );
  }

  const safeYMax = Math.max(1, yMax || 4);
  const W = 520;
  const H = height;
  const padL = 36;
  const padR = 12;
  const padT = 10;
  const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xAt = (i: number) => padL + (count <= 1 ? plotW / 2 : (i / (count - 1)) * plotW);
  const yAt = (v: number) => padT + plotH - (Math.min(Math.max(v, 0), safeYMax) / safeYMax) * plotH;

  const activeIndex = hoverIdx ?? callout?.index ?? null;

  const activeTooltip =
    hoverIdx !== null
      ? {
          index: hoverIdx,
          title:
            xLabels.find((xl) => xl.index === hoverIdx)?.label ?? `Point ${hoverIdx + 1}`,
          lines: series.map((s) => ({
            label: s.label,
            value: (s.values[hoverIdx] ?? 0).toLocaleString('en-US'),
            tone: s.tone,
          })),
        }
      : callout;

  return (
    <div>
      {showLegend && (
        <div className="flex flex-wrap items-center justify-center gap-4 mb-2 text-[11px] font-semibold text-slate-600">
          {series.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-full ${toneClasses[s.tone].dot}`} aria-hidden />
              {s.label}
            </span>
          ))}
        </div>
      )}

      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto overflow-visible select-none"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Horizontal grid lines & Y labels */}
          {Array.from({ length: ySteps + 1 }, (_, idx) => {
            const val = Math.round((safeYMax / ySteps) * idx);
            const y = yAt(val);
            return (
              <g key={idx}>
                <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#EEF2F6" strokeWidth="1" />
                <text
                  x={padL - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-400 text-[9.5px] font-medium"
                >
                  {val.toLocaleString('en-US')}
                </text>
              </g>
            );
          })}

          {/* Vertical guide on active/callout index */}
          {activeIndex !== null && (
            <line
              x1={xAt(activeIndex)}
              y1={padT}
              x2={xAt(activeIndex)}
              y2={padT + plotH}
              stroke="#60A5FA"
              strokeDasharray="3 3"
              strokeWidth="1.2"
            />
          )}

          {/* Series */}
          {series.map((s) => {
            if (s.values.length === 0) return null;
            const pts = s.values.map((v, i) => `${xAt(i)},${yAt(v)}`).join(' ');
            const area = `${padL},${padT + plotH} ${pts} ${xAt(s.values.length - 1)},${padT + plotH}`;
            const color = toneHex[s.tone];
            return (
              <g key={s.label}>
                {s.fill !== false && (
                  <polygon
                    points={area}
                    fill={color}
                    fillOpacity="0.12"
                    className="animate-area-fade"
                  />
                )}
                <polyline
                  fill="none"
                  stroke={color}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={pts}
                  pathLength={1}
                  className="animate-line-draw"
                />
                {s.values.map((v, i) => {
                  const isActive = activeIndex === i;
                  return (
                    <g key={i}>
                      {isActive && (
                        <circle
                          cx={xAt(i)}
                          cy={yAt(v)}
                          r="7"
                          fill={color}
                          fillOpacity="0.2"
                        />
                      )}
                      <circle
                        cx={xAt(i)}
                        cy={yAt(v)}
                        r={isActive ? 4 : 2.3}
                        fill={color}
                        stroke="#FFFFFF"
                        strokeWidth="1.2"
                        style={{ transition: 'r 150ms ease' }}
                      />
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* X labels */}
          {xLabels.map((xl) => (
            <text
              key={xl.index}
              x={xAt(xl.index)}
              y={H - 5}
              textAnchor="middle"
              className="fill-slate-500 text-[9.5px] font-medium"
            >
              {xl.label}
            </text>
          ))}

          {/* Invisible hover columns */}
          {Array.from({ length: count }, (_, i) => {
            const colW = plotW / count;
            return (
              <rect
                key={i}
                x={padL + i * colW - colW / 2}
                y={padT}
                width={colW}
                height={plotH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(i)}
              />
            );
          })}
        </svg>

        {activeTooltip && (
          <div
            style={{
              left: `${Math.min(Math.max((xAt(activeTooltip.index) / W) * 100, 20), 78)}%`,
            }}
            className="absolute top-2 -translate-x-1/2 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-xl shadow-md px-2.5 py-1.5 text-[10px] pointer-events-none transition-all duration-150"
          >
            <p className="font-bold text-slate-800 whitespace-nowrap">{activeTooltip.title}</p>
            {activeTooltip.lines.map((l) => (
              <p
                key={l.label}
                className="flex items-center gap-1.5 text-slate-600 whitespace-nowrap mt-0.5"
              >
                <span className={`w-1.5 h-1.5 rounded-full ${toneClasses[l.tone].dot}`} />
                <span>{l.label}:</span>
                <span className="font-bold text-slate-800">{l.value}</span>
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export interface BarGroup {
  category: string;
  values: number[];
}

interface GroupedBarChartProps {
  seriesLabels: { label: string; tone: Tone }[];
  groups: BarGroup[];
  yMax: number;
  ySteps?: number;
}

export const GroupedBarChart: React.FC<GroupedBarChartProps> = ({
  seriesLabels,
  groups,
  yMax,
  ySteps = 4,
}) => {
  const [hoveredGroup, setHoveredGroup] = useState<number | null>(null);
  const W = 480;
  const H = 185;
  const padL = 36;
  const padR = 10;
  const padT = 10;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const yAt = (v: number) => padT + plotH - (Math.min(v, yMax) / yMax) * plotH;

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center justify-center gap-4 mb-2 text-[11px] font-semibold text-slate-600">
        {seriesLabels.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-xs ${toneClasses[s.tone].dot}`} aria-hidden />
            {s.label}
          </span>
        ))}
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto"
        onMouseLeave={() => setHoveredGroup(null)}
      >
        {Array.from({ length: ySteps + 1 }, (_, idx) => {
          const val = Math.round((yMax / ySteps) * idx);
          const y = yAt(val);
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#EEF2F6" strokeWidth="1" />
              <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-slate-400 text-[9.5px]">
                {val.toLocaleString('en-US')}
              </text>
            </g>
          );
        })}
        {groups.map((g, gi) => {
          const slotW = plotW / groups.length;
          const barW = Math.min(11, (slotW - 14) / seriesLabels.length);
          const groupW = barW * seriesLabels.length + (seriesLabels.length - 1) * 2;
          const startX = padL + gi * slotW + (slotW - groupW) / 2;
          const isHovered = hoveredGroup === gi;
          return (
            <g
              key={g.category}
              onMouseEnter={() => setHoveredGroup(gi)}
              className="cursor-pointer"
            >
              {isHovered && (
                <rect
                  x={padL + gi * slotW + 2}
                  y={padT}
                  width={slotW - 4}
                  height={plotH}
                  rx="4"
                  fill="#F1F5F9"
                />
              )}
              {g.values.map((v, si) => {
                const y = yAt(v);
                const h = padT + plotH - y;
                const x = startX + si * (barW + 2);
                return (
                  <rect
                    key={si}
                    x={x}
                    y={y}
                    width={barW}
                    height={Math.max(h, 1)}
                    rx="2"
                    fill={toneHex[seriesLabels[si]!.tone]}
                    style={{ animationDelay: `${gi * 55 + si * 35}ms` }}
                    className="animate-bar-grow"
                  />
                );
              })}
              <text
                x={padL + gi * slotW + slotW / 2}
                y={H - 7}
                textAnchor="middle"
                className={`text-[9.5px] ${
                  isHovered ? 'fill-slate-900 font-bold' : 'fill-slate-500'
                }`}
              >
                {g.category}
              </text>
            </g>
          );
        })}
      </svg>

      {hoveredGroup !== null && groups[hoveredGroup] && (
        <div className="absolute top-7 right-2 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-xl shadow-md px-2.5 py-1.5 text-[10px] pointer-events-none">
          <p className="font-bold text-slate-800">{groups[hoveredGroup]!.category}</p>
          {seriesLabels.map((s, si) => (
            <p key={s.label} className="flex items-center gap-1.5 text-slate-600 mt-0.5">
              <span className={`w-1.5 h-1.5 rounded-full ${toneClasses[s.tone].dot}`} />
              <span>{s.label}:</span>
              <span className="font-bold text-slate-800">
                {(groups[hoveredGroup]!.values[si] ?? 0).toLocaleString('en-US')}
              </span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
};

interface ComboBarLineChartProps {
  items: { label: string; barValue: number; lineValue: number }[];
  barLabel: string;
  lineLabel: string;
}

export const ComboBarLineChart: React.FC<ComboBarLineChartProps> = ({
  items,
  barLabel,
  lineLabel,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const W = 500;
  const H = 195;
  const padL = 32;
  const padR = 36;
  const padT = 10;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const yAt = (pct: number) => padT + plotH - (Math.min(pct, 100) / 100) * plotH;
  const slotW = plotW / items.length;
  const cx = (i: number) => padL + i * slotW + slotW / 2;

  const linePts = items.map((it, i) => `${cx(i)},${yAt(it.lineValue)}`).join(' ');

  return (
    <div className="relative">
      <div className="flex items-center justify-center gap-4 mb-2 text-[11px] font-semibold text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600" aria-hidden />
          {barLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" aria-hidden />
          {lineLabel}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {[0, 20, 40, 60, 80, 100].map((v, idx) => {
          const y = yAt(v);
          const rightPct = idx * 25;
          return (
            <g key={v}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#EEF2F6" strokeWidth="1" />
              <text x={padL - 5} y={y + 3} textAnchor="end" className="fill-slate-400 text-[9px]">
                {v}
              </text>
              {rightPct <= 100 && (
                <text
                  x={W - padR + 5}
                  y={yAt(rightPct) + 3}
                  textAnchor="start"
                  className="fill-slate-400 text-[9px]"
                >
                  {rightPct}%
                </text>
              )}
            </g>
          );
        })}

        {items.map((it, i) => {
          const barW = 26;
          const y = yAt(it.barValue);
          const lines = it.label.split('\n');
          const isHovered = hoverIdx === i;
          return (
            <g
              key={it.label}
              onMouseEnter={() => setHoverIdx(i)}
              className="cursor-pointer"
            >
              <rect
                x={cx(i) - barW / 2}
                y={y}
                width={barW}
                height={padT + plotH - y}
                rx="3"
                fill={isHovered ? '#1D4ED8' : '#2563EB'}
                style={{ animationDelay: `${i * 70}ms` }}
                className="animate-bar-grow transition-colors"
              />
              {lines.map((ln, li) => (
                <text
                  key={li}
                  x={cx(i)}
                  y={H - 17 + li * 10}
                  textAnchor="middle"
                  className={`text-[8.5px] ${
                    isHovered ? 'fill-slate-900 font-bold' : 'fill-slate-500'
                  }`}
                >
                  {ln}
                </text>
              ))}
            </g>
          );
        })}

        <polyline
          fill="none"
          stroke="#10B981"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={linePts}
          pathLength={1}
          className="animate-line-draw pointer-events-none"
        />
        {items.map((it, i) => (
          <circle
            key={i}
            cx={cx(i)}
            cy={yAt(it.lineValue)}
            r={hoverIdx === i ? 4.5 : 3}
            fill="#10B981"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            className="pointer-events-none"
          />
        ))}
      </svg>

      {hoverIdx !== null && items[hoverIdx] && (
        <div className="absolute top-7 right-2 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-xl shadow-md px-2.5 py-1.5 text-[10px] pointer-events-none">
          <p className="font-bold text-slate-800">{items[hoverIdx]!.label.replace('\n', ' ')}</p>
          <p className="flex items-center gap-1.5 text-slate-600 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
            <span>{barLabel}:</span>
            <span className="font-bold text-slate-800">{items[hoverIdx]!.barValue}</span>
          </p>
          <p className="flex items-center gap-1.5 text-slate-600 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>{lineLabel}:</span>
            <span className="font-bold text-slate-800">{items[hoverIdx]!.lineValue}%</span>
          </p>
        </div>
      )}
    </div>
  );
};
