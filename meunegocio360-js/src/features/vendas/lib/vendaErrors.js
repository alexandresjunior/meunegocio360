import { ApiError } from '../../../shared/lib/http.js'

export function mapVendaError(error, operation = 'salvar') {
  if (!(error instanceof ApiError)) {
    return {
      message: `Não foi possível ${operation} a venda. Verifique sua conexão e tente novamente.`,
      retry: true,
    }
  }

  if (error.status === 403 && error.code === 'ACCESS_DENIED') {
    return { forbidden: true }
  }
  if (error.status === 404 && error.code === 'SALE_NOT_FOUND') {
    return { notFound: true }
  }
  if (error.status === 409 && error.code === 'VERSION_CONFLICT') {
    return {
      message:
        'Esta venda foi alterada. Recarregue os dados antes de continuar.',
      reload: true,
    }
  }
  if (error.status === 422 && error.code === 'CUSTOMER_INVALID') {
    return {
      message: 'Selecione um cliente ativo.',
      fieldErrors: [
        { field: 'cliente', message: 'Selecione um cliente ativo.' },
      ],
    }
  }
  if (error.status === 422 && error.code === 'ITEM_INVALID') {
    const message =
      'Este item está inativo ou não existe mais. Remova-o ou escolha outro.'
    return {
      message,
      fieldErrors: error.errors
        .filter((item) => typeof item.field === 'string')
        .map((item) => ({
          field: item.field,
          message,
        })),
    }
  }
  if (error.status === 422 && error.code === 'SALE_WITHOUT_ITEMS') {
    return { message: 'Adicione ao menos um item para confirmar a venda.' }
  }
  if (error.status === 422 && error.code === 'SALE_TOTAL_ZERO') {
    return {
      message:
        'O total da venda precisa ser maior que zero para gerar a cobrança.',
    }
  }
  if (error.status === 422 && error.code === 'SALE_TOTAL_LIMIT_EXCEEDED') {
    return { message: 'O total do item ou da venda excede o limite permitido.' }
  }
  if (error.status === 422 && error.code === 'SALE_INVALID_STATUS') {
    return {
      message: 'Esta venda mudou de situação e a operação não é mais possível.',
      reload: true,
    }
  }
  if (error.status === 422 && error.code === 'SALE_HAS_PAID_RECEIVABLES') {
    return {
      message:
        'Esta venda possui contas a receber já pagas e não pode ser cancelada. O financeiro precisa estornar os pagamentos antes.',
    }
  }
  if (error.status === 422 && error.code === 'COMPANY_NOT_ACTIVE') {
    return {
      companyInactive: true,
      message: 'Cadastre ou ative a empresa para continuar.',
    }
  }
  if (error.status === 400 && error.code === 'VALIDATION_ERROR') {
    return {
      message: 'Revise os dados informados e tente novamente.',
      fieldErrors: error.errors.filter(
        (item) =>
          typeof item.field === 'string' && typeof item.message === 'string',
      ),
    }
  }

  return {
    message: `Não foi possível ${operation} a venda. Verifique os dados e tente novamente.`,
    retry: true,
  }
}

export function mapVendaField(field) {
  const itemMatch =
    /^itens\[(\d+)]\.(quantidade|precoUnitario|itemCatalogoId)$/.exec(field)
  if (itemMatch) {
    const [, index, name] = itemMatch
    const mappedName = name === 'precoUnitario' ? 'preco' : name
    return `itens.${index}.${mappedName}`
  }

  if (field === 'clienteId') return 'cliente'
  if (field === 'dataVenda') return 'dataVenda'
  if (field === 'observacao') return 'observacao'
  return null
}
