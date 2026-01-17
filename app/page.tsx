'use client'

import { WalletInput } from '@/components/WalletInput'
import { Dashboard } from '@/components/Dashboard'
import { ConnectionStatus } from '@/components/ConnectionStatus'
import { useWalletData } from '@/hooks/useWalletData'

export default function Home() {
  const { analysis, isLoading, error, fetchWallet, clearData } = useWalletData()

  if (analysis) {
    return (
      <>
        <ConnectionStatus />
        <Dashboard analysis={analysis} onBack={clearData} />
      </>
    )
  }

  return (
    <>
      <ConnectionStatus />
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center p-4">
        <div className="w-full max-w-2xl">
          <WalletInput onSubmit={fetchWallet} isLoading={isLoading} />
          {error && (
            <div className="mt-6 p-4 bg-[var(--accent-red)]/10 border border-[var(--accent-red)]/20 rounded-xl">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-[var(--accent-red)] flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-[var(--accent-red)] font-medium">Error</p>
                  <p className="text-[var(--accent-red)]/80 text-sm mt-1">{error}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
