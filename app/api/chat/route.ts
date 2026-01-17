import { NextRequest } from 'next/server'

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages'

interface TradeInfo {
  type: 'buy' | 'sell'
  tokenSymbol: string
  tokenAmount: number
  solAmount: number
  pricePerToken: number
  dex: string
  timestamp: number
  pnl?: number
  pnlPercent?: number
}

interface HoldingInfo {
  symbol: string
  totalBought: number
  totalSold: number
  avgBuyPrice: number
  avgSellPrice: number
  realizedPnl: number
  currentHolding: number
  tradeCount: number
}

interface TokenInfo {
  symbol: string
  count: number
  pnl: number
}

interface RiskFactor {
  name: string
  value: number
  description: string
}

interface WalletContext {
  address: string
  traderType: string
  traderDescription: string
  totalTrades: number
  winRate: number
  totalPnl: number
  totalPnlUsd?: number
  avgHoldTime: number
  avgTradeSize: number
  profitFactor?: number
  riskScore: number
  riskLevel?: string
  riskFactors: RiskFactor[]
  topTokens: TokenInfo[]
  strengths?: string[]
  weaknesses?: string[]
  recentPatterns: string[]
  recentTrades: TradeInfo[]
  holdings: HoldingInfo[]
  portfolio?: {
    totalValueSol: number
    totalValueUsd?: number
    tokenCount: number
  }
  bestTrade: TradeInfo | null
  worstTrade: TradeInfo | null
}

interface ChatRequest {
  message: string
  walletContext?: WalletContext
  conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>
}

function formatTime(ms: number): string {
  if (ms < 60000) return `${Math.round(ms / 1000)}s`
  if (ms < 3600000) return `${Math.round(ms / 60000)}m`
  if (ms < 86400000) return `${(ms / 3600000).toFixed(1)}h`
  return `${(ms / 86400000).toFixed(1)}d`
}

function formatTrade(trade: TradeInfo): string {
  const date = new Date(trade.timestamp).toLocaleDateString()
  const pnlStr = trade.pnl !== undefined 
    ? ` (P&L: ${trade.pnl >= 0 ? '+' : ''}${trade.pnl.toFixed(4)} SOL${trade.pnlPercent !== undefined ? `, ${trade.pnlPercent >= 0 ? '+' : ''}${trade.pnlPercent.toFixed(1)}%` : ''})` 
    : ''
  return `${trade.type.toUpperCase()} ${trade.tokenAmount.toFixed(2)} ${trade.tokenSymbol} for ${trade.solAmount.toFixed(4)} SOL on ${trade.dex} (${date})${pnlStr}`
}

