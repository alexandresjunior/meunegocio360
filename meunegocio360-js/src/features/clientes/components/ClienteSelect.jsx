import { useState } from 'react'
import { formatDocument } from '../../../shared/lib/companyFormatting.js'
import { useDebouncedValue } from '../../../shared/lib/useDebouncedValue.js'
import { AsyncCombobox } from '../../../shared/ui/AsyncCombobox.jsx'
import { useBuscaClientes } from '../hooks/useClientes.js'

function ClienteSelect({
  value = null,
  onChange,
  invalid = false,
  disabled = false,
  label = 'Cliente',
  errorId,
  inputRef,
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
  const customersQuery = useBuscaClientes(debouncedQuery, {
    situacao: 'ATIVO',
    page: 0,
    size: 10,
    enabled: searching && !isDebouncing && debouncedQuery.length >= 2,
  })
  const customers = customersQuery.data?.content || []
  const options = customers.map((customer) => ({
    id: customer.id,
    label: customer.nome,
    description: formatDocument(customer.documento, customer.tipoPessoa),
    value: customer,
  }))

  const selectCustomer = (customer) => {
    onChange({
      id: customer.id,
      nome: customer.nome,
      documento: customer.documento,
    })
    setQueryDraft({ selectedId: customer.id, text: customer.nome })
  }

  const retrySearch = () => {
    return customersQuery.refetch()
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
      onSelect={selectCustomer}
      options={options}
      expanded={expanded}
      onExpandedChange={setExpanded}
      debouncing={isDebouncing}
      loading={customersQuery.isPending || customersQuery.isFetching}
      error={customersQuery.isError}
      onRetry={retrySearch}
      invalid={invalid}
      disabled={disabled}
      label={label}
      listLabel="Sugestões de clientes ativos"
      emptyMessage="Nenhum cliente encontrado."
      errorId={errorId}
      inputRef={inputRef}
    />
  )
}

export default ClienteSelect
