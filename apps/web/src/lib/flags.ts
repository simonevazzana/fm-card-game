const FLAG_CODES: Record<string, string> = {
  Algeria: 'DZ',
  Argentina: 'AR',
  Belgium: 'BE',
  Brazil: 'BR',
  Colombia: 'CO',
  Croatia: 'HR',
  France: 'FR',
  Germany: 'DE',
  Italy: 'IT',
  Mali: 'ML',
  Netherlands: 'NL',
  'New Zealand': 'NZ',
  Portugal: 'PT',
  Senegal: 'SN',
  Serbia: 'RS',
  'South Africa': 'ZA',
  Spain: 'ES',
  Turkey: 'TR',
  Uruguay: 'UY'
}

function flagFromCode (code: string): string {
  return code
    .toUpperCase()
    .split('')
    .map((character) =>
      String.fromCodePoint(0x1f1e6 + character.charCodeAt(0) - 65)
    )
    .join('')
}

export function nationalityFlag (nationality: string): string {
  if (nationality === 'England') {
    return '🏴󠁧󠁢󠁥󠁮󠁧󠁿'
  }

  const code = FLAG_CODES[nationality]

  if (!code) {
    return '🏳️'
  }

  return flagFromCode(code)
}
