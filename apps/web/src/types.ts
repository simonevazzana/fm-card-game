export type User = {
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

export type GoogleProfile = {
  email: string
  name: string
}
