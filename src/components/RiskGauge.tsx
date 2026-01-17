'use client'

import type { RiskMetrics } from '@/lib/types'

interface RiskGaugeProps {
  risk: RiskMetrics
}

function getRiskColor(score: number): string {
  if (score < 30) return 'var(--accent)'
  if (score < 55) return '#fbbf24' // yellow
  if (score < 75) return '#f97316' // orange
  return 'var(--accent-red)'
}

export function RiskGauge({ risk }: RiskGaugeProps) {
  const color = getRiskColor(risk.score)
  const rotation = (risk.score / 100) * 180 - 90

  return (
    <div className="bg-[var(--card)] rounded-xl p-5 border border-[var(--border)]">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Risk Assessment</h3>
        <span 
          className="px-2.5 py-1 rounded-full text-xs font-medium"
          style={{ 
            backgroundColor: `${color}20`,
            color: color 
          }}
        >
          {risk.level}
        </span>
      </div>

      {/* Gauge */}
      <div className="relative w-full h-24 mb-4">
        <svg viewBox="0 0 200 100" className="w-full h-full">
          {/* Background arc */}
          <path
            d="M 20 90 A 80 80 0 0 1 180 90"
            fill="none"
            stroke="var(--secondary)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Colored arc */}
          <path
            d="M 20 90 A 80 80 0 0 1 180 90"
            fill="none"
            stroke={color}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${(risk.score / 100) * 251.2} 251.2`}
            className="transition-all duration-500"
          />
          {/* Needle */}
          <g transform={`rotate(${rotation}, 100, 90)`}>
            <line
              x1="100"
              y1="90"
              x2="100"
              y2="30"
              stroke={color}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="100" cy="90" r="6" fill={color} />
          </g>
          {/* Score text */}
          <text
            x="100"
            y="75"
            textAnchor="middle"
            className="text-2xl font-bold"
            fill="white"
          >
            {risk.score}
          </text>
          <text
            x="100"
            y="92"
            textAnchor="middle"
            className="text-xs"
            fill="var(--muted-foreground)"
          >
            / 100
          </text>
        </svg>
      </div>

      {/* Risk factors */}
      <div className="space-y-3">
        {risk.factors.map((factor, index) => (
          <div key={index}>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[var(--muted-foreground)]">{factor.name}</span>
              <span className="font-medium">{factor.value}/{factor.maxValue}</span>
            </div>
            <div className="h-1.5 bg-[var(--secondary)] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${(factor.value / factor.maxValue) * 100}%`,
                  backgroundColor: getRiskColor((factor.value / factor.maxValue) * 100),
                }}
              />
            </div>
            <p className="text-xs text-[var(--muted-foreground)] mt-1">{factor.description}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
