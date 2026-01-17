'use client'

import type { WalletAnalysis } from '@/lib/types'
import { TraderProfile } from '@/components/TraderProfile'
import { RiskGauge } from '@/components/RiskGauge'
import { PnLChart } from '@/components/PnLChart'
import { TokenDistribution } from '@/components/TokenDistribution'
import { TradeHistory } from '@/components/TradeHistory'
import { ChatPanel } from '@/components/ChatPanel'
import { PortfolioSummary } from '@/components/PortfolioSummary'
import { useChat } from '@/hooks/useChat'

interface DashboardProps {
  analysis: WalletAnalysis
  onBack: () => void
}

function formatHoldTime(ms: number): string {
  if (ms < 60000) return '<1 min'
  if (ms < 3600000) return `${Math.round(ms / 60000)} min`
  if (ms < 86400000) return `${Math.round(ms / 3600000)} hrs`
  return `${Math.round(ms / 86400000)} days`
}

function formatNumber(num: number, decimals: number = 2): string {
  if (Math.abs(num) >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M'
  }
  if (Math.abs(num) >= 1000) {
    return (num / 1000).toFixed(1) + 'K'
  }
  return num.toFixed(decimals)
}

function StatCard({ 
  label, 
  value, 
  subValue, 
  trend 
}: { 
  label: string
  value: string
  subValue?: string
  trend?: 'up' | 'down' | 'neutral'
}) {
  return (
    <div className="bg-[var(--card)] rounded-xl p-4 border border-[var(--border)] hover:border-[var(--primary)]/30 transition-colors">
      <p className="text-[var(--muted-foreground)] text-xs uppercase tracking-wide mb-1">{label}</p>
      <p 
        className={`text-2xl font-bold ${
          trend === 'up' ? 'text-[var(--accent)]' : 
          trend === 'down' ? 'text-[var(--accent-red)]' : 
          'text-white'
        }`}
      >
        {value}
      </p>
      {subValue && (
        <p className="text-xs text-[var(--muted-foreground)] mt-0.5">{subValue}</p>
      )}
    </div>
  )
}

export function Dashboard({ analysis, onBack }: DashboardProps) {
  const { messages, isLoading, sendMessage } = useChat(analysis)

  const pnlTrend = analysis.stats.totalPnl >= 0 ? 'up' : 'down'
  const winRateTrend = analysis.stats.winRate >= 0.5 ? 'up' : analysis.stats.winRate >= 0.4 ? 'neutral' : 'down'

  return (
    <div className="min-h-screen bg-[var(--background)] p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <button
              onClick={onBack}
              className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] mb-2
                       flex items-center gap-2 transition-colors text-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              New Analysis
            </button>
            <h1 className="text-2xl font-bold gradient-text">Wallet Analysis</h1>
            <div className="flex items-center gap-2 mt-1">
              <p className="text-[var(--muted-foreground)] font-mono text-sm">
                {analysis.address.slice(0, 8)}...{analysis.address.slice(-8)}
              </p>
              <button
                onClick={() => navigator.clipboard.writeText(analysis.address)}
                className="text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors"
                title="Copy address"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              </button>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <a
              href={`https://solscan.io/account/${analysis.address}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-[var(--secondary)] text-[var(--foreground)] rounded-lg text-sm
                       hover:bg-[var(--secondary)]/80 transition-colors flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              Solscan
            </a>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          <StatCard
            label="Total Trades"
            value={analysis.stats.totalTrades.toString()}
            subValue={`${analysis.stats.totalBuys} buys, ${analysis.stats.totalSells} sells`}
          />
          <StatCard
            label="Win Rate"
            value={`${(analysis.stats.winRate * 100).toFixed(1)}%`}
            subValue={analysis.stats.profitFactor > 0 ? `${analysis.stats.profitFactor.toFixed(2)} profit factor` : undefined}
            trend={winRateTrend}
          />
          <StatCard
            label="Total P&L"
            value={`${analysis.stats.totalPnl >= 0 ? '+' : ''}${formatNumber(analysis.stats.totalPnl, 4)} SOL`}
            subValue={analysis.stats.totalPnlUsd ? `$${formatNumber(analysis.stats.totalPnlUsd)}` : undefined}
            trend={pnlTrend}
          />
          <StatCard
            label="Avg Hold Time"
            value={formatHoldTime(analysis.stats.avgHoldTime)}
          />
          <StatCard
            label="Avg Trade Size"
            value={`${formatNumber(analysis.stats.avgTradeSize, 4)} SOL`}
            subValue={analysis.stats.avgTradeSizeUsd ? `$${formatNumber(analysis.stats.avgTradeSizeUsd)}` : undefined}
          />
          <StatCard
            label="Risk Score"
            value={`${analysis.risk.score}/100`}
            subValue={analysis.risk.level}
            trend={analysis.risk.score > 60 ? 'down' : analysis.risk.score > 40 ? 'neutral' : 'up'}
          />
        </div>

        {/* Main Grid - Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
          <TraderProfile profile={analysis.profile} />
          <RiskGauge risk={analysis.risk} />
          <PortfolioSummary portfolio={analysis.portfolio} />
        </div>

        {/* Main Grid - Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
          <PnLChart data={analysis.pnlHistory} />
          <TokenDistribution 
            mostTradedTokens={analysis.stats.mostTradedTokens} 
            holdings={analysis.holdings}
          />
        </div>

        {/* Chat Panel - Full Width */}
        <div className="mb-4">
          <ChatPanel
            messages={messages}
            isLoading={isLoading}
            onSendMessage={sendMessage}
            walletAnalysis={analysis}
          />
        </div>

        {/* Trade History */}
        <TradeHistory trades={analysis.trades} />
      </div>
    </div>
  )
}
