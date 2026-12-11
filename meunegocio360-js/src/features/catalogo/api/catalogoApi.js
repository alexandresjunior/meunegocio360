import { apiRequest } from '../../../shared/lib/http.js'

export const itensCatalogoQueryKeys = {
  lists: ['catalogo', 'itens'],
  list: ({ q, tipo, categoriaId, situacao, page, size, sort }) => [
    ...itensCatalogoQueryKeys.lists,
    q,
    tipo,
    categoriaId,
    situacao,
    page,
    size,
    sort,
  ],
  detail: (id) => ['catalogo', 'item', id],
}

export const categoriasQueryKeys = {
  lists: ['catalogo', 'categorias'],
  list: ({ q, situacao, page, size, sort }) => [
    ...categoriasQueryKeys.lists,
    q,
    situacao,
    page,
    size,
    sort,
  ],
}

function queryString({
  q = '',
  tipo,
  categoriaId,
  situacao = 'ATIVO',
  page = 0,
  size = 20,
  sort = 'nome',
} = {}) {
  const params = new URLSearchParams({
    q,
    situacao,
    page: String(page),
    size: String(size),
    sort,
  })

  if (tipo) {
    params.set('tipo', tipo)
  }
  if (categoriaId) {
    params.set('categoriaId', categoriaId)
  }

  return params
}

export function listItensCatalogo(options = {}) {
  const { signal, ...filters } = options
  return apiRequest(`/itens-catalogo?${queryString(filters)}`, { signal })
}

export function getItemCatalogo(id, signal) {
  return apiRequest(`/itens-catalogo/${id}`, { signal })
}

export function createItemCatalogo(data) {
  return apiRequest('/itens-catalogo', { method: 'POST', body: data })
}

export function updateItemCatalogo({ id, ...data }) {
  return apiRequest(`/itens-catalogo/${id}`, { method: 'PUT', body: data })
}

export function changeItemCatalogoStatus({ id, ativo, versao }) {
  return apiRequest(`/itens-catalogo/${id}/situacao`, {
    method: 'PATCH',
    body: { ativo, versao },
  })
}

export function deleteItemCatalogo(id) {
  return apiRequest(`/itens-catalogo/${id}`, { method: 'DELETE' })
}

export function listCategorias(options = {}) {
  const { signal, ...filters } = options
  return apiRequest(`/categorias?${queryString(filters)}`, { signal })
}

export function createCategoria(data) {
  return apiRequest('/categorias', { method: 'POST', body: data })
}

export function updateCategoria({ id, ...data }) {
  return apiRequest(`/categorias/${id}`, { method: 'PUT', body: data })
}

export function changeCategoriaStatus({ id, ativo, versao }) {
  return apiRequest(`/categorias/${id}/situacao`, {
    method: 'PATCH',
    body: { ativo, versao },
  })
}

export function deleteCategoria(id) {
  return apiRequest(`/categorias/${id}`, { method: 'DELETE' })
}
