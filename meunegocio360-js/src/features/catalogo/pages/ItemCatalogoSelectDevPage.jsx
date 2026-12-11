import { useEffect, useState } from 'react'
import { Form } from 'react-bootstrap'
import { ItemCatalogoSelect } from '../index.js'

function ItemCatalogoSelectDevPage() {
  const [item, setItem] = useState(null)
  const [tipo, setTipo] = useState('PRODUTO')

  useEffect(() => {
    document.title = 'Verificação do seletor de catálogo | MeuNegocio360'
  }, [])

  return (
    <div className="container py-4 py-md-5">
      <div className="row justify-content-center">
        <div className="col-12 col-lg-8">
          <h1 className="h2 mb-4">Verificação do seletor de catálogo</h1>
          <Form.Group className="mb-3" controlId="item-select-tipo">
            <Form.Label>Filtrar por tipo</Form.Label>
            <Form.Select
              value={tipo}
              onChange={(event) => {
                setTipo(event.target.value)
                setItem(null)
              }}
            >
              <option value="PRODUTO">Somente produtos</option>
              <option value="SERVICO">Somente serviços</option>
              <option value="">Produtos e serviços</option>
            </Form.Select>
          </Form.Group>
          <ItemCatalogoSelect
            value={item}
            onChange={setItem}
            tipo={tipo || undefined}
            label="Buscar item ativo"
          />
          {item && (
            <p className="mt-3" role="status">
              Item selecionado: {item.nome} ({item.id})
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export default ItemCatalogoSelectDevPage
