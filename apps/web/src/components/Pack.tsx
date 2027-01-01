import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent
} from 'react'
import { BrandMark } from './BrandMark.tsx'
import { PlayerCard, type PlayerCardData } from './PlayerCard.tsx'

type PackProps = {
  cards: PlayerCardData[]
  onClose: () => void
  eyebrow?: string
  title?: string
  revealTitle?: string
  packTitle?: string
  packSubtitle?: string
  continueLabel?: string
}

type PackPhase = 'pack' | 'opening' | 'cards'

const SWIPE_THRESHOLD = 60
const BASE_RARITIES = new Set(['bronze', 'silver', 'gold', 'diamond'])

function isSpecialRarity (rarity: string): boolean {
  return !BASE_RARITIES.has(rarity)
}

export function Pack ({
  cards,
  onClose,
  eyebrow = 'Starter pack',
  title = 'Your first cards are inside',
  revealTitle = 'Reveal your players',
  packTitle = 'Starter Pack',
  packSubtitle = 'FM Cards',
  continueLabel = 'Continue'
}: PackProps) {
  const [phase, setPhase] = useState<PackPhase>('pack')
  const [dragX, setDragX] = useState(0)
  const [revealed, setRevealed] = useState<Set<string>>(new Set())
  const pointerId = useRef<number | null>(null)
  const startX = useRef(0)

  const allRevealed =
    cards.length > 0 &&
    cards.every((_card, index) => revealed.has(`${index}`))

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  useEffect(() => {
    if (phase !== 'opening') {
      return
    }

    const timeout = window.setTimeout(() => setPhase('cards'), 750)

    return () => window.clearTimeout(timeout)
  }, [phase])

  function openPack () {
    if (phase !== 'pack') {
      return
    }

    setDragX(0)
    setPhase('opening')
  }

  function handlePointerDown (event: PointerEvent<HTMLDivElement>) {
    if (phase !== 'pack') {
      return
    }

    pointerId.current = event.pointerId
    startX.current = event.clientX
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function handlePointerMove (event: PointerEvent<HTMLDivElement>) {
    if (pointerId.current !== event.pointerId) {
      return
    }

    setDragX(event.clientX - startX.current)
  }

  function handlePointerUp (event: PointerEvent<HTMLDivElement>) {
    if (pointerId.current !== event.pointerId) {
      return
    }

    const delta = event.clientX - startX.current
    pointerId.current = null

    if (Math.abs(delta) >= SWIPE_THRESHOLD) {
      openPack()
      return
    }

    setDragX(0)
  }

  function handlePointerCancel () {
    pointerId.current = null
    setDragX(0)
  }

  function handleKeyDown (event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      openPack()
    }
  }

  function revealCard (cardKey: string) {
    setRevealed((current) => {
      if (current.has(cardKey)) {
        return current
      }

      const next = new Set(current)
      next.add(cardKey)
      return next
    })
  }

  function revealAll () {
    setRevealed(new Set(cards.map((_card, index) => `${index}`)))
  }

  return (
    <div
      className='starter-pack'
      role='dialog'
      aria-modal='true'
      aria-labelledby='starter-pack-title'
    >
      {phase === 'pack' || phase === 'opening'
        ? (
          <div className='starter-pack__opening'>
            <p className='eyebrow'>{eyebrow}</p>
            <h1 id='starter-pack-title' className='starter-pack__title'>
              {title}
            </h1>
            <div
              className={`starter-pack__stage${phase === 'opening' ? ' starter-pack__stage--opening' : ''}`}
              role='button'
              tabIndex={0}
              aria-label='Tap or swipe to open your pack'
              style={phase === 'pack' && dragX !== 0
                ? {
                    transform: `translateX(${dragX}px) rotate(${dragX * 0.04}deg)`
                  }
                : undefined}
              onClick={openPack}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
              onKeyDown={handleKeyDown}
            >
              <div className='starter-pack__pack'>
                <BrandMark className='starter-pack__mark' />
                <span className='starter-pack__pack-title'>{packTitle}</span>
                <span className='starter-pack__pack-subtitle'>
                  {packSubtitle}
                </span>
              </div>
            </div>
            <p className='starter-pack__hint'>
              Tap or swipe the pack to rip it open
            </p>
          </div>
          )
        : (
          <div className='starter-pack__reveal'>
            <header className='starter-pack__header'>
              <p className='eyebrow'>{eyebrow}</p>
              <h1 id='starter-pack-title' className='starter-pack__title'>
                {revealTitle}
              </h1>
              <p className='starter-pack__progress'>
                {revealed.size} / {cards.length} revealed
              </p>
            </header>

            <div className='starter-pack__cards'>
              {cards.map((card, index) => {
                const cardKey = `${index}`
                const isRevealed = revealed.has(cardKey)
                const isSpecial = isSpecialRarity(card.rarity)
                const rarityClass = isSpecial
                  ? 'special'
                  : card.rarity.toLowerCase()
                const isRare = card.rarity === 'diamond' || isSpecial

                return (
                  <div
                    key={cardKey}
                    className='starter-pack__card-wrap'
                    style={{ animationDelay: `${index * 45}ms` }}
                  >
                    <div
                      className={`starter-card starter-card--${rarityClass}${isRare ? ' starter-card--rare' : ''}${isRevealed ? ' starter-card--flipped' : ''}`}
                    >
                      <div className='starter-card__inner'>
                        <div className='starter-card__face starter-card__back'>
                          <BrandMark className='starter-card__mark' />
                          <span className='starter-card__back-title'>
                            FM Cards
                          </span>
                          <span className='starter-card__back-hint'>
                            Tap to reveal
                          </span>
                        </div>
                        <div
                          className='starter-card__face starter-card__front'
                          aria-hidden={!isRevealed}
                        >
                          <PlayerCard card={card} />
                        </div>
                      </div>

                      {!isRevealed && (
                        <button
                          className='starter-card__trigger'
                          type='button'
                          onClick={() => revealCard(cardKey)}
                          aria-label='Reveal card'
                        />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            <div className='starter-pack__actions'>
              {allRevealed
                ? (
                  <button
                    className='primary-button starter-pack__continue'
                    type='button'
                    onClick={onClose}
                  >
                    {continueLabel}
                  </button>
                  )
                : (
                  <>
                    <button
                      className='secondary-button starter-pack__reveal-all'
                      type='button'
                      onClick={revealAll}
                    >
                      Reveal all
                    </button>
                    <p className='starter-pack__hint'>
                      Tap every card to reveal your player
                    </p>
                  </>
                  )}
            </div>
          </div>
          )}
    </div>
  )
}
