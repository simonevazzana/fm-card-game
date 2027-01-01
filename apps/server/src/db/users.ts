import type { Queryable } from './client.js'

export type UserRow = {
  id: number
  google_sub: string
  username: string
  time_packs: number
  gameplay_packs: number
  bronze_shards: number
  silver_shards: number
  gold_shards: number
  diamond_shards: number
  special_shards: number
  last_time_pack_claim: Date
  create_time: Date
}

export type UserProfile = {
  id: number
  username: string
  timePacks: number
  gameplayPacks: number
  bronzeShards: number
  silverShards: number
  goldShards: number
  diamondShards: number
  specialShards: number
  lastTimePackClaim: string
  createTime: string
}

function toUserProfile(row: UserRow): UserProfile {
  return {
    id: row.id,
    username: row.username,
    timePacks: row.time_packs,
    gameplayPacks: row.gameplay_packs,
    bronzeShards: row.bronze_shards,
    silverShards: row.silver_shards,
    goldShards: row.gold_shards,
    diamondShards: row.diamond_shards,
    specialShards: row.special_shards,
    lastTimePackClaim: row.last_time_pack_claim.toISOString(),
    createTime: row.create_time.toISOString(),
  }
}

const USER_COLUMNS = `
  id,
  google_sub,
  username,
  time_packs,
  gameplay_packs,
  bronze_shards,
  silver_shards,
  gold_shards,
  diamond_shards,
  special_shards,
  last_time_pack_claim,
  create_time
`

export async function findUserByGoogleSub(
  db: Queryable,
  googleSub: string,
  forUpdate = false,
): Promise<UserProfile | null> {
  const result = await db.query<UserRow>(
    `SELECT ${USER_COLUMNS} FROM users WHERE google_sub = $1${forUpdate ? ' FOR UPDATE' : ''}`,
    [googleSub],
  )
  const row = result.rows[0]

  return row ? toUserProfile(row) : null
}

export async function createUser(
  db: Queryable,
  googleSub: string,
  username: string,
): Promise<UserProfile> {
  const result = await db.query<UserRow>(
    `
      INSERT INTO users (
        google_sub,
        username,
        time_packs,
        gameplay_packs,
        bronze_shards,
        silver_shards,
        gold_shards,
        diamond_shards,
        special_shards,
        last_time_pack_claim,
        create_time
      )
      VALUES ($1, $2, 2, 0, 10, 0, 0, 0, 0, NOW(), NOW())
      RETURNING ${USER_COLUMNS}
    `,
    [googleSub, username],
  )
  const row = result.rows[0]

  if (!row) {
    throw new Error('User insert did not return a row')
  }

  return toUserProfile(row)
}
