import { useEffect, useState } from 'react'
import { FornecedorSelect } from '../index.js'

function FornecedorSelectDevPage() {
  const [fornecedor, setFornecedor] = useState(null)

  useEffect(() => {
    document.title = 'Verificação do seletor de fornecedores | MeuNegocio360'
  }, [])

  return (
    <div className="container py-4 py-md-5">
      <div className="row justify-content-center">
        <div className="col-12 col-lg-8">
          <h1 className="h2 mb-4">Verificação do seletor de fornecedores</h1>
          <FornecedorSelect
            value={fornecedor}
            onChange={setFornecedor}
            label="Buscar fornecedor ativo"
          />
          {fornecedor && (
            <p className="mt-3" role="status">
              Fornecedor selecionado: {fornecedor.nome} ({fornecedor.id})
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export default FornecedorSelectDevPage
