import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  categoriasQueryKeys,
  changeCategoriaStatus,
  changeItemCatalogoStatus,
  createCategoria,
  createItemCatalogo,
  deleteCategoria,
  deleteItemCatalogo,
  getItemCatalogo,
  itensCatalogoQueryKeys,
  listCategorias,
  listItensCatalogo,
  updateCategoria,
  updateItemCatalogo,
} from '../api/catalogoApi.js'

export function useBuscaItensCatalogo(
  {
    q = '',
    tipo,
    categoriaId,
    situacao = 'ATIVO',
    page = 0,
    size = 20,
    sort = 'nome',
  } = {},
  { enabled = true } = {},
) {
  const params = { q: q.trim(), tipo, categoriaId, situacao, page, size, sort }
  return useQuery({
    queryKey: itensCatalogoQueryKeys.list(params),
    queryFn: ({ signal }) => listItensCatalogo({ ...params, signal }),
    enabled,
  })
}

export function useItemCatalogo(id) {
  return useQuery({
    queryKey: itensCatalogoQueryKeys.detail(id),
    queryFn: ({ signal }) => getItemCatalogo(id, signal),
    enabled: Boolean(id),
  })
}

export function useBuscaCategorias(
  q = '',
  { situacao = 'ATIVO', page = 0, size = 100, enabled = true } = {},
) {
  const params = { q: q.trim(), situacao, page, size, sort: 'nome' }
  return useQuery({
    queryKey: categoriasQueryKeys.list(params),
    queryFn: ({ signal }) => listCategorias({ ...params, signal }),
    enabled,
  })
}

export function useItemCatalogoActions() {
  const queryClient = useQueryClient()
  const invalidateLists = () =>
    queryClient.invalidateQueries({ queryKey: itensCatalogoQueryKeys.lists })

  const create = useMutation({
    mutationFn: createItemCatalogo,
    onSuccess: invalidateLists,
  })
  const update = useMutation({
    mutationFn: updateItemCatalogo,
    onSuccess: (item) => {
      queryClient.setQueryData(itensCatalogoQueryKeys.detail(item.id), item)
      return invalidateLists()
    },
  })
  const changeStatus = useMutation({
    mutationFn: changeItemCatalogoStatus,
    onSuccess: (item) => {
      queryClient.setQueryData(itensCatalogoQueryKeys.detail(item.id), item)
      return invalidateLists()
    },
  })
  const remove = useMutation({
    mutationFn: deleteItemCatalogo,
    onSuccess: invalidateLists,
  })

  return {
    cadastrar: create.mutateAsync,
    atualizar: update.mutateAsync,
    alterarSituacao: changeStatus.mutateAsync,
    excluir: remove.mutateAsync,
    carregando:
      create.isPending ||
      update.isPending ||
      changeStatus.isPending ||
      remove.isPending,
  }
}

export function useCategoriaActions() {
  const queryClient = useQueryClient()
  const invalidateLists = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: categoriasQueryKeys.lists }),
      queryClient.invalidateQueries({ queryKey: itensCatalogoQueryKeys.lists }),
    ])
  }

  const create = useMutation({
    mutationFn: createCategoria,
    onSuccess: invalidateLists,
  })
  const update = useMutation({
    mutationFn: updateCategoria,
    onSuccess: invalidateLists,
  })
  const changeStatus = useMutation({
    mutationFn: changeCategoriaStatus,
    onSuccess: invalidateLists,
  })
  const remove = useMutation({
    mutationFn: deleteCategoria,
    onSuccess: invalidateLists,
  })

  return {
    cadastrar: create.mutateAsync,
    atualizar: update.mutateAsync,
    alterarSituacao: changeStatus.mutateAsync,
    excluir: remove.mutateAsync,
    carregando:
      create.isPending ||
      update.isPending ||
      changeStatus.isPending ||
      remove.isPending,
  }
}
