import type {
  HeliusTransaction,
  ParsedTrade,
  TokenHolding,
  TraderProfile,
  TradingStats,
  RiskMetrics,
  WalletAnalysis,
  TokenBalance,
  TokenMetadata,
  PortfolioSummary,
} from './types'

const SOL_MINT = 'So11111111111111111111111111111111111111112'
const LAMPORTS_PER_SOL = 1_000_000_000

export function parseTransaction(
  tx: HeliusTransaction,
  walletAddress: string,
  tokenMetadata: Record<string, TokenMetadata>,
  tokenPrices: Record<string, number>
): ParsedTrade | null {
  if (tx.type !== 'SWAP' || !tx.events?.swap) {
    return null
  }

  const swap = tx.events.swap

  let type: 'buy' | 'sell'
  let tokenMint: string
  let tokenAmount: number
  let solAmount: number

  // Determine if this is a buy or sell
  if (swap.nativeInput && swap.tokenOutputs?.length > 0) {
    // Swapped SOL for token = BUY
    type = 'buy'
    solAmount = parseInt(swap.nativeInput.amount) / LAMPORTS_PER_SOL
    const tokenOutput = swap.tokenOutputs.find(t => t.mint !== SOL_MINT)
    if (!tokenOutput) return null
    tokenMint = tokenOutput.mint
    tokenAmount = tokenOutput.tokenAmount
  } else if (swap.nativeOutput && swap.tokenInputs?.length > 0) {
    // Swapped token for SOL = SELL
    type = 'sell'
    solAmount = parseInt(swap.nativeOutput.amount) / LAMPORTS_PER_SOL
    const tokenInput = swap.tokenInputs.find(t => t.mint !== SOL_MINT)
    if (!tokenInput) return null
    tokenMint = tokenInput.mint
    tokenAmount = tokenInput.tokenAmount
  } else {
    // Token to token swap - skip for now (could handle in future)
    return null
  }

  if (tokenAmount <= 0 || solAmount <= 0) return null

  const pricePerToken = solAmount / tokenAmount
  const meta = tokenMetadata[tokenMint]
  const solPrice = tokenPrices[SOL_MINT] || 0
  const priceUsd = pricePerToken * solPrice
  const valueUsd = solAmount * solPrice

  return {
    signature: tx.signature,
    timestamp: tx.timestamp * 1000, // Convert to ms
    type,
    tokenMint,
    tokenSymbol: meta?.symbol || `${tokenMint.slice(0, 4)}...${tokenMint.slice(-4)}`,
    tokenName: meta?.name || 'Unknown',
    tokenAmount,
    solAmount,
    pricePerToken,
    priceUsd: priceUsd > 0 ? priceUsd : undefined,
    valueUsd: valueUsd > 0 ? valueUsd : undefined,
    dex: tx.source || 'Unknown',
  }
}

