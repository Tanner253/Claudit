import { useState, useCallback, useRef } from 'react'
import type { ChatMessage, WalletAnalysis } from '@/lib/types'

interface UseChatReturn {
  messages: ChatMessage[]
  isLoading: boolean
  error: string | null
  sendMessage: (content: string) => Promise<void>
  clearMessages: () => void
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 9)
}

export function useChat(walletAnalysis: WalletAnalysis | null): UseChatReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim()) return

    // Cancel any ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    abortControllerRef.current = new AbortController()

    // Add user message
    const userMessage: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: content.trim(),
      timestamp: Date.now(),
    }
    setMessages(prev => [...prev, userMessage])
    setIsLoading(true)
    setError(null)

    // Prepare wallet context if available
    const walletContext = walletAnalysis ? {
      address: walletAnalysis.address,
      traderType: walletAnalysis.profile.type,
      traderDescription: walletAnalysis.profile.description,
      totalTrades: walletAnalysis.stats.totalTrades,
      winRate: walletAnalysis.stats.winRate,
      totalPnl: walletAnalysis.stats.totalPnl,
      totalPnlUsd: walletAnalysis.stats.totalPnlUsd,
      avgHoldTime: walletAnalysis.stats.avgHoldTime,
      avgTradeSize: walletAnalysis.stats.avgTradeSize,
      profitFactor: walletAnalysis.stats.profitFactor,
      riskScore: walletAnalysis.risk.score,
      riskLevel: walletAnalysis.risk.level,
      riskFactors: walletAnalysis.risk.factors.map(f => ({
        name: f.name,
        value: f.value,
        description: f.description,
      })),
      topTokens: walletAnalysis.stats.mostTradedTokens.slice(0, 5).map(t => ({
        symbol: t.symbol,
        count: t.count,
        pnl: t.pnl,
      })),
      strengths: walletAnalysis.profile.strengths,
      weaknesses: walletAnalysis.profile.weaknesses,
      recentPatterns: walletAnalysis.profile.characteristics,
      recentTrades: walletAnalysis.trades.slice(-20).map(t => ({
        type: t.type,
        tokenSymbol: t.tokenSymbol,
        tokenAmount: t.tokenAmount,
        solAmount: t.solAmount,
        pricePerToken: t.pricePerToken,
        dex: t.dex,
        timestamp: t.timestamp,
        pnl: t.pnl,
        pnlPercent: t.pnlPercent,
      })),
      holdings: walletAnalysis.holdings.slice(0, 10).map(h => ({
        symbol: h.symbol,
        totalBought: h.totalBought,
        totalSold: h.totalSold,
        avgBuyPrice: h.avgBuyPrice,
        avgSellPrice: h.avgSellPrice,
        realizedPnl: h.realizedPnl,
        currentHolding: h.currentHolding,
        tradeCount: h.tradeCount,
      })),
      portfolio: {
        totalValueSol: walletAnalysis.portfolio.totalValueSol,
        totalValueUsd: walletAnalysis.portfolio.totalValueUsd,
        tokenCount: walletAnalysis.portfolio.tokenCount,
      },
      bestTrade: walletAnalysis.stats.bestTrade ? {
        type: walletAnalysis.stats.bestTrade.type,
        tokenSymbol: walletAnalysis.stats.bestTrade.tokenSymbol,
        tokenAmount: walletAnalysis.stats.bestTrade.tokenAmount,
        solAmount: walletAnalysis.stats.bestTrade.solAmount,
        pnl: walletAnalysis.stats.bestTrade.pnl,
        pnlPercent: walletAnalysis.stats.bestTrade.pnlPercent,
        dex: walletAnalysis.stats.bestTrade.dex,
        timestamp: walletAnalysis.stats.bestTrade.timestamp,
      } : null,
      worstTrade: walletAnalysis.stats.worstTrade ? {
        type: walletAnalysis.stats.worstTrade.type,
        tokenSymbol: walletAnalysis.stats.worstTrade.tokenSymbol,
        tokenAmount: walletAnalysis.stats.worstTrade.tokenAmount,
        solAmount: walletAnalysis.stats.worstTrade.solAmount,
        pnl: walletAnalysis.stats.worstTrade.pnl,
        pnlPercent: walletAnalysis.stats.worstTrade.pnlPercent,
        dex: walletAnalysis.stats.worstTrade.dex,
        timestamp: walletAnalysis.stats.worstTrade.timestamp,
      } : null,
    } : undefined

    // Prepare conversation history (last 10 messages)
    const conversationHistory = messages.slice(-10).map(m => ({
      role: m.role,
      content: m.content,
    }))

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: content.trim(),
          walletContext,
          conversationHistory,
        }),
        signal: abortControllerRef.current.signal,
      })

      if (!response.ok) {
        throw new Error('Failed to send message')
      }

      // Handle streaming response
      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('No response body')
      }

      const assistantMessage: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
      }
      setMessages(prev => [...prev, assistantMessage])

      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (data === '[DONE]') continue

            try {
              const parsed = JSON.parse(data)
              if (parsed.text) {
                setMessages(prev => {
                  const updated = [...prev]
                  const lastMsg = updated[updated.length - 1]
                  if (lastMsg && lastMsg.role === 'assistant') {
                    lastMsg.content += parsed.text
                  }
                  return updated
                })
              }
              if (parsed.error) {
                throw new Error(parsed.error)
              }
            } catch {
              // Ignore parse errors
            }
          }
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return
      }
      const message = err instanceof Error ? err.message : 'Unknown error'
      setError(message)
      // Remove the empty assistant message if there was an error
      setMessages(prev => {
        const last = prev[prev.length - 1]
        if (last && last.role === 'assistant' && last.content === '') {
          return prev.slice(0, -1)
        }
        return prev
      })
    } finally {
      setIsLoading(false)
    }
  }, [messages, walletAnalysis])

  const clearMessages = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    setMessages([])
    setError(null)
  }, [])

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    clearMessages,
  }
}
