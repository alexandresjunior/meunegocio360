import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Button, Form } from 'react-bootstrap'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import {
  formatDocument,
  formatPhone,
  onlyDigits,
} from '../../../shared/lib/companyFormatting.js'
import { ApiError } from '../../../shared/lib/http.js'
import { DocumentoInput } from '../../../shared/ui/DocumentoInput.jsx'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { fornecedorSchema } from '../schemas.js'

function toFormValues(fornecedor) {
  const tipoPessoa = fornecedor?.tipoPessoa || 'FISICA'
  return {
    tipoPessoa,
    nome: fornecedor?.nome || '',
    documento: formatDocument(fornecedor?.documento || '', tipoPessoa),
    email: fornecedor?.email || '',
    telefone: formatPhone(fornecedor?.telefone || ''),
  }
}

function resolveApiError(error) {
  if (!(error instanceof ApiError)) {
    throw error
  }

  if (error.status === 409 && error.code === 'SUPPLIER_DOCUMENT_DUPLICATE') {
    return {
      fieldErrors: [
        {
          field: 'documento',
          message:
            'Já existe um fornecedor com este documento. Ele pode estar inativo; busque por ele e reative.',
        },
      ],
    }
  }

  if (error.status === 409 && error.code === 'VERSION_CONFLICT') {
    return {
      message: 'Os dados do fornecedor foram alterados por outra operação.',
      reload: true,
    }
  }

  if (error.status === 422 && error.code === 'COMPANY_NOT_ACTIVE') {
    return { companyInactive: true }
  }

  if (error.status === 403 && error.code === 'ACCESS_DENIED') {
    return { forbidden: true }
  }

  if (error.status === 400 && error.code === 'VALIDATION_ERROR') {
    return {
      fieldErrors: error.errors.filter(
        (item) =>
          typeof item.field === 'string' && typeof item.message === 'string',
      ),
    }
  }

  return {
    message:
      'Não foi possível salvar o fornecedor. Verifique sua conexão e tente novamente.',
    retry: true,
  }
}

