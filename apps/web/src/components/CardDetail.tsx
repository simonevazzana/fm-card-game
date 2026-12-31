import { useEffect, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { formatRating, formatSeason } from '../lib/format.ts'
import type { PlayerCardData } from './PlayerCard.tsx'
import {
  BallIcon,
  BootIcon,
  BrainIcon,
  CalendarIcon,
  ConcededBallIcon,
  ExplosionIcon,
  FieldIcon,
  GloveIcon,
  GraphIcon,
  MuscleIcon,
  RulerIcon,
  ShieldIcon,
  SparkleGraphIcon,
  WrenchIcon
} from './StatIcons.tsx'

type CardDetailProps = {
  card: PlayerCardData
  onClose: () => void
}

export function CardDetail ({ card, onClose }: CardDetailProps) {
  const [imageFailed, setImageFailed] = useState(false)
  const isGoalkeeper = card.positions.includes('Por')

  function handleContainerClick (event: ReactMouseEvent<HTMLDivElement>) {
    const target = event.target

    if (target instanceof Element && target.closest('.card-detail__art')) {
      return
    }

    onClose()
  }

  useEffect(() => {
    function handleKeyDown (event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  return (
    <div
      className='card-detail'
      role='dialog'
      aria-modal='true'
      aria-labelledby='card-detail-title'
      onClick={handleContainerClick}
    >
      <div className='card-detail__topbar'>
        <button
          className='card-detail__close'
          type='button'
          onClick={onClose}
          aria-label='Close card details'
        >
          ← Back
        </button>
        <span className='card-detail__rarity'>{card.rarity}</span>
      </div>

      <div className='card-detail__content'>
        <div
          className='card-detail__art'
          role='img'
          aria-label={`${card.name} card image`}
        >
          {!imageFailed
            ? (
              <img
                className='card-detail__image'
                src={`/card-images/${encodeURIComponent(card.id)}.webp`}
                alt=''
                onError={() => setImageFailed(true)}
              />
              )
            : (
              <span className='card-detail__placeholder'>
                Image placeholder
              </span>
              )}
        </div>

        <div className='card-detail__info'>
          <header className='card-detail__header'>
            <div>
              <h2 id='card-detail-title' className='card-detail__name'>
                {card.name}
              </h2>
              <p className='card-detail__meta'>
                {card.team} · {formatSeason(card.season)} ·{' '}
                {card.positions.join(' · ')}
              </p>
            </div>
            <div className='card-detail__overall'>
              <span>Overall</span>
              <strong>{card.overall}</strong>
            </div>
          </header>

          <div className='card-detail__columns'>
            <dl className='card-detail__column'>
              <div>
                <dt><CalendarIcon /> Age</dt>
                <dd>{card.age}</dd>
              </div>
              <div>
                <dt><RulerIcon /> Height</dt>
                <dd>{card.height} cm</dd>
              </div>
              <div>
                <dt><FieldIcon /> Appearances</dt>
                <dd>{card.appearances}</dd>
              </div>
              {isGoalkeeper
                ? (
                  <>
                    <div>
                      <dt><ConcededBallIcon /> Goals conceded</dt>
                      <dd>{card.goalsConceded}</dd>
                    </div>
                    <div>
                      <dt><GloveIcon /> Clean sheets</dt>
                      <dd>{card.cleanSheets}</dd>
                    </div>
                  </>
                  )
                : (
                  <>
                    <div>
                      <dt><BallIcon /> Goals</dt>
                      <dd>{card.goals}</dd>
                    </div>
                    <div>
                      <dt><BootIcon /> Assists</dt>
                      <dd>{card.assists}</dd>
                    </div>
                  </>
                  )}
              <div>
                <dt><GraphIcon /> Average rating</dt>
                <dd>{formatRating(card.avgRating)}</dd>
              </div>
              <div>
                <dt><SparkleGraphIcon /> Average Fanta rating</dt>
                <dd>{formatRating(card.avgFantaRating)}</dd>
              </div>
            </dl>

            <dl className='card-detail__column card-detail__column--ratings'>
              <div>
                <dt><BrainIcon /> Mental</dt>
                <dd>{card.mental}</dd>
              </div>
              <div>
                <dt><MuscleIcon /> Physical</dt>
                <dd>{card.physical}</dd>
              </div>
              {isGoalkeeper
                ? (
                  <div>
                    <dt><GloveIcon /> Goalkeeper</dt>
                    <dd>{card.goalkeeper}</dd>
                  </div>
                  )
                : (
                  <>
                    <div>
                      <dt><WrenchIcon /> Technical</dt>
                      <dd>{card.technical}</dd>
                    </div>
                    <div>
                      <dt><ExplosionIcon /> Shooting</dt>
                      <dd>{card.shooting}</dd>
                    </div>
                    <div>
                      <dt><ShieldIcon /> Defence</dt>
                      <dd>{card.defence}</dd>
                    </div>
                  </>
                  )}
            </dl>
          </div>
        </div>
      </div>
    </div>
  )
}
