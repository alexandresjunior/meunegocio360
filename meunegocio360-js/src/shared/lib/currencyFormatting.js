function groupThousands(value) {
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

function stripLeadingZeros(value) {
  const stripped = value.replace(/^0+(?=\d)/, '')
  return stripped || '0'
}

export function formatBrlInput(value, finalize = false) {
  const raw = String(value ?? '')
  const negative = raw.trimStart().startsWith('-')
  const withoutCurrency = raw.replace(/R\$/gi, '')
  const commaIndex = withoutCurrency.lastIndexOf(',')
  const hasComma = commaIndex >= 0
  const integerSource = hasComma
    ? withoutCurrency.slice(0, commaIndex)
    : withoutCurrency
  const fractionSource = hasComma ? withoutCurrency.slice(commaIndex + 1) : ''
  let integer = stripLeadingZeros(integerSource.replace(/\D/g, ''))

  if (integer === '0' && !/[0-9]/.test(integerSource)) {
    integer = ''
  }
  const fraction = fractionSource.replace(/\D/g, '')

  if (!integer && !fraction && !negative) {
    return ''
  }
  if (!integer && !fraction && negative) {
    return '-'
  }

  const grouped = groupThousands(integer || '0')
  if (!hasComma && !finalize) {
    return `${negative ? '-' : ''}${grouped}`
  }

  const normalizedFraction = finalize ? fraction.padEnd(2, '0') : fraction
  return `${negative ? '-' : ''}${grouped},${normalizedFraction}`
}

export function brlInputToDecimal(value) {
  const formatted = formatBrlInput(value, true)
  if (!formatted || formatted === '-') {
    return formatted
  }

  const negative = formatted.startsWith('-')
  const unsigned = negative ? formatted.slice(1) : formatted
  const [integer = '0', fraction = '00'] = unsigned.split(',')
  const decimal = `${integer.replace(/\./g, '')}.${fraction.padEnd(2, '0')}`
  return `${negative ? '-' : ''}${decimal}`
}

export function formatBrlCurrency(value) {
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(String(value))
  if (!match) {
    throw new TypeError('O preço recebido não está em formato decimal válido.')
  }

  const [, sign, integer, fraction = ''] = match
  return `${sign ? '-' : ''}R$ ${groupThousands(stripLeadingZeros(integer))},${fraction.padEnd(2, '0')}`
}

export function decimalToBrlInput(value) {
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(String(value))
  if (!match) {
    throw new TypeError('O preço recebido não está em formato decimal válido.')
  }

  const [, sign, integer, fraction = ''] = match
  return `${sign}${groupThousands(stripLeadingZeros(integer))},${fraction.padEnd(2, '0')}`
}
