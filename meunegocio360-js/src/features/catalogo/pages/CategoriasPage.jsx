import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Form,
  Modal,
  Spinner,
  Table,
} from 'react-bootstrap'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { ApiError } from '../../../shared/lib/http.js'
import { useUrlFilters } from '../../../shared/lib/useUrlFilters.js'
import { ConfirmModal } from '../../../shared/ui/ConfirmModal.jsx'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { ListToolbar } from '../../../shared/ui/ListToolbar.jsx'
import { Paginacao } from '../../../shared/ui/Paginacao.jsx'
import { StatusBadge } from '../../../shared/ui/StatusBadge.jsx'
import {
  useBuscaCategorias,
  useCategoriaActions,
} from '../hooks/useCatalogo.js'
import { categoriaSchema } from '../schemas.js'

const PAGE_SIZE = 20

function CategoriasPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const filters = useUrlFilters()
  const { page: currentPage, setPage } = filters
  const categoriasQuery = useBuscaCategorias(filters.appliedQuery, {
    situacao: filters.situation,
    page: filters.page,
    size: PAGE_SIZE,
  })
  const actions = useCategoriaActions()
  const [formOpen, setFormOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const [formMessage, setFormMessage] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [alertMessage, setAlertMessage] = useState(null)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(categoriaSchema),
    defaultValues: { nome: '' },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })

  useEffect(() => {
    document.title = 'Categorias do catálogo | MeuNegocio360'
  }, [])

  useEffect(() => {
    const data = categoriasQuery.data
    if (
      data &&
      currentPage > 0 &&
      (data.totalPages === 0 || currentPage >= data.totalPages)
    ) {
      setPage(Math.max(0, data.totalPages - 1))
    }
  }, [categoriasQuery.data, currentPage, setPage])

  const openForm = (category = null) => {
    setEditingCategory(category)
    setFormMessage(null)
    reset({ nome: category?.nome || '' })
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingCategory(null)
    setFormMessage(null)
  }

  const saveCategory = async (values) => {
    setFormMessage(null)
    try {
      if (editingCategory) {
        await actions.atualizar({
          id: editingCategory.id,
          nome: values.nome,
          versao: editingCategory.versao,
        })
        setAlertMessage('Categoria atualizada.')
      } else {
        await actions.cadastrar(values)
        setAlertMessage('Categoria cadastrada.')
      }
      closeForm()
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 409 &&
        error.code === 'CATEGORY_NAME_DUPLICATE'
      ) {
        setError('nome', {
          type: 'server',
          message: 'Já existe uma categoria com este nome.',
        })
        setFocus('nome')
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

      setFormMessage(
        error instanceof ApiError && error.code === 'VERSION_CONFLICT'
          ? 'A categoria foi alterada por outra operação. Feche e recarregue a lista.'
          : 'Não foi possível salvar a categoria. Verifique sua conexão e tente novamente.',
      )
    }
  }

  const openStatusDialog = (category) => {
    setDialog({
      type: 'status',
      category,
      active: !category.ativo,
      message: null,
    })
  }

  const openDeleteDialog = (category) => {
    setDialog({
      type: 'delete',
      category,
      historyBlocked: false,
      message: null,
    })
  }

  const submitDialog = async () => {
    if (!dialog) {
      return
    }

    const currentDialog = dialog
    setAlertMessage(null)
    try {
      if (currentDialog.type === 'delete' && !currentDialog.historyBlocked) {
        await actions.excluir(currentDialog.category.id)
        setAlertMessage('Categoria excluída.')
      } else {
        const active =
          currentDialog.type === 'delete' ? false : currentDialog.active
        await actions.alterarSituacao({
          id: currentDialog.category.id,
          ativo: active,
          versao: currentDialog.category.versao,
        })
        setAlertMessage(
          active ? 'Categoria reativada.' : 'Categoria inativada.',
        )
      }
      setDialog(null)
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 422 &&
        error.code === 'CATEGORY_IN_USE'
      ) {
        setDialog({
          ...currentDialog,
          historyBlocked: true,
          message:
            error.detail ||
            'Esta categoria possui itens vinculados e não pode ser excluída. Você pode inativá-la.',
        })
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
          ? 'Os dados da categoria foram alterados. Recarregue a lista antes de tentar novamente.'
          : 'Não foi possível concluir a ação. Verifique sua conexão e tente novamente.',
        reload: versionConflict,
      })
    }
  }

  const reloadList = async () => {
    const result = await categoriasQuery.refetch()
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
    categoriasQuery.error instanceof ApiError &&
    categoriasQuery.error.status === 403 &&
    categoriasQuery.error.code === 'ACCESS_DENIED'
  ) {
    return <Navigate to="/acesso-negado" replace />
  }

  const categories = categoriasQuery.data?.content || []
  const isEmpty = categoriasQuery.isSuccess && categories.length === 0
  const dialogTitle =
    dialog?.type === 'delete'
      ? 'Excluir categoria'
      : dialog?.active
        ? 'Reativar categoria'
        : 'Inativar categoria'
  const dialogConfirmLabel = dialog?.historyBlocked
    ? 'Inativar categoria'
    : dialog?.type === 'delete'
      ? 'Excluir'
      : dialog?.active
        ? 'Reativar'
        : 'Inativar'

  return (
    <div className="container py-4 py-md-5">
      <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="h2 mb-1">Categorias</h1>
          <Link to={`/catalogo${location.search}`}>Voltar para o catálogo</Link>
        </div>
        <Button type="button" onClick={() => openForm()}>
          Nova categoria
        </Button>
      </div>

      {alertMessage && (
        <Alert variant="success" role="status" aria-live="polite">
          {alertMessage}
        </Alert>
      )}

      <Card className="shadow-sm">
        <Card.Body className="p-3 p-md-4">
          <ListToolbar
            idPrefix="categorias"
            query={filters.query}
            queryLabel="Buscar por nome"
            onQueryChange={filters.setQuery}
            situation={filters.situation}
            onSituationChange={filters.setSituation}
          />

          {categoriasQuery.isPending && (
            <div className="py-3" role="status" aria-live="polite">
              <Spinner size="sm" animation="border" aria-hidden="true" />{' '}
              Carregando categorias...
            </div>
          )}

          {categoriasQuery.isError && (
            <ErrorAlert onRetry={() => categoriasQuery.refetch()}>
              Não foi possível carregar as categorias.
            </ErrorAlert>
          )}

          {isEmpty &&
            (filters.hasFilters ? (
              <div className="py-3">
                <p>Nenhuma categoria encontrada para a busca.</p>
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
                Nenhuma categoria cadastrada. Crie a primeira categoria.
              </p>
            ))}

          {categoriasQuery.isSuccess && categories.length > 0 && (
            <>
              <Table responsive hover className="align-middle">
                <caption className="visually-hidden">
                  Categorias cadastradas
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Nome</th>
                    <th scope="col">Situação</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((category) => (
                    <tr key={category.id}>
                      <th scope="row">{category.nome}</th>
                      <td>
                        <StatusBadge active={category.ativo} />
                      </td>
                      <td>
                        <div className="d-flex flex-wrap gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline-dark"
                            onClick={() => openForm(category)}
                          >
                            Renomear
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline-dark"
                            onClick={() => openStatusDialog(category)}
                          >
                            {category.ativo ? 'Inativar' : 'Reativar'}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline-danger"
                            onClick={() => openDeleteDialog(category)}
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
                  {categoriasQuery.data.totalElements} categorias encontradas
                </p>
                <Paginacao
                  page={categoriasQuery.data.page}
                  totalPages={categoriasQuery.data.totalPages}
                  onPageChange={filters.setPage}
                  label="Paginação de categorias"
                />
              </div>
            </>
          )}
        </Card.Body>
      </Card>

      <Modal
        show={formOpen}
        onHide={closeForm}
        centered
        aria-labelledby="categoria-form-title"
      >
        <Form noValidate onSubmit={handleSubmit(saveCategory)}>
          <Modal.Header closeButton>
            <Modal.Title id="categoria-form-title">
              {editingCategory ? 'Renomear categoria' : 'Nova categoria'}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {formMessage && <ErrorAlert>{formMessage}</ErrorAlert>}
            <Form.Group controlId="categoria-nome">
              <Form.Label>Nome</Form.Label>
              <Form.Control
                type="text"
                maxLength={80}
                autoFocus
                isInvalid={Boolean(errors.nome)}
                aria-invalid={Boolean(errors.nome)}
                aria-describedby={
                  errors.nome ? 'categoria-nome-error' : undefined
                }
                {...register('nome')}
              />
              <Form.Control.Feedback
                id="categoria-nome-error"
                type="invalid"
                role={errors.nome ? 'alert' : undefined}
              >
                {errors.nome?.message}
              </Form.Control.Feedback>
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button
              type="button"
              variant="outline-dark"
              onClick={closeForm}
              disabled={actions.carregando}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={actions.carregando}>
              {actions.carregando ? 'Salvando...' : 'Salvar'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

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
              Excluir a categoria <strong>{dialog.category.nome}</strong>? Esta
              ação não pode ser desfeita.
            </p>
          )}
          {dialog.type === 'status' && (
            <p>
              {dialog.active
                ? `Reativar ${dialog.category.nome}?`
                : `Inativar ${dialog.category.nome}?`}
            </p>
          )}
        </ConfirmModal>
      )}
    </div>
  )
}

export default CategoriasPage
