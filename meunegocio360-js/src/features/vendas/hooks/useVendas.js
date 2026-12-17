import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  cancelVenda,
  confirmVenda,
  createVenda,
  deleteVenda,
  getVenda,
  listVendas,
  updateVenda,
  vendasQueryKeys,
} from '../api/vendasApi.js'

export function useBuscaVendas(
  {
    q = '',
    status = 'TODAS',
    clienteId,
    de,
    ate,
    page = 0,
    size = 20,
    sort = 'dataVenda,desc',
  } = {},
  { enabled = true } = {},
) {
  const params = { q: q.trim(), status, clienteId, de, ate, page, size, sort }
  return useQuery({
    queryKey: vendasQueryKeys.list(params),
    queryFn: ({ signal }) => listVendas({ ...params, signal }),
    enabled,
  })
}

export function useVenda(id) {
  return useQuery({
    queryKey: vendasQueryKeys.detail(id),
    queryFn: ({ signal }) => getVenda(id, signal),
    enabled: Boolean(id),
  })
}

export function useVendaActions() {
  const queryClient = useQueryClient()
  const invalidateLists = () =>
    queryClient.invalidateQueries({ queryKey: vendasQueryKeys.lists })
  const cacheVenda = (venda) =>
    queryClient.setQueryData(vendasQueryKeys.detail(venda.id), venda)

  const create = useMutation({
    mutationFn: createVenda,
    onSuccess: async (venda) => {
      cacheVenda(venda)
      await invalidateLists()
    },
  })
  const update = useMutation({
    mutationFn: updateVenda,
    onSuccess: async (venda) => {
      cacheVenda(venda)
      await invalidateLists()
    },
  })
  const remove = useMutation({
    mutationFn: deleteVenda,
    onSuccess: invalidateLists,
  })
  const confirm = useMutation({
    mutationFn: confirmVenda,
    onSuccess: async (venda) => {
      cacheVenda(venda)
      await invalidateLists()
    },
  })
  const cancel = useMutation({
    mutationFn: cancelVenda,
    onSuccess: async (venda) => {
      cacheVenda(venda)
      await invalidateLists()
    },
  })

  return {
    cadastrar: create.mutateAsync,
    atualizar: update.mutateAsync,
    excluir: remove.mutateAsync,
    confirmar: confirm.mutateAsync,
    cancelar: cancel.mutateAsync,
    carregando:
      create.isPending ||
      update.isPending ||
      remove.isPending ||
      confirm.isPending ||
      cancel.isPending,
  }
}
