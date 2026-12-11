import { useEffect } from 'react'
import { Alert, Card, Spinner } from 'react-bootstrap'
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router'
import { ApiError } from '../../../shared/lib/http.js'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import FornecedorForm from '../components/FornecedorForm.jsx'
import {
  useFornecedor,
  useFornecedorActions,
} from '../hooks/useFornecedores.js'

function FornecedorFormPage() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const fornecedorQuery = useFornecedor(id)
  const actions = useFornecedorActions()
  const editing = Boolean(id)

  useEffect(() => {
    document.title = `${editing ? 'Editar' : 'Novo'} fornecedor | MeuNegocio360`
  }, [editing])

  if (editing && fornecedorQuery.isPending) {
    return (
      <div className="container py-5" role="status" aria-live="polite">
        <h1 className="h2">Carregando fornecedor</h1>
        <Spinner size="sm" animation="border" aria-hidden="true" /> Carregando
        fornecedor...
      </div>
    )
  }

  if (
    editing &&
    fornecedorQuery.error instanceof ApiError &&
    fornecedorQuery.error.status === 403 &&
    fornecedorQuery.error.code === 'ACCESS_DENIED'
  ) {
    return <Navigate to="/acesso-negado" replace />
  }

  if (
    editing &&
    fornecedorQuery.error instanceof ApiError &&
    fornecedorQuery.error.status === 404 &&
    fornecedorQuery.error.code === 'SUPPLIER_NOT_FOUND'
  ) {
    return (
      <div className="container py-5">
        <h1 className="h2">Fornecedor não encontrado</h1>
        <p>Este fornecedor não existe ou não pertence à empresa ativa.</p>
        <Link className="btn btn-primary" to="/fornecedores">
          Voltar para fornecedores
        </Link>
      </div>
    )
  }

  if (editing && fornecedorQuery.isError) {
    return (
      <div className="container py-5">
        <h1 className="h2">Não foi possível carregar o fornecedor</h1>
        <ErrorAlert onRetry={() => fornecedorQuery.refetch()}>
          Não foi possível carregar os dados do fornecedor.
        </ErrorAlert>
        <Link className="btn btn-outline-dark" to="/fornecedores">
          Voltar para fornecedores
        </Link>
      </div>
    )
  }

  const fornecedor = editing ? fornecedorQuery.data : null

  const save = async (data) => {
    const savedFornecedor = editing
      ? await actions.atualizar({
          ...data,
          id: fornecedor.id,
          versao: fornecedor.versao,
        })
      : await actions.cadastrar(data)
    const params = new URLSearchParams({
      q: savedFornecedor.nome,
      situacao: savedFornecedor.ativo ? 'ATIVO' : 'INATIVO',
      page: '0',
    })
    navigate(`/fornecedores?${params}`, {
      replace: true,
      state: {
        fornecedorFeedback: editing
          ? 'Fornecedor atualizado com sucesso.'
          : 'Fornecedor cadastrado com sucesso.',
      },
    })
  }

  const reload = async () => {
    const result = await fornecedorQuery.refetch()
    if (result.isError || !result.data) {
      throw result.error || new Error('Fornecedor indisponível.')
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
                {editing ? 'Editar fornecedor' : 'Novo fornecedor'}
              </h1>
              <p className="text-body-secondary mb-4">
                Informe os dados de identificação e contato.
              </p>
              <FornecedorForm
                key={editing ? `${fornecedor.id}-${fornecedor.versao}` : 'novo'}
                fornecedor={fornecedor}
                submitLabel={
                  editing ? 'Salvar alterações' : 'Cadastrar fornecedor'
                }
                pending={actions.carregando}
                onSubmit={save}
                onCancel={() =>
                  navigate(`/fornecedores${location.search}`, {
                    replace: true,
                  })
                }
                onReload={editing ? reload : undefined}
              />
            </Card.Body>
          </Card>
          {location.state?.fornecedorFeedback && (
            <Alert variant="success" className="mt-3" role="status">
              {location.state.fornecedorFeedback}
            </Alert>
          )}
        </div>
      </div>
    </div>
  )
}

export default FornecedorFormPage
