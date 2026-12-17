import type { CSSProperties } from 'react';
import type { NectaExamResult, GpaTrendDirection } from '@/lib/necta';
import { gpaTrend, latestResult, totalCandidates } from '@/lib/necta';

/**
 * Presentational NECTA performance summary for a school profile.
 *
 * Renders a compact raw-SVG line chart of centre GPA by year (the visual axis
 * is inverted so a falling GPA — which is good — rises on screen), a legend of
 * the exam types present, the latest GPA with a division breakdown, and an
 * improved/declined/stable label. Data is passed in already parsed; no DB or
 * network access happens here. A visually hidden table carries the same
 * numbers for text browsers and screen readers.
 *
 * Colour palette: burgundy #5c0632, gold #c8a45c, ink #2a0a1a,
 * paper #fdf9fb, rose-line #ecd8e1.
 */

type Props = {
  schoolName: string;
  results: NectaExamResult[];
  compact?: boolean;
};

const C = {
  burgundy: '#5c0632',
  gold: '#c8a45c',
  goldSoft: '#f7e9cd',
  ink: '#2a0a1a',
  paper: '#fdf9fb',
  line: '#ecd8e1',
  muted: '#6d4b5c',
} as const;

const TYPE_LABEL: Record<string, string> = {
  csee: 'CSEE · Form 4',
  acsee: 'ACSEE · Form 6',
};

const TREND_TEXT: Record<GpaTrendDirection, string> = {
  improved: 'Improved',
  declined: 'Declined',
  stable: 'Stable',
  unknown: 'Not enough data',
};

const TREND_GLYPH: Record<GpaTrendDirection, string> = {
  improved: '↑',
  declined: '↓',
  stable: '→',
  unknown: '·',
};

const srOnly: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

function typeLabel(type: string): string {
  return TYPE_LABEL[type] ?? type.toUpperCase();
}

