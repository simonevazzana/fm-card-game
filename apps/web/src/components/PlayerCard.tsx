import { useState } from 'react'
import { nationalityFlag } from '../lib/flags.ts'
import { formatRating, formatSeason } from '../lib/format.ts'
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

export type PlayerCardData = {
  id: string
  fmVersion: number
  name: string
  nationality: string
  positions: string[]
  height: number
  team: string
  season: string
  age: number
  appearances: number
  goals: number
  goalsConceded: number
  assists: number
  cleanSheets: number
  avgRating: number
  avgFantaRating: number
  mental: number
  physical: number
  technical: number
  shooting: number
  defence: number
  goalkeeper: number
  overall: number
  rarity: string
  quantity: number
}

export function PlayerCard ({
  card,
  onSelect
}: {
  card: PlayerCardData
  onSelect?: (card: PlayerCardData) => void
}) {
  const [imageFailed, setImageFailed] = useState(false)
  const isGoalkeeper = card.positions.includes('Por')
  const rarityClass = card.rarity.toLowerCase()

  return (
    <article className={`player-card player-card--${rarityClass}`}>
      <div className='player-card__art' aria-hidden='true'>
        {!imageFailed && (
          <img
            className='player-card__image'
            src={`/card-images/${encodeURIComponent(card.id)}.webp`}
            alt=''
            loading='lazy'
            onError={() => setImageFailed(true)}
          />
        )}
        {imageFailed && (
          <span className='player-card__placeholder'>Image</span>
        )}
      </div>

      <header className='player-card__header'>
        <span className='player-card__fm-version'>FM{card.fmVersion}</span>
        <span className='player-card__positions'>
          {card.positions.join(' · ')}
        </span>
        <span className='player-card__overall' title='Overall'>
          {card.overall}
        </span>
      </header>

      <div className='player-card__stats'>
        <dl className='player-card__column'>
          <div className='player-card__metric' title='Age'>
            <dt aria-label='Age'><CalendarIcon /></dt>
            <dd>{card.age}</dd>
          </div>
          <div className='player-card__metric' title='Height'>
            <dt aria-label='Height'><RulerIcon /></dt>
            <dd>{card.height} cm</dd>
          </div>
          <div className='player-card__metric' title='Appearances'>
            <dt aria-label='Appearances'><FieldIcon /></dt>
            <dd>{card.appearances}</dd>
          </div>
          {isGoalkeeper
            ? (
              <>
                <div className='player-card__metric' title='Goals conceded'>
                  <dt aria-label='Goals conceded'><ConcededBallIcon /></dt>
                  <dd>{card.goalsConceded}</dd>
                </div>
                <div className='player-card__metric' title='Clean sheets'>
                  <dt aria-label='Clean sheets'><GloveIcon /></dt>
                  <dd>{card.cleanSheets}</dd>
                </div>
              </>
              )
            : (
              <>
                <div className='player-card__metric' title='Goals'>
                  <dt aria-label='Goals'><BallIcon /></dt>
                  <dd>{card.goals}</dd>
                </div>
                <div className='player-card__metric' title='Assists'>
                  <dt aria-label='Assists'><BootIcon /></dt>
                  <dd>{card.assists}</dd>
                </div>
              </>
              )}
          <div className='player-card__metric' title='Average rating'>
            <dt aria-label='Average rating'><GraphIcon /></dt>
            <dd>{formatRating(card.avgRating)}</dd>
          </div>
          <div className='player-card__metric' title='Average Fanta rating'>
            <dt aria-label='Average Fanta rating'><SparkleGraphIcon /></dt>
            <dd>{formatRating(card.avgFantaRating)}</dd>
          </div>
        </dl>

        <dl className='player-card__column player-card__column--ratings'>
          <div className='player-card__metric' title='Mental'>
            <dt aria-label='Mental'><BrainIcon /></dt>
            <dd>{card.mental}</dd>
          </div>
          <div className='player-card__metric' title='Physical'>
            <dt aria-label='Physical'><MuscleIcon /></dt>
            <dd>{card.physical}</dd>
          </div>
          {isGoalkeeper
            ? (
              <div className='player-card__metric' title='Goalkeeper'>
                <dt aria-label='Goalkeeper'><GloveIcon /></dt>
                <dd>{card.goalkeeper}</dd>
              </div>
              )
            : (
              <>
                <div className='player-card__metric' title='Technical'>
                  <dt aria-label='Technical'><WrenchIcon /></dt>
                  <dd>{card.technical}</dd>
                </div>
                <div className='player-card__metric' title='Shooting'>
                  <dt aria-label='Shooting'><ExplosionIcon /></dt>
                  <dd>{card.shooting}</dd>
                </div>
                <div className='player-card__metric' title='Defence'>
                  <dt aria-label='Defence'><ShieldIcon /></dt>
                  <dd>{card.defence}</dd>
                </div>
              </>
              )}
        </dl>
      </div>

      <footer className='player-card__footer'>
        <h3 className='player-card__name'>{card.name}</h3>
        <p className='player-card__meta'>
          {card.team} · {formatSeason(card.season)}
        </p>
      </footer>

      <span className='player-card__corner'>
        {card.quantity > 1 && (
          <span
            className='player-card__quantity'
            aria-label={`Quantity: ${card.quantity}`}
          >
            ×{card.quantity}
          </span>
        )}
        <span
          className='player-card__flag'
          title={card.nationality}
          aria-label={card.nationality}
        >
          {nationalityFlag(card.nationality)}
        </span>
      </span>

      {onSelect && (
        <button
          className='player-card__trigger'
          type='button'
          onClick={() => onSelect(card)}
          aria-label={`Open ${card.name} card details`}
        />
      )}
    </article>
  )
}
