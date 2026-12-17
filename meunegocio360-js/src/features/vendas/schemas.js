import { z } from 'zod'
import {
  isValidPriceInput,
  isValidQuantityInput,
  parseBrlToCents,
} from '../../shared/lib/money.js'

const itemSchema = z.object({
  itemCatalogoId: z.string().uuid('Selecione um item ativo do catálogo.'),
  item: z.object({
    id: z.string().uuid(),
    nome: z.string(),
    tipo: z.string(),
    unidade: z.string(),
  }),
  quantidade: z.string(),
  preco: z.string(),
})

export const vendaSchema = z
  .object({
    cliente: z
      .object({
        id: z.string().uuid(),
        nome: z.string(),
        documento: z.string(),
      })
      .nullable(),
    dataVenda: z.string().min(1, 'Informe a data da venda.'),
    observacao: z
      .string()
      .max(500, 'A observação deve ter no máximo 500 caracteres.'),
    itens: z
      .array(itemSchema)
      .max(100, 'A venda pode ter no máximo 100 itens.'),
  })
  .superRefine((venda, context) => {
    if (!venda.cliente) {
      context.addIssue({
        code: 'custom',
        path: ['cliente'],
        message: 'Selecione o cliente.',
      })
    }

    venda.itens.forEach((item, index) => {
      if (!isValidQuantityInput(item.quantidade)) {
        context.addIssue({
          code: 'custom',
          path: ['itens', index, 'quantidade'],
          message: 'Informe uma quantidade maior que zero.',
        })
      }

      const cents = parseBrlToCents(item.preco)
      if (item.preco.trim() === '' || cents === null) {
        context.addIssue({
          code: 'custom',
          path: ['itens', index, 'preco'],
          message: 'Informe o preço.',
        })
      } else if (cents < 0n || !isValidPriceInput(item.preco)) {
        context.addIssue({
          code: 'custom',
          path: ['itens', index, 'preco'],
          message: 'O preço não pode ser negativo.',
        })
      }
    })
  })
