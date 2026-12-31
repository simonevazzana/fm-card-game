export function formatRating (value: number): string {
  return value.toFixed(2)
}

export function formatSeason (season: string): string {
  if (season.includes('/')) {
    return season
  }

  const endYear = Number.parseInt(season, 10)

  if (Number.isNaN(endYear)) {
    return season
  }

  return `${2000 + endYear - 1}/${String(endYear).padStart(2, '0')}`
}