export function calculateHoldings(
  trades: ParsedTrade[],
  tokenMetadata: Record<string, TokenMetadata>,
  tokenPrices: Record<string, number>
): TokenHolding[] {
  const holdingsMap = new Map<string, TokenHolding>()
  const solPrice = tokenPrices[SOL_MINT] || 0

  // Sort trades by timestamp
  const sortedTrades = [...trades].sort((a, b) => a.timestamp - b.timestamp)

  for (const trade of sortedTrades) {
    let holding = holdingsMap.get(trade.tokenMint)
    const meta = tokenMetadata[trade.tokenMint]

    if (!holding) {
      holding = {
        mint: trade.tokenMint,
        symbol: meta?.symbol || trade.tokenSymbol,
        name: meta?.name || trade.tokenName,
        totalBought: 0,
        totalSold: 0,
        avgBuyPrice: 0,
        avgSellPrice: 0,
        realizedPnl: 0,
        currentHolding: 0,
        tradeCount: 0,
        firstTrade: trade.timestamp,
        lastTrade: trade.timestamp,
      }
      holdingsMap.set(trade.tokenMint, holding)
    }

    holding.tradeCount++
    holding.lastTrade = Math.max(holding.lastTrade, trade.timestamp)

    if (trade.type === 'buy') {
      // Update average buy price using weighted average
      const totalCost = holding.avgBuyPrice * holding.totalBought + trade.solAmount
      holding.totalBought += trade.tokenAmount
      holding.avgBuyPrice = holding.totalBought > 0 ? totalCost / holding.totalBought : 0
      holding.currentHolding += trade.tokenAmount
    } else {
      // Calculate realized P&L for this sell
      const costBasis = holding.avgBuyPrice * Math.min(trade.tokenAmount, holding.currentHolding)
      const pnl = trade.solAmount - costBasis
      holding.realizedPnl += pnl

      // Update average sell price
      const totalRevenue = holding.avgSellPrice * holding.totalSold + trade.solAmount
      holding.totalSold += trade.tokenAmount
      holding.avgSellPrice = holding.totalSold > 0 ? totalRevenue / holding.totalSold : 0
      holding.currentHolding = Math.max(0, holding.currentHolding - trade.tokenAmount)
    }
  }

  // Calculate USD values and unrealized P&L
  for (const holding of holdingsMap.values()) {
    if (solPrice > 0) {
      holding.realizedPnlUsd = holding.realizedPnl * solPrice
    }

    if (holding.currentHolding > 0) {
      const currentPrice = tokenPrices[holding.mint]
      if (currentPrice && solPrice > 0) {
        holding.currentValueUsd = holding.currentHolding * currentPrice
        holding.currentValue = holding.currentValueUsd / solPrice
        
        const costBasis = holding.avgBuyPrice * holding.currentHolding
        holding.unrealizedPnl = (holding.currentValue || 0) - costBasis
        
        if (costBasis > 0) {
          holding.unrealizedPnlPercent = (holding.unrealizedPnl / costBasis) * 100
        }
      }
    }
  }

  return Array.from(holdingsMap.values()).sort((a, b) => b.tradeCount - a.tradeCount)
}

export function calculatePnlHistory(
  trades: ParsedTrade[],
  tokenPrices: Record<string, number>
): { timestamp: number; cumulativePnl: number; cumulativePnlUsd?: number }[] {
  const sortedTrades = [...trades].sort((a, b) => a.timestamp - b.timestamp)
  const history: { timestamp: number; cumulativePnl: number; cumulativePnlUsd?: number }[] = []

  const tokenCostBasis = new Map<string, { totalCost: number; totalAmount: number }>()
  let cumulativePnl = 0
  const solPrice = tokenPrices[SOL_MINT] || 0

  for (const trade of sortedTrades) {
    if (trade.type === 'buy') {
      const existing = tokenCostBasis.get(trade.tokenMint) || { totalCost: 0, totalAmount: 0 }
      existing.totalCost += trade.solAmount
      existing.totalAmount += trade.tokenAmount
      tokenCostBasis.set(trade.tokenMint, existing)
    } else {
      const basis = tokenCostBasis.get(trade.tokenMint)
      if (basis && basis.totalAmount > 0) {
        const avgCost = basis.totalCost / basis.totalAmount
        const costForThisSale = avgCost * Math.min(trade.tokenAmount, basis.totalAmount)
        const pnl = trade.solAmount - costForThisSale
        cumulativePnl += pnl

        // Update basis
        basis.totalCost = Math.max(0, basis.totalCost - costForThisSale)
        basis.totalAmount = Math.max(0, basis.totalAmount - trade.tokenAmount)
        tokenCostBasis.set(trade.tokenMint, basis)
      }
    }

    history.push({
      timestamp: trade.timestamp,
      cumulativePnl,
      cumulativePnlUsd: solPrice > 0 ? cumulativePnl * solPrice : undefined,
    })
  }

  return history
}

function calculateAvgHoldTime(trades: ParsedTrade[]): number {
  const buyTimestamps = new Map<string, number[]>()
  const holdTimes: number[] = []

  const sortedTrades = [...trades].sort((a, b) => a.timestamp - b.timestamp)

  for (const trade of sortedTrades) {
    if (trade.type === 'buy') {
      const timestamps = buyTimestamps.get(trade.tokenMint) || []
      timestamps.push(trade.timestamp)
      buyTimestamps.set(trade.tokenMint, timestamps)
    } else {
      const timestamps = buyTimestamps.get(trade.tokenMint)
      if (timestamps && timestamps.length > 0) {
        const buyTime = timestamps.shift()!
        holdTimes.push(trade.timestamp - buyTime)
        buyTimestamps.set(trade.tokenMint, timestamps)
      }
    }
  }

  return holdTimes.length > 0
    ? holdTimes.reduce((a, b) => a + b, 0) / holdTimes.length
    : 0
}

