'use client'

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import type { TradingStats, TokenHolding } from '@/lib/types'

interface TokenDistributionProps {
  mostTradedTokens: TradingStats['mostTradedTokens']
  holdings: TokenHolding[]
}

const COLORS = [
  '#8b5cf6', // purple
  '#06b6d4', // cyan
  '#22c55e', // green
  '#f59e0b', // amber
  '#ef4444', // red
  '#ec4899', // pink
  '#3b82f6', // blue
  '#84cc16', // lime
  '#f97316', // orange
  '#6366f1', // indigo
]

export function TokenDistribution({ mostTradedTokens, holdings }: TokenDistributionProps) {
  // Combine trade count and P&L data
  const tokenData = mostTradedTokens.slice(0, 8).map((token, index) => {
    const holding = holdings.find(h => h.mint === token.mint)
    return {
      ...token,
      color: COLORS[index % COLORS.length],
      realizedPnl: holding?.realizedPnl || 0,
      currentHolding: holding?.currentHolding || 0,
    }
  })

  const totalTrades = tokenData.reduce((sum, t) => sum + t.count, 0)

  return (
    <div className="bg-[var(--card)] rounded-xl p-5 border border-[var(--border)]">
      <h3 className="text-lg font-semibold mb-4">Token Activity</h3>

      <div className="grid grid-cols-2 gap-4">
        {/* Pie Chart */}
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={tokenData}
                dataKey="count"
                nameKey="symbol"
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={70}
                paddingAngle={2}
              >
                {tokenData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                formatter={(value: number, name: string) => [
                  `${value} trades (${((value / totalTrades) * 100).toFixed(1)}%)`,
                  name,
                ]}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Token List */}
        <div className="space-y-2 overflow-y-auto max-h-48">
          {tokenData.map((token, index) => (
            <div
              key={token.mint}
              className="flex items-center gap-2 p-2 rounded-lg hover:bg-[var(--secondary)]/50 transition-colors"
            >
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: token.color }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{token.symbol}</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {token.count} trades
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p
                  className={`text-xs font-medium ${
                    token.realizedPnl >= 0 ? 'text-[var(--accent)]' : 'text-[var(--accent-red)]'
                  }`}
                >
                  {token.realizedPnl >= 0 ? '+' : ''}
                  {token.realizedPnl.toFixed(4)}
                </p>
                {token.currentHolding > 0 && (
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Holding
                  </p>
                )}
              </div>
            </div>
          ))}

          {tokenData.length === 0 && (
            <p className="text-sm text-[var(--muted-foreground)] text-center py-8">
              No token activity found
            </p>
          )}
        </div>
      </div>

      {/* Summary */}
      <div className="mt-4 pt-4 border-t border-[var(--border)] grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-xs text-[var(--muted-foreground)]">Tokens Traded</p>
          <p className="text-lg font-bold">{mostTradedTokens.length}</p>
        </div>
        <div>
          <p className="text-xs text-[var(--muted-foreground)]">Total Trades</p>
          <p className="text-lg font-bold">{totalTrades}</p>
        </div>
        <div>
          <p className="text-xs text-[var(--muted-foreground)]">Holding</p>
          <p className="text-lg font-bold">
            {holdings.filter(h => h.currentHolding > 0).length}
          </p>
        </div>
      </div>
    </div>
  )
}
