type BrandMarkProps = {
  className?: string
}

export function BrandMark ({ className }: BrandMarkProps) {
  return (
    <svg
      className={className}
      viewBox='0 0 64 64'
      aria-hidden='true'
      focusable='false'
    >
      <rect width='64' height='64' rx='18' fill='#0F3D2A' />
      <g transform='rotate(-6 32 32)'>
        <rect x='21' y='13' width='23' height='39' rx='5' fill='#F5F2E8' />
        <rect x='21' y='13' width='23' height='10' rx='5' fill='#C9F26B' />
        <rect
          x='26'
          y='30'
          width='13'
          height='2.4'
          rx='1.2'
          fill='#0B251A'
          opacity='.85'
        />
        <rect
          x='26'
          y='36'
          width='9'
          height='2.4'
          rx='1.2'
          fill='#0B251A'
          opacity='.45'
        />
        <circle
          cx='40'
          cy='47'
          r='4.5'
          fill='#C9F26B'
          stroke='#0B251A'
          strokeWidth='1.8'
        />
      </g>
    </svg>
  )
}
