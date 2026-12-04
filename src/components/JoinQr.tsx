import { useMemo } from 'react'
import { encode } from 'uqr'

/** Link a phone camera opens to land on Join with code and pin filled in */
export function joinUrl(roomCode: string, pin: string | number): string {
  return `${window.location.origin}/join?code=${encodeURIComponent(roomCode)}&pin=${encodeURIComponent(String(pin))}`
}

interface JoinQrProps {
  roomCode: string
  pin: string | number
  className?: string
}

/** Black on white QR with a quiet zone, so it scans from across the room on a TV */
export function JoinQr({ roomCode, pin, className }: JoinQrProps) {
  const url = joinUrl(roomCode, pin)
  const { size, path } = useMemo(() => {
    const qr = encode(url, { ecc: 'M', border: 2 })
    const cells = qr.data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')))
    return { size: qr.size, path: cells.join('') }
  }, [url])

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={`rounded-lg bg-white ${className ?? ''}`} shapeRendering="crispEdges" role="img" aria-label={`QR code to join room ${roomCode}`}>
      <path d={path} fill="#000" />
    </svg>
  )
}
