function PackBase () {
  return (
    <>
      <rect x='4' y='6' width='12' height='15' rx='2' />
      <path d='M4 10h12M8 3v3M12 3v3' />
    </>
  )
}

export function TimePackIcon () {
  return (
    <svg
      className='resource-icon'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.8'
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
      focusable='false'
    >
      <PackBase />
      <circle cx='17' cy='16' r='4' />
      <path d='M17 14.2V16l1.4 1' />
    </svg>
  )
}

export function GameplayPackIcon () {
  return (
    <svg
      className='resource-icon'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.8'
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
      focusable='false'
    >
      <PackBase />
      <circle cx='17' cy='16' r='4' />
      <path d='m17 14 1.5 1.1-.5 1.8h-2l-.5-1.8z' />
    </svg>
  )
}

export function ShardIcon () {
  return (
    <svg
      className='resource-icon resource-icon--shard'
      viewBox='0 0 24 24'
      aria-hidden='true'
      focusable='false'
    >
      <path
        d='M12 2 20 8l-8 14L4 8z'
        fill='currentColor'
        stroke='currentColor'
        strokeWidth='1.2'
        strokeLinejoin='round'
      />
      <path
        d='M4 8h16M12 2 8 8l4 14 4-14z'
        fill='none'
        stroke='rgba(4, 18, 13, 0.35)'
        strokeWidth='1'
        strokeLinejoin='round'
      />
    </svg>
  )
}
