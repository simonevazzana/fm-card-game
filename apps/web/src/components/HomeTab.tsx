import { useState } from 'react'
import type { PlayerCardData } from './PlayerCard.tsx'
import {
  GameplayPackIcon,
  TimePackIcon
} from './ResourceIcons.tsx'
import { Pack } from './Pack.tsx'
import type { User } from '../types.ts'

type PackType = 'time' | 'gameplay'

type OpenedPack = {
  packType: PackType
  cards: PlayerCardData[]
}

type HomeTabProps = {
  user: User
  onUserUpdated: (user: User) => void
  onCardsChanged: () => void
  onLogout: () => void
}

export function HomeTab ({
  user,
  onUserUpdated,
  onCardsChanged,
  onLogout
}: HomeTabProps) {
  const [openingPack, setOpeningPack] = useState<PackType | null>(null)
  const [openedPack, setOpenedPack] = useState<OpenedPack | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function openPack (packType: PackType) {
    setOpeningPack(packType)
    setError(null)

    try {
      const response = await fetch('/api/packs/open', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ packType })
      })
      const payload = await response.json().catch(() => null) as {
        cards?: PlayerCardData[]
        user?: User
        message?: string
      } | null

      if (!response.ok || !payload?.cards || !payload.user) {
        setError(payload?.message ?? 'Could not open the pack')
        return
      }

      onUserUpdated(payload.user)
      onCardsChanged()
      setOpenedPack({ packType, cards: payload.cards })
    } catch {
      setError('Could not reach the server')
    } finally {
      setOpeningPack(null)
    }
  }

  const timePacksAvailable = user.timePacks > 0
  const gameplayPacksAvailable = user.gameplayPacks > 0
  const hasPacks = timePacksAvailable || gameplayPacksAvailable

  return (
    <section className='tab-panel home-tab' aria-labelledby='home-title'>
      <header className='tab-panel__header'>
        <p className='eyebrow'>Home</p>
        <h1 id='home-title' className='tab-panel__title'>Open a pack</h1>
        <p className='tab-panel__subtitle'>
          Every pack contains 4 cards.
        </p>
      </header>

      {error && (
        <p className='auth-card__error' role='alert'>{error}</p>
      )}

      {hasPacks
        ? (
          <div className='pack-options'>
            {timePacksAvailable && (
              <button
                className='pack-option pack-option--time'
                type='button'
                disabled={openingPack !== null}
                onClick={() => openPack('time')}
              >
                <span className='pack-option__icon'>
                  <TimePackIcon />
                </span>
                <span className='pack-option__body'>
                  <span className='pack-option__title'>Time Pack</span>
                  <span className='pack-option__count'>
                    {user.timePacks} available
                  </span>
                </span>
                <span className='pack-option__action'>
                  {openingPack === 'time' ? 'Opening…' : 'Open'}
                </span>
              </button>
            )}

            {gameplayPacksAvailable && (
              <button
                className='pack-option pack-option--gameplay'
                type='button'
                disabled={openingPack !== null}
                onClick={() => openPack('gameplay')}
              >
                <span className='pack-option__icon'>
                  <GameplayPackIcon />
                </span>
                <span className='pack-option__body'>
                  <span className='pack-option__title'>Gameplay Pack</span>
                  <span className='pack-option__count'>
                    {user.gameplayPacks} available
                  </span>
                </span>
                <span className='pack-option__action'>
                  {openingPack === 'gameplay' ? 'Opening…' : 'Open'}
                </span>
              </button>
            )}
          </div>
          )
        : (
          <p className='tab-message'>
            You have no packs to open right now.
          </p>
          )}

      <button className='text-button' type='button' onClick={onLogout}>
        Log out
      </button>

      {openedPack && (
        <Pack
          cards={openedPack.cards}
          eyebrow='Pack opened'
          title='Your new cards are inside'
          revealTitle='Reveal your players'
          packTitle={openedPack.packType === 'time' ? 'Time Pack' : 'Gameplay Pack'}
          packSubtitle='FM Cards'
          onClose={() => setOpenedPack(null)}
        />
      )}
    </section>
  )
}
