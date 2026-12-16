import { Form } from 'react-bootstrap'

export function ListToolbar({
  query,
  onQueryChange,
  situation,
  onSituationChange,
  queryLabel = 'Buscar por nome ou documento',
  idPrefix = 'clientes',
  showSituation = true,
}) {
  return (
    <div className="row g-3 mb-3">
      <Form.Group
        className={showSituation ? 'col-12 col-md-8' : 'col-12'}
        controlId={`${idPrefix}-busca`}
      >
        <Form.Label>{queryLabel}</Form.Label>
        <Form.Control
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          autoComplete="off"
        />
      </Form.Group>
      {showSituation && (
        <Form.Group
          className="col-12 col-md-4"
          controlId={`${idPrefix}-situacao`}
        >
          <Form.Label>Situação</Form.Label>
          <Form.Select
            value={situation}
            onChange={(event) => onSituationChange(event.target.value)}
          >
            <option value="ATIVO">Ativos</option>
            <option value="INATIVO">Inativos</option>
            <option value="TODOS">Todos</option>
          </Form.Select>
        </Form.Group>
      )}
    </div>
  )
}
