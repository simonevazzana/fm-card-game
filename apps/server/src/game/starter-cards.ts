export const STARTER_SQUAD_POSITIONS = [
  'Por',
  'Dd',
  'Ds',
  'Dc',
  'Dc',
  'Ad',
  'As',
  'Cc',
  'Cc',
  'Pc',
  'Pc',
] as const

export type StarterCardCandidate = {
  id: string
  playerId: number
  positions: string[]
  rarity: string
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items]

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1))
    const current = copy[index]
    const swap = copy[swapIndex]

    if (current === undefined || swap === undefined) {
      continue
    }

    copy[index] = swap
    copy[swapIndex] = current
  }

  return copy
}

export function selectStarterCards(
  candidates: StarterCardCandidate[],
  random: () => number = Math.random,
): StarterCardCandidate[] | null {
  const eligible = candidates.filter(
    (card) => card.rarity === 'bronze' || card.rarity === 'silver',
  )

  const candidatesBySlot = STARTER_SQUAD_POSITIONS.map((position) =>
    shuffle(
      eligible.filter((card) => card.positions.includes(position)),
      random,
    ),
  )

  if (candidatesBySlot.some((slotCandidates) => slotCandidates.length === 0)) {
    return null
  }

  const slotOrder = candidatesBySlot
    .map((_slotCandidates, slotIndex) => slotIndex)
    .sort(
      (left, right) =>
        (candidatesBySlot[left]?.length ?? 0) -
        (candidatesBySlot[right]?.length ?? 0),
    )

  const selected: StarterCardCandidate[] = []
  const usedPlayers = new Set<number>()
  const usedCards = new Set<string>()

  function backtrack (orderIndex: number): boolean {
    if (orderIndex === slotOrder.length) {
      return true
    }

    const slotIndex = slotOrder[orderIndex]
    const slotCandidates =
      slotIndex === undefined ? undefined : candidatesBySlot[slotIndex]

    if (!slotCandidates) {
      return false
    }

    for (const card of slotCandidates) {
      if (usedPlayers.has(card.playerId) || usedCards.has(card.id)) {
        continue
      }

      usedPlayers.add(card.playerId)
      usedCards.add(card.id)
      selected.push(card)

      if (backtrack(orderIndex + 1)) {
        return true
      }

      selected.pop()
      usedPlayers.delete(card.playerId)
      usedCards.delete(card.id)
    }

    return false
  }

  return backtrack(0) ? selected : null
}
