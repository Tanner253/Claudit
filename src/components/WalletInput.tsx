'use client'

import { useState } from 'react'

interface WalletInputProps {
  onSubmit: (address: string) => void
  isLoading: boolean
}

// Example wallets for testing
const EXAMPLE_WALLETS = [
  { address: '7rhxnLV8C8xGpnDqRvWMwwQrNxCjVr39mHVo8kgCzH1k', label: 'Active Trader' },
]

export function WalletInput({ onSubmit, isLoading }: WalletInputProps) {
  const [address, setAddress] = useState('')
  const [error, setError] = useState('')

  const validateAddress = (addr: string): boolean => {
    const solanaAddressRegex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/
    return solanaAddressRegex.test(addr)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = address.trim()

    if (!trimmed) {
      setError('Please enter a wallet address')
      return
    }

    if (!validateAddress(trimmed)) {
      setError('Invalid Solana wallet address')
      return
    }

    setError('')
    onSubmit(trimmed)
  }

  const handleExampleClick = (addr: string) => {
    setAddress(addr)
    setError('')
    onSubmit(addr)
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Hero Section */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--primary)]/10 rounded-full mb-4">
          <span className="text-lg">🔍</span>
          <span className="text-sm text-[var(--primary)] font-medium">AI-Powered Analysis</span>
        </div>
        <h1 className="text-5xl font-bold mb-3">
          <span className="gradient-text">Claudit</span>
        </h1>
        <p className="text-xl text-[var(--muted-foreground)]">
          Your Personal Memecoin Trading Coach
        </p>
        <p className="text-sm text-[var(--muted-foreground)] mt-2 max-w-md mx-auto">
          Paste any Solana wallet address to get AI-powered insights on trading patterns, 
          risk assessment, and personalized coaching.
        </p>
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <svg className="w-5 h-5 text-[var(--muted-foreground)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
            </svg>
          </div>
          <input
            type="text"
            value={address}
            onChange={(e) => {
              setAddress(e.target.value)
              setError('')
            }}
            placeholder="Enter Solana wallet address..."
            disabled={isLoading}
            className="w-full pl-12 pr-6 py-4 bg-[var(--card)] border border-[var(--border)] rounded-xl
                     text-white placeholder-[var(--muted-foreground)] text-lg
                     focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20
                     disabled:opacity-50 disabled:cursor-not-allowed
                     transition-all duration-200"
          />
          {isLoading && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2">
              <div className="w-6 h-6 border-2 border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 px-4 py-2 bg-[var(--accent-red)]/10 border border-[var(--accent-red)]/20 rounded-lg">
            <svg className="w-4 h-4 text-[var(--accent-red)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-[var(--accent-red)] text-sm">{error}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-4 bg-[var(--primary)] hover:bg-[var(--primary)]/90
                   text-white font-semibold text-lg rounded-xl
                   disabled:opacity-50 disabled:cursor-not-allowed
                   transition-all duration-200 glow-purple
                   flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Analyzing Wallet...
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
              </svg>
              Analyze Wallet
            </>
          )}
        </button>
      </form>

      {/* Example Wallets */}
      {EXAMPLE_WALLETS.length > 0 && (
        <div className="mt-6">
          <p className="text-xs text-[var(--muted-foreground)] text-center mb-3">
            Or try an example wallet:
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {EXAMPLE_WALLETS.map((wallet) => (
              <button
                key={wallet.address}
                onClick={() => handleExampleClick(wallet.address)}
                disabled={isLoading}
                className="px-4 py-2 bg-[var(--secondary)] hover:bg-[var(--secondary)]/80 
                         border border-[var(--border)] rounded-lg text-sm
                         text-[var(--muted-foreground)] hover:text-white
                         disabled:opacity-50 disabled:cursor-not-allowed
                         transition-all duration-200"
              >
                <span className="mr-2">👛</span>
                {wallet.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Features */}
      <div className="mt-12 grid grid-cols-3 gap-4 text-center">
        <div className="p-4">
          <div className="text-2xl mb-2">📊</div>
          <h3 className="font-medium text-sm mb-1">Deep Analysis</h3>
          <p className="text-xs text-[var(--muted-foreground)]">
            200+ transactions analyzed
          </p>
        </div>
        <div className="p-4">
          <div className="text-2xl mb-2">🤖</div>
          <h3 className="font-medium text-sm mb-1">AI Coaching</h3>
          <p className="text-xs text-[var(--muted-foreground)]">
            Personalized advice from Claude
          </p>
        </div>
        <div className="p-4">
          <div className="text-2xl mb-2">⚡</div>
          <h3 className="font-medium text-sm mb-1">Real-time Data</h3>
          <p className="text-xs text-[var(--muted-foreground)]">
            Live prices from Jupiter
          </p>
        </div>
      </div>
    </div>
  )
}
