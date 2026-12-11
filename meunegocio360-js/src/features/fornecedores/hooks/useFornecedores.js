import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  changeFornecedorStatus,
  createFornecedor,
  deleteFornecedor,
  fornecedoresQueryKeys,
  getFornecedor,
  listFornecedores,
  updateFornecedor,
} from '../api/fornecedoresApi.js'

export function useBuscaFornecedores(
  q,
  { situacao = 'ATIVO', page = 0, size = 20, enabled = true } = {},
) {
  const params = { q: q.trim(), situacao, page, size }

  return useQuery({
    queryKey: fornecedoresQueryKeys.list(params),
    queryFn: ({ signal }) => listFornecedores({ ...params, signal }),
    enabled,
  })
}

export function useFornecedor(id) {
  return useQuery({
    queryKey: fornecedoresQueryKeys.detail(id),
    queryFn: ({ signal }) => getFornecedor(id, signal),
    enabled: Boolean(id),
  })
}

export function useFornecedorActions() {
  const queryClient = useQueryClient()
  const invalidateLists = () =>
    queryClient.invalidateQueries({ queryKey: fornecedoresQueryKeys.lists })

  const create = useMutation({
    mutationFn: createFornecedor,
    onSuccess: invalidateLists,
  })
  const update = useMutation({
    mutationFn: updateFornecedor,
    onSuccess: (fornecedor) => {
      queryClient.setQueryData(
        fornecedoresQueryKeys.detail(fornecedor.id),
        fornecedor,
      )
      return invalidateLists()
    },
  })
  const changeStatus = useMutation({
    mutationFn: changeFornecedorStatus,
    onSuccess: (fornecedor) => {
      queryClient.setQueryData(
        fornecedoresQueryKeys.detail(fornecedor.id),
        fornecedor,
      )
      return invalidateLists()
    },
  })
  const remove = useMutation({
    mutationFn: deleteFornecedor,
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
