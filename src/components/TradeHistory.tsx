'use client'

import { useState } from 'react'
import type { ParsedTrade } from '@/lib/types'

interface TradeHistoryProps {
  trades: ParsedTrade[]
}

type SortField = 'timestamp' | 'solAmount' | 'pnl'
type SortDirection = 'asc' | 'desc'

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatNumber(num: number, decimals: number = 4): string {
  if (Math.abs(num) >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M'
  }
  if (Math.abs(num) >= 1000) {
    return (num / 1000).toFixed(1) + 'K'
  }
  return num.toFixed(decimals)
}

export function TradeHistory({ trades }: TradeHistoryProps) {
  const [sortField, setSortField] = useState<SortField>('timestamp')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [filter, setFilter] = useState<'all' | 'buy' | 'sell'>('all')
  const [page, setPage] = useState(0)
  const pageSize = 20

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('desc')
    }
  }

  const filteredTrades = trades.filter(t => filter === 'all' || t.type === filter)
  
  const sortedTrades = [...filteredTrades].sort((a, b) => {
    let aVal: number, bVal: number
    
    switch (sortField) {
      case 'timestamp':
        aVal = a.timestamp
        bVal = b.timestamp
        break
      case 'solAmount':
        aVal = a.solAmount
        bVal = b.solAmount
        break
      case 'pnl':
        aVal = a.pnl || 0
        bVal = b.pnl || 0
        break
      default:
        return 0
    }
    
    return sortDirection === 'asc' ? aVal - bVal : bVal - aVal
  })

  const paginatedTrades = sortedTrades.slice(page * pageSize, (page + 1) * pageSize)
  const totalPages = Math.ceil(sortedTrades.length / pageSize)

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <span className="text-[var(--muted-foreground)]">↕</span>
    return <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>
  }

  return (
    <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold">Trade History</h3>
          <p className="text-sm text-[var(--muted-foreground)]">
            {filteredTrades.length} trades
          </p>
        </div>
        
        {/* Filters */}
        <div className="flex gap-2">
          {(['all', 'buy', 'sell'] as const).map((f) => (
            <button
              key={f}
              onClick={() => { setFilter(f); setPage(0) }}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                filter === f
                  ? f === 'buy'
                    ? 'bg-[var(--accent)]/20 text-[var(--accent)]'
                    : f === 'sell'
                      ? 'bg-[var(--accent-red)]/20 text-[var(--accent-red)]'
                      : 'bg-[var(--primary)]/20 text-[var(--primary)]'
                  : 'bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-white'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[var(--border)] text-left">
              <th 
                className="px-4 py-3 text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wide cursor-pointer hover:text-white"
                onClick={() => handleSort('timestamp')}
              >
                Date <SortIcon field="timestamp" />
              </th>
              <th className="px-4 py-3 text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wide">
                Type
              </th>
              <th className="px-4 py-3 text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wide">
                Token
              </th>
              <th className="px-4 py-3 text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wide text-right">
                Amount
              </th>
              <th 
                className="px-4 py-3 text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wide text-right cursor-pointer hover:text-white"
                onClick={() => handleSort('solAmount')}
              >
                Value <SortIcon field="solAmount" />
              </th>
              <th 
                className="px-4 py-3 text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wide text-right cursor-pointer hover:text-white"
                onClick={() => handleSort('pnl')}
              >
                P&L <SortIcon field="pnl" />
              </th>
              <th className="px-4 py-3 text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wide">
                DEX
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {paginatedTrades.map((trade) => (
              <tr 
                key={trade.signature} 
                className="hover:bg-[var(--secondary)]/30 transition-colors"
              >
                <td className="px-4 py-3">
                  <a
                    href={`https://solscan.io/tx/${trade.signature}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors"
                  >
                    {formatDate(trade.timestamp)}
                  </a>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                      trade.type === 'buy'
                        ? 'bg-[var(--accent)]/20 text-[var(--accent)]'
                        : 'bg-[var(--accent-red)]/20 text-[var(--accent-red)]'
                    }`}
                  >
                    {trade.type.toUpperCase()}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div>
                    <p className="text-sm font-medium">{trade.tokenSymbol}</p>
                    <p className="text-xs text-[var(--muted-foreground)] truncate max-w-[100px]">
                      {trade.tokenMint.slice(0, 4)}...{trade.tokenMint.slice(-4)}
                    </p>
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <p className="text-sm">{formatNumber(trade.tokenAmount, 2)}</p>
                </td>
                <td className="px-4 py-3 text-right">
                  <p className="text-sm font-medium">{formatNumber(trade.solAmount)} SOL</p>
                  {trade.valueUsd && (
                    <p className="text-xs text-[var(--muted-foreground)]">
                      ${formatNumber(trade.valueUsd, 2)}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  {trade.pnl !== undefined ? (
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          trade.pnl >= 0 ? 'text-[var(--accent)]' : 'text-[var(--accent-red)]'
                        }`}
                      >
                        {trade.pnl >= 0 ? '+' : ''}{formatNumber(trade.pnl)}
                      </p>
                      {trade.pnlPercent !== undefined && (
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {trade.pnlPercent >= 0 ? '+' : ''}{trade.pnlPercent.toFixed(1)}%
                        </p>
                      )}
                    </div>
                  ) : (
                    <span className="text-sm text-[var(--muted-foreground)]">-</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs text-[var(--muted-foreground)]">
                    {trade.dex}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="p-4 border-t border-[var(--border)] flex items-center justify-between">
          <p className="text-sm text-[var(--muted-foreground)]">
            Showing {page * pageSize + 1}-{Math.min((page + 1) * pageSize, sortedTrades.length)} of {sortedTrades.length}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              className="px-3 py-1.5 bg-[var(--secondary)] rounded-lg text-sm
                       disabled:opacity-50 disabled:cursor-not-allowed
                       hover:bg-[var(--secondary)]/80 transition-colors"
            >
              Previous
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="px-3 py-1.5 bg-[var(--secondary)] rounded-lg text-sm
                       disabled:opacity-50 disabled:cursor-not-allowed
                       hover:bg-[var(--secondary)]/80 transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {paginatedTrades.length === 0 && (
        <div className="p-8 text-center">
          <p className="text-[var(--muted-foreground)]">No trades found</p>
        </div>
      )}
    </div>
  )
}
