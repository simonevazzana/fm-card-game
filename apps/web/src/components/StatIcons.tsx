import type { ReactNode } from 'react'

function Icon ({ children }: { children: ReactNode }) {
  return (
    <svg
      className='stat-icon'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.8'
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
      focusable='false'
    >
      {children}
    </svg>
  )
}

export function CalendarIcon () {
  return (
    <Icon>
      <rect x='3' y='5' width='18' height='16' rx='3' />
      <path d='M3 10h18M8 3v4M16 3v4' />
      <path d='M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01' strokeWidth='2.4' />
    </Icon>
  )
}

export function RulerIcon () {
  return (
    <Icon>
      <path d='M4 16 16 4l4 4L8 20z' />
      <path d='m8 12 2 2M11 9l2 2M14 6l2 2' />
    </Icon>
  )
}

export function FieldIcon () {
  return (
    <Icon>
      <rect x='3' y='4' width='18' height='16' rx='2' />
      <path d='M12 4v16M3 9h3v6H3M21 9h-3v6h3' />
      <circle cx='12' cy='12' r='2.5' />
    </Icon>
  )
}

export function BallIcon () {
  return (
    <Icon>
      <circle cx='12' cy='12' r='9' />
      <path d='m12 7 4 3-1.5 4.5h-5L8 10z' />
      <path d='M12 3v4M4 8l4 2M20 8l-4 2M6 19l3.5-4.5M18 19l-3.5-4.5' />
    </Icon>
  )
}

export function ConcededBallIcon () {
  return (
    <Icon>
      <circle cx='11' cy='13' r='7' />
      <path d='m11 9 3 2-1 3.5h-4L8 11z' />
      <path d='m16 4 5 5M21 4l-5 5' strokeWidth='2.2' />
    </Icon>
  )
}

export function BootIcon () {
  return (
    <Icon>
      <path d='M7 4v8l5 1.5 4 2c2 .8 3 2.2 3 4.5H7l-2-2V4z' />
      <path d='M7 20v-2M11 20v-2M15 20v-2M19 20v-2' />
    </Icon>
  )
}

export function GloveIcon () {
  return (
    <Icon>
      <path d='M7 11V6a2 2 0 0 1 4 0v5' />
      <path d='M11 10V4a2 2 0 0 1 4 0v6' />
      <path d='M15 10V5a2 2 0 0 1 4 0v7' />
      <path d='M7 11l-2-1a2 2 0 0 0-2 2c0 4 2 6 4 8h9c2-2 3-4 3-7V8' />
    </Icon>
  )
}

export function GraphIcon () {
  return (
    <Icon>
      <path d='M4 19V5M4 19h16' />
      <path d='m7 15 4-4 3 2 5-6' />
    </Icon>
  )
}

export function SparkleGraphIcon () {
  return (
    <Icon>
      <path d='M4 19V5M4 19h14' />
      <path d='m7 15 3-3 2 1.5 3-4' />
      <path d='m19 3 .7 1.8L21.5 5.5l-1.8.7L19 8l-.7-1.8L16.5 5.5l1.8-.7z' />
    </Icon>
  )
}

export function BrainIcon () {
  return (
    <Icon>
      <path d='M12 5a3 3 0 0 0-5-1 3 3 0 0 0-4 4 3 3 0 0 0 2 5 3 3 0 0 0 4 4 3 3 0 0 0 3 2V5z' />
      <path d='M12 5a3 3 0 0 1 5-1 3 3 0 0 1 4 4 3 3 0 0 1-2 5 3 3 0 0 1-4 4 3 3 0 0 1-3 2V5z' />
      <path d='M8 10h4M12 14h4M7 14h2' />
    </Icon>
  )
}

export function MuscleIcon () {
  return (
    <Icon>
      <path d='M5 14a4 4 0 0 1 4-4h3a3 3 0 0 1 3 3l3-5 3 2-4 7a4 4 0 0 1-3.5 2H9a4 4 0 0 1-4-4z' />
      <path d='m9 10 2 3' />
    </Icon>
  )
}

export function WrenchIcon () {
  return (
    <Icon>
      <path d='M14.5 6a4 4 0 0 0-5 5L4 16.5a2.1 2.1 0 0 0 3 3l5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-3-3z' />
    </Icon>
  )
}

export function ExplosionIcon () {
  return (
    <Icon>
      <path d='m12 3 2 4 4-2-1 4 4 1-3 3 2 4-4-1-2 4-2-4-4 1 2-4-3-3 4-1-1-4 4 2z' />
    </Icon>
  )
}

export function ShieldIcon () {
  return (
    <Icon>
      <path d='M12 3 19 6v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z' />
    </Icon>
  )
}

export function StarIcon () {
  return (
    <Icon>
      <path d='m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z' />
    </Icon>
  )
}
