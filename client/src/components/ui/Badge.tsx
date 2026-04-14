type BadgeVariant = 'green' | 'red' | 'yellow' | 'blue' | 'gray' | 'purple'

const variants: Record<BadgeVariant, string> = {
  green:  'bg-green-100 text-green-800',
  red:    'bg-red-100 text-red-800',
  yellow: 'bg-yellow-100 text-yellow-800',
  blue:   'bg-blue-100 text-blue-800',
  gray:   'bg-gray-100 text-gray-700',
  purple: 'bg-purple-100 text-purple-800',
}

const statusMap: Record<string, { label: string; variant: BadgeVariant }> = {
  PENDING:   { label: 'Pendente',    variant: 'yellow' },
  CONFIRMED: { label: 'Confirmado',  variant: 'blue'   },
  CANCELLED: { label: 'Cancelado',   variant: 'red'    },
  COMPLETED: { label: 'Concluído',   variant: 'green'  },
  NO_SHOW:   { label: 'Não veio',    variant: 'gray'   },
}

interface BadgeProps {
  status?: string
  variant?: BadgeVariant
  children?: React.ReactNode
}

export function Badge({ status, variant, children }: BadgeProps) {
  const mapped = status ? statusMap[status] : null
  const finalVariant = variant ?? mapped?.variant ?? 'gray'
  const label = children ?? mapped?.label ?? status

  return (
    <span className={`badge ${variants[finalVariant]}`}>{label}</span>
  )
}
