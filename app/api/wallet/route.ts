import { NextRequest, NextResponse } from 'next/server'

const HELIUS_API_URL = 'https://api.helius.xyz/v0'
const JUPITER_PRICE_API = 'https://api.jup.ag/price/v2'

interface HeliusTransaction {
  signature: string
  timestamp: number
  type: string
  source: string
  fee: number
  feePayer: string
  description: string
  events: {
    swap?: {
      nativeInput?: { account: string; amount: string }
      nativeOutput?: { account: string; amount: string }
      tokenInputs: Array<{ mint: string; tokenAmount: number; fromUserAccount: string }>
      tokenOutputs: Array<{ mint: string; tokenAmount: number; toUserAccount: string }>
    }
  }
  nativeTransfers: Array<{
    fromUserAccount: string
    toUserAccount: string
    amount: number
  }>
  tokenTransfers: Array<{
    mint: string
    tokenAmount: number
    fromUserAccount: string
    toUserAccount: string
  }>
}

interface TokenBalance {
  mint: string
  amount: number
  decimals: number
  uiAmount: number
}

interface TokenPrice {
  id: string
  price: number
}

// Fetch token prices from Jupiter
async function fetchTokenPrices(mints: string[]): Promise<Map<string, number>> {
  const priceMap = new Map<string, number>()
  
  if (mints.length === 0) return priceMap

  try {
    // Jupiter allows up to 100 tokens per request
    const uniqueMints = [...new Set(mints)].slice(0, 100)
    const response = await fetch(
      `${JUPITER_PRICE_API}?ids=${uniqueMints.join(',')}`,
      { next: { revalidate: 60 } } // Cache for 60 seconds
    )

    if (response.ok) {
      const data = await response.json()
      if (data.data) {
        for (const [mint, info] of Object.entries(data.data)) {
          const priceInfo = info as TokenPrice
          if (priceInfo.price) {
            priceMap.set(mint, priceInfo.price)
          }
        }
      }
    }
  } catch (error) {
    console.error('Failed to fetch token prices:', error)
  }

  return priceMap
}

// Fetch current token balances using Helius
async function fetchTokenBalances(address: string, apiKey: string): Promise<TokenBalance[]> {
  try {
    const response = await fetch(
      `${HELIUS_API_URL}/addresses/${address}/balances?api-key=${apiKey}`
    )

    if (!response.ok) {
      console.error('Failed to fetch balances:', response.status)
      return []
    }

    const data = await response.json()
    
    const balances: TokenBalance[] = []
    
    // Add SOL balance
    if (data.nativeBalance) {
      balances.push({
        mint: 'So11111111111111111111111111111111111111112',
        amount: data.nativeBalance,
        decimals: 9,
        uiAmount: data.nativeBalance / 1e9
      })
    }

    // Add token balances
    if (data.tokens && Array.isArray(data.tokens)) {
      for (const token of data.tokens) {
        if (token.amount > 0) {
          balances.push({
            mint: token.mint,
            amount: token.amount,
            decimals: token.decimals || 9,
            uiAmount: token.amount / Math.pow(10, token.decimals || 9)
          })
        }
      }
    }

    return balances
  } catch (error) {
    console.error('Error fetching balances:', error)
    return []
  }
}

// Fetch transaction history with pagination
async function fetchTransactionHistory(
  address: string,
  apiKey: string,
  maxTransactions: number = 200
): Promise<HeliusTransaction[]> {
  const allTransactions: HeliusTransaction[] = []
  let lastSignature: string | undefined

  try {
    while (allTransactions.length < maxTransactions) {
      const url = new URL(`${HELIUS_API_URL}/addresses/${address}/transactions`)
      url.searchParams.set('api-key', apiKey)
      url.searchParams.set('limit', '100')
      url.searchParams.set('type', 'SWAP')
      
      if (lastSignature) {
        url.searchParams.set('before', lastSignature)
      }

      const response = await fetch(url.toString())

      if (!response.ok) {
        console.error('Helius API error:', response.status)
        break
      }

      const transactions: HeliusTransaction[] = await response.json()
      
      if (transactions.length === 0) break
      
      allTransactions.push(...transactions)
      lastSignature = transactions[transactions.length - 1].signature

      // If we got less than 100, we've reached the end
      if (transactions.length < 100) break
    }

    console.log(`Fetched ${allTransactions.length} SWAP transactions`)
    return allTransactions
  } catch (error) {
    console.error('Error fetching transaction history:', error)
    return allTransactions
  }
}

