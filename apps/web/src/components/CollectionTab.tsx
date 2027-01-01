import { useEffect, useState } from 'react'
import { nationalityFlag } from '../lib/flags.ts'
import { formatSeason } from '../lib/format.ts'
import { CardDetail } from './CardDetail.tsx'
import { PlayerCard, type PlayerCardData } from './PlayerCard.tsx'

type OwnedCollectionCard = PlayerCardData & {
  owned: true
}

type UnownedCollectionCard = {
  id: string
  fmVersion: number
  name: string
  nationality: string
  positions: string[]
  team: string
  season: string
  overall: number
  quantity: 0
  owned: false
}

type CollectionCard = OwnedCollectionCard | UnownedCollectionCard

type CollectionView =
  | { level: 'versions' }
  | { level: 'version', fmVersion: number }
  | { level: 'team', fmVersion: number, team: string }
  | { level: 'season', fmVersion: number, team: string, season: string }

type SeasonGroup = {
  season: string
  cards: CollectionCard[]
  ownedCount: number
}

function groupSeasons (cards: CollectionCard[]): SeasonGroup[] {
  const groups = new Map<string, SeasonGroup>()

  for (const card of cards) {
    const existing = groups.get(card.season)

    if (existing) {
      existing.cards.push(card)
      if (card.owned) {
        existing.ownedCount += 1
      }
      continue
    }

    groups.set(card.season, {
      season: card.season,
      cards: [card],
      ownedCount: card.owned ? 1 : 0
    })
  }

  return Array.from(groups.values()).sort(
    (left, right) => Number(left.season) - Number(right.season)
  )
}

function UnownedCard ({ card }: { card: UnownedCollectionCard }) {
  return (
    <article
      className='collection-card'
      aria-label={`${card.name}, not collected`}
    >
      <div className='collection-card__art' aria-hidden='true' />
      <header className='collection-card__header'>
        <span className='player-card__positions'>
          {card.positions.join(' · ')}
        </span>
        <span className='player-card__overall'>{card.overall}</span>
      </header>
      <footer className='player-card__footer'>
        <h3 className='player-card__name'>{card.name}</h3>
        <p className='player-card__meta'>
          {card.team} · {formatSeason(card.season)}
        </p>
      </footer>
      <span className='player-card__corner'>
        <span
          className='player-card__flag'
          title={card.nationality}
          aria-label={card.nationality}
        >
          {nationalityFlag(card.nationality)}
        </span>
      </span>
    </article>
  )
}

