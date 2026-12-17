import { Badge } from 'react-bootstrap'

export function StatusBadge({ active, label, variant }) {
  return (
    <Badge bg={variant || (active ? 'success' : 'secondary')}>
      {label || (active ? 'Ativo' : 'Inativo')}
    </Badge>
  )
}
