# 🔍 Claudit

**Your Personal AI-Powered Memecoin Trading Coach**

Claudit analyzes your Solana wallet's trading history and provides personalized insights, risk assessment, and coaching powered by Claude AI. Paste any wallet address to get a comprehensive analysis of trading patterns, P&L, and actionable advice to improve your trading.

## ✨ Features

### 📊 Deep Wallet Analysis
- Fetches up to 200+ swap transactions from Helius API
- Real-time token prices from Jupiter
- Current portfolio balances and valuations
- Accurate P&L calculations with cost basis tracking

### 🎯 Trader Profiling
Automatically classifies trading style:
- **Sniper** - Quick in, quick out with precision
- **Degen** - High-frequency trading
- **Diamond Hands** - Long-term holder
- **Paper Hands** - Quick to exit
- **Swing Trader** - Strategic medium-term trades
- **Whale** - Large position sizes
- **New Trader** - Just getting started

### 📈 Performance Metrics
- Win rate & profit factor
- Total P&L (SOL & USD)
- Average hold time
- Best/worst trades
- Per-token breakdown

### ⚠️ Risk Assessment
- Overall risk score (0-100)
- Position concentration analysis
- Trading frequency evaluation
- Historical performance factors

### 🤖 AI Trading Coach
- Powered by Claude (Anthropic)
- Personalized advice based on your actual trading data
- References specific trades and tokens
- Markdown-formatted responses
- Conversation history support

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- [Helius API Key](https://helius.dev) (free tier available)
- [Anthropic API Key](https://console.anthropic.com)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/claudit.git
   cd claudit
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Create a `.env.local` file in the root directory:
   ```env
   # Required: Helius API Key for Solana blockchain data
   HELIUS_API_KEY=your_helius_api_key_here

   # Required: Anthropic API Key for Claude AI chat
   ANTHROPIC_API_KEY=your_anthropic_api_key_here
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open in browser**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🛠️ Tech Stack

- **Framework**: [Next.js 15](https://nextjs.org/) (App Router)
- **Styling**: [Tailwind CSS 4](https://tailwindcss.com/)
- **Charts**: [Recharts](https://recharts.org/)
- **AI**: [Claude API](https://anthropic.com/) (Anthropic)
- **Blockchain Data**: [Helius API](https://helius.dev/)
- **Token Prices**: [Jupiter Price API](https://jup.ag/)
- **Language**: TypeScript

## 📁 Project Structure

```
claudit/
├── app/                    # Next.js App Router
│   ├── api/               # API Routes
│   │   ├── chat/          # Claude AI chat endpoint
│   │   ├── wallet/        # Wallet data fetching
│   │   └── health/        # Health check endpoint
│   ├── globals.css        # Global styles
│   ├── layout.tsx         # Root layout
│   └── page.tsx           # Home page
├── src/
│   ├── components/        # React components
│   │   ├── ChatPanel.tsx
│   │   ├── Dashboard.tsx
│   │   ├── PnLChart.tsx
│   │   ├── PortfolioSummary.tsx
│   │   ├── RiskGauge.tsx
│   │   ├── TokenDistribution.tsx
│   │   ├── TradeHistory.tsx
│   │   ├── TraderProfile.tsx
│   │   └── WalletInput.tsx
│   ├── hooks/             # Custom React hooks
│   │   ├── useChat.ts
│   │   └── useWalletData.ts
│   └── lib/               # Utilities
│       ├── analyzer.ts    # Wallet analysis logic
│       └── types.ts       # TypeScript types
├── middleware.ts          # Next.js middleware
└── package.json
```

## 🔑 API Keys

### Helius (Required)
1. Go to [helius.dev](https://helius.dev)
2. Sign up for a free account
3. Create a new project
4. Copy your API key

### Anthropic (Required)
1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Sign up and add credits
3. Generate an API key
4. Copy your API key

## 🚢 Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Import the project in [Vercel](https://vercel.com)
3. Add environment variables in Vercel dashboard:
   - `HELIUS_API_KEY`
   - `ANTHROPIC_API_KEY`
4. Deploy!

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yourusername/claudit)

## 📝 Usage

1. **Enter a Wallet Address**
   - Paste any Solana wallet address
   - Click "Analyze Wallet"

2. **View Analysis**
   - See trader profile and characteristics
   - Review P&L chart and trade history
   - Check risk assessment

3. **Chat with AI Coach**
   - Ask questions about your trading
   - Get personalized advice
   - Learn from your patterns

### Example Questions to Ask
- "Am I trading too frequently?"
- "What are my biggest mistakes?"
- "Analyze my [TOKEN] trades"
- "How can I improve my win rate?"
- "Roast my trading - be honest"

## ⚠️ Disclaimer

This tool is for educational and informational purposes only. It is **not financial advice**. Trading memecoins and cryptocurrencies involves significant risk. Always do your own research and never invest more than you can afford to lose.

## 📄 License

MIT License - feel free to use this project for your own purposes.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

Built with 💜 using Claude AI and Next.js

