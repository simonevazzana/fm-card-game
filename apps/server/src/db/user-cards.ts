import {
  selectStarterCards,
  type StarterCardCandidate,
} from '../game/starter-cards.js'
import type { Queryable } from './client.js'

type StarterCardRow = {
  id: string
  player_id: number
  positions: string[]
  rarity: string
}

export type UserCard = {
  id: string
  fmVersion: number
  name: string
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

export async function grantStarterCards(
  db: Queryable,
  userId: number,
): Promise<string[]> {
  const result = await db.query<StarterCardRow>(`
    SELECT id, player_id, positions, rarity
    FROM cards
    WHERE rarity IN ('bronze', 'silver')
    ORDER BY id
  `)

  const candidates: StarterCardCandidate[] = result.rows.map((row) => ({
    id: row.id,
    playerId: row.player_id,
    positions: row.positions,
    rarity: row.rarity,
  }))
  const selected = selectStarterCards(candidates)

  if (!selected) {
    throw new Error(
      'Not enough bronze/silver cards to build a valid starter squad',
    )
  }

  const cardIds = selected.map((card) => card.id)

  await db.query(
    `
      INSERT INTO user_cards (user_id, card_id, quantity)
      SELECT $1, selected.card_id, 1
      FROM unnest($2::text[]) AS selected(card_id)
    `,
    [userId, cardIds],
  )

  return cardIds
}

export async function findUserCards(
  db: Queryable,
  userId: number,
): Promise<UserCard[]> {
  const result = await db.query<UserCard>(
    `
      SELECT
        c.id,
        c.fm_version AS "fmVersion",
        c.name,
        c.positions,
        c.height,
        c.team,
        c.season,
        c.age,
        c.appearances,
        c.goals,
        c.goals_conceded AS "goalsConceded",
        c.assists,
        c.clean_sheets AS "cleanSheets",
        c.avg_rating AS "avgRating",
        c.avg_fanta_rating AS "avgFantaRating",
        c.mental,
        c.physical,
        c.technical,
        c.shooting,
        c.defence,
        c.goalkeeper,
        c.overall,
        c.rarity,
        uc.quantity
      FROM user_cards uc
      JOIN cards c ON c.id = uc.card_id
      WHERE uc.user_id = $1
      ORDER BY c.overall DESC, c.name ASC, c.id ASC
    `,
    [userId],
  )

  return result.rows
}