export function CollectionTab () {
  const [cards, setCards] = useState<CollectionCard[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState<CollectionView>({ level: 'versions' })
  const [selectedCard, setSelectedCard] = useState<PlayerCardData | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadCollection () {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch('/api/users/me/collection', {
          credentials: 'include'
        })

        if (!response.ok) {
          throw new Error('Collection request failed')
        }

        const data = await response.json() as { cards: CollectionCard[] }

        if (!cancelled) {
          setCards(data.cards)
        }
      } catch {
        if (!cancelled) {
          setError('Could not load your collection.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadCollection()

    return () => {
      cancelled = true
    }
  }, [])

  const fmVersions = Array.from(new Set(cards.map((card) => card.fmVersion)))
    .sort((left, right) => right - left)

  const versionCards = view.level === 'versions'
    ? []
    : cards.filter((card) => card.fmVersion === view.fmVersion)

  const teams = Array.from(new Set(versionCards.map((card) => card.team)))
    .sort((left, right) => left.localeCompare(right))

  const teamCards = view.level === 'team' || view.level === 'season'
    ? versionCards.filter((card) => card.team === view.team)
    : []

  const seasons = groupSeasons(teamCards)

  const binderCards = view.level === 'season'
    ? teamCards.filter((card) => card.season === view.season)
    : []

  if (loading) {
    return (
      <section className='tab-panel' aria-label='Collection'>
        <p className='tab-message' aria-live='polite'>
          Loading your collection…
        </p>
      </section>
    )
  }

  if (error) {
    return (
      <section className='tab-panel' aria-label='Collection'>
        <p className='auth-card__error' role='alert'>{error}</p>
      </section>
    )
  }

  return (
    <section
      className='tab-panel collection-tab'
      aria-labelledby='collection-title'
    >
      {view.level === 'versions' && (
        <>
          <header className='tab-panel__header'>
            <p className='eyebrow'>Collection</p>
            <h1 id='collection-title' className='tab-panel__title'>
              Binders
            </h1>
            <p className='tab-panel__subtitle'>
              Pick a Football Manager version to browse.
            </p>
          </header>

          {fmVersions.length === 0
            ? (
              <p className='tab-message'>No cards in the catalog yet.</p>
              )
            : (
              <div className='binder-list'>
                {fmVersions.map((fmVersion) => {
                  const versionAllCards = cards.filter(
                    (card) => card.fmVersion === fmVersion
                  )
                  const ownedCount = versionAllCards.filter(
                    (card) => card.owned
                  ).length

                  return (
                    <button
                      key={fmVersion}
                      className='binder binder--version'
                      type='button'
                      onClick={() => setView({ level: 'version', fmVersion })}
                    >
                      <span className='binder__badge'>FM{fmVersion}</span>
                      <span className='binder__body'>
                        <span className='binder__title'>FM{fmVersion}</span>
                        <span className='binder__meta'>
                          {ownedCount} / {versionAllCards.length} cards collected
                        </span>
                      </span>
                      <span className='binder__arrow' aria-hidden='true'>→</span>
                    </button>
                  )
                })}
              </div>
              )}
        </>
      )}

      {view.level === 'version' && (
        <>
          <button
            className='collection-back'
            type='button'
            onClick={() => setView({ level: 'versions' })}
          >
            ← All FM versions
          </button>
          <header className='tab-panel__header'>
            <p className='eyebrow'>Collection</p>
            <h1 id='collection-title' className='tab-panel__title'>
              FM{view.fmVersion}
            </h1>
            <p className='tab-panel__subtitle'>
              {teams.length} team binders
            </p>
          </header>

          <div className='binder-list'>
            {teams.map((team) => {
              const teamAllCards = versionCards.filter(
                (card) => card.team === team
              )
              const ownedCount = teamAllCards.filter(
                (card) => card.owned
              ).length
              const seasonCount = new Set(
                teamAllCards.map((card) => card.season)
              ).size

              return (
                <button
                  key={team}
                  className='binder binder--team'
                  type='button'
                  onClick={() =>
                    setView({
                      level: 'team',
                      fmVersion: view.fmVersion,
                      team
                    })}
                >
                  <span className='binder__badge binder__badge--team'>
                    {(team[0] ?? '?').toUpperCase()}
                  </span>
                  <span className='binder__body'>
                    <span className='binder__title'>{team}</span>
                    <span className='binder__meta'>
                      {seasonCount} seasons · {ownedCount} / {teamAllCards.length}
                      {' '}cards collected
                    </span>
                  </span>
                  <span className='binder__arrow' aria-hidden='true'>→</span>
                </button>
              )
            })}
          </div>
        </>
      )}

      {view.level === 'team' && (
        <>
          <button
            className='collection-back'
            type='button'
            onClick={() =>
              setView({
                level: 'version',
                fmVersion: view.fmVersion
              })}
          >
            ← FM{view.fmVersion} teams
          </button>
          <header className='tab-panel__header'>
            <p className='eyebrow'>FM{view.fmVersion} binder</p>
            <h1 id='collection-title' className='tab-panel__title'>
              {view.team}
            </h1>
            <p className='tab-panel__subtitle'>
              {seasons.length} season binders
            </p>
          </header>

          <div className='binder-list'>
            {seasons.map((group) => (
              <button
                key={group.season}
                className='binder binder--season'
                type='button'
                onClick={() =>
                  setView({
                    level: 'season',
                    fmVersion: view.fmVersion,
                    team: view.team,
                    season: group.season
                  })}
              >
                <span className='binder__body'>
                  <span className='binder__title'>
                    {formatSeason(group.season)}
                  </span>
                  <span className='binder__meta'>
                    {group.ownedCount} / {group.cards.length} cards collected
                  </span>
                </span>
                <span className='binder__arrow' aria-hidden='true'>→</span>
              </button>
            ))}
          </div>
        </>
      )}

      {view.level === 'season' && (
        <>
          <button
            className='collection-back'
            type='button'
            onClick={() =>
              setView({
                level: 'team',
                fmVersion: view.fmVersion,
                team: view.team
              })}
          >
            ← {view.team} seasons
          </button>
          <header className='tab-panel__header'>
            <p className='eyebrow'>
              FM{view.fmVersion} · {view.team}
            </p>
            <h1 id='collection-title' className='tab-panel__title'>
              {formatSeason(view.season)}
            </h1>
            <p className='tab-panel__subtitle'>
              {binderCards.filter((card) => card.owned).length} /{' '}
              {binderCards.length} cards collected
            </p>
          </header>

          <div className='cards-grid collection-grid'>
            {binderCards.map((card) =>
              card.owned
                ? (
                  <PlayerCard
                    key={card.id}
                    card={card}
                    onSelect={setSelectedCard}
                  />
                  )
                : <UnownedCard key={card.id} card={card} />
            )}
          </div>
        </>
      )}

      {selectedCard && (
        <CardDetail card={selectedCard} onClose={() => setSelectedCard(null)} />
      )}
    </section>
  )
}
