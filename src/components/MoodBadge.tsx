import type { ScoreMood } from '../lib/scoring'

const TITLE: Record<ScoreMood, string> = {
  santa: 'Santa: scores well above the room',
  grinch: 'Grinch: scores well below the room',
}

/** Santa hat for the generous tasters, a grumpy green face for the harsh ones */
export function MoodBadge({ mood, className = 'h-6 w-6' }: { mood: ScoreMood | undefined; className?: string }) {
  if (!mood) {
    return null
  }
  return (
    <span title={TITLE[mood]} aria-label={TITLE[mood]} role="img" className={`inline-flex shrink-0 items-center justify-center ${className}`}>
      {mood === 'santa' ? <span className="text-[1.15em] leading-none">🎅</span> : <GrumpFace />}
    </span>
  )
}

function GrumpFace() {
  return (
    <svg viewBox="0 0 32 32" className="h-full w-full" aria-hidden>
      <path d="M5 13c0-6 5-10 11-10s11 4 11 10v5c0 6-5 11-11 11S5 24 5 18z" fill="#7fae3a" stroke="#3f5f17" strokeWidth="1.5" />
      <path d="M9 11.5l6 2.2M23 11.5l-6 2.2" stroke="#2b3d10" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="12.3" cy="15.6" rx="2.2" ry="1.6" fill="#f4e04d" />
      <ellipse cx="19.7" cy="15.6" rx="2.2" ry="1.6" fill="#f4e04d" />
      <circle cx="12.8" cy="15.8" r="0.9" fill="#1a1a1a" />
      <circle cx="19.2" cy="15.8" r="0.9" fill="#1a1a1a" />
      <path d="M9.5 21.5c3 2.6 9.5 2.6 13 -1.5" stroke="#2b3d10" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  )
}
