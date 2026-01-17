export interface TokenTransfer {
  mint: string
  tokenAmount: number
  fromUserAccount: string
  toUserAccount: string
}

export interface SwapEvent {
  nativeInput?: { account: string; amount: string }
  nativeOutput?: { account: string; amount: string }
  tokenInputs: TokenTransfer[]
  tokenOutputs: TokenTransfer[]
  tokenFees?: TokenTransfer[]
  nativeFees?: { account: string; amount: string }[]
  innerSwaps?: SwapEvent[]
}

export interface HeliusTransaction {
  signature: string
  timestamp: number
  type: string
  source: string
  fee: number
  feePayer: string
  description: string
  events: {
    swap?: SwapEvent
  }
  nativeTransfers: {
    fromUserAccount: string
    toUserAccount: string
    amount: number
  }[]
  tokenTransfers: TokenTransfer[]
}

export interface TokenBalance {
  mint: string
  amount: number
  decimals: number
  uiAmount: number
}

export interface TokenMetadata {
  symbol: string
  name: string
  decimals: number
}

export interface ParsedTrade {
  signature: string
  timestamp: number
  type: 'buy' | 'sell'
  tokenMint: string
  tokenSymbol: string
  tokenName: string
  tokenAmount: number
  solAmount: number
  pricePerToken: number
  priceUsd?: number
  valueUsd?: number
  dex: string
  pnl?: number
  pnlPercent?: number
}

export interface TokenHolding {
  mint: string
  symbol: string
  name: string
  totalBought: number
  totalSold: number
  avgBuyPrice: number
  avgSellPrice: number
  realizedPnl: number
  realizedPnlUsd?: number
  currentHolding: number
  currentValue?: number
  currentValueUsd?: number
  unrealizedPnl?: number
  unrealizedPnlPercent?: number
  tradeCount: number
  firstTrade: number
  lastTrade: number
}

export interface TraderProfile {
  type: 'Degen' | 'Swing Trader' | 'Diamond Hands' | 'Paper Hands' | 'Sniper' | 'Whale' | 'New Trader'
  description: string
  characteristics: string[]
  strengths: string[]
  weaknesses: string[]
}

export interface TradingStats {
  totalTrades: number
  totalBuys: number
  totalSells: number
  winRate: number
  totalPnl: number
  totalPnlUsd?: number
  avgHoldTime: number
  avgTradeSize: number
  avgTradeSizeUsd?: number
  largestWin: number
  largestLoss: number
  profitFactor: number
  bestTrade: ParsedTrade | null
  worstTrade: ParsedTrade | null
  mostTradedTokens: { mint: string; symbol: string; name: string; count: number; pnl: number }[]
  tradingPeriod: {
    firstTrade: number
    lastTrade: number
    activeDays: number
  }
}

export interface RiskMetrics {
  score: number
  level: 'Low' | 'Moderate' | 'High' | 'Extreme'
  factors: {
    name: string
    value: number
    maxValue: number
    description: string
    recommendation?: string
  }[]
}

export interface PortfolioSummary {
  totalValueSol: number
  totalValueUsd?: number
  solBalance: number
  tokenCount: number
  topHoldings: {
    mint: string
    symbol: string
    amount: number
    valueSol?: number
    valueUsd?: number
    percentOfPortfolio: number
  }[]
}

export interface WalletAnalysis {
  address: string
  trades: ParsedTrade[]
  holdings: TokenHolding[]
  profile: TraderProfile
  stats: TradingStats
  risk: RiskMetrics
  portfolio: PortfolioSummary
  pnlHistory: { timestamp: number; cumulativePnl: number; cumulativePnlUsd?: number }[]
  fetchedAt: number
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: number
}

// API Response types
export interface WalletApiResponse {
  address: string
  transactions: HeliusTransaction[]
  balances: TokenBalance[]
  tokenMetadata: Record<string, TokenMetadata>
  tokenPrices: Record<string, number>
  fetchedAt: number
  stats: {
    transactionCount: number
    tokenCount: number
    uniqueTokensTraded: number
  }
}
