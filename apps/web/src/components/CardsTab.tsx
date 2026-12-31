import { PlayerCard, type PlayerCardData } from './PlayerCard.tsx'

type CardsTabProps = {
  cards: PlayerCardData[]
  loading: boolean
  error: string | null
}

export function CardsTab ({ cards, loading, error }: CardsTabProps) {
  return (
    <section className='tab-panel' aria-labelledby='cards-title'>
      <header className='tab-panel__header'>
        <p className='eyebrow'>Collection</p>
        <h1 id='cards-title' className='tab-panel__title'>Cards</h1>
        {!loading && !error && (
          <p className='tab-panel__subtitle'>
            {cards.length} {cards.length === 1 ? 'card' : 'cards'} · ordered by overall
          </p>
        )}
      </header>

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
          {cards.map((card) => (
            <PlayerCard key={card.id} card={card} />
          ))}
        </div>
      )}
    </section>
  )
}
