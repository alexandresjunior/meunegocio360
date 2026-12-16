import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Card, Form, InputGroup, Table } from 'react-bootstrap'
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router'
import { ClienteSelect } from '../../clientes/index.js'
import { ItemCatalogoSelect } from '../../catalogo/index.js'
import {
  decimalToBrlInput,
  formatBrlInput,
} from '../../../shared/lib/currencyFormatting.js'
import {
  calculateLineTotalCents,
  calculateSaleTotalCents,
  centsToDecimal,
  formatDecimalMoney,
  formatMoneyCents,
  parseBrlToCents,
  quantityToDecimal,
} from '../../../shared/lib/money.js'
import { ApiError } from '../../../shared/lib/http.js'
import { useEmpresa } from '../../empresa/index.js'
import { ConfirmModal } from '../../../shared/ui/ConfirmModal.jsx'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { mapVendaError, mapVendaField } from '../lib/vendaErrors.js'
import { getTodayInTimezone } from '../lib/formatting.js'
import { vendaSchema } from '../schemas.js'
import './vendas.scss'

function toFormValues(venda, timeZone) {
  return {
    cliente: venda?.cliente || null,
    dataVenda: venda?.dataVenda || getTodayInTimezone(timeZone),
    observacao: venda?.observacao || '',
    itens: (venda?.itens || []).map((item) => ({
      itemCatalogoId: item.itemCatalogoId,
      item: {
        id: item.itemCatalogoId,
        nome: item.nome,
        codigo: item.codigo,
        tipo: item.tipo,
        unidade: item.unidade,
        preco: item.precoUnitario,
      },
      quantidade: item.quantidade,
      preco: decimalToBrlInput(item.precoUnitario),
    })),
  }
}

function toRequest(values, versao) {
  const request = {
    clienteId: values.cliente.id,
    dataVenda: values.dataVenda,
    observacao: values.observacao.trim() || null,
    itens: values.itens.map((item) => ({
      itemCatalogoId: item.itemCatalogoId,
      quantidade: quantityToDecimal(item.quantidade),
      precoUnitario: centsToDecimal(parseBrlToCents(item.preco)),
    })),
  }

  if (versao !== undefined) {
    request.versao = versao
  }
  return request
}

function mapFieldError(field) {
  if (field === 'cliente') return 'cliente'
  if (field === 'dataVenda' || field === 'observacao') return field
  return mapVendaField(field)
}

