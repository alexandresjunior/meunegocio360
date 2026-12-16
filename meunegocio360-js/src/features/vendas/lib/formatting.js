import { formatCpf, formatCnpj } from '../../../shared/lib/companyFormatting.js'

export function getTodayInTimezone(timeZone) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: timeZone || 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  )
  return `${values.year}-${values.month}-${values.day}`
}

export function formatBusinessDate(value) {
  if (!value) {
    return '—'
  }

  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

export function formatBusinessInstant(value, timeZone) {
  if (!value) {
    return '—'
  }

  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: timeZone || 'America/Sao_Paulo',
  }).format(new Date(value))
}

export function formatVendaDocument(value) {
  const digits = String(value || '').replace(/\D/g, '')
  if (digits.length === 11) {
    return formatCpf(digits)
  }
  if (digits.length === 14) {
    return formatCnpj(digits)
  }
  return value || '—'
}
