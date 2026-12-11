import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'

const VALID_SITUATIONS = new Set(['ATIVO', 'INATIVO', 'TODOS'])
const VALID_TYPES = new Set(['PRODUTO', 'SERVICO'])
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SEARCH_DEBOUNCE_MS = 400

export function useCatalogoUrlFilters() {
  const [searchParams, setSearchParams] = useSearchParams()
  const appliedQuery = searchParams.get('q') || ''
  const rawSituation = searchParams.get('situacao')
  const situation = VALID_SITUATIONS.has(rawSituation) ? rawSituation : 'ATIVO'
  const rawType = searchParams.get('tipo') || ''
  const tipo = VALID_TYPES.has(rawType) ? rawType : ''
  const rawCategoryId = searchParams.get('categoriaId') || ''
  const categoriaId = UUID_PATTERN.test(rawCategoryId) ? rawCategoryId : ''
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

  useEffect(() => {
    const next = new URLSearchParams(searchParams)
    let changed = false

    if (!next.has('q')) {
      next.set('q', '')
      changed = true
    }
    if (!VALID_SITUATIONS.has(next.get('situacao'))) {
      next.set('situacao', 'ATIVO')
      changed = true
    }
    if (rawPage === null || !Number.isInteger(parsedPage) || parsedPage < 0) {
      next.set('page', '0')
      changed = true
    }
    if (rawType && !VALID_TYPES.has(rawType)) {
      next.delete('tipo')
      changed = true
    }
    if (rawCategoryId && !UUID_PATTERN.test(rawCategoryId)) {
      next.delete('categoriaId')
      changed = true
    }

    if (changed) {
      setSearchParams(next, { replace: true })
    }
  }, [
    parsedPage,
    rawCategoryId,
    rawPage,
    rawType,
    searchParams,
    setSearchParams,
  ])

  useEffect(() => {
    const normalized = query.trim()
    if (normalized === appliedQuery) {
      return undefined
    }

    const timeoutId = window.setTimeout(() => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.set('q', normalized)
          next.set('page', '0')
          return next
        },
        { replace: true },
      )
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timeoutId)
  }, [appliedQuery, query, setSearchParams])

  const updateFilter = useCallback(
    (update) => {
      const normalizedQuery = query.trim()
      setQueryDraft({ source: appliedQuery, value: normalizedQuery })
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.set('q', normalizedQuery)
          next.set('page', '0')
          update(next)
          return next
        },
        { replace: true },
      )
    },
    [appliedQuery, query, setSearchParams],
  )

  const setPage = useCallback(
    (nextPage) => {
      if (!Number.isInteger(nextPage) || nextPage < 0) {
        return
      }

      const normalizedQuery = query.trim()
      setQueryDraft({ source: appliedQuery, value: normalizedQuery })
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.set('q', normalizedQuery)
          next.set('situacao', situation)
          next.set('page', String(nextPage))
          return next
        },
        { replace: true },
      )
    },
    [appliedQuery, query, setSearchParams, situation],
  )

  const setTipo = useCallback(
    (nextType) =>
      updateFilter((next) => {
        if (VALID_TYPES.has(nextType)) {
          next.set('tipo', nextType)
        } else {
          next.delete('tipo')
        }
      }),
    [updateFilter],
  )

  const setCategoriaId = useCallback(
    (nextCategoryId) =>
      updateFilter((next) => {
        if (UUID_PATTERN.test(nextCategoryId)) {
          next.set('categoriaId', nextCategoryId)
        } else {
          next.delete('categoriaId')
        }
      }),
    [updateFilter],
  )

  const setSituation = useCallback(
    (nextSituation) => {
      if (!VALID_SITUATIONS.has(nextSituation)) {
        return
      }
      updateFilter((next) => next.set('situacao', nextSituation))
    },
    [updateFilter],
  )

  const clearFilters = useCallback(() => {
    setQueryDraft({ source: appliedQuery, value: '' })
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.set('q', '')
        next.set('situacao', 'ATIVO')
        next.set('page', '0')
        next.delete('tipo')
        next.delete('categoriaId')
        return next
      },
      { replace: true },
    )
  }, [appliedQuery, setSearchParams])

  return {
    query,
    appliedQuery,
    tipo,
    categoriaId,
    situation,
    page,
    setQuery: (value) => setQueryDraft({ source: appliedQuery, value }),
    setTipo,
    setCategoriaId,
    setSituation,
    setPage,
    clearFilters,
    hasFilters:
      Boolean(query.trim()) ||
      tipo !== '' ||
      categoriaId !== '' ||
      situation !== 'ATIVO',
  }
}
