import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import toast from 'react-hot-toast'
import { CalendarDays, Search, Filter, ChevronLeft, ChevronRight, Phone, Mail } from 'lucide-react'
import { appointmentsApi, professionalsApi, Appointment } from '../../services/api'
import { AdminLayout } from '../../components/AdminLayout'
import { Badge } from '../../components/ui/Badge'
import { Spinner } from '../../components/ui/Spinner'
import { Modal } from '../../components/ui/Modal'

const STATUSES = [
  { value: '', label: 'Todos' },
  { value: 'PENDING', label: 'Pendente' },
  { value: 'CONFIRMED', label: 'Confirmado' },
  { value: 'COMPLETED', label: 'Concluído' },
  { value: 'CANCELLED', label: 'Cancelado' },
  { value: 'NO_SHOW', label: 'Não veio' },
]

export default function AppointmentsPage() {
  const qc = useQueryClient()
  const [date, setDate] = useState('')
  const [status, setStatus] = useState('')
  const [professionalId, setProfessionalId] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Appointment | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['appointments', { date, status, professionalId, page }],
    queryFn: () => appointmentsApi.list({ date, status, professionalId, page, limit: 15 }).then(r => r.data),
  })

  const { data: professionals = [] } = useQuery({
    queryKey: ['professionals'],
    queryFn: () => professionalsApi.list().then(r => r.data),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, newStatus }: { id: string; newStatus: string }) =>
      appointmentsApi.updateStatus(id, newStatus),
    onSuccess: () => {
      toast.success('Status atualizado!')
      qc.invalidateQueries({ queryKey: ['appointments'] })
      setSelected(null)
    },
    onError: () => toast.error('Erro ao atualizar status.'),
  })

  const totalPages = data ? Math.ceil(data.total / 15) : 1

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Agendamentos</h1>
        <p className="text-gray-500 text-sm mt-1">
          {data?.total ?? 0} registro(s) encontrado(s)
        </p>
      </div>

      {/* Filtros */}
      <div className="card mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="label">Data</label>
            <div className="relative">
              <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="date"
                value={date}
                onChange={e => { setDate(e.target.value); setPage(1) }}
                className="input pl-10"
              />
            </div>
          </div>
          <div>
            <label className="label">Status</label>
            <select
              value={status}
              onChange={e => { setStatus(e.target.value); setPage(1) }}
              className="input"
            >
              {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Profissional</label>
            <select
              value={professionalId}
              onChange={e => { setProfessionalId(e.target.value); setPage(1) }}
              className="input"
            >
              <option value="">Todos</option>
              {professionals.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
        </div>
        {(date || status || professionalId) && (
          <button
            onClick={() => { setDate(''); setStatus(''); setProfessionalId(''); setPage(1) }}
            className="text-xs text-primary-600 hover:underline mt-3"
          >
            Limpar filtros
          </button>
        )}
      </div>

      {/* Tabela */}
      <div className="card p-0 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-12"><Spinner /></div>
        ) : !data?.data.length ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-400">
            <Search className="h-10 w-10 mb-2" />
            <p className="text-sm">Nenhum agendamento encontrado</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                  <th className="px-6 py-3">Cliente</th>
                  <th className="px-6 py-3">Serviço</th>
                  <th className="px-6 py-3">Profissional</th>
                  <th className="px-6 py-3">Data/Hora</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.data.map(appt => (
                  <tr key={appt.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{appt.clientName}</p>
                      <p className="text-xs text-gray-500">{appt.clientPhone}</p>
                    </td>
                    <td className="px-6 py-4 text-gray-700">{appt.service.name}</td>
                    <td className="px-6 py-4 text-gray-700">{appt.professional.name}</td>
                    <td className="px-6 py-4">
                      <p className="font-medium">{format(new Date(appt.date), 'dd/MM/yyyy')}</p>
                      <p className="text-xs text-gray-500">{appt.startTime}</p>
                    </td>
                    <td className="px-6 py-4"><Badge status={appt.status} /></td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => setSelected(appt)}
                        className="text-xs text-primary-600 hover:underline font-medium"
                      >
                        Detalhes
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Paginação */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t">
            <p className="text-sm text-gray-500">
              Página {page} de {totalPages}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-secondary py-1.5 px-3 text-sm"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="btn-secondary py-1.5 px-3 text-sm"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal de detalhes */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Detalhes do agendamento">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <InfoItem label="Cliente" value={selected.clientName} />
              <InfoItem label="Serviço" value={selected.service.name} />
              <InfoItem label="Profissional" value={selected.professional.name} />
              <InfoItem label="Data" value={format(new Date(selected.date), 'dd/MM/yyyy')} />
              <InfoItem label="Horário" value={`${selected.startTime} — ${selected.endTime}`} />
              <InfoItem label="Duração" value={`${selected.service.durationMins} min`} />
            </div>

            <div className="flex gap-3 text-sm">
              <a href={`mailto:${selected.clientEmail}`} className="flex items-center gap-1 text-primary-600 hover:underline">
                <Mail className="h-4 w-4" /> {selected.clientEmail}
              </a>
              <a href={`tel:${selected.clientPhone}`} className="flex items-center gap-1 text-primary-600 hover:underline">
                <Phone className="h-4 w-4" /> {selected.clientPhone}
              </a>
            </div>

            {selected.notes && (
              <div className="p-3 bg-gray-50 rounded-lg text-sm text-gray-700">
                <strong>Obs:</strong> {selected.notes}
              </div>
            )}

            <div>
              <p className="label">Alterar status</p>
              <div className="flex flex-wrap gap-2">
                {['CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'].map(s => (
                  <button
                    key={s}
                    onClick={() => statusMutation.mutate({ id: selected.id, newStatus: s })}
                    disabled={selected.status === s || statusMutation.isPending}
                    className={`btn text-xs py-1.5 px-3 ${selected.status === s ? 'opacity-50 cursor-not-allowed' : 'btn-secondary'}`}
                  >
                    {STATUSES.find(st => st.value === s)?.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </AdminLayout>
  )
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="font-medium text-gray-900">{value}</p>
    </div>
  )
}
