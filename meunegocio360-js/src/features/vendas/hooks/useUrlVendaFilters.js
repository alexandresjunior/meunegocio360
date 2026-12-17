import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useDebouncedValue } from '../../../shared/lib/useDebouncedValue.js'

const VALID_STATUSES = new Set(['TODAS', 'RASCUNHO', 'CONFIRMADA', 'CANCELADA'])

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }
  const parsedDate = new Date(value)
  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === value
  )
}

export function useUrlVendaFilters() {
  const [searchParams, setSearchParams] = useSearchParams()
  const appliedQuery = searchParams.get('q') || ''
  const rawStatus = searchParams.get('status')
  const status = VALID_STATUSES.has(rawStatus) ? rawStatus : 'TODAS'
  const clienteId = searchParams.get('clienteId') || ''
  const deValue = searchParams.get('de') || ''
  const ateValue = searchParams.get('ate') || ''
  const rawPage = searchParams.get('page')
  const parsedPage = Number(rawPage)
  const page =
    rawPage !== null && Number.isInteger(parsedPage) && parsedPage >= 0
      ? parsedPage
      : 0
  const [queryDraft, setQueryDraft] = useState({
    source: appliedQuery,
    value: appliedQuery,
  })
  const query =
    queryDraft.source === appliedQuery ? queryDraft.value : appliedQuery
  const debouncedQuery = useDebouncedValue(query, 400)

  useEffect(() => {
    const next = new URLSearchParams(searchParams)
    let changed = false
    const defaults = {
      q: '',
      status: 'TODAS',
      clienteId: '',
      de: '',
      ate: '',
      page: '0',
    }

    for (const [key, value] of Object.entries(defaults)) {
      if (!next.has(key)) {
        next.set(key, value)
        changed = true
      }
    }
    if (!VALID_STATUSES.has(next.get('status'))) {
      next.set('status', 'TODAS')
      changed = true
    }
    if (rawPage === null || !Number.isInteger(parsedPage) || parsedPage < 0) {
      next.set('page', '0')
      changed = true
    }

    if (changed) {
      setSearchParams(next, { replace: true })
    }
  }, [parsedPage, rawPage, searchParams, setSearchParams])

  useEffect(() => {
    const normalized = debouncedQuery.trim()
    if (normalized === appliedQuery) {
      return
    }

    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.set('q', normalized)
        next.set('page', '0')
        return next
      },
      { replace: true },
    )
  }, [appliedQuery, debouncedQuery, setSearchParams])

  const setParam = useCallback(
    (key, value, resetPage = true) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.set(key, value)
          if (resetPage && key !== 'page') {
            next.set('page', '0')
          }
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const setQuery = useCallback(
    (value) => setQueryDraft({ source: appliedQuery, value }),
    [appliedQuery],
  )

  const setPage = useCallback(
    (nextPage) => {
      if (Number.isInteger(nextPage) && nextPage >= 0) {
        setParam('page', String(nextPage), false)
      }
    },
    [setParam],
  )

  const setClient = useCallback(
    (client) => setParam('clienteId', client?.id || ''),
    [setParam],
  )
  const setStatus = useCallback(
    (value) => setParam('status', value),
    [setParam],
  )
  const setDateFrom = useCallback((value) => setParam('de', value), [setParam])
  const setDateTo = useCallback((value) => setParam('ate', value), [setParam])

  const clearFilters = useCallback(() => {
    setQueryDraft({ source: appliedQuery, value: '' })
    setSearchParams(
      {
        q: '',
        status: 'TODAS',
        clienteId: '',
        de: '',
        ate: '',
        page: '0',
      },
      { replace: true },
    )
  }, [appliedQuery, setSearchParams])

  const invalidDateRange =
    (deValue && !isValidDate(deValue)) ||
    (ateValue && !isValidDate(ateValue)) ||
    (deValue && ateValue && deValue > ateValue)

  return {
    query,
    appliedQuery,
    status,
    clienteId,
    de: deValue,
    ate: ateValue,
    page,
    invalidDateRange: Boolean(invalidDateRange),
    setQuery,
    setStatus,
    setClient,
    setDateFrom,
    setDateTo,
    setPage,
    clearFilters,
    hasFilters:
      Boolean(query.trim()) ||
      status !== 'TODAS' ||
      Boolean(clienteId || deValue || ateValue),
  }
}
