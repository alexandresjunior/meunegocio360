const QUANTITY_SCALE = 1000n
const CENT_SCALE = 100n
const MAX_QUANTITY_MILLIUNITS = 999999999n
const MAX_MONEY_CENTS = 999999999999n

function groupThousands(value) {
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export function parseQuantityToMilliunits(value) {
  const match = /^(\d+)(?:[,.](\d{1,3}))?$/.exec(String(value ?? '').trim())
  if (!match) {
    return null
  }

  const [, whole, fraction = ''] = match
  const milliunits =
    BigInt(whole) * QUANTITY_SCALE + BigInt(fraction.padEnd(3, '0'))
  return milliunits <= MAX_QUANTITY_MILLIUNITS ? milliunits : null
}

export function quantityToDecimal(value) {
  const milliunits = parseQuantityToMilliunits(value)
  if (milliunits === null) {
    throw new TypeError('A quantidade não está em formato decimal válido.')
  }

  const whole = milliunits / QUANTITY_SCALE
  const fraction = String(milliunits % QUANTITY_SCALE).padStart(3, '0')
  return `${whole}.${fraction}`
}

export function parseBrlToCents(value) {
  const raw = String(value ?? '').trim()
  const match = /^(-?)(\d+|\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/.exec(raw)
  if (!match) {
    return null
  }

  const [, sign, groupedWhole, fraction = ''] = match
  const whole = groupedWhole.replace(/\./g, '')
  const cents = BigInt(whole) * CENT_SCALE + BigInt(fraction.padEnd(2, '0'))
  const signedCents = sign ? -cents : cents
  return signedCents <= MAX_MONEY_CENTS && signedCents >= -MAX_MONEY_CENTS
    ? signedCents
    : null
}

export function decimalToCents(value) {
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(String(value ?? '').trim())
  if (!match) {
    throw new TypeError('O valor monetário não está em formato decimal válido.')
  }

  const [, sign, whole, fraction = ''] = match
  const cents = BigInt(whole) * CENT_SCALE + BigInt(fraction.padEnd(2, '0'))
  return sign ? -cents : cents
}

export function centsToDecimal(value) {
  const cents = BigInt(value)
  const sign = cents < 0n ? '-' : ''
  const absolute = cents < 0n ? -cents : cents
  const whole = absolute / CENT_SCALE
  const fraction = String(absolute % CENT_SCALE).padStart(2, '0')
  return `${sign}${whole}.${fraction}`
}

export function formatMoneyCents(value) {
  const cents = BigInt(value)
  const sign = cents < 0n ? '-' : ''
  const absolute = cents < 0n ? -cents : cents
  const whole = groupThousands(String(absolute / CENT_SCALE))
  const fraction = String(absolute % CENT_SCALE).padStart(2, '0')
  return `${sign}R$ ${whole},${fraction}`
}

export function calculateLineTotalCents(quantity, price) {
  const milliunits = parseQuantityToMilliunits(quantity)
  const cents = parseBrlToCents(price)
  if (milliunits === null || cents === null || cents < 0n) {
    return null
  }

  const product = milliunits * cents
  return (product + QUANTITY_SCALE / 2n) / QUANTITY_SCALE
}

export function calculateSaleTotalCents(items) {
  let total = 0n
  for (const item of items) {
    const lineTotal = calculateLineTotalCents(item.quantidade, item.preco)
    if (lineTotal === null) {
      return null
    }
    total += lineTotal
  }
  return total
}

export function formatDecimalMoney(value) {
  return formatMoneyCents(decimalToCents(value))
}

export function formatQuantity(value) {
  const milliunits = parseQuantityToMilliunits(value)
  if (milliunits === null) {
    throw new TypeError('A quantidade não está em formato decimal válido.')
  }

  const whole = milliunits / QUANTITY_SCALE
  const fraction = String(milliunits % QUANTITY_SCALE).padStart(3, '0')
  return `${groupThousands(String(whole))},${fraction}`
}

export function isValidPriceInput(value) {
  const cents = parseBrlToCents(value)
  return cents !== null && cents >= 0n
}

export function isValidQuantityInput(value) {
  const milliunits = parseQuantityToMilliunits(value)
  return milliunits !== null && milliunits > 0n
}
