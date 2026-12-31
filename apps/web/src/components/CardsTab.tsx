import { useState, type ReactNode } from 'react'
import { CardDetail } from './CardDetail.tsx'
import { PlayerCard, type PlayerCardData } from './PlayerCard.tsx'
import {
  BrainIcon,
  ExplosionIcon,
  GloveIcon,
  MuscleIcon,
  ShieldIcon,
  StarIcon,
  WrenchIcon
} from './StatIcons.tsx'

type CardsTabProps = {
  cards: PlayerCardData[]
  loading: boolean
  error: string | null
}

type SortKey =
  | 'overall'
  | 'mental'
  | 'physical'
  | 'technical'
  | 'shooting'
  | 'defence'
  | 'goalkeeper'

const sortOptions: Array<{
  key: SortKey
  label: string
  icon: ReactNode
}> = [
  { key: 'overall', label: 'Overall', icon: <StarIcon /> },
  { key: 'mental', label: 'Mental', icon: <BrainIcon /> },
  { key: 'physical', label: 'Physical', icon: <MuscleIcon /> },
  { key: 'technical', label: 'Technical', icon: <WrenchIcon /> },
  { key: 'shooting', label: 'Shooting', icon: <ExplosionIcon /> },
  { key: 'defence', label: 'Defence', icon: <ShieldIcon /> },
  { key: 'goalkeeper', label: 'Goalkeeper', icon: <GloveIcon /> }
]

export function CardsTab ({ cards, loading, error }: CardsTabProps) {
  const [selectedCard, setSelectedCard] = useState<PlayerCardData | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>('overall')
  const selectedSort =
    sortOptions.find((option) => option.key === sortKey) ?? sortOptions[0]
  const sortedCards = [...cards].sort((left, right) => {
    const difference = right[sortKey] - left[sortKey]

    if (difference !== 0) {
      return difference
    }

    return right.overall - left.overall || left.name.localeCompare(right.name)
  })

  return (
    <section className='tab-panel' aria-labelledby='cards-title'>
      <header className='tab-panel__header'>
        <p className='eyebrow'>Collection</p>
        <h1 id='cards-title' className='tab-panel__title'>Cards</h1>
        {!loading && !error && (
          <p className='tab-panel__subtitle'>
            {cards.length} {cards.length === 1 ? 'card' : 'cards'} · ordered by{' '}
            {selectedSort?.label ?? 'Overall'}
          </p>
        )}
      </header>

      {!loading && !error && cards.length > 0 && (
        <div className='cards-sort' role='group' aria-label='Order cards by'>
          <span className='cards-sort__label'>Order by</span>
          <div className='cards-sort__options'>
            {sortOptions.map((option) => (
              <button
                key={option.key}
                type='button'
                className={`cards-sort__option${sortKey === option.key ? ' cards-sort__option--active' : ''}`}
                aria-pressed={sortKey === option.key}
                onClick={() => setSortKey(option.key)}
              >
                {option.icon}
                {option.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading && (
        <p className='tab-message' aria-live='polite'>
          Loading your collection…
        </p>
      )}

      {error && (
        <p className='auth-card__error' role='alert'>{error}</p>
      )}

      {!loading && !error && cards.length === 0 && (
        <p className='tab-message'>Your collection is empty.</p>
      )}

      {!loading && !error && cards.length > 0 && (
        <div className='cards-grid'>
          {sortedCards.map((card) => (
            <PlayerCard
              key={card.id}
              card={card}
              onSelect={setSelectedCard}
            />
          ))}
        </div>
      )}

      {selectedCard && (
        <CardDetail card={selectedCard} onClose={() => setSelectedCard(null)} />
      )}
    </section>
  )
}
