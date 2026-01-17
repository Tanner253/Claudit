'use client'

import type { PortfolioSummary as PortfolioSummaryType } from '@/lib/types'

interface PortfolioSummaryProps {
  portfolio: PortfolioSummaryType
}

function formatValue(value: number | undefined, decimals: number = 2): string {
  if (value === undefined) return '-'
  if (Math.abs(value) >= 1000000) {
    return (value / 1000000).toFixed(1) + 'M'
  }
  if (Math.abs(value) >= 1000) {
    return (value / 1000).toFixed(1) + 'K'
  }
  return value.toFixed(decimals)
}

export function PortfolioSummary({ portfolio }: PortfolioSummaryProps) {
  return (
    <div className="bg-[var(--card)] rounded-xl p-5 border border-[var(--border)]">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Portfolio</h3>
        <span className="text-xs text-[var(--muted-foreground)]">
          {portfolio.tokenCount} tokens
        </span>
      </div>

      {/* Total Value */}
      <div className="mb-4 p-3 bg-[var(--secondary)] rounded-lg">
        <p className="text-xs text-[var(--muted-foreground)] mb-1">Total Value</p>
        <p className="text-2xl font-bold text-white">
          {formatValue(portfolio.totalValueSol, 4)} SOL
        </p>
        {portfolio.totalValueUsd && (
          <p className="text-sm text-[var(--muted-foreground)]">
            ≈ ${formatValue(portfolio.totalValueUsd)}
          </p>
        )}
      </div>

      {/* Top Holdings */}
      <div>
        <p className="text-xs text-[var(--muted-foreground)] mb-2 uppercase tracking-wide">
          Top Holdings
        </p>
        <div className="space-y-2">
          {portfolio.topHoldings.slice(0, 5).map((holding, index) => (
            <div 
              key={holding.mint}
              className="flex items-center justify-between p-2 rounded-lg hover:bg-[var(--secondary)]/50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--muted-foreground)] w-4">
                  {index + 1}.
                </span>
                <div>
                  <p className="text-sm font-medium">{holding.symbol}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    {formatValue(holding.amount, holding.symbol === 'SOL' ? 4 : 2)}
                  </p>
                </div>
              </div>
              <div className="text-right">
                {holding.valueSol !== undefined && (
                  <p className="text-sm font-medium">
                    {formatValue(holding.valueSol, 4)} SOL
                  </p>
                )}
                <p className="text-xs text-[var(--muted-foreground)]">
                  {holding.percentOfPortfolio.toFixed(1)}%
                </p>
              </div>
            </div>
          ))}

          {portfolio.topHoldings.length === 0 && (
            <p className="text-sm text-[var(--muted-foreground)] text-center py-4">
              No holdings found
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

