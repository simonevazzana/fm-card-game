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