function FornecedorForm({
  fornecedor = null,
  submitLabel,
  pending = false,
  onSubmit,
  onCancel,
  onReload,
}) {
  const navigate = useNavigate()
  const [formAlert, setFormAlert] = useState(null)
  const [typeChangeWarning, setTypeChangeWarning] = useState('')
  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    getValues,
    reset,
    trigger,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(fornecedorSchema),
    defaultValues: toFormValues(fornecedor),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })
  const tipoPessoa = useWatch({ control, name: 'tipoPessoa' })

  const changeTipoPessoa = async (nextType) => {
    const currentDocument = onlyDigits(getValues('documento') || '')
    const expectedLength = nextType === 'FISICA' ? 11 : 14
    setValue('tipoPessoa', nextType, {
      shouldDirty: true,
      shouldValidate: true,
    })

    if (currentDocument && currentDocument.length !== expectedLength) {
      setValue('documento', '', { shouldDirty: true, shouldValidate: true })
      setTypeChangeWarning(
        'O documento foi removido porque não corresponde ao tipo de pessoa selecionado.',
      )
    } else {
      setTypeChangeWarning('')
      await trigger('documento')
    }
  }

  const save = async (values) => {
    setFormAlert(null)
    try {
      await onSubmit(values)
    } catch (error) {
      const result = resolveApiError(error)
      if (result.forbidden) {
        navigate('/acesso-negado', { replace: true })
        return
      }

      if (result.fieldErrors?.length) {
        let firstField = null
        for (const fieldError of result.fieldErrors) {
          if (
            ['tipoPessoa', 'nome', 'documento', 'email', 'telefone'].includes(
              fieldError.field,
            )
          ) {
            setError(fieldError.field, {
              type: 'server',
              message: fieldError.message,
            })
            firstField ||= fieldError.field
          }
        }
        if (firstField) {
          setFocus(firstField)
        } else {
          setFormAlert({
            message: 'Revise os dados informados e tente novamente.',
          })
        }
        return
      }

      setFormAlert(result)
    }
  }

  const reload = async () => {
    try {
      const freshSupplier = await onReload()
      if (freshSupplier) {
        reset(toFormValues(freshSupplier))
        setFormAlert(null)
      }
    } catch {
      setFormAlert({
        message: 'Não foi possível recarregar os dados. Tente novamente.',
        retryReload: true,
      })
    }
  }

  return (
    <Form noValidate onSubmit={handleSubmit(save)} aria-busy={pending}>
      {formAlert?.companyInactive && (
        <ErrorAlert>
          Cadastre ou ative a empresa para continuar.{' '}
          <Link to="/empresa">Acessar empresa</Link>
        </ErrorAlert>
      )}
      {formAlert && !formAlert.companyInactive && (
        <ErrorAlert
          onRetry={
            formAlert.reload || formAlert.retryReload
              ? reload
              : formAlert.retry
                ? handleSubmit(save)
                : undefined
          }
          retryLabel={
            formAlert.reload ? 'Recarregar dados' : 'Tentar novamente'
          }
        >
          {formAlert.message}
        </ErrorAlert>
      )}

      <fieldset disabled={pending} className="border-0 p-0 m-0">
        <Form.Group className="mb-3">
          <Form.Label>Tipo de pessoa</Form.Label>
          <Controller
            name="tipoPessoa"
            control={control}
            render={({ field }) => (
              <div
                role="radiogroup"
                aria-describedby={
                  errors.tipoPessoa ? 'fornecedor-tipo-error' : undefined
                }
              >
                <Form.Check
                  type="radio"
                  id="fornecedor-tipo-fisica"
                  name={field.name}
                  label="Pessoa física"
                  value="FISICA"
                  checked={field.value === 'FISICA'}
                  onChange={() => changeTipoPessoa('FISICA')}
                  onBlur={field.onBlur}
                  isInvalid={Boolean(errors.tipoPessoa)}
                  aria-invalid={Boolean(errors.tipoPessoa)}
                />
                <Form.Check
                  type="radio"
                  id="fornecedor-tipo-juridica"
                  name={field.name}
                  label="Pessoa jurídica"
                  value="JURIDICA"
                  checked={field.value === 'JURIDICA'}
                  onChange={() => changeTipoPessoa('JURIDICA')}
                  onBlur={field.onBlur}
                  isInvalid={Boolean(errors.tipoPessoa)}
                  aria-invalid={Boolean(errors.tipoPessoa)}
                />
              </div>
            )}
          />
          <div
            id="fornecedor-tipo-error"
            className="invalid-feedback d-block"
            role={errors.tipoPessoa ? 'alert' : undefined}
          >
            {errors.tipoPessoa?.message}
          </div>
        </Form.Group>

        {typeChangeWarning && (
          <p className="small" role="status" aria-live="polite">
            {typeChangeWarning}
          </p>
        )}

        <Form.Group className="mb-3" controlId="fornecedor-nome">
          <Form.Label>Nome ou razão social</Form.Label>
          <Form.Control
            type="text"
            autoComplete="organization"
            maxLength={150}
            isInvalid={Boolean(errors.nome)}
            aria-invalid={Boolean(errors.nome)}
            aria-describedby={errors.nome ? 'fornecedor-nome-error' : undefined}
            {...register('nome')}
          />
          <Form.Control.Feedback
            id="fornecedor-nome-error"
            type="invalid"
            role={errors.nome ? 'alert' : undefined}
          >
            {errors.nome?.message}
          </Form.Control.Feedback>
        </Form.Group>

        <Form.Group className="mb-3" controlId="fornecedor-documento">
          <Form.Label>{tipoPessoa === 'FISICA' ? 'CPF' : 'CNPJ'}</Form.Label>
          <Controller
            name="documento"
            control={control}
            render={({ field }) => (
              <DocumentoInput
                id="fornecedor-documento"
                tipoPessoa={tipoPessoa}
                value={field.value}
                inputRef={field.ref}
                onChange={(value) => {
                  setTypeChangeWarning('')
                  field.onChange(value)
                }}
                onBlur={field.onBlur}
                invalid={Boolean(errors.documento)}
                describedBy={
                  errors.documento ? 'fornecedor-documento-error' : undefined
                }
              />
            )}
          />
          <Form.Control.Feedback
            id="fornecedor-documento-error"
            type="invalid"
            role={errors.documento ? 'alert' : undefined}
          >
            {errors.documento?.message}
          </Form.Control.Feedback>
        </Form.Group>

        <Form.Group className="mb-3" controlId="fornecedor-email">
          <Form.Label>E-mail</Form.Label>
          <Form.Control
            type="email"
            autoComplete="email"
            maxLength={160}
            isInvalid={Boolean(errors.email)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={
              errors.email ? 'fornecedor-email-error' : undefined
            }
            {...register('email')}
          />
          <Form.Control.Feedback
            id="fornecedor-email-error"
            type="invalid"
            role={errors.email ? 'alert' : undefined}
          >
            {errors.email?.message}
          </Form.Control.Feedback>
        </Form.Group>

        <Form.Group className="mb-4" controlId="fornecedor-telefone">
          <Form.Label>Telefone</Form.Label>
          <Controller
            name="telefone"
            control={control}
            render={({ field }) => (
              <Form.Control
                {...field}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={15}
                value={field.value || ''}
                onChange={(event) =>
                  field.onChange(formatPhone(event.target.value))
                }
                isInvalid={Boolean(errors.telefone)}
                aria-invalid={Boolean(errors.telefone)}
                aria-describedby={
                  errors.telefone ? 'fornecedor-telefone-error' : undefined
                }
              />
            )}
          />
          <Form.Control.Feedback
            id="fornecedor-telefone-error"
            type="invalid"
            role={errors.telefone ? 'alert' : undefined}
          >
            {errors.telefone?.message}
          </Form.Control.Feedback>
        </Form.Group>
      </fieldset>

      <div className="d-flex flex-column flex-sm-row gap-2">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? 'Salvando...' : submitLabel}
        </Button>
        {onCancel && (
          <Button
            type="button"
            variant="outline-dark"
            onClick={onCancel}
            disabled={pending}
          >
            Cancelar
          </Button>
        )}
      </div>
    </Form>
  )
}

export default FornecedorForm
