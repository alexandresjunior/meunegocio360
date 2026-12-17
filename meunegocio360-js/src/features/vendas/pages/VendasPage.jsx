import { useEffect, useState } from 'react'
import { Alert, Button, Form, Spinner, Table } from 'react-bootstrap'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { ClienteSelect, useCliente } from '../../clientes/index.js'
import { ApiError } from '../../../shared/lib/http.js'
import { formatDecimalMoney } from '../../../shared/lib/money.js'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { ListToolbar } from '../../../shared/ui/ListToolbar.jsx'
import { Paginacao } from '../../../shared/ui/Paginacao.jsx'
import { StatusBadge } from '../../../shared/ui/StatusBadge.jsx'
import { useUrlVendaFilters } from '../hooks/useUrlVendaFilters.js'
import { useBuscaVendas } from '../hooks/useVendas.js'
import { formatBusinessDate } from '../lib/formatting.js'

const PAGE_SIZE = 20
const STATUS_OPTIONS = [
  ['TODAS', 'Todas'],
  ['RASCUNHO', 'Rascunho'],
  ['CONFIRMADA', 'Confirmada'],
  ['CANCELADA', 'Cancelada'],
]

const statusVariant = {
  RASCUNHO: 'secondary',
  CONFIRMADA: 'success',
  CANCELADA: 'danger',
}

const statusLabel = {
  RASCUNHO: 'Rascunho',
  CONFIRMADA: 'Confirmada',
  CANCELADA: 'Cancelada',
}

function VendasPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const filters = useUrlVendaFilters()
  const setPage = filters.setPage
  const customerQuery = useCliente(filters.clienteId)
  const vendasQuery = useBuscaVendas(
    {
      q: filters.appliedQuery,
      status: filters.status,
      clienteId: filters.clienteId || undefined,
      de: filters.de || undefined,
      ate: filters.ate || undefined,
      page: filters.page,
      size: PAGE_SIZE,
    },
    { enabled: !filters.invalidDateRange },
  )
  const [feedback, setFeedback] = useState(
    location.state?.vendaFeedback || null,
  )

  useEffect(() => {
    document.title = 'Vendas | MeuNegocio360'
  }, [])

  useEffect(() => {
    const data = vendasQuery.data
    if (
      data &&
      filters.page > 0 &&
      (data.totalPages === 0 || filters.page >= data.totalPages)
    ) {
      setPage(Math.max(0, data.totalPages - 1))
    }
  }, [filters.page, setPage, vendasQuery.data])

  useEffect(() => {
    if (location.state?.vendaFeedback) {
      navigate(location.pathname + location.search, {
        replace: true,
        state: null,
      })
    }
  }, [location.pathname, location.search, location.state, navigate])

  if (
    vendasQuery.error instanceof ApiError &&
    vendasQuery.error.status === 403 &&
    vendasQuery.error.code === 'ACCESS_DENIED'
  ) {
    return <Navigate to="/acesso-negado" replace />
  }

  const vendas = vendasQuery.data?.content || []
  const isEmpty = vendasQuery.isSuccess && vendas.length === 0
  const hasFilters = filters.hasFilters

  return (
    <div className="container py-4 py-md-5">
      <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 mb-4">
        <h1 className="h2 mb-0">Vendas</h1>
        <Button
          as={Link}
          to={`/vendas/nova${location.search}`}
          variant="primary"
        >
          Nova venda
        </Button>
      </div>

      {feedback && (
        <Alert role="status" aria-live="polite" variant="success">
          {feedback}
          <button
            type="button"
            className="btn-close float-end"
            aria-label="Fechar aviso"
            onClick={() => setFeedback(null)}
          />
        </Alert>
      )}

      <section className="card shadow-sm mb-4" aria-label="Filtros de vendas">
        <div className="card-body p-3 p-md-4">
          <ListToolbar
            query={filters.query}
            onQueryChange={filters.setQuery}
            queryLabel="Buscar por número ou cliente"
            idPrefix="vendas"
            showSituation={false}
          />
          <div className="row g-3">
            <Form.Group className="col-12 col-md-3" controlId="vendas-status">
              <Form.Label>Status</Form.Label>
              <Form.Select
                value={filters.status}
                onChange={(event) => filters.setStatus(event.target.value)}
              >
                {STATUS_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
            <div className="col-12 col-md-3">
              <ClienteSelect
                value={customerQuery.data || null}
                onChange={filters.setClient}
                label="Cliente"
              />
              {customerQuery.isPending && filters.clienteId && (
                <small className="text-body-secondary">
                  Carregando cliente do filtro...
                </small>
              )}
              {filters.clienteId && (
                <Button
                  type="button"
                  variant="link"
                  className="px-0"
                  onClick={() => filters.setClient(null)}
                >
                  Limpar cliente
                </Button>
              )}
            </div>
            <Form.Group className="col-12 col-md-3" controlId="vendas-de">
              <Form.Label>De</Form.Label>
              <Form.Control
                type="date"
                value={filters.de}
                onChange={(event) => filters.setDateFrom(event.target.value)}
                aria-invalid={filters.invalidDateRange}
                aria-describedby={
                  filters.invalidDateRange ? 'vendas-periodo-error' : undefined
                }
              />
            </Form.Group>
            <Form.Group className="col-12 col-md-3" controlId="vendas-ate">
              <Form.Label>Até</Form.Label>
              <Form.Control
                type="date"
                value={filters.ate}
                onChange={(event) => filters.setDateTo(event.target.value)}
                aria-invalid={filters.invalidDateRange}
                aria-describedby={
                  filters.invalidDateRange ? 'vendas-periodo-error' : undefined
                }
              />
            </Form.Group>
          </div>
          {filters.invalidDateRange && (
            <p
              id="vendas-periodo-error"
              className="text-danger mt-2 mb-0"
              role="alert"
            >
              Informe um período válido: a data inicial não pode ser posterior à
              data final.
            </p>
          )}
        </div>
      </section>

      <section aria-label="Resultados de vendas">
        {vendasQuery.isPending && !filters.invalidDateRange && (
          <div className="py-3" role="status" aria-live="polite">
            <Spinner size="sm" animation="border" aria-hidden="true" />{' '}
            Carregando vendas...
          </div>
        )}

        {vendasQuery.isError && (
          <ErrorAlert onRetry={() => vendasQuery.refetch()}>
            Não foi possível carregar as vendas.
          </ErrorAlert>
        )}

        {isEmpty &&
          (hasFilters ? (
            <div className="py-3">
              <p>Nenhuma venda encontrada para os filtros aplicados.</p>
              <Button
                type="button"
                variant="outline-dark"
                onClick={filters.clearFilters}
              >
                Limpar filtros
              </Button>
            </div>
          ) : (
            <p className="py-3">
              Nenhuma venda registrada. Registre a primeira venda.
            </p>
          ))}

        {vendasQuery.isSuccess && vendas.length > 0 && (
          <>
            <Table responsive hover className="align-middle">
              <caption className="visually-hidden">Vendas registradas</caption>
              <thead>
                <tr>
                  <th scope="col">Nº</th>
                  <th scope="col">Data</th>
                  <th scope="col">Cliente</th>
                  <th scope="col">Total</th>
                  <th scope="col">Status</th>
                  <th scope="col">Ação</th>
                </tr>
              </thead>
              <tbody>
                {vendas.map((venda) => (
                  <tr key={venda.id}>
                    <th scope="row">{venda.numero ?? '—'}</th>
                    <td>{formatBusinessDate(venda.dataVenda)}</td>
                    <td>{venda.cliente?.nome || '—'}</td>
                    <td>
                      <span
                        className={
                          venda.status === 'CANCELADA'
                            ? 'text-decoration-line-through'
                            : undefined
                        }
                      >
                        {formatDecimalMoney(venda.total)}
                      </span>
                      {venda.status === 'CANCELADA' && (
                        <span className="visually-hidden">
                          {' '}
                          Venda cancelada
                        </span>
                      )}
                    </td>
                    <td>
                      <StatusBadge
                        label={statusLabel[venda.status]}
                        variant={statusVariant[venda.status]}
                      />
                    </td>
                    <td>
                      <Button
                        as={Link}
                        to={`/vendas/${venda.id}${location.search}`}
                        size="sm"
                        variant="outline-dark"
                        className="d-inline-flex align-items-center justify-content-center"
                      >
                        Abrir
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
              <p className="mb-0">
                {vendasQuery.data.totalElements} vendas encontradas
              </p>
              <Paginacao
                page={vendasQuery.data.page}
                totalPages={vendasQuery.data.totalPages}
                onPageChange={filters.setPage}
                label="Paginação de vendas"
              />
            </div>
          </>
        )}
      </section>
    </div>
  )
}

export default VendasPage