// Fetch token metadata
async function fetchTokenMetadata(
  mints: string[],
  apiKey: string
): Promise<Map<string, { symbol: string; name: string; decimals: number }>> {
  const metadataMap = new Map<string, { symbol: string; name: string; decimals: number }>()
  
  if (mints.length === 0) return metadataMap

  try {
    const uniqueMints = [...new Set(mints)].slice(0, 100)
    
    const response = await fetch(`${HELIUS_API_URL}/token-metadata?api-key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mintAccounts: uniqueMints })
    })

    if (response.ok) {
      const data = await response.json()
      if (Array.isArray(data)) {
        for (const token of data) {
          if (token.account && token.onChainMetadata?.metadata) {
            const meta = token.onChainMetadata.metadata
            metadataMap.set(token.account, {
              symbol: meta.symbol || token.account.slice(0, 4),
              name: meta.name || 'Unknown',
              decimals: token.onChainAccountInfo?.accountInfo?.data?.parsed?.info?.decimals || 9
            })
          } else if (token.account && token.legacyMetadata) {
            metadataMap.set(token.account, {
              symbol: token.legacyMetadata.symbol || token.account.slice(0, 4),
              name: token.legacyMetadata.name || 'Unknown',
              decimals: 9
            })
          }
        }
      }
    }
  } catch (error) {
    console.error('Failed to fetch token metadata:', error)
  }

  return metadataMap
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const address = searchParams.get('address')

  if (!address) {
    return NextResponse.json({ error: 'Wallet address is required' }, { status: 400 })
  }

  // Validate Solana address format
  const solanaAddressRegex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/
  if (!solanaAddressRegex.test(address)) {
    return NextResponse.json({ error: 'Invalid Solana wallet address' }, { status: 400 })
  }

  const apiKey = process.env.HELIUS_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: 'API not configured. Please add HELIUS_API_KEY to environment variables.' },
      { status: 500 }
    )
  }

  try {
    console.log(`\n=== Fetching comprehensive wallet data for ${address} ===`)

    // Fetch all data in parallel
    const [transactions, balances] = await Promise.all([
      fetchTransactionHistory(address, apiKey, 200),
      fetchTokenBalances(address, apiKey)
    ])

    // Collect all unique token mints
    const allMints = new Set<string>()
    
    for (const tx of transactions) {
      if (tx.events?.swap) {
        tx.events.swap.tokenInputs?.forEach(t => allMints.add(t.mint))
        tx.events.swap.tokenOutputs?.forEach(t => allMints.add(t.mint))
      }
      tx.tokenTransfers?.forEach(t => allMints.add(t.mint))
    }
    
    balances.forEach(b => allMints.add(b.mint))

    // Fetch metadata and prices for all tokens
    const [tokenMetadata, tokenPrices] = await Promise.all([
      fetchTokenMetadata([...allMints], apiKey),
      fetchTokenPrices([...allMints])
    ])

    console.log(`Found ${transactions.length} transactions, ${balances.length} token balances`)
    console.log(`Fetched metadata for ${tokenMetadata.size} tokens, prices for ${tokenPrices.size} tokens`)

    // Convert maps to objects for JSON serialization
    const metadataObj: Record<string, { symbol: string; name: string; decimals: number }> = {}
    tokenMetadata.forEach((v, k) => { metadataObj[k] = v })

    const pricesObj: Record<string, number> = {}
    tokenPrices.forEach((v, k) => { pricesObj[k] = v })

    return NextResponse.json({
      address,
      transactions,
      balances,
      tokenMetadata: metadataObj,
      tokenPrices: pricesObj,
      fetchedAt: Date.now(),
      stats: {
        transactionCount: transactions.length,
        tokenCount: balances.length,
        uniqueTokensTraded: allMints.size
      }
    })
  } catch (error) {
    console.error('Error fetching wallet data:', error)
    return NextResponse.json(
      {
        error: 'Failed to fetch wallet data',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
