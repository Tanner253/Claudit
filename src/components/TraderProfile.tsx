'use client'

import type { TraderProfile as TraderProfileType } from '@/lib/types'

interface TraderProfileProps {
  profile: TraderProfileType
}

const TYPE_ICONS: Record<TraderProfileType['type'], string> = {
  'Degen': '🎰',
  'Swing Trader': '📊',
  'Diamond Hands': '💎',
  'Paper Hands': '📄',
  'Sniper': '🎯',
  'Whale': '🐋',
  'New Trader': '🌱',
}

const TYPE_COLORS: Record<TraderProfileType['type'], string> = {
  'Degen': 'from-orange-500 to-red-500',
  'Swing Trader': 'from-blue-500 to-cyan-500',
  'Diamond Hands': 'from-cyan-400 to-blue-500',
  'Paper Hands': 'from-gray-400 to-gray-500',
  'Sniper': 'from-green-500 to-emerald-500',
  'Whale': 'from-purple-500 to-indigo-500',
  'New Trader': 'from-lime-400 to-green-500',
}

export function TraderProfile({ profile }: TraderProfileProps) {
  const icon = TYPE_ICONS[profile.type]
  const gradient = TYPE_COLORS[profile.type]

  return (
    <div className="bg-[var(--card)] rounded-xl p-5 border border-[var(--border)]">
      <div className="flex items-start gap-4 mb-4">
        <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-2xl shadow-lg`}>
          {icon}
        </div>
        <div className="flex-1">
          <h3 className="text-xl font-bold text-white">{profile.type}</h3>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">{profile.description}</p>
        </div>
      </div>

      {/* Characteristics */}
      <div className="mb-4">
        <p className="text-xs text-[var(--muted-foreground)] uppercase tracking-wide mb-2">
          Characteristics
        </p>
        <div className="flex flex-wrap gap-2">
          {profile.characteristics.map((char, index) => (
            <span
              key={index}
              className="px-2.5 py-1 bg-[var(--secondary)] rounded-full text-xs text-[var(--foreground)]"
            >
              {char}
            </span>
          ))}
        </div>
      </div>

      {/* Strengths & Weaknesses */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="text-xs text-[var(--accent)] uppercase tracking-wide mb-2 flex items-center gap-1">
            <span>✓</span> Strengths
          </p>
          <ul className="space-y-1">
            {profile.strengths.slice(0, 3).map((strength, index) => (
              <li key={index} className="text-xs text-[var(--muted-foreground)]">
                {strength}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs text-[var(--accent-red)] uppercase tracking-wide mb-2 flex items-center gap-1">
            <span>!</span> Weaknesses
          </p>
          <ul className="space-y-1">
            {profile.weaknesses.slice(0, 3).map((weakness, index) => (
              <li key={index} className="text-xs text-[var(--muted-foreground)]">
                {weakness}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