export function classifyTrader(
  trades: ParsedTrade[],
  holdings: TokenHolding[],
  stats: TradingStats
): TraderProfile {
  if (trades.length < 5) {
    return {
      type: 'New Trader',
      description: 'Just getting started in the memecoin space',
      characteristics: ['Limited trading history', 'Still learning the ropes'],
      strengths: ['Fresh perspective', 'Room to develop good habits'],
      weaknesses: ['Lack of experience', 'May be prone to common mistakes'],
    }
  }

  const avgHoldTime = stats.avgHoldTime
  const uniqueTokens = new Set(trades.map(t => t.tokenMint)).size
  const tradingDays = stats.tradingPeriod.activeDays || 1
  const tradesPerDay = trades.length / tradingDays

  // Calculate quick flip ratio
  const sells = trades.filter(t => t.type === 'sell')
  const quickFlips = sells.filter((sell) => {
    const recentBuy = trades.find(
      t => t.type === 'buy' && 
           t.tokenMint === sell.tokenMint && 
           t.timestamp < sell.timestamp &&
           (sell.timestamp - t.timestamp) < 60 * 60 * 1000 // 1 hour
    )
    return !!recentBuy
  }).length
  const quickFlipRatio = sells.length > 0 ? quickFlips / sells.length : 0

  // Large trader check
  if (stats.avgTradeSize > 5) {
    return {
      type: 'Whale',
      description: 'Large position sizes indicate significant capital deployment',
      characteristics: [
        'Large average trade sizes',
        `${stats.avgTradeSize.toFixed(1)} SOL average position`,
        'Market-moving potential',
      ],
      strengths: ['Capital advantage', 'Can absorb volatility', 'Likely experienced'],
      weaknesses: ['Slippage on entries/exits', 'Harder to find liquidity', 'Target for copy traders'],
    }
  }

  // Sniper check
  if (avgHoldTime < 30 * 60 * 1000 && quickFlipRatio > 0.6 && stats.winRate > 0.5) {
    return {
      type: 'Sniper',
      description: 'Quick in, quick out with precision timing',
      characteristics: [
        'Very short hold times',
        'High quick-flip ratio',
        `${(quickFlipRatio * 100).toFixed(0)}% trades under 1 hour`,
      ],
      strengths: ['Fast decision making', 'Good at reading momentum', 'Disciplined exits'],
      weaknesses: ['May miss larger moves', 'High fee overhead', 'Requires constant attention'],
    }
  }

  // Degen check
  if (tradesPerDay > 5 || (avgHoldTime < 4 * 60 * 60 * 1000 && uniqueTokens > 10)) {
    return {
      type: 'Degen',
      description: 'High-frequency trader living on the edge',
      characteristics: [
        `${tradesPerDay.toFixed(1)} trades per day average`,
        `${uniqueTokens} different tokens traded`,
        'High activity level',
      ],
      strengths: ['Market awareness', 'Not afraid to take action', 'Catches many opportunities'],
      weaknesses: ['Overtrading risk', 'Fee drag', 'Emotional fatigue', 'Quality over quantity needed'],
    }
  }

  // Diamond Hands check
  const unrealizedHoldings = holdings.filter(h => h.currentHolding > 0).length
  if (unrealizedHoldings > uniqueTokens * 0.4 && avgHoldTime > 24 * 60 * 60 * 1000) {
    return {
      type: 'Diamond Hands',
      description: 'You hold through the storms, for better or worse',
      characteristics: [
        'Long hold times',
        `${unrealizedHoldings} open positions`,
        'Patient approach',
      ],
      strengths: ['Emotional resilience', 'Can capture big moves', 'Low trading fees'],
      weaknesses: ['May hold losers too long', 'Opportunity cost', 'Need better exit strategy'],
    }
  }

  // Paper Hands check
  if (quickFlipRatio > 0.7 && stats.totalPnl < 0) {
    return {
      type: 'Paper Hands',
      description: 'Quick to exit, often leaving money on the table',
      characteristics: [
        'Sells at first sign of movement',
        'High quick-flip ratio',
        'Negative P&L despite activity',
      ],
      strengths: ['Quick to cut losses', 'Preserves some capital'],
      weaknesses: ['Misses bigger moves', 'Emotional decision making', 'Fear-driven exits'],
    }
  }

  // Swing Trader
  if (avgHoldTime > 12 * 60 * 60 * 1000 && avgHoldTime < 7 * 24 * 60 * 60 * 1000) {
    return {
      type: 'Swing Trader',
      description: 'Strategic entries and exits over medium timeframes',
      characteristics: [
        'Medium hold times (hours to days)',
        'Balanced approach',
        'Selective trading',
      ],
      strengths: ['Strategic thinking', 'Good risk/reward', 'Sustainable pace'],
      weaknesses: ['May miss quick opportunities', 'Requires patience', 'Timing can be tricky'],
    }
  }

  // Default
  return {
    type: 'Degen',
    description: 'Mixed trading style with room for refinement',
    characteristics: [
      'Varied trading patterns',
      'Exploring different strategies',
      'Active participant',
    ],
    strengths: ['Adaptable', 'Learning from experience', 'Market exposure'],
    weaknesses: ['Strategy not yet defined', 'Inconsistent approach', 'Room for optimization'],
  }
}

