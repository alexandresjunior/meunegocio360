import { useEffect, useState } from 'react'
import { Button } from 'react-bootstrap'
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router'
import { useAuth } from '../../auth/index.js'
import { useEmpresa } from '../../empresa/index.js'
import { ApiError } from '../../../shared/lib/http.js'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { LoadingPage } from '../../../shared/ui/LoadingPage.jsx'
import CancelarVendaModal from '../components/CancelarVendaModal.jsx'
import ConfirmarVendaModal from '../components/ConfirmarVendaModal.jsx'
import VendaDetail from '../components/VendaDetail.jsx'
import VendaForm from '../components/VendaForm.jsx'
import { useVenda, useVendaActions } from '../hooks/useVendas.js'
import { mapVendaError } from '../lib/vendaErrors.js'

function VendaPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const { empresa } = useEmpresa()
  const vendaQuery = useVenda(id)
  const actions = useVendaActions()
  const [feedback, setFeedback] = useState(
    location.state?.vendaFeedback || null,
  )
  const [confirmVenda, setConfirmVenda] = useState(() =>
    location.state?.abrirConfirmacao && vendaQuery.data?.status === 'RASCUNHO'
      ? vendaQuery.data
      : null,
  )
  const [confirmError, setConfirmError] = useState(null)
  const [cancelDialog, setCancelDialog] = useState(false)
  const [cancelError, setCancelError] = useState(null)

  useEffect(() => {
    if (vendaQuery.data) {
      document.title =
        vendaQuery.data.status === 'RASCUNHO'
          ? 'Editar rascunho | MeuNegocio360'
          : `Venda nº ${vendaQuery.data.numero} | MeuNegocio360`
    }
  }, [vendaQuery.data])

  if (vendaQuery.isPending) {
    return <LoadingPage message="Carregando venda..." />
  }

  if (
    vendaQuery.error instanceof ApiError &&
    vendaQuery.error.status === 403 &&
    vendaQuery.error.code === 'ACCESS_DENIED'
  ) {
    return <Navigate to="/acesso-negado" replace />
  }

  if (
    vendaQuery.error instanceof ApiError &&
    vendaQuery.error.status === 404 &&
    vendaQuery.error.code === 'SALE_NOT_FOUND'
  ) {
    return (
      <div className="container py-4 py-md-5">
        <h1 className="h2">Venda não encontrada</h1>
        <p>Esta venda não existe ou não está mais disponível.</p>
        <Button as={Link} to="/vendas" variant="outline-dark">
          Voltar para vendas
        </Button>
      </div>
    )
  }

  if (vendaQuery.isError) {
    return (
      <div className="container py-4 py-md-5">
        <h1 className="h2">Venda</h1>
        <ErrorAlert onRetry={() => vendaQuery.refetch()}>
          Não foi possível carregar os dados da venda.
        </ErrorAlert>
      </div>
    )
  }

  const venda = vendaQuery.data
  const save = (request) => actions.atualizar({ id, ...request })

  const reloadVenda = async () => {
    const result = await vendaQuery.refetch()
    if (result.isError) {
      throw result.error
    }
    return result.data
  }

  const deleteDraft = async () => {
    await actions.excluir(id)
    navigate(`/vendas${location.search}`, {
      replace: true,
      state: { vendaFeedback: 'Rascunho excluído.' },
    })
  }

  const openConfirmation = (savedVenda) => {
    setConfirmVenda(savedVenda)
    setConfirmError(null)
  }

  const clearRouteState = () => {
    if (location.state) {
      navigate(location.pathname + location.search, {
        replace: true,
        state: null,
      })
    }
  }

  const confirm = async (values) => {
    if (!confirmVenda) {
      return
    }

    setConfirmError(null)
    try {
      const confirmed = await actions.confirmar({
        id: confirmVenda.id,
        versao: confirmVenda.versao,
        ...values,
      })
      setConfirmVenda(null)
      setFeedback(`Venda nº ${confirmed.numero} confirmada.`)
      clearRouteState()
    } catch (error) {
      const result = mapVendaError(error, 'confirmar')
      if (result.forbidden) {
        navigate('/acesso-negado', { replace: true })
        return
      }
      if (result.notFound) {
        setConfirmVenda(null)
        setFeedback('Esta venda não existe mais.')
        clearRouteState()
        return
      }
      setConfirmError(result)
    }
  }

  const reloadConfirmation = async () => {
    try {
      const freshVenda = await reloadVenda()
      if (freshVenda.status !== 'RASCUNHO') {
        setConfirmVenda(null)
        setFeedback(
          'Esta venda mudou de situação e a operação não é mais possível.',
        )
        clearRouteState()
        return
      }
      setConfirmVenda(freshVenda)
      setConfirmError(null)
    } catch {
      setConfirmError({
        message: 'Não foi possível recarregar a venda. Tente novamente.',
        reload: true,
      })
    }
  }

  const cancel = async (motivo) => {
    setCancelError(null)
    try {
      await actions.cancelar({
        id,
        versao: venda.versao,
        motivo,
      })
      setCancelDialog(false)
      setFeedback('Venda cancelada.')
    } catch (error) {
      const result = mapVendaError(error, 'cancelar')
      if (result.forbidden) {
        navigate('/acesso-negado', { replace: true })
        return
      }
      if (result.notFound) {
        setCancelDialog(false)
        setFeedback('Esta venda não existe mais.')
        return
      }
      setCancelError(result)
    }
  }

  const reloadCancellation = async () => {
    try {
      const freshVenda = await reloadVenda()
      if (freshVenda.status !== 'CONFIRMADA') {
        setCancelDialog(false)
        setFeedback('Esta venda não pode mais ser cancelada.')
        return
      }
      setCancelError(null)
    } catch {
      setCancelError({
        message: 'Não foi possível recarregar a venda. Tente novamente.',
        reload: true,
      })
    }
  }

  return (
    <>
      {venda.status === 'RASCUNHO' ? (
        <div className="container py-4 py-md-5">
          <div className="mb-4">
            <h1 className="h2">Editar rascunho</h1>
          </div>
          <VendaForm
            venda={venda}
            pending={actions.carregando}
            onSave={save}
            onDelete={deleteDraft}
            onConfirm={openConfirmation}
            onReload={reloadVenda}
          />
        </div>
      ) : (
        <VendaDetail
          venda={venda}
          perfil={user?.perfil}
          timeZone={empresa?.fusoHorario}
          feedback={feedback}
          returnTo={`/vendas${location.search}`}
          onCancelVenda={() => {
            setCancelError(null)
            setCancelDialog(true)
          }}
        />
      )}

      {confirmVenda && (
        <ConfirmarVendaModal
          key={confirmVenda.id}
          venda={confirmVenda}
          pending={actions.carregando}
          error={confirmError}
          onCancel={() => {
            setConfirmVenda(null)
            setConfirmError(null)
            clearRouteState()
          }}
          onConfirm={confirm}
          onReload={reloadConfirmation}
        />
      )}
      {cancelDialog && (
        <CancelarVendaModal
          pending={actions.carregando}
          error={cancelError}
          onCancel={() => {
            setCancelDialog(false)
            setCancelError(null)
          }}
          onConfirm={cancel}
          onReload={reloadCancellation}
        />
      )}
    </>
  )
}

export default VendaPage
