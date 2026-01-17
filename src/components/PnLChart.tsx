'use client'

import { useState } from 'react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'

interface PnLChartProps {
  data: { timestamp: number; cumulativePnl: number; cumulativePnlUsd?: number }[]
}

type ViewMode = 'sol' | 'usd'

export function PnLChart({ data }: PnLChartProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('sol')
  const hasUsdData = data.some(d => d.cumulativePnlUsd !== undefined)

  if (data.length === 0) {
    return (
      <div className="bg-[var(--card)] rounded-xl p-5 border border-[var(--border)] h-[300px] flex items-center justify-center">
        <p className="text-[var(--muted-foreground)]">No P&L data available</p>
      </div>
    )
  }

  const chartData = data.map(d => ({
    timestamp: d.timestamp,
    value: viewMode === 'sol' ? d.cumulativePnl : (d.cumulativePnlUsd || 0),
    date: new Date(d.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  }))

  const currentPnl = chartData[chartData.length - 1]?.value || 0
  const isPositive = currentPnl >= 0
  const minValue = Math.min(...chartData.map(d => d.value))
  const maxValue = Math.max(...chartData.map(d => d.value))

  // Calculate gradient stop position based on where 0 crosses
  const range = maxValue - minValue
  const zeroPosition = range > 0 ? ((maxValue - 0) / range) * 100 : 50

  return (
    <div className="bg-[var(--card)] rounded-xl p-5 border border-[var(--border)]">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold">Cumulative P&L</h3>
          <p className={`text-2xl font-bold ${isPositive ? 'text-[var(--accent)]' : 'text-[var(--accent-red)]'}`}>
            {isPositive ? '+' : ''}
            {viewMode === 'sol' 
              ? `${currentPnl.toFixed(4)} SOL` 
              : `$${currentPnl.toFixed(2)}`}
          </p>
        </div>
        
        {hasUsdData && (
          <div className="flex gap-1 bg-[var(--secondary)] rounded-lg p-1">
            <button
              onClick={() => setViewMode('sol')}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                viewMode === 'sol' 
                  ? 'bg-[var(--primary)] text-white' 
                  : 'text-[var(--muted-foreground)] hover:text-white'
              }`}
            >
              SOL
            </button>
            <button
              onClick={() => setViewMode('usd')}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                viewMode === 'usd' 
                  ? 'bg-[var(--primary)] text-white' 
                  : 'text-[var(--muted-foreground)] hover:text-white'
              }`}
            >
              USD
            </button>
          </div>
        )}
      </div>

      <div className="h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
            <defs>
              <linearGradient id="pnlGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.3} />
                <stop offset={`${zeroPosition}%`} stopColor="var(--accent)" stopOpacity={0.1} />
                <stop offset={`${zeroPosition}%`} stopColor="var(--accent-red)" stopOpacity={0.1} />
                <stop offset="100%" stopColor="var(--accent-red)" stopOpacity={0.3} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
              tickMargin={8}
              interval="preserveStartEnd"
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
              tickFormatter={(value) => 
                viewMode === 'sol' 
                  ? `${value >= 0 ? '+' : ''}${value.toFixed(2)}` 
                  : `$${value.toFixed(0)}`
              }
              width={50}
              domain={[minValue < 0 ? minValue * 1.1 : 0, maxValue > 0 ? maxValue * 1.1 : 0]}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              formatter={(value: number) => [
                viewMode === 'sol' 
                  ? `${value >= 0 ? '+' : ''}${value.toFixed(4)} SOL` 
                  : `$${value.toFixed(2)}`,
                'P&L'
              ]}
              labelFormatter={(label) => label}
            />
            <ReferenceLine y={0} stroke="var(--muted-foreground)" strokeDasharray="3 3" strokeOpacity={0.5} />
            <Area
              type="monotone"
              dataKey="value"
              stroke={isPositive ? 'var(--accent)' : 'var(--accent-red)'}
              strokeWidth={2}
              fill="url(#pnlGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Stats */}
      <div className="mt-4 pt-4 border-t border-[var(--border)] grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-xs text-[var(--muted-foreground)]">Trades</p>
          <p className="text-sm font-bold">{data.length}</p>
        </div>
        <div>
          <p className="text-xs text-[var(--muted-foreground)]">High</p>
          <p className="text-sm font-bold text-[var(--accent)]">
            +{viewMode === 'sol' ? maxValue.toFixed(4) : `$${maxValue.toFixed(2)}`}
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--muted-foreground)]">Low</p>
          <p className="text-sm font-bold text-[var(--accent-red)]">
            {viewMode === 'sol' ? minValue.toFixed(4) : `$${minValue.toFixed(2)}`}
          </p>
        </div>
      </div>
    </div>
  )
}