export function calculateStats(
  trades: ParsedTrade[],
  holdings: TokenHolding[],
  tokenPrices: Record<string, number>
): TradingStats {
  const solPrice = tokenPrices[SOL_MINT] || 0

  if (trades.length === 0) {
    return {
      totalTrades: 0,
      totalBuys: 0,
      totalSells: 0,
      winRate: 0,
      totalPnl: 0,
      avgHoldTime: 0,
      avgTradeSize: 0,
      largestWin: 0,
      largestLoss: 0,
      profitFactor: 0,
      bestTrade: null,
      worstTrade: null,
      mostTradedTokens: [],
      tradingPeriod: {
        firstTrade: 0,
        lastTrade: 0,
        activeDays: 0,
      },
    }
  }

  const sortedTrades = [...trades].sort((a, b) => a.timestamp - b.timestamp)
  const buys = trades.filter(t => t.type === 'buy')
  const sells = trades.filter(t => t.type === 'sell')

  // Calculate P&L from holdings
  const totalPnl = holdings.reduce((sum, h) => sum + h.realizedPnl, 0)
  const winningHoldings = holdings.filter(h => h.realizedPnl > 0)
  const losingHoldings = holdings.filter(h => h.realizedPnl < 0)
  const holdingsWithSells = holdings.filter(h => h.totalSold > 0)
  const winRate = holdingsWithSells.length > 0 ? winningHoldings.length / holdingsWithSells.length : 0

  // Profit factor
  const totalWins = winningHoldings.reduce((sum, h) => sum + h.realizedPnl, 0)
  const totalLosses = Math.abs(losingHoldings.reduce((sum, h) => sum + h.realizedPnl, 0))
  const profitFactor = totalLosses > 0 ? totalWins / totalLosses : totalWins > 0 ? Infinity : 0

  const avgHoldTime = calculateAvgHoldTime(trades)
  const avgTradeSize = trades.reduce((sum, t) => sum + t.solAmount, 0) / trades.length

  // Find best and worst trades by P&L
  let bestTrade: ParsedTrade | null = null
  let worstTrade: ParsedTrade | null = null
  let largestWin = 0
  let largestLoss = 0

  // Calculate P&L for each sell trade
  const tokenBuys = new Map<string, { cost: number; amount: number }[]>()
  
  for (const trade of sortedTrades) {
    if (trade.type === 'buy') {
      const buysForToken = tokenBuys.get(trade.tokenMint) || []
      buysForToken.push({ cost: trade.solAmount, amount: trade.tokenAmount })
      tokenBuys.set(trade.tokenMint, buysForToken)
    } else {
      const buysForToken = tokenBuys.get(trade.tokenMint) || []
      let remainingToSell = trade.tokenAmount
      let costBasis = 0

      while (remainingToSell > 0 && buysForToken.length > 0) {
        const buy = buysForToken[0]
        const amountFromThisBuy = Math.min(remainingToSell, buy.amount)
        const costFromThisBuy = (amountFromThisBuy / buy.amount) * buy.cost
        
        costBasis += costFromThisBuy
        remainingToSell -= amountFromThisBuy
        buy.amount -= amountFromThisBuy
        buy.cost -= costFromThisBuy

        if (buy.amount <= 0) {
          buysForToken.shift()
        }
      }

      const pnl = trade.solAmount - costBasis
      const pnlPercent = costBasis > 0 ? (pnl / costBasis) * 100 : 0
      
      trade.pnl = pnl
      trade.pnlPercent = pnlPercent

      if (pnl > largestWin) {
        largestWin = pnl
        bestTrade = trade
      }
      if (pnl < largestLoss) {
        largestLoss = pnl
        worstTrade = trade
      }
    }
  }

  // Most traded tokens with P&L
  const tokenStats = new Map<string, { symbol: string; name: string; count: number; pnl: number }>()
  for (const holding of holdings) {
    tokenStats.set(holding.mint, {
      symbol: holding.symbol,
      name: holding.name,
      count: holding.tradeCount,
      pnl: holding.realizedPnl,
    })
  }
  
  const mostTradedTokens = Array.from(tokenStats.entries())
    .map(([mint, stats]) => ({ mint, ...stats }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  // Trading period
  const firstTrade = sortedTrades[0].timestamp
  const lastTrade = sortedTrades[sortedTrades.length - 1].timestamp
  const uniqueDays = new Set(sortedTrades.map(t => new Date(t.timestamp).toDateString())).size

  return {
    totalTrades: trades.length,
    totalBuys: buys.length,
    totalSells: sells.length,
    winRate,
    totalPnl,
    totalPnlUsd: solPrice > 0 ? totalPnl * solPrice : undefined,
    avgHoldTime,
    avgTradeSize,
    avgTradeSizeUsd: solPrice > 0 ? avgTradeSize * solPrice : undefined,
    largestWin,
    largestLoss,
    profitFactor,
    bestTrade,
    worstTrade,
    mostTradedTokens,
    tradingPeriod: {
      firstTrade,
      lastTrade,
      activeDays: uniqueDays,
    },
  }
}

export function calculateRisk(
  trades: ParsedTrade[],
  holdings: TokenHolding[],
  stats: TradingStats
): RiskMetrics {
  const factors: RiskMetrics['factors'] = []
  let totalScore = 0

  // Factor 1: Position concentration (0-25)
  const totalValue = holdings.reduce((sum, h) => {
    const value = h.currentHolding * h.avgBuyPrice
    return sum + (value > 0 ? value : 0)
  }, 0)
  const maxPosition = Math.max(...holdings.map(h => h.currentHolding * h.avgBuyPrice), 0)
  const concentrationRatio = totalValue > 0 ? maxPosition / totalValue : 0
  const concentrationScore = Math.min(25, concentrationRatio * 35)
  
  factors.push({
    name: 'Position Concentration',
    value: Math.round(concentrationScore),
    maxValue: 25,
    description: concentrationRatio > 0.5
      ? `${(concentrationRatio * 100).toFixed(0)}% in single position - very concentrated`
      : concentrationRatio > 0.3
        ? 'Moderately concentrated positions'
        : 'Well diversified positions',
    recommendation: concentrationRatio > 0.5 
      ? 'Consider spreading risk across more positions'
      : undefined,
  })
  totalScore += concentrationScore

  // Factor 2: Trading frequency (0-25)
  const tradingDays = stats.tradingPeriod.activeDays || 1
  const tradesPerDay = trades.length / tradingDays
  const frequencyScore = Math.min(25, tradesPerDay * 4)
  
  factors.push({
    name: 'Trading Frequency',
    value: Math.round(frequencyScore),
    maxValue: 25,
    description: tradesPerDay > 5
      ? `${tradesPerDay.toFixed(1)} trades/day - very high frequency`
      : tradesPerDay > 2
        ? 'Moderate trading frequency'
        : 'Conservative trading pace',
    recommendation: tradesPerDay > 5
      ? 'Consider reducing trade frequency to improve quality'
      : undefined,
  })
  totalScore += frequencyScore

  // Factor 3: Average position size (0-25)
  const sizeScore = Math.min(25, stats.avgTradeSize * 3)
  
  factors.push({
    name: 'Position Size',
    value: Math.round(sizeScore),
    maxValue: 25,
    description: stats.avgTradeSize > 3
      ? `${stats.avgTradeSize.toFixed(2)} SOL avg - large positions`
      : stats.avgTradeSize > 1
        ? 'Moderate position sizes'
        : 'Conservative position sizes',
    recommendation: stats.avgTradeSize > 3
      ? 'Consider reducing position sizes for better risk management'
      : undefined,
  })
  totalScore += sizeScore

  // Factor 4: Win rate inverse (0-25)
  const winRateRisk = Math.max(0, (1 - stats.winRate) * 25)
  
  factors.push({
    name: 'Historical Performance',
    value: Math.round(winRateRisk),
    maxValue: 25,
    description: stats.winRate > 0.6
      ? `${(stats.winRate * 100).toFixed(0)}% win rate - strong performance`
      : stats.winRate > 0.4
        ? 'Average win rate'
        : `${(stats.winRate * 100).toFixed(0)}% win rate - needs improvement`,
    recommendation: stats.winRate < 0.4
      ? 'Focus on trade quality over quantity'
      : undefined,
  })
  totalScore += winRateRisk

  const finalScore = Math.round(Math.min(100, totalScore))
  
  let level: RiskMetrics['level']
  if (finalScore < 30) level = 'Low'
  else if (finalScore < 55) level = 'Moderate'
  else if (finalScore < 75) level = 'High'
  else level = 'Extreme'

  return {
    score: finalScore,
    level,
    factors,
  }
}

export function calculatePortfolio(
  balances: TokenBalance[],
  tokenMetadata: Record<string, TokenMetadata>,
  tokenPrices: Record<string, number>
): PortfolioSummary {
  const solPrice = tokenPrices[SOL_MINT] || 0
  const solBalance = balances.find(b => b.mint === SOL_MINT)?.uiAmount || 0

  let totalValueSol = solBalance
  const holdings: PortfolioSummary['topHoldings'] = []

  // Add SOL
  holdings.push({
    mint: SOL_MINT,
    symbol: 'SOL',
    amount: solBalance,
    valueSol: solBalance,
    valueUsd: solPrice > 0 ? solBalance * solPrice : undefined,
    percentOfPortfolio: 0, // Will calculate after
  })

  // Add tokens
  for (const balance of balances) {
    if (balance.mint === SOL_MINT) continue
    
    const meta = tokenMetadata[balance.mint]
    const price = tokenPrices[balance.mint]
    
    let valueSol: number | undefined
    let valueUsd: number | undefined

    if (price && solPrice > 0) {
      valueUsd = balance.uiAmount * price
      valueSol = valueUsd / solPrice
      totalValueSol += valueSol
    }

    holdings.push({
      mint: balance.mint,
      symbol: meta?.symbol || `${balance.mint.slice(0, 4)}...`,
      amount: balance.uiAmount,
      valueSol,
      valueUsd,
      percentOfPortfolio: 0,
    })
  }

  // Calculate percentages
  for (const holding of holdings) {
    if (holding.valueSol && totalValueSol > 0) {
      holding.percentOfPortfolio = (holding.valueSol / totalValueSol) * 100
    }
  }

  // Sort by value and take top 10
  const topHoldings = holdings
    .filter(h => h.valueSol && h.valueSol > 0)
    .sort((a, b) => (b.valueSol || 0) - (a.valueSol || 0))
    .slice(0, 10)

  return {
    totalValueSol,
    totalValueUsd: solPrice > 0 ? totalValueSol * solPrice : undefined,
    solBalance,
    tokenCount: balances.filter(b => b.mint !== SOL_MINT && b.uiAmount > 0).length,
    topHoldings,
  }
}

export function analyzeWallet(
  address: string,
  transactions: HeliusTransaction[],
  balances: TokenBalance[],
  tokenMetadata: Record<string, TokenMetadata>,
  tokenPrices: Record<string, number>
): WalletAnalysis {
  // Parse all trades
  const trades = transactions
    .map(tx => parseTransaction(tx, address, tokenMetadata, tokenPrices))
    .filter((t): t is ParsedTrade => t !== null)
    .sort((a, b) => a.timestamp - b.timestamp)

  // Calculate all metrics
  const holdings = calculateHoldings(trades, tokenMetadata, tokenPrices)
  const stats = calculateStats(trades, holdings, tokenPrices)
  const profile = classifyTrader(trades, holdings, stats)
  const risk = calculateRisk(trades, holdings, stats)
  const portfolio = calculatePortfolio(balances, tokenMetadata, tokenPrices)
  const pnlHistory = calculatePnlHistory(trades, tokenPrices)

  return {
    address,
    trades,
    holdings,
    profile,
    stats,
    risk,
    portfolio,
    pnlHistory,
    fetchedAt: Date.now(),
  }
}