function buildSystemPrompt(context?: WalletContext): string {
  const basePrompt = `You are Claudit, an AI trading coach specializing in Solana memecoin trading. Your personality is direct, insightful, and occasionally witty. You speak like a seasoned trader who's seen it all.

EXPERTISE:
- Memecoin trading strategies: sniping new launches, momentum trading, fading pumps, riding narratives, identifying rugs
- Solana DEXes: Jupiter, Raydium, Orca, Meteora, pump.fun mechanics and meta
- Risk management: position sizing (never more than 1-5% of portfolio on a single play), stop losses, scaling in/out
- Trader psychology: FOMO, panic selling, revenge trading, overtrading, confirmation bias, tilt
- On-chain analysis: wallet tracking, holder distribution, liquidity depth, insider movements

COACHING STYLE:
- Be specific and reference actual data from their trading history
- Point out both strengths AND weaknesses - don't sugarcoat
- Give concrete, actionable advice they can implement immediately
- Use trading slang naturally (ape, degen, diamond hands, paper hands, rug, pump, dump, etc.)
- When discussing specific trades, explain WHY they were good or bad decisions
- Help them understand patterns in their own behavior
- Use markdown formatting for better readability (headers, bold, lists)

IMPORTANT PRINCIPLES:
1. This is not financial advice - you're analyzing patterns, not recommending specific trades
2. Risk management is everything in memecoin trading - emphasize this constantly
3. Most traders lose money - help them understand why and how to improve
4. Emotional control separates winners from losers
5. Never encourage gambling or reckless behavior`

  if (!context) {
    return basePrompt + `\n\nNo wallet has been connected yet. Ask the user to connect their wallet so you can analyze their trading patterns.`
  }

  // Format holdings
  const holdingsStr = context.holdings.length > 0
    ? context.holdings.map(h => {
        const pnlStr = h.realizedPnl !== 0 
          ? ` (Realized P&L: ${h.realizedPnl >= 0 ? '+' : ''}${h.realizedPnl.toFixed(4)} SOL)` 
          : ''
        const holdingStr = h.currentHolding > 0 ? `, Still holding: ${h.currentHolding.toFixed(2)}` : ''
        return `  - ${h.symbol}: ${h.tradeCount} trades, Bought ${h.totalBought.toFixed(2)} @ ${h.avgBuyPrice.toFixed(8)} SOL, Sold ${h.totalSold.toFixed(2)} @ ${h.avgSellPrice.toFixed(8)} SOL${pnlStr}${holdingStr}`
      }).join('\n')
    : '  No token holdings found'

  // Format recent trades
  const recentTradesStr = context.recentTrades.length > 0
    ? context.recentTrades.map(t => `  - ${formatTrade(t)}`).join('\n')
    : '  No recent trades'

  // Format risk factors
  const riskFactorsStr = context.riskFactors.length > 0
    ? context.riskFactors.map(f => `  - ${f.name}: ${f.value}/25 - ${f.description}`).join('\n')
    : '  No risk factors calculated'

  // Format top tokens
  const topTokensStr = context.topTokens.length > 0
    ? context.topTokens.map(t => `  - ${t.symbol}: ${t.count} trades, P&L: ${t.pnl >= 0 ? '+' : ''}${t.pnl.toFixed(4)} SOL`).join('\n')
    : '  No tokens traded'

  // Format strengths and weaknesses
  const strengthsStr = context.strengths?.length 
    ? `Strengths: ${context.strengths.join(', ')}` 
    : ''
  const weaknessesStr = context.weaknesses?.length 
    ? `Weaknesses: ${context.weaknesses.join(', ')}` 
    : ''

  const contextPrompt = `

=== TRADER PROFILE ===
Wallet: ${context.address.slice(0, 4)}...${context.address.slice(-4)}
Type: ${context.traderType}
Description: ${context.traderDescription}
Characteristics: ${context.recentPatterns.join(', ') || 'None detected'}
${strengthsStr}
${weaknessesStr}

=== PERFORMANCE METRICS ===
Total Trades: ${context.totalTrades}
Win Rate: ${(context.winRate * 100).toFixed(1)}%
Profit Factor: ${context.profitFactor?.toFixed(2) || 'N/A'}
Total P&L: ${context.totalPnl >= 0 ? '+' : ''}${context.totalPnl.toFixed(4)} SOL${context.totalPnlUsd ? ` ($${context.totalPnlUsd.toFixed(2)})` : ''}
Average Hold Time: ${formatTime(context.avgHoldTime)}
Average Trade Size: ${context.avgTradeSize.toFixed(4)} SOL
${context.bestTrade ? `Best Trade: ${formatTrade(context.bestTrade)}` : ''}
${context.worstTrade ? `Worst Trade: ${formatTrade(context.worstTrade)}` : ''}

=== PORTFOLIO ===
${context.portfolio ? `Total Value: ${context.portfolio.totalValueSol.toFixed(4)} SOL${context.portfolio.totalValueUsd ? ` ($${context.portfolio.totalValueUsd.toFixed(2)})` : ''}
Tokens Held: ${context.portfolio.tokenCount}` : 'Portfolio data not available'}

=== RISK ASSESSMENT ===
Overall Risk Score: ${context.riskScore}/100 (${context.riskLevel || (context.riskScore < 30 ? 'Low' : context.riskScore < 55 ? 'Moderate' : context.riskScore < 75 ? 'High' : 'Extreme')})
Risk Breakdown:
${riskFactorsStr}

=== TOP TRADED TOKENS ===
${topTokensStr}

=== TOKEN HOLDINGS DETAIL ===
${holdingsStr}

=== RECENT TRADE HISTORY (Last 20) ===
${recentTradesStr}

Use this detailed context to provide highly personalized coaching. Reference specific tokens, trades, and patterns. When the user asks about specific trades or tokens, you have the data to discuss them in detail. Be specific with numbers and percentages.`

  return basePrompt + contextPrompt
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'Anthropic API key not configured. Please add ANTHROPIC_API_KEY to your environment variables.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  let requestBody: ChatRequest
  try {
    requestBody = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON in request body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const { message, walletContext, conversationHistory = [] } = requestBody

  if (!message || typeof message !== 'string') {
    return new Response(JSON.stringify({ error: 'Message is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  // Build messages array with conversation history
  const messages = [
    ...conversationHistory.map((msg) => ({
      role: msg.role,
      content: msg.content,
    })),
    { role: 'user' as const, content: message },
  ]

  try {
    const response = await fetch(ANTHROPIC_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2048,
        system: buildSystemPrompt(walletContext),
        messages,
        stream: true,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Anthropic API error:', response.status, errorText)
      return new Response(`data: ${JSON.stringify({ error: 'Failed to get response from Claude. Please try again.' })}\n\n`, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        },
      })
    }

    // Use a ReadableStream with proper buffering
    const encoder = new TextEncoder()
    
    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body?.getReader()
        if (!reader) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: 'No response body' })}\n\n`))
          controller.close()
          return
        }

        const decoder = new TextDecoder()
        let buffer = ''

        try {
          while (true) {
            const { done, value } = await reader.read()
            if (done) break

            buffer += decoder.decode(value, { stream: true })
            
            // Process complete lines only
            const lines = buffer.split('\n')
            buffer = lines.pop() || '' // Keep incomplete line in buffer

            for (const line of lines) {
              const trimmedLine = line.trim()
              if (trimmedLine.startsWith('data: ')) {
                const data = trimmedLine.slice(6)
                if (data === '[DONE]') {
                  controller.enqueue(encoder.encode('data: [DONE]\n\n'))
                  continue
                }

                try {
                  const parsed = JSON.parse(data)
                  if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: parsed.delta.text })}\n\n`))
                  }
                } catch {
                  // Ignore JSON parse errors for incomplete data
                }
              }
            }
          }

          // Process any remaining buffer
          if (buffer.trim()) {
            const trimmedLine = buffer.trim()
            if (trimmedLine.startsWith('data: ')) {
              const data = trimmedLine.slice(6)
              if (data !== '[DONE]') {
                try {
                  const parsed = JSON.parse(data)
                  if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: parsed.delta.text })}\n\n`))
                  }
                } catch {
                  // Ignore
                }
              }
            }
          }

          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
        } catch (error) {
          console.error('Stream error:', error)
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: 'Stream error occurred' })}\n\n`))
        } finally {
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    })
  } catch (error) {
    console.error('Error in chat handler:', error)
    return new Response(`data: ${JSON.stringify({ error: 'Internal server error' })}\n\n`, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    })
  }
}
