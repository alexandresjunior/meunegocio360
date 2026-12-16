import { useRef, useState } from 'react'
import { Form } from 'react-bootstrap'
import { Link } from 'react-router'
import { ConfirmModal } from '../../../shared/ui/ConfirmModal.jsx'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'

function CancelarVendaModal({ pending, error, onCancel, onConfirm, onReload }) {
  const [motivo, setMotivo] = useState('')
  const [validationError, setValidationError] = useState(null)
  const reasonInputRef = useRef(null)

  const close = () => {
    setMotivo('')
    setValidationError(null)
    onCancel()
  }

  const submit = () => {
    const normalized = motivo.trim()
    if (normalized.length < 5 || normalized.length > 300) {
      setValidationError('Informe um motivo com 5 a 300 caracteres.')
      reasonInputRef.current?.focus()
      return
    }
    setValidationError(null)
    onConfirm(normalized)
  }

  return (
    <ConfirmModal
      show
      title="Cancelar venda"
      confirmLabel="Cancelar venda"
      cancelLabel="Voltar"
      confirming={pending}
      onCancel={close}
      onConfirm={submit}
    >
      <p>
        As contas a receber em aberto desta venda também serão canceladas. Esta
        ação não pode ser desfeita.
      </p>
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
      <Form.Group controlId="venda-cancelamento-motivo">
        <Form.Label>Motivo</Form.Label>
        <Form.Control
          ref={reasonInputRef}
          as="textarea"
          rows={3}
          minLength={5}
          maxLength={300}
          value={motivo}
          onChange={(event) => {
            setMotivo(event.target.value)
            setValidationError(null)
          }}
          isInvalid={Boolean(validationError)}
          aria-invalid={Boolean(validationError)}
          aria-describedby="venda-cancelamento-contador venda-cancelamento-error"
          disabled={pending}
        />
        <div className="d-flex justify-content-between">
          <Form.Control.Feedback
            id="venda-cancelamento-error"
            type="invalid"
            role={validationError ? 'alert' : undefined}
          >
            {validationError}
          </Form.Control.Feedback>
          <small
            id="venda-cancelamento-contador"
            className="text-body-secondary ms-auto"
          >
            {motivo.length}/300
          </small>
        </div>
      </Form.Group>
    </ConfirmModal>
  )
}

export default CancelarVendaModal
