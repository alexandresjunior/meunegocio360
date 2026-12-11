import { useEffect } from 'react'
import { Card, Spinner } from 'react-bootstrap'
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router'
import { ApiError } from '../../../shared/lib/http.js'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import ItemCatalogoForm from '../components/ItemCatalogoForm.jsx'
import {
  useItemCatalogo,
  useItemCatalogoActions,
} from '../hooks/useCatalogo.js'

function ItemCatalogoFormPage() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const itemQuery = useItemCatalogo(id)
  const actions = useItemCatalogoActions()
  const editing = Boolean(id)

  useEffect(() => {
    document.title = `${editing ? 'Editar item' : 'Novo item'} | MeuNegocio360`
  }, [editing])

  if (editing && itemQuery.isPending) {
    return (
      <div className="container py-5" role="status" aria-live="polite">
        <h1 className="h2">Carregando item</h1>
        <Spinner size="sm" animation="border" aria-hidden="true" /> Carregando
        item...
      </div>
    )
  }

  if (
    editing &&
    itemQuery.error instanceof ApiError &&
    itemQuery.error.status === 403 &&
    itemQuery.error.code === 'ACCESS_DENIED'
  ) {
    return <Navigate to="/acesso-negado" replace />
  }

  if (
    editing &&
    itemQuery.error instanceof ApiError &&
    itemQuery.error.status === 404 &&
    itemQuery.error.code === 'ITEM_NOT_FOUND'
  ) {
    return (
      <div className="container py-5">
        <h1 className="h2">Item não encontrado</h1>
        <p>Este item não existe ou não pertence à empresa ativa.</p>
        <Link className="btn btn-primary" to="/catalogo">
          Voltar para o catálogo
        </Link>
      </div>
    )
  }

  if (editing && itemQuery.isError) {
    return (
      <div className="container py-5">
        <h1 className="h2">Não foi possível carregar o item</h1>
        <ErrorAlert onRetry={() => itemQuery.refetch()}>
          Não foi possível carregar os dados do item.
        </ErrorAlert>
        <Link className="btn btn-outline-dark" to="/catalogo">
          Voltar para o catálogo
        </Link>
      </div>
    )
  }

  const item = editing ? itemQuery.data : null

  const save = async (data) => {
    const savedItem = editing
      ? await actions.atualizar({
          ...data,
          id: item.id,
          versao: item.versao,
        })
      : await actions.cadastrar(data)
    const params = new URLSearchParams({
      q: savedItem.nome,
      tipo: savedItem.tipo,
      situacao: savedItem.ativo ? 'ATIVO' : 'INATIVO',
      page: '0',
    })
    if (savedItem.categoria?.id) {
      params.set('categoriaId', savedItem.categoria.id)
    }
    navigate(`/catalogo?${params}`, {
      replace: true,
      state: {
        catalogoFeedback: editing
          ? 'Item atualizado com sucesso.'
          : 'Item cadastrado com sucesso.',
      },
    })
  }

  const reload = async () => {
    const result = await itemQuery.refetch()
    if (result.isError || !result.data) {
      throw result.error || new Error('Item indisponível.')
    }
    return result.data
  }

  return (
    <div className="container py-4 py-md-5">
      <div className="row justify-content-center">
        <div className="col-12 col-lg-8">
          <Card className="shadow-sm">
            <Card.Body className="p-4 p-md-5">
              <h1 className="h2 mb-2">
                {editing ? 'Editar item' : 'Novo item'}
              </h1>
              <p className="text-body-secondary mb-4">
                Cadastre um produto ou serviço no catálogo.
              </p>
              <ItemCatalogoForm
                key={editing ? `${item.id}-${item.versao}` : 'novo'}
                item={item}
                submitLabel={editing ? 'Salvar alterações' : 'Cadastrar item'}
                pending={actions.carregando}
                onSubmit={save}
                onCancel={() =>
                  navigate(`/catalogo${location.search}`, { replace: true })
                }
                onReload={editing ? reload : undefined}
              />
            </Card.Body>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default ItemCatalogoFormPage
