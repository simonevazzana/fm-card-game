export const GAME_ENGINE_VERSION = 1 as const

/**
 * Produces an integer in [0, maxExclusive).
 * In production, the server should inject a cryptographically secure RNG.
 */
export type RandomInt = (maxExclusive: number) => number

/**
 * Returns a shuffled copy of the provided items using Fisher-Yates.
 * The input array is never mutated.
 */
export function shuffle<T>(items: readonly T[], randomInt: RandomInt): T[] {
  const result = [...items]

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1)

    if (
      !Number.isInteger(swapIndex) ||
      swapIndex < 0 ||
      swapIndex > index
    ) {
      throw new RangeError(
        `randomInt(${index + 1}) must return an integer between 0 and ${index}`,
      )
    }

    const current = result[index]!
    result[index] = result[swapIndex]!
    result[swapIndex] = current
  }

  return result
}
