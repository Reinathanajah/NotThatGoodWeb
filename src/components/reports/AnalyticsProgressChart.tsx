import './reports.css'
import type { CourseProgressRow } from '../../lib/reportRows.ts'

interface AnalyticsProgressChartProps {
  rows: CourseProgressRow[]
}

const Y_TICKS = [0, 25, 50, 75, 100]

export function AnalyticsProgressChart({ rows }: AnalyticsProgressChartProps) {
  const margin = { top: 24, right: 20, bottom: 52, left: 56 }
  const plotHeight = 220
  const groupWidth = Math.max(120, Math.min(200, Math.floor(640 / Math.max(rows.length, 1))))
  const plotWidth = Math.max(520, rows.length * groupWidth)
  const svgWidth = margin.left + plotWidth + margin.right
  const svgHeight = margin.top + plotHeight + margin.bottom
  const barWidth = Math.min(30, Math.floor((groupWidth - 36) / 3))
  const barGap = 4

  return (
    <section className="rep-chart-card sf-stack" aria-labelledby="progress-chart-heading">
      <div className="dash-controls">
        <h2 id="progress-chart-heading" className="sf-heading-section">
          Course Progress &amp; Performance Matrix
        </h2>
        <div className="sf-row" role="list" aria-label="Chart series legend">
          <span className="rep-pill" role="listitem">
            <span
              className="rep-pill-dot"
              style={{ backgroundColor: 'var(--matlab-blue)' }}
              aria-hidden="true"
            />
            <span>Completion %</span>
          </span>
          <span className="rep-pill" role="listitem">
            <span
              className="rep-pill-dot"
              style={{ backgroundColor: 'var(--matlab-orange)' }}
              aria-hidden="true"
            />
            <span>Quiz avg %</span>
          </span>
          <span className="rep-pill" role="listitem">
            <span
              className="rep-pill-dot"
              style={{ backgroundColor: 'var(--sheet-green)' }}
              aria-hidden="true"
            />
            <span>Final grade</span>
          </span>
        </div>
      </div>

      <div className="rep-plot-scroll">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="rep-chart-svg"
          role="img"
          aria-label="MATLAB and Google Charts style grouped column chart of course completion, quiz average, and final grade"
        >
          <title>Course progress, quiz average, and final grade</title>
          <desc>
            Grouped vertical column chart comparing completion percentage, quiz average, and final grade per course on a 0 to 100 scale.
          </desc>

          {/* Y-axis label */}
          <text
            x={16}
            y={margin.top + plotHeight / 2}
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fill="var(--text-secondary)"
            transform={`rotate(-90 16 ${margin.top + plotHeight / 2})`}
          >
            Score / Rate (%)
          </text>

          {/* Horizontal spreadsheet gridlines & Y ticks */}
          {Y_TICKS.map((tick) => {
            const y = margin.top + plotHeight - (tick / 100) * plotHeight
            return (
              <g key={tick}>
                <line
                  x1={margin.left}
                  y1={y}
                  x2={margin.left + plotWidth}
                  y2={y}
                  stroke={tick === 0 ? 'var(--text-primary)' : 'var(--sheet-grid)'}
                  strokeWidth={tick === 0 ? 1.25 : 1}
                />
                <text
                  x={margin.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="12"
                  fill="var(--text-secondary)"
                >
                  {tick}
                </text>
              </g>
            )
          })}

          {/* Left Y-axis frame line */}
          <line
            x1={margin.left}
            y1={margin.top}
            x2={margin.left}
            y2={margin.top + plotHeight}
            stroke="var(--text-primary)"
            strokeWidth="1.25"
          />

          {/* Grouped vertical bars per course */}
          {rows.map((row, idx) => {
            const groupCenterX = margin.left + idx * groupWidth + groupWidth / 2
            const totalBarsWidth = barWidth * 3 + barGap * 2
            const startX = groupCenterX - totalBarsWidth / 2

            const numericFinalGrade =
              row.finalGrade !== null && row.finalGrade !== '' && Number.isFinite(Number(row.finalGrade))
                ? Number(row.finalGrade)
                : null

            const series: Array<{ key: string; value: number | null; color: string }> = [
              {
                key: 'completion',
                value: row.completionRatePercent,
                color: 'var(--matlab-blue)',
              },
              {
                key: 'quiz',
                value: row.quizAverageScore,
                color: 'var(--matlab-orange)',
              },
              {
                key: 'grade',
                value: numericFinalGrade,
                color: 'var(--sheet-green)',
              },
            ]

            return (
              <g key={row.courseId}>
                {series.map((s, sIdx) => {
                  const clamped = Math.max(0, Math.min(100, s.value ?? 0))
                  const h = (clamped / 100) * plotHeight
                  const x = startX + sIdx * (barWidth + barGap)
                  const y = margin.top + plotHeight - h
                  return (
                    <g key={s.key}>
                      {s.value !== null && h > 0 ? (
                        <>
                          <rect
                            x={x}
                            y={y}
                            width={barWidth}
                            height={h}
                            rx="0"
                            fill={s.color}
                          />
                          <text
                            x={x + barWidth / 2}
                            y={Math.max(margin.top - 4, y - 5)}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="700"
                            fill="var(--text-primary)"
                          >
                            {s.value.toFixed(1)}
                          </text>
                        </>
                      ) : (
                        <text
                          x={x + barWidth / 2}
                          y={margin.top + plotHeight - 4}
                          textAnchor="middle"
                          fontSize="10"
                          fill="var(--text-secondary)"
                        >
                          -
                        </text>
                      )}
                    </g>
                  )
                })}

                {/* X-axis tick & course code */}
                <line
                  x1={groupCenterX}
                  y1={margin.top + plotHeight}
                  x2={groupCenterX}
                  y2={margin.top + plotHeight + 5}
                  stroke="var(--text-primary)"
                  strokeWidth="1"
                />
                <text
                  x={groupCenterX}
                  y={margin.top + plotHeight + 20}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill="var(--text-primary)"
                >
                  {row.courseCode}
                </text>
                <text
                  x={groupCenterX}
                  y={margin.top + plotHeight + 36}
                  textAnchor="middle"
                  fontSize="11"
                  fill="var(--text-secondary)"
                >
                  {row.completedModules}/{row.totalTrackableModules} modules
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </section>
  )
}
