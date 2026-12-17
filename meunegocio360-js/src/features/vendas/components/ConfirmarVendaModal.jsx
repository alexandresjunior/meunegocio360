import { useRef, useState } from 'react'
import { Form } from 'react-bootstrap'
import { Link } from 'react-router'
import { ConfirmModal } from '../../../shared/ui/ConfirmModal.jsx'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { formatBusinessDate } from '../lib/formatting.js'

function ConfirmarVendaModal({
  venda,
  pending,
  error,
  onCancel,
  onConfirm,
  onReload,
}) {
  const [parcelas, setParcelas] = useState('1')
  const [primeiroVencimento, setPrimeiroVencimento] = useState(venda.dataVenda)
  const [validationError, setValidationError] = useState(null)
  const dateInputRef = useRef(null)

  const submit = () => {
    if (!primeiroVencimento) {
      setValidationError('Informe o primeiro vencimento.')
      dateInputRef.current?.focus()
      return
    }
    if (primeiroVencimento < venda.dataVenda) {
      setValidationError(
        'O primeiro vencimento não pode ser anterior à data da venda.',
      )
      dateInputRef.current?.focus()
      return
    }
    setValidationError(null)
    onConfirm({
      parcelas: Number(parcelas),
      primeiroVencimento,
    })
  }

  return (
    <ConfirmModal
      show
      title="Confirmar venda"
      confirmLabel="Confirmar venda"
      cancelLabel="Voltar"
      confirming={pending}
      onCancel={onCancel}
      onConfirm={submit}
    >
      {error?.companyInactive ? (
        <ErrorAlert>
          Cadastre ou ative a empresa para continuar.{' '}
          <Link to="/empresa">Acessar empresa</Link>
        </ErrorAlert>
      ) : (
        error && (
          <ErrorAlert
            onRetry={error.reload ? onReload : error.retry ? submit : undefined}
            retryLabel={error.reload ? 'Recarregar dados' : 'Tentar novamente'}
          >
            {error.message}
          </ErrorAlert>
        )
      )}
      <p>
        A venda gerará {parcelas} conta(s) a receber, a primeira com vencimento
        em {formatBusinessDate(primeiroVencimento || venda?.dataVenda)}.
      </p>
      <Form.Group className="mb-3" controlId="venda-confirmacao-parcelas">
        <Form.Label>Parcelas</Form.Label>
        <Form.Select
          value={parcelas}
          onChange={(event) => setParcelas(event.target.value)}
          disabled={pending}
        >
          {Array.from({ length: 12 }, (_, index) => String(index + 1)).map(
            (value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ),
          )}
        </Form.Select>
      </Form.Group>
      <Form.Group
        className="mb-2"
        controlId="venda-confirmacao-primeiro-vencimento"
      >
        <Form.Label>Primeiro vencimento</Form.Label>
        <Form.Control
          ref={dateInputRef}
          type="date"
          min={venda?.dataVenda}
          value={primeiroVencimento}
          onChange={(event) => {
            setPrimeiroVencimento(event.target.value)
            setValidationError(null)
          }}
          isInvalid={Boolean(validationError)}
          aria-invalid={Boolean(validationError)}
          aria-describedby={
            validationError ? 'venda-confirmacao-vencimento-error' : undefined
          }
          disabled={pending}
        />
        {validationError && (
          <Form.Control.Feedback
            id="venda-confirmacao-vencimento-error"
            type="invalid"
            role="alert"
          >
            {validationError}
          </Form.Control.Feedback>
        )}
      </Form.Group>
    </ConfirmModal>
  )
}

export default ConfirmarVendaModal
