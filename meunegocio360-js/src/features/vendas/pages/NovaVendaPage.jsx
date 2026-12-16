import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useVendaActions } from '../hooks/useVendas.js'
import VendaForm from '../components/VendaForm.jsx'

function NovaVendaPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const actions = useVendaActions()

  useEffect(() => {
    document.title = 'Nova venda | MeuNegocio360'
  }, [])

  const save = async (request, { confirmAfterSave }) => {
    const venda = await actions.cadastrar(request)
    navigate(`/vendas/${venda.id}${location.search}`, {
      replace: true,
      state: {
        vendaFeedback: 'Rascunho salvo.',
        abrirConfirmacao: confirmAfterSave,
      },
    })
    return venda
  }

  return (
    <div className="container py-4 py-md-5">
      <div className="mb-4">
        <h1 className="h2">Nova venda</h1>
      </div>
      <VendaForm pending={actions.carregando} onSave={save} />
    </div>
  )
}

export default NovaVendaPage