export function NectaTrend({ schoolName, results, compact = false }: Props) {
  if (results.length === 0) return null;

  const points = results.filter(
    (r): r is NectaExamResult & { gpa: number } => r.gpa !== null,
  );
  const latest = latestResult(results);
  const trend = gpaTrend(results);
  const types = [...new Set(results.map((r) => r.type))].sort();

  const width = compact ? 300 : 440;
  const height = compact ? 100 : 140;
  const padL = 38;
  const padR = 14;
  const padT = 12;
  const padB = compact ? 20 : 24;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  let min = 0;
  let max = 1;
  if (points.length > 0) {
    const values = points.map((p) => p.gpa);
    min = Math.min(...values);
    max = Math.max(...values);
    if (max - min < 0.2) {
      const mid = (max + min) / 2;
      min = mid - 0.25;
      max = mid + 0.25;
    } else {
      min -= 0.1;
      max += 0.1;
    }
  }

  // Lower GPA ⇒ smaller y ⇒ drawn higher. That is the intended inversion.
  const yOf = (gpa: number) => padT + ((gpa - min) / (max - min)) * plotH;
  const xOf = (i: number) =>
    points.length <= 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW;

  const gridGpas =
    points.length > 0 ? [max, (max + min) / 2, min] : [];

  const polyline = points.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.gpa).toFixed(1)}`).join(' ');
  const showEvery = points.length > 6 ? Math.ceil(points.length / 6) : 1;
  const deltaText =
    trend.delta === null ? null : `${trend.delta > 0 ? '+' : ''}${trend.delta.toFixed(2)}`;

  const chartSummary =
    points.length > 0
      ? `${schoolName} NECTA GPA by year: ${points
          .map((p) => `${p.year} ${p.gpa.toFixed(2)}`)
          .join(', ')}. Lower GPA is better. Trend: ${TREND_TEXT[trend.direction]}.`
      : `${schoolName} has no NECTA GPA values to chart.`;

  return (
    <section
      className="necta-trend"
      aria-label={`NECTA performance summary for ${schoolName}`}
      style={{
        background: C.paper,
        border: `1px solid ${C.line}`,
        borderLeft: `4px solid ${C.burgundy}`,
        borderRadius: 10,
        padding: compact ? '0.75rem 0.9rem' : '1rem 1.15rem',
        color: C.ink,
        fontSize: compact ? '0.82rem' : '0.9rem',
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: '0.75rem',
          flexWrap: 'wrap',
          marginBottom: '0.6rem',
        }}
      >
        <span
          style={{
            fontFamily: "var(--font-inter), Inter, system-ui, sans-serif",
            fontWeight: 700,
            color: C.burgundy,
            fontSize: compact ? '0.95rem' : '1.05rem',
          }}
        >
          NECTA performance
        </span>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            padding: '0.15rem 0.55rem',
            borderRadius: 999,
            fontWeight: 600,
            fontSize: compact ? '0.72rem' : '0.78rem',
            background: trend.direction === 'improved' ? C.goldSoft : '#fff',
            border: `1px solid ${trend.direction === 'improved' ? C.gold : C.line}`,
            color: C.burgundy,
          }}
        >
          <span aria-hidden="true">{TREND_GLYPH[trend.direction]}</span>
          {TREND_TEXT[trend.direction]}
          {deltaText && <span style={{ color: C.muted }}>({deltaText})</span>}
        </span>
      </header>

      {points.length > 0 ? (
        <svg
          role="img"
          aria-label={chartSummary}
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          height={height}
          preserveAspectRatio="xMidYMid meet"
          style={{ display: 'block', overflow: 'visible' }}
        >
          {gridGpas.map((g, i) => (
            <g key={i}>
              <line
                x1={padL}
                x2={padL + plotW}
                y1={yOf(g)}
                y2={yOf(g)}
                stroke={C.line}
                strokeWidth={1}
                strokeDasharray={i === 1 ? '3 3' : undefined}
              />
              <text
                x={padL - 6}
                y={yOf(g) + 3}
                textAnchor="end"
                fontSize={compact ? 8 : 9}
                fill={C.muted}
              >
                {g.toFixed(2)}
              </text>
            </g>
          ))}

          {points.length > 1 && (
            <polyline
              points={polyline}
              fill="none"
              stroke={C.burgundy}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {points.map((p, i) => (
            <g key={p.key}>
              <circle cx={xOf(i)} cy={yOf(p.gpa)} r={compact ? 2.6 : 3.2} fill={C.gold} stroke={C.burgundy} strokeWidth={1.4} />
              {(i % showEvery === 0 || i === points.length - 1) && (
                <text
                  x={xOf(i)}
                  y={height - 6}
                  textAnchor="middle"
                  fontSize={compact ? 8 : 9}
                  fill={C.muted}
                >
                  {p.year}
                </text>
              )}
            </g>
          ))}
          <text x={padL} y={padT - 2} fontSize={compact ? 7.5 : 8.5} fill={C.muted}>
            GPA (lower is better)
          </text>
        </svg>
      ) : (
        <p style={{ margin: '0.4rem 0', color: C.muted }}>
          No centre GPA is published for this school yet.
        </p>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.55rem' }}>
        {types.map((t) => (
          <span
            key={t}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              padding: '0.15rem 0.5rem',
              borderRadius: 6,
              background: '#fff',
              border: `1px solid ${C.line}`,
              color: C.burgundy,
              fontWeight: 600,
              fontSize: compact ? '0.7rem' : '0.75rem',
            }}
          >
            <span
              aria-hidden="true"
              style={{ width: 8, height: 8, borderRadius: 2, background: C.gold, display: 'inline-block' }}
            />
            {typeLabel(t)}
          </span>
        ))}
      </div>

      {latest && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '0.5rem',
            marginTop: '0.6rem',
          }}
        >
          <span style={{ fontWeight: 700, color: C.burgundy }}>
            {latest.year} GPA{' '}
            {latest.gpa !== null ? latest.gpa.toFixed(2) : '—'}
          </span>
          {latest.gpaLabel && <span style={{ color: C.muted }}>{latest.gpaLabel}</span>}
          {(['I', 'II', 'III', 'IV', 'zero'] as const).map((d) => (
            <span
              key={d}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                padding: '0.1rem 0.45rem',
                borderRadius: 6,
                background: d === 'I' ? C.goldSoft : '#fff',
                border: `1px solid ${d === 'I' ? C.gold : C.line}`,
                fontSize: compact ? '0.7rem' : '0.76rem',
              }}
            >
              <span style={{ color: C.muted }}>{d === 'zero' ? 'Div 0' : `Div ${d}`}</span>
              <strong style={{ color: C.burgundy }}>{latest.divisions[d]}</strong>
            </span>
          ))}
        </div>
      )}

      {/* Screen-reader / no-SVG fallback: the same figures as a table. */}
      <table style={srOnly}>
        <caption>NECTA results for {schoolName}</caption>
        <thead>
          <tr>
            <th scope="col">Year</th>
            <th scope="col">Exam</th>
            <th scope="col">GPA</th>
            <th scope="col">Division I</th>
            <th scope="col">Candidates</th>
          </tr>
        </thead>
        <tbody>
          {results.map((r) => (
            <tr key={r.key}>
              <td>{r.year}</td>
              <td>{typeLabel(r.type)}</td>
              <td>{r.gpa !== null ? r.gpa.toFixed(2) : 'not available'}</td>
              <td>{r.divisions.I}</td>
              <td>{totalCandidates(r)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
