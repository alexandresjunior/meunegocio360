import { useState } from 'react'
import { useDebouncedValue } from '../../../shared/lib/useDebouncedValue.js'
import { formatBrlCurrency } from '../../../shared/lib/currencyFormatting.js'
import { AsyncCombobox } from '../../../shared/ui/AsyncCombobox.jsx'
import { useBuscaItensCatalogo } from '../hooks/useCatalogo.js'

const tipoLabel = {
  PRODUTO: 'Produto',
  SERVICO: 'Serviço',
}

export function ItemCatalogoSelect({
  value = null,
  onChange,
  tipo,
  invalid = false,
  disabled = false,
  label = 'Item do catálogo',
}) {
  const selectedId = value?.id || null
  const [queryDraft, setQueryDraft] = useState({
    selectedId,
    text: value?.nome || '',
  })
  const query =
    queryDraft.selectedId === selectedId ? queryDraft.text : value?.nome || ''
  const [expanded, setExpanded] = useState(false)
  const normalizedQuery = query.trim()
  const debouncedQuery = useDebouncedValue(normalizedQuery, 400)
  const searching = expanded && normalizedQuery.length >= 2
  const isDebouncing = searching && normalizedQuery !== debouncedQuery
  const itemsQuery = useBuscaItensCatalogo(
    {
      q: debouncedQuery,
      tipo,
      situacao: 'ATIVO',
      page: 0,
      size: 10,
    },
    { enabled: searching && !isDebouncing && debouncedQuery.length >= 2 },
  )
  const items = itemsQuery.data?.content || []
  const options = items.map((item) => ({
    id: item.id,
    label: item.nome,
    description: [
      item.codigo || 'Sem código',
      tipoLabel[item.tipo],
      formatBrlCurrency(item.preco),
    ].join(' · '),
    value: item,
  }))

  const selectItem = (item) => {
    onChange(item)
    setQueryDraft({ selectedId: item.id, text: item.nome })
  }

  return (
    <AsyncCombobox
      value={query}
      onChange={(text) => {
        setQueryDraft({ selectedId: null, text })
        if (value) {
          onChange(null)
        }
      }}
      onSelect={(item) => selectItem(item)}
      options={options}
      expanded={expanded}
      onExpandedChange={setExpanded}
      debouncing={isDebouncing}
      loading={itemsQuery.isPending || itemsQuery.isFetching}
      error={itemsQuery.isError}
      onRetry={() => itemsQuery.refetch()}
      invalid={invalid}
      disabled={disabled}
      label={label}
      listLabel="Sugestões de produtos e serviços ativos"
      emptyMessage="Nenhum produto ou serviço encontrado."
    />
  )
}