function VendaForm({
  venda = null,
  pending = false,
  onSave,
  onDelete,
  onConfirm,
  onReload,
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const { empresa } = useEmpresa()
  const [selectedItem, setSelectedItem] = useState(null)
  const [formAlert, setFormAlert] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [deleteDialog, setDeleteDialog] = useState(false)
  const [exitDialog, setExitDialog] = useState(false)
  const [deleteError, setDeleteError] = useState(null)
  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(vendaSchema),
    defaultValues: toFormValues(venda, empresa?.fusoHorario),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    shouldFocusError: true,
  })
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'itens',
  })
  const watchedValues = useWatch({ control })
  const watchedItems = useMemo(
    () => watchedValues.itens ?? [],
    [watchedValues.itens],
  )
  const saleTotalCents = useMemo(
    () => calculateSaleTotalCents(watchedItems),
    [watchedItems],
  )

  useEffect(() => {
    reset(toFormValues(venda, empresa?.fusoHorario))
  }, [empresa?.fusoHorario, reset, venda])

  useEffect(() => {
    if (!isDirty || pending) {
      return undefined
    }

    const warnBeforeUnload = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', warnBeforeUnload)
    return () => window.removeEventListener('beforeunload', warnBeforeUnload)
  }, [isDirty, pending])

  const addItem = (item) => {
    if (!item) {
      return
    }

    if (fields.length >= 100) {
      setFormAlert({
        message: 'A venda pode ter no máximo 100 itens.',
      })
      setSelectedItem(null)
      return
    }

    append({
      itemCatalogoId: item.id,
      item,
      quantidade: '1',
      preco: decimalToBrlInput(item.preco),
    })
    setSelectedItem(null)
    setFormAlert(null)
  }

  const applyApiFieldErrors = (fieldErrors) => {
    let firstField = null
    for (const fieldError of fieldErrors) {
      const field = mapFieldError(fieldError.field)
      if (!field) {
        continue
      }

      setError(field, {
        type: 'server',
        message: fieldError.message,
      })
      firstField ||= field.endsWith('.itemCatalogoId')
        ? field.replace('.itemCatalogoId', '.quantidade')
        : field
    }

    if (firstField) {
      setFocus(firstField)
      return true
    }
    return false
  }

  const save = async (values, confirmAfterSave = false) => {
    setFormAlert(null)
    setFeedback(null)
    try {
      const savedVenda = await onSave(toRequest(values, venda?.versao), {
        confirmAfterSave,
      })
      reset(toFormValues(savedVenda, empresa?.fusoHorario))
      setFeedback('Rascunho salvo.')
      if (confirmAfterSave) {
        onConfirm?.(savedVenda)
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 400) {
        const fieldErrors = error.errors.filter(
          (item) =>
            typeof item.field === 'string' && typeof item.message === 'string',
        )
        if (applyApiFieldErrors(fieldErrors)) {
          return
        }
      }

      const result = mapVendaError(error)
      if (result.forbidden) {
        navigate('/acesso-negado', { replace: true })
        return
      }
      if (result.notFound) {
        setFormAlert({ message: 'Venda não encontrada.', notFound: true })
        return
      }
      if (
        result.fieldErrors?.length &&
        applyApiFieldErrors(result.fieldErrors)
      ) {
        return
      }
      setFormAlert(result)
    }
  }

  const submitForSave = handleSubmit((values) => save(values))
  const submitForConfirmation = handleSubmit((values) => {
    if (!values.itens.length) {
      setFormAlert({
        message: 'Adicione ao menos um item para confirmar a venda.',
      })
      return
    }

    const total = calculateSaleTotalCents(values.itens)
    if (total === 0n) {
      setFormAlert({
        message:
          'O total da venda precisa ser maior que zero para gerar a cobrança.',
      })
      return
    }
    if (total === null) {
      setFormAlert({ message: 'Corrija os valores dos itens para continuar.' })
      return
    }
    save(values, true)
  })

  const reload = async () => {
    if (!onReload) {
      return
    }

    try {
      const freshVenda = await onReload()
      if (freshVenda) {
        reset(toFormValues(freshVenda, empresa?.fusoHorario))
        setFormAlert(null)
        setDeleteError(null)
      }
      return freshVenda
    } catch {
      const error = {
        message: 'Não foi possível recarregar os dados. Tente novamente.',
        retryReload: true,
      }
      if (deleteDialog) {
        setDeleteError(error)
      } else {
        setFormAlert(error)
      }
      return null
    }
  }

  const submitDelete = async () => {
    setDeleteError(null)
    try {
      await onDelete()
      setDeleteDialog(false)
    } catch (error) {
      const result = mapVendaError(error, 'excluir')
      if (result.forbidden) {
        navigate('/acesso-negado', { replace: true })
        return
      }
      if (result.notFound) {
        setDeleteError({ message: 'Este rascunho não existe mais.' })
        return
      }
      setDeleteError(result)
    }
  }

  const cancelEditing = () => {
    if (isDirty) {
      setExitDialog(true)
      return
    }
    navigate(`/vendas${location.search}`)
  }

  const continueWithoutSaving = () => {
    setExitDialog(false)
    navigate(`/vendas${location.search}`)
  }

  return (
    <Form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        submitForSave()
      }}
      aria-busy={pending}
    >
      {feedback && (
        <Alert role="status" aria-live="polite" variant="success">
          {feedback}
        </Alert>
      )}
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
                ? submitForSave
                : undefined
          }
          retryLabel={
            formAlert.reload ? 'Recarregar dados' : 'Tentar novamente'
          }
        >
          {formAlert.message}
          {formAlert.notFound && (
            <>
              {' '}
              <Link to="/vendas">Voltar para vendas</Link>
            </>
          )}
        </ErrorAlert>
      )}

      <fieldset disabled={pending} className="border-0 p-0 m-0">
        <Form.Group className="mb-3" controlId="venda-cliente">
          <Controller
            name="cliente"
            control={control}
            render={({ field }) => (
              <ClienteSelect
                value={field.value}
                onChange={field.onChange}
                invalid={Boolean(errors.cliente)}
                disabled={pending}
                errorId={errors.cliente ? 'venda-cliente-error' : undefined}
                inputRef={field.ref}
              />
            )}
          />
          {errors.cliente && (
            <div
              id="venda-cliente-error"
              className="invalid-feedback d-block"
              role="alert"
            >
              {errors.cliente.message}
            </div>
          )}
        </Form.Group>

        <div className="row">
          <Form.Group className="col-12 col-md-4 mb-3" controlId="venda-data">
            <Form.Label>Data da venda</Form.Label>
            <Form.Control
              type="date"
              isInvalid={Boolean(errors.dataVenda)}
              aria-invalid={Boolean(errors.dataVenda)}
              aria-describedby={
                errors.dataVenda ? 'venda-data-error' : undefined
              }
              {...register('dataVenda')}
            />
            <Form.Control.Feedback
              id="venda-data-error"
              type="invalid"
              role={errors.dataVenda ? 'alert' : undefined}
            >
              {errors.dataVenda?.message}
            </Form.Control.Feedback>
          </Form.Group>
          <Form.Group
            className="col-12 col-md-8 mb-3"
            controlId="venda-observacao"
          >
            <Form.Label>Observação</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              maxLength={500}
              isInvalid={Boolean(errors.observacao)}
              aria-invalid={Boolean(errors.observacao)}
              aria-describedby="venda-observacao-contador"
              {...register('observacao')}
            />
            <div className="d-flex justify-content-between">
              <Form.Control.Feedback type="invalid" role="alert">
                {errors.observacao?.message}
              </Form.Control.Feedback>
              <small
                id="venda-observacao-contador"
                className="text-body-secondary ms-auto"
              >
                {(watchedValues.observacao || '').length}/500
              </small>
            </div>
          </Form.Group>
        </div>

        <section aria-labelledby="venda-itens-titulo">
          <div className="d-flex flex-column flex-sm-row align-items-sm-end justify-content-between gap-2 mb-3">
            <h2 id="venda-itens-titulo" className="h4 mb-0">
              Itens da venda
            </h2>
            <div className="flex-grow-1 venda-add-item">
              <ItemCatalogoSelect
                value={selectedItem}
                onChange={addItem}
                disabled={pending || fields.length >= 100}
                label="Adicionar produto ou serviço"
              />
            </div>
          </div>

          {fields.length === 0 ? (
            <p className="text-body-secondary">
              Nenhum item adicionado. Selecione um produto ou serviço para
              começar.
            </p>
          ) : (
            <Table className="venda-items-table align-middle">
              <caption className="visually-hidden">
                Itens editáveis da venda
              </caption>
              <thead>
                <tr>
                  <th scope="col">Item</th>
                  <th scope="col">Quantidade</th>
                  <th scope="col">Preço unitário (R$)</th>
                  <th scope="col">Total (R$)</th>
                  <th scope="col">Ação</th>
                </tr>
              </thead>
              <tbody>
                {fields.map((field, index) => {
                  const line = watchedItems[index] || field
                  const lineTotal = calculateLineTotalCents(
                    line.quantidade,
                    line.preco,
                  )
                  const itemName = field.item?.nome || 'Item do catálogo'
                  const quantityError = errors.itens?.[index]?.quantidade
                  const priceError = errors.itens?.[index]?.preco
                  const itemError = errors.itens?.[index]?.itemCatalogoId
                  return (
                    <tr key={field.id}>
                      <td>
                        <span className="venda-mobile-label">Item</span>
                        <span className="fw-semibold">{itemName}</span>
                        <small className="d-block text-body-secondary">
                          {field.item?.codigo || 'Sem código'} ·{' '}
                          {field.item?.tipo === 'SERVICO'
                            ? 'Serviço'
                            : 'Produto'}
                        </small>
                        {itemError && (
                          <span
                            className="invalid-feedback d-block"
                            role="alert"
                          >
                            {itemError.message}
                          </span>
                        )}
                      </td>
                      <td>
                        <Form.Group
                          controlId={`venda-item-${index}-quantidade`}
                        >
                          <Form.Label className="venda-mobile-label">
                            Quantidade
                          </Form.Label>
                          <span className="visually-hidden">
                            Quantidade de {itemName}
                          </span>
                          <Controller
                            name={`itens.${index}.quantidade`}
                            control={control}
                            render={({ field: input }) => (
                              <Form.Control
                                {...input}
                                type="text"
                                inputMode="decimal"
                                autoComplete="off"
                                aria-label={`Quantidade de ${itemName}`}
                                isInvalid={Boolean(quantityError)}
                                aria-invalid={Boolean(quantityError)}
                                aria-describedby={
                                  quantityError
                                    ? `venda-item-${index}-quantidade-error`
                                    : undefined
                                }
                              />
                            )}
                          />
                          {quantityError && (
                            <div
                              id={`venda-item-${index}-quantidade-error`}
                              className="invalid-feedback d-block"
                              role="alert"
                            >
                              {quantityError.message}
                            </div>
                          )}
                        </Form.Group>
                      </td>
                      <td>
                        <Form.Group controlId={`venda-item-${index}-preco`}>
                          <Form.Label className="venda-mobile-label">
                            Preço unitário (R$)
                          </Form.Label>
                          <InputGroup>
                            <InputGroup.Text aria-hidden="true">
                              R$
                            </InputGroup.Text>
                            <Controller
                              name={`itens.${index}.preco`}
                              control={control}
                              render={({ field: input }) => (
                                <Form.Control
                                  {...input}
                                  type="text"
                                  inputMode="decimal"
                                  autoComplete="off"
                                  aria-label={`Preço unitário de ${itemName}`}
                                  onChange={(event) =>
                                    input.onChange(
                                      formatBrlInput(event.target.value),
                                    )
                                  }
                                  onBlur={() => {
                                    input.onChange(
                                      formatBrlInput(input.value, true),
                                    )
                                    input.onBlur()
                                  }}
                                  isInvalid={Boolean(priceError)}
                                  aria-invalid={Boolean(priceError)}
                                  aria-describedby={
                                    priceError
                                      ? `venda-item-${index}-preco-error`
                                      : undefined
                                  }
                                />
                              )}
                            />
                          </InputGroup>
                          {priceError && (
                            <div
                              id={`venda-item-${index}-preco-error`}
                              className="invalid-feedback d-block"
                              role="alert"
                            >
                              {priceError.message}
                            </div>
                          )}
                        </Form.Group>
                      </td>
                      <td>
                        <span className="venda-mobile-label">Total (R$)</span>
                        <output aria-label={`Total de ${itemName}`}>
                          {lineTotal === null
                            ? '—'
                            : formatMoneyCents(lineTotal)}
                        </output>
                      </td>
                      <td>
                        <span className="venda-mobile-label">Ação</span>
                        <Button
                          type="button"
                          variant="outline-dark"
                          size="sm"
                          aria-label={`Remover ${itemName}`}
                          onClick={() => remove(index)}
                        >
                          Remover
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
          )}

          <Card className="mt-3 border-0 bg-body-secondary">
            <Card.Body
              className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-1"
              aria-live="polite"
              aria-atomic="true"
            >
              <span className="fw-semibold">Total da venda</span>
              <output className="h4 mb-0">
                {!isDirty && venda?.total !== undefined
                  ? formatDecimalMoney(venda.total)
                  : saleTotalCents === null
                    ? 'Corrija os valores dos itens'
                    : formatMoneyCents(saleTotalCents)}
              </output>
            </Card.Body>
          </Card>
        </section>
      </fieldset>

      <div className="d-flex flex-column flex-sm-row flex-wrap gap-2 mt-4">
        <Button
          type="submit"
          variant="primary"
          disabled={pending}
          onClick={(event) => {
            event.preventDefault()
            submitForSave()
          }}
        >
          {pending ? 'Salvando...' : 'Salvar rascunho'}
        </Button>
        <Button
          type="button"
          variant="success"
          disabled={pending}
          onClick={submitForConfirmation}
        >
          {pending ? 'Salvando...' : 'Confirmar venda'}
        </Button>
        {venda && (
          <Button
            type="button"
            variant="outline-danger"
            disabled={pending}
            onClick={() => {
              setDeleteError(null)
              setDeleteDialog(true)
            }}
          >
            Excluir rascunho
          </Button>
        )}
        <Button
          type="button"
          variant="outline-dark"
          disabled={pending}
          onClick={cancelEditing}
        >
          Cancelar
        </Button>
      </div>

      {deleteDialog && (
        <ConfirmModal
          show
          title="Excluir rascunho"
          confirmLabel="Excluir rascunho"
          confirming={pending}
          onCancel={() => setDeleteDialog(false)}
          onConfirm={submitDelete}
        >
          {deleteError && (
            <ErrorAlert
              onRetry={
                deleteError.reload || deleteError.retryReload
                  ? reload
                  : deleteError.retry
                    ? submitDelete
                    : undefined
              }
              retryLabel={
                deleteError.reload ? 'Recarregar dados' : 'Tentar novamente'
              }
            >
              {deleteError.message}
            </ErrorAlert>
          )}
          <p>Excluir este rascunho? Esta ação não pode ser desfeita.</p>
        </ConfirmModal>
      )}
      {exitDialog && (
        <ConfirmModal
          show
          title="Descartar alterações?"
          confirmLabel="Sair sem salvar"
          onCancel={() => setExitDialog(false)}
          onConfirm={continueWithoutSaving}
        >
          <p>As alterações ainda não salvas serão perdidas.</p>
        </ConfirmModal>
      )}
    </Form>
  )
}

export default VendaForm
