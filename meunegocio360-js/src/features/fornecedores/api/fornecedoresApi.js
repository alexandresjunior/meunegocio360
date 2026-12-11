import { apiRequest } from '../../../shared/lib/http.js'

export const fornecedoresQueryKeys = {
  lists: ['fornecedores', 'lista'],
  list: ({ q, situacao, page, size }) => [
    ...fornecedoresQueryKeys.lists,
    q,
    situacao,
    page,
    size,
  ],
  detail: (id) => ['fornecedores', 'detalhe', id],
}

export function listFornecedores({
  q = '',
  situacao = 'ATIVO',
  page = 0,
  size = 20,
  signal,
} = {}) {
  const params = new URLSearchParams({
    q,
    situacao,
    page: String(page),
    size: String(size),
    sort: 'nome',
  })

  return apiRequest(`/fornecedores?${params}`, { signal })
}

export function getFornecedor(id, signal) {
  return apiRequest(`/fornecedores/${id}`, { signal })
}

export function createFornecedor(data) {
  return apiRequest('/fornecedores', { method: 'POST', body: data })
}

export function updateFornecedor({ id, ...data }) {
  return apiRequest(`/fornecedores/${id}`, { method: 'PUT', body: data })
}

export function changeFornecedorStatus({ id, ativo, versao }) {
  return apiRequest(`/fornecedores/${id}/situacao`, {
    method: 'PATCH',
    body: { ativo, versao },
  })
}

export function deleteFornecedor(id) {
  return apiRequest(`/fornecedores/${id}`, { method: 'DELETE' })
}
