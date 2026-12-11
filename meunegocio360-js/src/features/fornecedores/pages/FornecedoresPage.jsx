import { useEffect, useState } from 'react'
import { Alert, Button, Card, Spinner, Table } from 'react-bootstrap'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import {
  formatDocument,
  formatStoredPhone,
} from '../../../shared/lib/companyFormatting.js'
import { ApiError } from '../../../shared/lib/http.js'
import { useUrlFilters } from '../../../shared/lib/useUrlFilters.js'
import { ConfirmModal } from '../../../shared/ui/ConfirmModal.jsx'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { ListToolbar } from '../../../shared/ui/ListToolbar.jsx'
import { Paginacao } from '../../../shared/ui/Paginacao.jsx'
import { StatusBadge } from '../../../shared/ui/StatusBadge.jsx'
import {
  useBuscaFornecedores,
  useFornecedorActions,
} from '../hooks/useFornecedores.js'

const PAGE_SIZE = 20

function FornecedoresPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const filters = useUrlFilters()
  const { page: currentPage, setPage } = filters
  const fornecedoresQuery = useBuscaFornecedores(filters.appliedQuery, {
    situacao: filters.situation,
    page: currentPage,
    size: PAGE_SIZE,
  })
  const actions = useFornecedorActions()
  const [dialog, setDialog] = useState(null)
  const [alertMessage, setAlertMessage] = useState(
    location.state?.fornecedorFeedback || null,
  )

  useEffect(() => {
    document.title = 'Fornecedores | MeuNegocio360'
  }, [])

  useEffect(() => {
    const data = fornecedoresQuery.data
    if (
      data &&
      currentPage > 0 &&
      (data.totalPages === 0 || currentPage >= data.totalPages)
    ) {
      setPage(Math.max(0, data.totalPages - 1))
    }
  }, [fornecedoresQuery.data, currentPage, setPage])

  const openStatusDialog = (fornecedor) => {
    setDialog({
      type: 'status',
      fornecedor,
      active: !fornecedor.ativo,
      message: null,
    })
  }

  const openDeleteDialog = (fornecedor) => {
    setDialog({
      type: 'delete',
      fornecedor,
      historyBlocked: false,
      message: null,
    })
  }

  const submitDialog = async () => {
    if (!dialog) {
      return
    }

    const currentDialog = dialog
    const { fornecedor } = currentDialog
    setAlertMessage(null)
    try {
      if (currentDialog.type === 'delete' && !currentDialog.historyBlocked) {
        await actions.excluir(fornecedor.id)
        setAlertMessage('Fornecedor excluído.')
      } else {
        const active =
          currentDialog.type === 'delete' ? false : currentDialog.active
        await actions.alterarSituacao({
          id: fornecedor.id,
          ativo: active,
          versao: fornecedor.versao,
        })
        setAlertMessage(
          active ? 'Fornecedor reativado.' : 'Fornecedor inativado.',
        )
      }
      setDialog(null)
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 422 &&
        error.code === 'SUPPLIER_HAS_HISTORY'
      ) {
        setDialog({
          ...currentDialog,
          historyBlocked: true,
          message:
            'Este fornecedor possui pedidos de compra ou contas a pagar vinculados e não pode ser excluído. Você pode inativá-lo.',
        })
        return
      }

      if (
        currentDialog.type === 'delete' &&
        error instanceof ApiError &&
        error.status === 404 &&
        error.code === 'SUPPLIER_NOT_FOUND'
      ) {
        setDialog(null)
        setAlertMessage('Este fornecedor não existe mais.')
        await fornecedoresQuery.refetch()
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
      const message = versionConflict
        ? 'Os dados do fornecedor foram alterados. Recarregue a lista antes de tentar novamente.'
        : error instanceof ApiError &&
            error.status === 422 &&
            error.code === 'COMPANY_NOT_ACTIVE'
          ? 'Cadastre ou ative a empresa para continuar.'
          : 'Não foi possível concluir a ação. Verifique sua conexão e tente novamente.'
      setDialog({ ...currentDialog, message, reload: versionConflict })
    }
  }

  const reloadList = async () => {
    const result = await fornecedoresQuery.refetch()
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
    fornecedoresQuery.error instanceof ApiError &&
    fornecedoresQuery.error.status === 403 &&
    fornecedoresQuery.error.code === 'ACCESS_DENIED'
  ) {
    return <Navigate to="/acesso-negado" replace />
  }

  const fornecedores = fornecedoresQuery.data?.content || []
  const isEmpty = fornecedoresQuery.isSuccess && fornecedores.length === 0
  const hasActiveFilters = filters.hasFilters
  const dialogTitle =
    dialog?.type === 'delete'
      ? 'Excluir fornecedor'
      : dialog?.active
        ? 'Reativar fornecedor'
        : 'Inativar fornecedor'
  const dialogConfirmLabel = dialog?.historyBlocked
    ? 'Inativar fornecedor'
    : dialog?.type === 'delete'
      ? 'Excluir'
      : dialog?.active
        ? 'Reativar'
        : 'Inativar'

  return (
    <div className="container py-4 py-md-5">
      <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 mb-4">
        <h1 className="h2 mb-0">Fornecedores</h1>
        <Button
          as={Link}
          to={`/fornecedores/novo${location.search}`}
          variant="primary"
        >
          Novo fornecedor
        </Button>
      </div>

      {alertMessage && (
        <Alert variant="success" role="status" aria-live="polite">
          {alertMessage}
        </Alert>
      )}

      <Card className="shadow-sm mb-4">
        <Card.Body className="p-3 p-md-4">
          <ListToolbar
            idPrefix="fornecedores"
            query={filters.query}
            onQueryChange={filters.setQuery}
            situation={filters.situation}
            onSituationChange={filters.setSituation}
          />

          {fornecedoresQuery.isPending && (
            <div className="py-3" role="status" aria-live="polite">
              <Spinner size="sm" animation="border" aria-hidden="true" />{' '}
              Carregando fornecedores...
            </div>
          )}

          {fornecedoresQuery.isError && (
            <ErrorAlert onRetry={() => fornecedoresQuery.refetch()}>
              Não foi possível carregar os fornecedores.
            </ErrorAlert>
          )}

          {isEmpty &&
            (hasActiveFilters ? (
              <div className="py-3">
                <p>Nenhum fornecedor encontrado para a busca.</p>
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
                Nenhum fornecedor cadastrado. Cadastre o primeiro fornecedor.
              </p>
            ))}

          {fornecedoresQuery.isSuccess && fornecedores.length > 0 && (
            <>
              <Table responsive hover className="align-middle">
                <caption className="visually-hidden">
                  Fornecedores cadastrados
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Nome</th>
                    <th scope="col">Documento</th>
                    <th scope="col">Telefone</th>
                    <th scope="col">E-mail</th>
                    <th scope="col">Situação</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {fornecedores.map((fornecedor) => (
                    <tr key={fornecedor.id}>
                      <th scope="row">{fornecedor.nome}</th>
                      <td>
                        {formatDocument(
                          fornecedor.documento,
                          fornecedor.tipoPessoa,
                        )}
                      </td>
                      <td>{formatStoredPhone(fornecedor.telefone)}</td>
                      <td>{fornecedor.email || '—'}</td>
                      <td>
                        <StatusBadge active={fornecedor.ativo} />
                      </td>
                      <td>
                        <div className="d-flex flex-wrap gap-2">
                          <Button
                            as={Link}
                            to={`/fornecedores/${fornecedor.id}${location.search}`}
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
                            onClick={() => openStatusDialog(fornecedor)}
                          >
                            {fornecedor.ativo ? 'Inativar' : 'Reativar'}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline-danger"
                            onClick={() => openDeleteDialog(fornecedor)}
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
                  {fornecedoresQuery.data.totalElements} fornecedores
                  encontrados
                </p>
                <Paginacao
                  page={fornecedoresQuery.data.page}
                  totalPages={fornecedoresQuery.data.totalPages}
                  onPageChange={filters.setPage}
                  label="Paginação de fornecedores"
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
              Excluir o fornecedor <strong>{dialog.fornecedor.nome}</strong>?
              Esta ação não pode ser desfeita.
            </p>
          )}
          {dialog.type === 'status' && (
            <p>
              {dialog.active
                ? `Reativar ${dialog.fornecedor.nome}?`
                : `Inativar ${dialog.fornecedor.nome}?`}
            </p>
          )}
        </ConfirmModal>
      )}
    </div>
  )
}

export default FornecedoresPage
