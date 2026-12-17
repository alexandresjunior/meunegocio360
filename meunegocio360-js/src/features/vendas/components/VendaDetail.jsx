import { Badge, Button, Card, Table } from 'react-bootstrap'
import { Link } from 'react-router'
import { ACCESS_PROFILES } from '../../../shared/lib/accessProfiles.js'
import {
  formatDecimalMoney,
  formatQuantity,
} from '../../../shared/lib/money.js'
import {
  formatBusinessDate,
  formatBusinessInstant,
  formatVendaDocument,
} from '../lib/formatting.js'

const statusDetails = {
  CONFIRMADA: { label: 'Confirmada', variant: 'success' },
  CANCELADA: { label: 'Cancelada', variant: 'danger' },
}

function VendaDetail({
  venda,
  perfil,
  timeZone,
  feedback,
  returnTo = '/vendas',
  onCancelVenda,
}) {
  const status = statusDetails[venda.status]
  const clienteDocumento = formatVendaDocument(venda.cliente?.documento)

  return (
    <div className="container py-4 py-md-5">
      <div className="d-flex flex-column flex-sm-row align-items-sm-start justify-content-between gap-3 mb-4">
        <div>
          <h1 className="h2 mb-2">Venda nº {venda.numero}</h1>
          <Badge bg={status.variant}>{status.label}</Badge>
        </div>
        <Button
          as={Link}
          to={returnTo}
          variant="outline-dark"
          className="align-self-start"
        >
          Voltar para vendas
        </Button>
      </div>

      {feedback && (
        <div className="alert alert-success" role="status" aria-live="polite">
          {feedback}
        </div>
      )}
      {venda.status === 'CANCELADA' && (
        <div className="alert alert-warning" role="status">
          Venda cancelada em{' '}
          {formatBusinessInstant(venda.canceladaEm, timeZone)} por{' '}
          {venda.canceladaPor?.nome || 'usuário não informado'}. Motivo:{' '}
          {venda.motivoCancelamento}
        </div>
      )}

      <Card className="shadow-sm mb-4">
        <Card.Body>
          <h2 className="h4">Dados da venda</h2>
          <dl className="row mb-0">
            <dt className="col-sm-3">Cliente</dt>
            <dd className="col-sm-9">{venda.cliente?.nome || '—'}</dd>
            <dt className="col-sm-3">Documento</dt>
            <dd className="col-sm-9">{clienteDocumento}</dd>
            <dt className="col-sm-3">Data da venda</dt>
            <dd className="col-sm-9">{formatBusinessDate(venda.dataVenda)}</dd>
            <dt className="col-sm-3">Observação</dt>
            <dd className="col-sm-9">{venda.observacao || '—'}</dd>
          </dl>
        </Card.Body>
      </Card>

      <Card className="shadow-sm mb-4">
        <Card.Body>
          <h2 className="h4">Itens</h2>
          <Table responsive hover className="align-middle">
            <caption className="visually-hidden">Itens da venda</caption>
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col">Tipo</th>
                <th scope="col">Quantidade</th>
                <th scope="col">Preço unitário</th>
                <th scope="col">Total</th>
              </tr>
            </thead>
            <tbody>
              {venda.itens.map((item) => (
                <tr key={item.id}>
                  <th scope="row">{item.nome}</th>
                  <td>{item.tipo === 'SERVICO' ? 'Serviço' : 'Produto'}</td>
                  <td>
                    {formatQuantity(item.quantidade)} {item.unidade}
                  </td>
                  <td>{formatDecimalMoney(item.precoUnitario)}</td>
                  <td>{formatDecimalMoney(item.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan="4" className="text-end">
                  Total da venda
                </th>
                <td className="fw-bold">{formatDecimalMoney(venda.total)}</td>
              </tr>
            </tfoot>
          </Table>
        </Card.Body>
      </Card>

      {venda.status === 'CONFIRMADA' && (
        <Card className="shadow-sm mb-4">
          <Card.Body>
            <h2 className="h4">Contas a receber geradas</h2>
            {venda.contasReceber?.length ? (
              <Table responsive hover className="align-middle">
                <caption className="visually-hidden">
                  Contas a receber geradas pela venda
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Parcela</th>
                    <th scope="col">Vencimento</th>
                    <th scope="col">Valor</th>
                    {perfil === ACCESS_PROFILES.ADMIN && (
                      <th scope="col">Ação</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {venda.contasReceber.map((conta) => (
                    <tr key={conta.id}>
                      <td>
                        {conta.parcela}/{conta.totalParcelas}
                      </td>
                      <td>{formatBusinessDate(conta.vencimento)}</td>
                      <td>{formatDecimalMoney(conta.valor)}</td>
                      {perfil === ACCESS_PROFILES.ADMIN && (
                        <td>
                          <Link to={`/contas-receber/${conta.id}`}>
                            Abrir conta a receber
                          </Link>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <p className="mb-0">
                Nenhuma conta a receber foi retornada para esta venda.
              </p>
            )}
          </Card.Body>
        </Card>
      )}

      <Card className="shadow-sm mb-4">
        <Card.Body>
          <h2 className="h4">Histórico</h2>
          {venda.historico?.length ? (
            <ol className="mb-0">
              {venda.historico.map((evento, index) => (
                <li key={`${evento.acao}-${evento.ocorridoEm}-${index}`}>
                  {evento.acao === 'VENDA_CONFIRMADA'
                    ? 'Confirmada'
                    : evento.acao === 'VENDA_CANCELADA'
                      ? 'Cancelada'
                      : evento.acao}{' '}
                  por {evento.usuario} em{' '}
                  {formatBusinessInstant(evento.ocorridoEm, timeZone)}
                  {evento.detalhe ? `: ${evento.detalhe}` : ''}
                </li>
              ))}
            </ol>
          ) : (
            <p className="mb-0">Nenhum evento de auditoria registrado.</p>
          )}
        </Card.Body>
      </Card>

      {venda.status === 'CONFIRMADA' && (
        <Button
          type="button"
          variant="danger"
          onClick={onCancelVenda}
          className="mb-2"
        >
          Cancelar venda
        </Button>
      )}
    </div>
  )
}

export default VendaDetail
