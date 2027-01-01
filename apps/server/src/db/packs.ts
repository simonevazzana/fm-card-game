import type { Database } from './client.js'
import { findUserByGoogleSub, type UserProfile } from './users.js'
import type { UserCard } from './user-cards.js'

export type PackType = 'time' | 'gameplay'
type PackRarity = 'bronze' | 'silver' | 'gold' | 'diamond' | 'special'
type PackCard = UserCard & {
  playerId: number
}
const PACK_RARITIES: PackRarity[] = [
  'bronze',
  'silver',
  'gold',
  'diamond',
  'special',
]

export class PackError extends Error {
  code: 'USER_NOT_FOUND' | 'NO_PACKS'

  constructor (code: 'USER_NOT_FOUND' | 'NO_PACKS', message: string) {
    super(message)
    this.name = 'PackError'
    this.code = code
  }
}

const PACK_CARD_COLUMNS = `
  id,
  player_id AS "playerId",
  fm_version AS "fmVersion",
  name,
  nationality,
  positions,
  height,
  team,
  season,
  age,
  appearances,
  goals,
  goals_conceded AS "goalsConceded",
  assists,
  clean_sheets AS "cleanSheets",
  avg_rating AS "avgRating",
  avg_fanta_rating AS "avgFantaRating",
  mental,
  physical,
  technical,
  shooting,
  defence,
  goalkeeper,
  overall,
  rarity
`

function bucketForRarity (rarity: string): PackRarity {
  if (
    rarity === 'bronze' ||
    rarity === 'silver' ||
    rarity === 'gold' ||
    rarity === 'diamond'
  ) {
    return rarity
  }

  return 'special'
}

function rollRarity (): PackRarity {
  const roll = Math.random()

  if (roll < 0.4) return 'bronze'
  if (roll < 0.8) return 'silver'
  if (roll < 0.95) return 'gold'
  if (roll < 0.975) return 'diamond'
  return 'special'
}

function pickWeightedCard (cards: PackCard[]): PackCard {
  const weights = cards.map(
    (card) => 1 / Math.max(card.overall, 1) ** 2,
  )
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0)
  let roll = Math.random() * totalWeight

  for (let index = 0; index < cards.length; index += 1) {
    const card = cards[index]
    const weight = weights[index]

    if (!card || weight === undefined) {
      continue
    }

    roll -= weight

    if (roll <= 0) {
      return card
    }
  }

  const fallback = cards[cards.length - 1]

  if (!fallback) {
    throw new Error('Cannot draw a card from an empty rarity bucket')
  }

  return fallback
}

function drawPackCards (cards: PackCard[]): PackCard[] {
  const buckets: Record<PackRarity, PackCard[]> = {
    bronze: [],
    silver: [],
    gold: [],
    diamond: [],
    special: [],
  }

  for (const card of cards) {
    buckets[bucketForRarity(card.rarity)].push(card)
  }

  for (const rarity of PACK_RARITIES) {
    if (buckets[rarity].length === 0) {
      throw new Error(`Card catalog has no cards for rarity bucket '${rarity}'`)
    }
  }

  const drawn: PackCard[] = []
  const usedPlayerIds = new Set<number>()

  while (drawn.length < 4) {
    let rarity = rollRarity()
    let candidates = buckets[rarity].filter(
      (card) => !usedPlayerIds.has(card.playerId),
    )

    if (candidates.length === 0) {
      const fallback = PACK_RARITIES.find((fallbackRarity) =>
        buckets[fallbackRarity].some(
          (card) => !usedPlayerIds.has(card.playerId),
        ),
      )

      if (!fallback) {
        throw new Error('Not enough distinct players to fill a pack')
      }

      rarity = fallback
      candidates = buckets[rarity].filter(
        (card) => !usedPlayerIds.has(card.playerId),
      )
    }

    const card = pickWeightedCard(candidates)
    usedPlayerIds.add(card.playerId)
    drawn.push(card)
  }

  return drawn
}

export async function openPack (
  db: Database,
  googleSub: string,
  packType: PackType,
): Promise<{ cards: UserCard[], user: UserProfile }> {
  return db.transaction(async (tx) => {
    const user = await findUserByGoogleSub(tx, googleSub, true)

    if (!user) {
      throw new PackError(
        'USER_NOT_FOUND',
        'Create a username before opening packs',
      )
    }

    const column = packType === 'time' ? 'time_packs' : 'gameplay_packs'
    const available = packType === 'time' ? user.timePacks : user.gameplayPacks

    if (available <= 0) {
      throw new PackError(
        'NO_PACKS',
        `You do not have any ${packType} packs left`,
      )
    }

    const catalog = await tx.query<PackCard>(
      `SELECT ${PACK_CARD_COLUMNS}, 1 AS quantity FROM cards`,
    )
    const cards = drawPackCards(catalog.rows)

    for (const card of cards) {
      await tx.query(
        `
          INSERT INTO user_cards (user_id, card_id, quantity)
          VALUES ($1, $2, 1)
          ON CONFLICT (user_id, card_id) DO UPDATE
          SET quantity = user_cards.quantity + 1
        `,
        [user.id, card.id],
      )
    }

    await tx.query(
      `UPDATE users SET ${column} = ${column} - 1 WHERE id = $1`,
      [user.id],
    )

    const updatedUser = await findUserByGoogleSub(tx, googleSub)

    if (!updatedUser) {
      throw new PackError('USER_NOT_FOUND', 'User disappeared while opening pack')
    }

    return { cards, user: updatedUser }
  })
}
