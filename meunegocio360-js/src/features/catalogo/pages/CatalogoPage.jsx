import { useEffect, useState } from 'react'
import { Alert, Button, Card, Form, Spinner, Table } from 'react-bootstrap'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { formatBrlCurrency } from '../../../shared/lib/currencyFormatting.js'
import { ApiError } from '../../../shared/lib/http.js'
import { ConfirmModal } from '../../../shared/ui/ConfirmModal.jsx'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { ListToolbar } from '../../../shared/ui/ListToolbar.jsx'
import { Paginacao } from '../../../shared/ui/Paginacao.jsx'
import { StatusBadge } from '../../../shared/ui/StatusBadge.jsx'
import {
  useBuscaCategorias,
  useBuscaItensCatalogo,
  useItemCatalogoActions,
} from '../hooks/useCatalogo.js'
import { useCatalogoUrlFilters } from '../hooks/useCatalogoUrlFilters.js'

const PAGE_SIZE = 20

const tipoLabel = {
  PRODUTO: 'Produto',
  SERVICO: 'Serviço',
}

function CatalogoPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const filters = useCatalogoUrlFilters()
  const itensQuery = useBuscaItensCatalogo({
    q: filters.appliedQuery,
    tipo: filters.tipo || undefined,
    categoriaId: filters.categoriaId || undefined,
    situacao: filters.situation,
    page: filters.page,
    size: PAGE_SIZE,
  })
  const categoriasQuery = useBuscaCategorias('', {
    situacao: 'ATIVO',
    size: 100,
  })
  const actions = useItemCatalogoActions()
  const [dialog, setDialog] = useState(null)
  const [alertMessage, setAlertMessage] = useState(
    location.state?.catalogoFeedback || null,
  )

  useEffect(() => {
    document.title = 'Catálogo | MeuNegocio360'
  }, [])

  useEffect(() => {
    const data = itensQuery.data
    if (
      data &&
      filters.page > 0 &&
      (data.totalPages === 0 || filters.page >= data.totalPages)
    ) {
      filters.setPage(Math.max(0, data.totalPages - 1))
    }
  }, [filters, itensQuery.data])

  const openStatusDialog = (item) => {
    setDialog({ type: 'status', item, active: !item.ativo, message: null })
  }

  const openDeleteDialog = (item) => {
    setDialog({ type: 'delete', item, historyBlocked: false, message: null })
  }

  const submitDialog = async () => {
    if (!dialog) {
      return
    }

    const currentDialog = dialog
    setAlertMessage(null)
    try {
      if (currentDialog.type === 'delete' && !currentDialog.historyBlocked) {
        await actions.excluir(currentDialog.item.id)
        setAlertMessage('Item excluído.')
      } else {
        const active =
          currentDialog.type === 'delete' ? false : currentDialog.active
        await actions.alterarSituacao({
          id: currentDialog.item.id,
          ativo: active,
          versao: currentDialog.item.versao,
        })
        setAlertMessage(active ? 'Item reativado.' : 'Item inativado.')
      }
      setDialog(null)
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 422 &&
        error.code === 'ITEM_HAS_HISTORY'
      ) {
        setDialog({
          ...currentDialog,
          historyBlocked: true,
          message:
            error.detail ||
            'Este item possui vendas ou compras vinculadas e não pode ser excluído. Você pode inativá-lo.',
        })
        return
      }

      if (
        error instanceof ApiError &&
        error.status === 404 &&
        error.code === 'ITEM_NOT_FOUND'
      ) {
        setDialog(null)
        setAlertMessage('Este item não existe mais.')
        await itensQuery.refetch()
        return
      }

      if (
        error instanceof ApiError &&
        error.status === 403 &&
        error.code === 'ACCESS_DENIED'
      ) {
        navigate('/acesso-negado', { replace: true })
        return
      }

      const versionConflict =
        error instanceof ApiError &&
        error.status === 409 &&
        error.code === 'VERSION_CONFLICT'
      setDialog({
        ...currentDialog,
        message: versionConflict
          ? 'Os dados do item foram alterados. Recarregue a lista antes de tentar novamente.'
          : 'Não foi possível concluir a ação. Verifique sua conexão e tente novamente.',
        reload: versionConflict,
      })
    }
  }

  const reloadList = async () => {
    const result = await itensQuery.refetch()
    if (result.isError) {
      setDialog((current) =>
        current
          ? {
              ...current,
              message:
                'Não foi possível atualizar a lista. Tente recarregar novamente.',
            }
          : current,
      )
      return
    }
    setDialog(null)
  }

  if (
    itensQuery.error instanceof ApiError &&
    itensQuery.error.status === 403 &&
    itensQuery.error.code === 'ACCESS_DENIED'
  ) {
    return <Navigate to="/acesso-negado" replace />
  }

  const items = itensQuery.data?.content || []
  const isEmpty = itensQuery.isSuccess && items.length === 0
  const dialogTitle =
    dialog?.type === 'delete'
      ? 'Excluir item'
      : dialog?.active
        ? 'Reativar item'
        : 'Inativar item'
  const dialogConfirmLabel = dialog?.historyBlocked
    ? 'Inativar item'
    : dialog?.type === 'delete'
      ? 'Excluir'
      : dialog?.active
        ? 'Reativar'
        : 'Inativar'

  return (
    <div className="container py-4 py-md-5">
      <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 mb-4">
        <h1 className="h2 mb-0">Catálogo</h1>
        <div className="d-flex flex-wrap gap-2">
          <Button
            as={Link}
            to={`/catalogo/categorias${location.search}`}
            variant="outline-dark"
          >
            Categorias
          </Button>
          <Button
            as={Link}
            to={`/catalogo/novo${location.search}`}
            variant="primary"
          >
            Novo item
          </Button>
        </div>
      </div>

      {alertMessage && (
        <Alert variant="success" role="status" aria-live="polite">
          {alertMessage}
        </Alert>
      )}

      <Card className="shadow-sm mb-4">
        <Card.Body className="p-3 p-md-4">
          <ListToolbar
            idPrefix="catalogo"
            query={filters.query}
            queryLabel="Buscar por nome ou código"
            onQueryChange={filters.setQuery}
            situation={filters.situation}
            onSituationChange={filters.setSituation}
          />

          <div className="row g-3 mb-3">
            <Form.Group className="col-12 col-md-6" controlId="catalogo-tipo">
              <Form.Label>Tipo</Form.Label>
              <Form.Select
                value={filters.tipo}
                onChange={(event) => filters.setTipo(event.target.value)}
              >
                <option value="">Todos</option>
                <option value="PRODUTO">Produtos</option>
                <option value="SERVICO">Serviços</option>
              </Form.Select>
            </Form.Group>
            <Form.Group
              className="col-12 col-md-6"
              controlId="catalogo-categoria"
            >
              <Form.Label>Categoria</Form.Label>
              <Form.Select
                value={filters.categoriaId}
                onChange={(event) => filters.setCategoriaId(event.target.value)}
                disabled={categoriasQuery.isPending || categoriasQuery.isError}
              >
                <option value="">Todas as categorias</option>
                {(categoriasQuery.data?.content || []).map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.nome}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          </div>

          {categoriasQuery.isError && (
            <ErrorAlert onRetry={() => categoriasQuery.refetch()}>
              Não foi possível carregar as categorias para o filtro.
            </ErrorAlert>
          )}

          {itensQuery.isPending && (
            <div className="py-3" role="status" aria-live="polite">
              <Spinner size="sm" animation="border" aria-hidden="true" />{' '}
              Carregando catálogo...
            </div>
          )}

          {itensQuery.isError && (
            <ErrorAlert onRetry={() => itensQuery.refetch()}>
              Não foi possível carregar o catálogo.
            </ErrorAlert>
          )}

          {isEmpty &&
            (filters.hasFilters ? (
              <div className="py-3">
                <p>Nenhum item encontrado para os filtros aplicados.</p>
                <Button
                  type="button"
                  variant="outline-dark"
                  onClick={filters.clearFilters}
                >
                  Limpar filtros
                </Button>
              </div>
            ) : (
              <p className="py-3 mb-0">
                O catálogo está vazio. Cadastre o primeiro produto ou serviço.
              </p>
            ))}

          {itensQuery.isSuccess && items.length > 0 && (
            <>
              <Table responsive hover className="align-middle">
                <caption className="visually-hidden">
                  Produtos e serviços cadastrados
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Código</th>
                    <th scope="col">Nome</th>
                    <th scope="col">Tipo</th>
                    <th scope="col">Categoria</th>
                    <th scope="col">Unidade</th>
                    <th scope="col">Preço</th>
                    <th scope="col">Situação</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.codigo || '—'}</td>
                      <th scope="row">{item.nome}</th>
                      <td>{tipoLabel[item.tipo]}</td>
                      <td>{item.categoria?.nome || '—'}</td>
                      <td>{item.unidade}</td>
                      <td>{formatBrlCurrency(item.preco)}</td>
                      <td>
                        <StatusBadge active={item.ativo} />
                      </td>
                      <td>
                        <div className="d-flex flex-wrap gap-2">
                          <Button
                            as={Link}
                            to={`/catalogo/${item.id}${location.search}`}
                            size="sm"
                            variant="outline-dark"
                            className="d-inline-flex align-items-center justify-content-center"
                          >
                            Editar
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline-dark"
                            onClick={() => openStatusDialog(item)}
                          >
                            {item.ativo ? 'Inativar' : 'Reativar'}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline-danger"
                            onClick={() => openDeleteDialog(item)}
                          >
                            Excluir
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
                <p className="mb-0">
                  {itensQuery.data.totalElements} itens encontrados
                </p>
                <Paginacao
                  page={itensQuery.data.page}
                  totalPages={itensQuery.data.totalPages}
                  onPageChange={filters.setPage}
                  label="Paginação do catálogo"
                />
              </div>
            </>
          )}
        </Card.Body>
      </Card>

      {dialog && (
        <ConfirmModal
          show
          title={dialogTitle}
          confirmLabel={dialogConfirmLabel}
          confirming={actions.carregando}
          onCancel={() => setDialog(null)}
          onConfirm={submitDialog}
        >
          {dialog.message && (
            <ErrorAlert
              onRetry={
                dialog.historyBlocked
                  ? undefined
                  : dialog.reload
                    ? reloadList
                    : submitDialog
              }
              retryLabel={dialog.reload ? 'Recarregar dados' : undefined}
            >
              {dialog.message}
            </ErrorAlert>
          )}
          {dialog.type === 'delete' && (
            <p>
              Excluir o item <strong>{dialog.item.nome}</strong>? Esta ação não
              pode ser desfeita.
            </p>
          )}
          {dialog.type === 'status' && (
            <p>
              {dialog.active
                ? `Reativar ${dialog.item.nome}?`
                : `Inativar ${dialog.item.nome}?`}
            </p>
          )}
        </ConfirmModal>
      )}
    </div>
  )
}

export default CatalogoPage
