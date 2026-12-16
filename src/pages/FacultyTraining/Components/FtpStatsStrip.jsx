import React from 'react'

const TILES = [
  { key: 'overdue', label: 'Overdue', color: '#cf1322' },
  { key: 'dueToday', label: 'Due today', color: '#1677ff' },
  { key: 'pending', label: 'Pending', color: '#1677ff' },
  { key: 'inReview', label: 'In review', color: '#722ed1' },
  { key: 'rework', label: 'Rework', color: '#fa8c16' },
  { key: 'approved', label: 'Approved', color: '#52c41a' },
]

// Compact counts row. Zero counts are dimmed so the non-empty ones stand out.
function FtpStatsStrip({ counts }) {
  const c = counts || {}
  return (
    <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
      {TILES.map((tile) => {
        const value = c[tile.key] || 0
        return (
          <div
            key={tile.key}
            className="rounded-lg border border-solid border-gray-200 bg-white px-3 py-2"
            style={{ borderLeft: `3px solid ${value ? tile.color : '#e5e7eb'}` }}
          >
            <div className="text-xs text-gray-500">{tile.label}</div>
            <div className="text-lg font-semibold" style={{ color: value ? tile.color : '#9ca3af' }}>
              {value}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default FtpStatsStrip
