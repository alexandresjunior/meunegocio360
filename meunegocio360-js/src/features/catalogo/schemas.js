import { z } from 'zod'
import { brlInputToDecimal } from '../../shared/lib/currencyFormatting.js'

function exceedsMaximumPrice(value) {
  const [integer = '0'] = value.split('.')
  const normalizedInteger = integer.replace(/^0+(?=\d)/, '') || '0'
  return normalizedInteger.length > 10
}

const localizedPriceSchema = z
  .string()
  .transform(brlInputToDecimal)
  .superRefine((price, context) => {
    if (!price || price === '-') {
      context.addIssue({
        code: 'custom',
        message: 'Informe o preço.',
      })
      return
    }

    if (price.startsWith('-')) {
      context.addIssue({
        code: 'custom',
        message: 'O preço não pode ser negativo.',
      })
      return
    }

    if (!/^\d+(?:\.\d{2})$/.test(price)) {
      context.addIssue({
        code: 'custom',
        message: 'Informe um preço válido com até 2 casas decimais.',
      })
      return
    }

    if (exceedsMaximumPrice(price)) {
      context.addIssue({
        code: 'custom',
        message: 'O preço máximo é R$ 9.999.999.999,99.',
      })
    }
  })

export const itemCatalogoSchema = z.object({
  tipo: z
    .string()
    .refine(
      (value) => value === 'PRODUTO' || value === 'SERVICO',
      'Selecione o tipo.',
    ),
  codigo: z
    .string()
    .trim()
    .max(40, 'O código deve ter no máximo 40 caracteres.')
    .transform((value) => value || null),
  nome: z
    .string()
    .trim()
    .min(2, 'Informe o nome.')
    .max(150, 'O nome deve ter no máximo 150 caracteres.'),
  descricao: z
    .string()
    .trim()
    .max(500, 'A descrição deve ter no máximo 500 caracteres.')
    .transform((value) => value || null),
  unidade: z
    .string()
    .trim()
    .min(1, 'Informe a unidade.')
    .max(6, 'A unidade deve ter no máximo 6 caracteres.')
    .transform((value) => value.toUpperCase()),
  preco: localizedPriceSchema,
  categoriaId: z.string().transform((value) => value || null),
})

export const categoriaSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, 'Informe o nome.')
    .max(80, 'O nome deve ter no máximo 80 caracteres.'),
})
