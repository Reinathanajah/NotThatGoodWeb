import './reports.css'
import type { QuizTagRow } from '../../lib/reportRows.ts'

interface AnalyticsQuizTagsChartProps {
  rows: QuizTagRow[]
}

const Y_TICKS = [0, 25, 50, 75, 100]

export function AnalyticsQuizTagsChart({ rows }: AnalyticsQuizTagsChartProps) {
  const margin = { top: 24, right: 20, bottom: 52, left: 56 }
  const plotHeight = 210
  const colWidth = Math.max(88, Math.min(130, Math.floor(640 / Math.max(rows.length, 1))))
  const plotWidth = Math.max(520, rows.length * colWidth)
  const svgWidth = margin.left + plotWidth + margin.right
  const svgHeight = margin.top + plotHeight + margin.bottom
  const barWidth = Math.min(40, Math.floor(colWidth * 0.5))

  return (
    <section className="rep-chart-card sf-stack" aria-labelledby="quiz-tags-chart-heading">
      <div className="dash-controls">
        <h2 id="quiz-tags-chart-heading" className="sf-heading-section">
          Topic Accuracy Distribution
        </h2>
        <span className="rep-pill">
          <span
            className="rep-pill-dot"
            style={{ backgroundColor: 'var(--brand-crimson)' }}
            aria-hidden="true"
          />
          <span>Accuracy %</span>
        </span>
      </div>

      <div className="rep-plot-scroll">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="rep-chart-svg"
          role="img"
          aria-label="Vertical column chart of quiz accuracy percentage by topic tag"
        >
          <title>Quiz accuracy by topic tag</title>
          <desc>
            Vertical column chart showing percentage of correct answers for each question topic tag.
          </desc>

          <text
            x={16}
            y={margin.top + plotHeight / 2}
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fill="var(--text-secondary)"
            transform={`rotate(-90 16 ${margin.top + plotHeight / 2})`}
          >
            Accuracy (%)
          </text>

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

          <line
            x1={margin.left}
            y1={margin.top}
            x2={margin.left}
            y2={margin.top + plotHeight}
            stroke="var(--text-primary)"
            strokeWidth="1.25"
          />

          {rows.map((row, idx) => {
            const centerX = margin.left + idx * colWidth + colWidth / 2
            const accuracy = Math.max(0, Math.min(100, row.accuracyPercent ?? 0))
            const h = (accuracy / 100) * plotHeight
            const x = centerX - barWidth / 2
            const y = margin.top + plotHeight - h

            return (
              <g key={row.tag}>
                {row.accuracyPercent !== null && h > 0 ? (
                  <>
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={h}
                      rx="0"
                      fill={idx % 2 === 0 ? 'var(--matlab-blue)' : 'var(--brand-crimson)'}
                    />
                    <text
                      x={centerX}
                      y={Math.max(margin.top - 4, y - 5)}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="var(--text-primary)"
                    >
                      {row.accuracyPercent.toFixed(0)}%
                    </text>
                  </>
                ) : (
                  <text
                    x={centerX}
                    y={margin.top + plotHeight - 4}
                    textAnchor="middle"
                    fontSize="10"
                    fill="var(--text-secondary)"
                  >
                    -
                  </text>
                )}

                <line
                  x1={centerX}
                  y1={margin.top + plotHeight}
                  x2={centerX}
                  y2={margin.top + plotHeight + 5}
                  stroke="var(--text-primary)"
                  strokeWidth="1"
                />
                <text
                  x={centerX}
                  y={margin.top + plotHeight + 20}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill="var(--text-primary)"
                >
                  {row.tag}
                </text>
                <text
                  x={centerX}
                  y={margin.top + plotHeight + 36}
                  textAnchor="middle"
                  fontSize="11"
                  fill="var(--text-secondary)"
                >
                  {row.correctCount}/{row.attemptedQuestionsCount}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </section>
  )
}
