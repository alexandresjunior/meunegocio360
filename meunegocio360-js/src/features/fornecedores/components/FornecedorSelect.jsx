import { useState } from 'react'
import { formatDocument } from '../../../shared/lib/companyFormatting.js'
import { useDebouncedValue } from '../../../shared/lib/useDebouncedValue.js'
import { AsyncCombobox } from '../../../shared/ui/AsyncCombobox.jsx'
import { useBuscaFornecedores } from '../hooks/useFornecedores.js'

export function FornecedorSelect({
  value = null,
  onChange,
  invalid = false,
  disabled = false,
  label = 'Fornecedor',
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
  const suppliersQuery = useBuscaFornecedores(debouncedQuery, {
    situacao: 'ATIVO',
    page: 0,
    size: 10,
    enabled: searching && !isDebouncing && debouncedQuery.length >= 2,
  })
  const suppliers = suppliersQuery.data?.content || []
  const options = suppliers.map((supplier) => ({
    id: supplier.id,
    label: supplier.nome,
    description: formatDocument(supplier.documento, supplier.tipoPessoa),
    value: supplier,
  }))

  const selectSupplier = (supplier) => {
    onChange({
      id: supplier.id,
      nome: supplier.nome,
      documento: supplier.documento,
    })
    setQueryDraft({ selectedId: supplier.id, text: supplier.nome })
  }

  const retrySearch = () => {
    return suppliersQuery.refetch()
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
      onSelect={selectSupplier}
      options={options}
      expanded={expanded}
      onExpandedChange={setExpanded}
      debouncing={isDebouncing}
      loading={suppliersQuery.isPending || suppliersQuery.isFetching}
      error={suppliersQuery.isError}
      onRetry={retrySearch}
      invalid={invalid}
      disabled={disabled}
      label={label}
      listLabel="Sugestões de fornecedores ativos"
      emptyMessage="Nenhum fornecedor encontrado."
    />
  )
}
