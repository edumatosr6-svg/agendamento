import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import toast from 'react-hot-toast'
import { XCircle, CalendarDays, Clock, Scissors, AlertTriangle, CheckCircle } from 'lucide-react'
import { appointmentsApi } from '../../services/api'
import { Spinner } from '../../components/ui/Spinner'
import { Badge } from '../../components/ui/Badge'

export default function CancelPage() {
  const { token } = useParams<{ token: string }>()
  const [reason, setReason] = useState('')
  const [cancelled, setCancelled] = useState(false)

  const { data: appt, isLoading, error } = useQuery({
    queryKey: ['appointment-token', token],
    queryFn: () => appointmentsApi.getByToken(token!).then(r => r.data),
    enabled: !!token,
  })

  const cancelMutation = useMutation({
    mutationFn: () => appointmentsApi.cancelByToken(token!, reason),
    onSuccess: () => setCancelled(true),
    onError: (err: any) => toast.error(err.response?.data?.error || 'Erro ao cancelar.'),
  })

  if (isLoading) return <LoadingScreen />
  if (error || !appt) return <ErrorScreen message="Agendamento não encontrado." />

  if (cancelled || appt.status === 'CANCELLED') {
    return (
      <CenteredScreen>
        <div className="text-center mb-6">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-red-100 mb-4">
            <XCircle className="h-10 w-10 text-red-500" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">Agendamento cancelado</h1>
          <p className="text-gray-500 mt-2 text-sm">Seu agendamento foi cancelado com sucesso.</p>
        </div>
        <Link to="/" className="btn-primary w-full justify-center">Fazer novo agendamento</Link>
      </CenteredScreen>
    )
  }

  const date = new Date(appt.date)

  return (
    <CenteredScreen>
      <div className="text-center mb-6">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-red-100 mb-4">
          <XCircle className="h-10 w-10 text-red-500" />
        </div>
        <h1 className="text-xl font-bold text-gray-900">Cancelar agendamento</h1>
      </div>

      <div className="rounded-xl border border-gray-200 divide-y mb-4">
        <div className="flex items-center gap-3 p-4">
          <Scissors className="h-5 w-5 text-gray-400" />
          <div>
            <p className="text-xs text-gray-500">Serviço</p>
            <p className="text-sm font-medium">{appt.service.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-4">
          <CalendarDays className="h-5 w-5 text-gray-400" />
          <div>
            <p className="text-xs text-gray-500">Data</p>
            <p className="text-sm font-medium capitalize">{format(date, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-4">
          <Clock className="h-5 w-5 text-gray-400" />
          <div>
            <p className="text-xs text-gray-500">Horário</p>
            <p className="text-sm font-medium">{appt.startTime}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-4">
          <div className="h-5 w-5" />
          <div>
            <p className="text-xs text-gray-500">Status atual</p>
            <Badge status={appt.status} />
          </div>
        </div>
      </div>

      <div className="p-3 rounded-lg bg-yellow-50 border border-yellow-200 flex gap-2 text-xs text-yellow-800 mb-4">
        <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
        <span>O cancelamento só é permitido com pelo menos 2h de antecedência.</span>
      </div>

      <div className="mb-4">
        <label className="label">Motivo do cancelamento (opcional)</label>
        <textarea
          className="input resize-none"
          rows={3}
          value={reason}
          onChange={e => setReason(e.target.value)}
          placeholder="Ex: compromisso de última hora..."
        />
      </div>

      <button
        onClick={() => cancelMutation.mutate()}
        disabled={cancelMutation.isPending}
        className="btn-danger w-full"
      >
        {cancelMutation.isPending ? <><Spinner size="sm" /> Cancelando...</> : 'Confirmar cancelamento'}
      </button>

      <div className="mt-4 text-center">
        <Link to={`/reagendar/${token}`} className="text-sm text-primary-600 hover:underline">
          Prefere reagendar?
        </Link>
      </div>
    </CenteredScreen>
  )
}

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <Spinner size="lg" />
    </div>
  )
}

function ErrorScreen({ message }: { message: string }) {
  return (
    <CenteredScreen>
      <div className="text-center">
        <XCircle className="h-12 w-12 text-red-500 mx-auto mb-3" />
        <p className="font-semibold text-gray-900">{message}</p>
        <Link to="/" className="btn-primary mt-4 inline-flex">Voltar ao início</Link>
      </div>
    </CenteredScreen>
  )
}

function CenteredScreen({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full card">
        {children}
      </div>
    </div>
  )
}
