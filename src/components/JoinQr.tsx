import { useMemo } from 'react'
import { encode } from 'uqr'
import { isWine } from '../lib/brand'

/** Link a phone camera opens to land on Join with code and pin filled in */
export function joinUrl(roomCode: string, pin: string | number): string {
  return `${window.location.origin}/join?code=${encodeURIComponent(roomCode)}&pin=${encodeURIComponent(String(pin))}`
}

interface JoinQrProps {
  roomCode: string
  pin: string | number
  className?: string
  /** The brand badge in the middle, off for the tiny top bar code */
  logo?: boolean
}

const THEME = isWine
  ? { dot: '#1a0a10', eye: '#6e1f30', logo: '/wine/favicon.svg', roundLogo: false }
  : { dot: '#0d1712', eye: '#e91e63', logo: '/icon-512.png', roundLogo: true }

/** Quiet zone around the code, in modules */
const PAD = 2
/** Share of the width the logo covers; high error correction reads through it */
const LOGO_SHARE = 0.24

const inFinder = (x: number, y: number, size: number): boolean =>
  (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7)

/** Dotted QR with rounded brand coloured eyes, so it looks at home on the TV and still scans across a room */
export function JoinQr({ roomCode, pin, className, logo = true }: JoinQrProps) {
  const url = joinUrl(roomCode, pin)
  const { size, dots, eyes, hole } = useMemo(() => {
    const qr = encode(url, { ecc: logo ? 'H' : 'M', border: 0 })
    const n = qr.size
    const holeSize = logo ? Math.ceil(n * LOGO_SHARE) | 1 : 0
    const holeStart = (n - holeSize) / 2
    const inHole = (x: number, y: number): boolean =>
      holeSize > 0 && x >= holeStart - 0.5 && x < holeStart + holeSize + 0.5 && y >= holeStart - 0.5 && y < holeStart + holeSize + 0.5
    const centres = qr.data.flatMap((row, y) =>
      row.flatMap((dark, x) => (dark && !inFinder(x, y, n) && !inHole(x, y) ? [[x + PAD + 0.5, y + PAD + 0.5]] : [])),
    )
    return {
      size: n + PAD * 2,
      dots: centres,
      eyes: [
        [PAD, PAD],
        [PAD + n - 7, PAD],
        [PAD, PAD + n - 7],
      ],
      hole: { start: holeStart + PAD, size: holeSize },
    }
  }, [url, logo])

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={`rounded-2xl bg-white ${className ?? ''}`} role="img" aria-label={`QR code to join room ${roomCode}`}>
      {/* Dots blur together when the code is tiny, so the top bar one keeps square modules */}
      <g fill={THEME.dot}>
        {dots.map(([cx, cy]) =>
          logo ? <circle key={`${cx}:${cy}`} cx={cx} cy={cy} r={0.46} /> : <rect key={`${cx}:${cy}`} x={cx - 0.5} y={cy - 0.5} width={1} height={1} />,
        )}
      </g>
      {eyes.map(([x, y]) => (
        <g key={`${x}:${y}`} fill="none">
          <rect x={x + 0.5} y={y + 0.5} width={6} height={6} rx={1.9} stroke={THEME.eye} strokeWidth={1} />
          <rect x={x + 2} y={y + 2} width={3} height={3} rx={0.9} fill={THEME.eye} />
        </g>
      ))}
      {logo && hole.size > 0 && (
        <>
          {THEME.roundLogo && (
            <clipPath id={`qrLogo${roomCode}`}>
              <circle cx={hole.start + hole.size / 2} cy={hole.start + hole.size / 2} r={hole.size / 2 - 0.4} />
            </clipPath>
          )}
          <image
            href={THEME.logo}
            x={hole.start}
            y={hole.start}
            width={hole.size}
            height={hole.size}
            preserveAspectRatio="xMidYMid meet"
            clipPath={THEME.roundLogo ? `url(#qrLogo${roomCode})` : undefined}
          />
        </>
      )}
    </svg>
  )
}
