import { useState, useCallback } from 'react'
import type { WalletAnalysis, WalletApiResponse } from '@/lib/types'
import { analyzeWallet } from '@/lib/analyzer'

interface UseWalletDataReturn {
  analysis: WalletAnalysis | null
  isLoading: boolean
  error: string | null
  fetchWallet: (address: string) => Promise<void>
  clearData: () => void
  refetch: () => Promise<void>
}

export function useWalletData(): UseWalletDataReturn {
  const [analysis, setAnalysis] = useState<WalletAnalysis | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastAddress, setLastAddress] = useState<string | null>(null)

  const fetchWallet = useCallback(async (address: string) => {
    setIsLoading(true)
    setError(null)
    setLastAddress(address)

    try {
      const response = await fetch(`/api/wallet?address=${encodeURIComponent(address)}`)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `Failed to fetch wallet data: ${response.status}`)
      }

      const data: WalletApiResponse = await response.json()

      // Analyze the wallet data
      const walletAnalysis = analyzeWallet(
        data.address,
        data.transactions,
        data.balances,
        data.tokenMetadata,
        data.tokenPrices
      )
      
      setAnalysis(walletAnalysis)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error occurred'
      setError(message)
      setAnalysis(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const refetch = useCallback(async () => {
    if (lastAddress) {
      await fetchWallet(lastAddress)
    }
  }, [lastAddress, fetchWallet])

  const clearData = useCallback(() => {
    setAnalysis(null)
    setError(null)
    setLastAddress(null)
  }, [])

  return {
    analysis,
    isLoading,
    error,
    fetchWallet,
    clearData,
    refetch,
  }
}
