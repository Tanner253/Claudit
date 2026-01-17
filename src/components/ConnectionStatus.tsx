'use client'

import { useState, useEffect } from 'react'

export function ConnectionStatus() {
  const [status, setStatus] = useState<'checking' | 'online' | 'offline'>('checking')

  useEffect(() => {
    const checkConnection = async () => {
      try {
        // Simple health check - just see if we can reach our own API
        const response = await fetch('/api/health', { 
          method: 'GET',
          cache: 'no-store' 
        })
        setStatus(response.ok ? 'online' : 'offline')
      } catch {
        setStatus('offline')
      }
    }

    checkConnection()
    const interval = setInterval(checkConnection, 30000) // Check every 30s

    return () => clearInterval(interval)
  }, [])

  return (
    <div className="fixed top-4 right-4 z-50 flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--card)] border border-[var(--border)] text-xs font-medium">
      <span
        className={`w-2 h-2 rounded-full ${
          status === 'checking'
            ? 'bg-yellow-500 animate-pulse'
            : status === 'online'
              ? 'bg-green-500'
              : 'bg-red-500'
        }`}
      />
      <span className="text-[var(--muted-foreground)]">
        {status === 'checking' ? 'Connecting...' : status === 'online' ? 'Online' : 'Offline'}
      </span>
    </div>
  )
}

