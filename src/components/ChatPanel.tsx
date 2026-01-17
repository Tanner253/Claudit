'use client'

import { useState, useRef, useEffect, useMemo } from 'react'
import type { ChatMessage, WalletAnalysis } from '@/lib/types'
import { MarkdownRenderer } from '@/components/MarkdownRenderer'

interface ChatPanelProps {
  messages: ChatMessage[]
  isLoading: boolean
  onSendMessage: (message: string) => void
  walletAnalysis: WalletAnalysis | null
}

export function ChatPanel({ messages, isLoading, onSendMessage, walletAnalysis }: ChatPanelProps) {
  const [input, setInput] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim())
      setInput('')
    }
  }

  const handleQuestionClick = (question: string) => {
    onSendMessage(question)
    inputRef.current?.focus()
  }

  // Generate personalized suggested questions based on wallet analysis
  const suggestedQuestions = useMemo(() => {
    if (!walletAnalysis) {
      return [
        'What should I know before trading memecoins?',
        'How do I manage risk when trading?',
        'What makes a good trade setup?',
        'How do I avoid common trading mistakes?',
      ]
    }

    const questions: string[] = []
    const { profile, stats, risk, holdings } = walletAnalysis

    // Questions based on trader type
    switch (profile.type) {
      case 'Degen':
        questions.push('Am I trading too frequently? Is it hurting my returns?')
        break
      case 'Paper Hands':
        questions.push('How can I hold my positions longer and not panic sell?')
        break
      case 'Diamond Hands':
        questions.push('Should I take more profits or keep holding?')
        break
      case 'Sniper':
        questions.push('How can I improve my entry timing even more?')
        break
      case 'Whale':
        questions.push('How do I manage slippage on my large positions?')
        break
      case 'New Trader':
        questions.push('What are the most important things I should learn first?')
        break
    }

    // Questions based on P&L
    if (stats.totalPnl < -0.1) {
      questions.push(`I'm down ${Math.abs(stats.totalPnl).toFixed(2)} SOL. What's going wrong?`)
    } else if (stats.totalPnl > 0.1) {
      questions.push(`I'm up ${stats.totalPnl.toFixed(2)} SOL. How do I keep this momentum?`)
    }

    // Questions based on win rate
    if (stats.winRate < 0.4) {
      questions.push('My win rate is low. What should I change?')
    } else if (stats.winRate > 0.6) {
      questions.push('What am I doing right that I should keep doing?')
    }

    // Questions based on risk score
    if (risk.score > 60) {
      questions.push('My risk score is high. How do I reduce it safely?')
    }

    // Questions about specific tokens
    const topToken = stats.mostTradedTokens[0]
    if (topToken && topToken.pnl !== 0) {
      const pnlSign = topToken.pnl >= 0 ? 'made' : 'lost'
      questions.push(`Analyze my ${topToken.symbol} trades - I ${pnlSign} ${Math.abs(topToken.pnl).toFixed(3)} SOL`)
    }

    // Questions about open positions
    const openPositions = holdings.filter(h => h.currentHolding > 0)
    if (openPositions.length > 0) {
      questions.push(`Should I hold or sell my ${openPositions[0].symbol} position?`)
    }

    // General improvement questions
    questions.push('What are the top 3 things I should improve?')
    questions.push('Roast my trading - be brutally honest')

    // Return first 4 unique questions
    return [...new Set(questions)].slice(0, 4)
  }, [walletAnalysis])

  return (
    <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] flex flex-col h-[500px]">
      {/* Header */}
      <div className="p-4 border-b border-[var(--border)] flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <span className="text-xl">🤖</span>
            AI Trading Coach
          </h3>
          <p className="text-xs text-[var(--muted-foreground)]">
            Powered by Claude • Personalized to your trading
          </p>
        </div>
        {walletAnalysis && (
          <div className="text-right">
            <p className="text-xs text-[var(--muted-foreground)]">Analyzing</p>
            <p className="text-xs font-mono text-[var(--primary)]">
              {walletAnalysis.address.slice(0, 4)}...{walletAnalysis.address.slice(-4)}
            </p>
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="space-y-4">
            <div className="text-center py-4">
              <p className="text-[var(--muted-foreground)] text-sm">
                {walletAnalysis 
                  ? `I've analyzed ${walletAnalysis.stats.totalTrades} trades. Ask me anything about your trading patterns!`
                  : 'Connect a wallet to get personalized trading insights.'}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {suggestedQuestions.map((question, index) => (
                <button
                  key={index}
                  onClick={() => handleQuestionClick(question)}
                  disabled={isLoading}
                  className="text-left p-3 bg-[var(--secondary)] rounded-lg text-sm
                           hover:bg-[var(--secondary)]/80 transition-colors
                           text-[var(--muted-foreground)] hover:text-[var(--foreground)]
                           disabled:opacity-50 disabled:cursor-not-allowed
                           border border-transparent hover:border-[var(--border)]"
                >
                  <span className="mr-2">💬</span>
                  {question}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl ${
                  message.role === 'user'
                    ? 'bg-[var(--primary)] text-white p-3'
                    : 'bg-[var(--secondary)] text-[var(--foreground)] p-4'
                }`}
              >
                {message.role === 'user' ? (
                  <p className="text-sm">{message.content}</p>
                ) : (
                  <MarkdownRenderer content={message.content} />
                )}
              </div>
            </div>
          ))
        )}
        
        {/* Loading indicator */}
        {isLoading && messages.length > 0 && messages[messages.length - 1]?.role === 'user' && (
          <div className="flex justify-start">
            <div className="bg-[var(--secondary)] p-4 rounded-xl">
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-[var(--primary)] rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-[var(--primary)] rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                  <div className="w-2 h-2 bg-[var(--primary)] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                </div>
                <span className="text-xs text-[var(--muted-foreground)]">Analyzing your data...</span>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-[var(--border)]">
        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={walletAnalysis ? "Ask about your trading..." : "Ask a trading question..."}
            disabled={isLoading}
            className="flex-1 px-4 py-2.5 bg-[var(--secondary)] border border-[var(--border)] rounded-xl
                     text-white placeholder-[var(--muted-foreground)]
                     focus:outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]
                     disabled:opacity-50 transition-all"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-5 py-2.5 bg-[var(--primary)] text-white rounded-xl font-medium
                     hover:bg-[var(--primary)]/90 disabled:opacity-50
                     disabled:cursor-not-allowed transition-all
                     flex items-center gap-2"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
            Send
          </button>
        </div>
      </form>
    </div>
  )
}
