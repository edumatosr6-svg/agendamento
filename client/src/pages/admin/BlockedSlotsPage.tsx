import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import toast from 'react-hot-toast'
import { Plus, Trash2, Ban, Calendar } from 'lucide-react'
import { blockedSlotsApi, professionalsApi } from '../../services/api'
import { AdminLayout } from '../../components/AdminLayout'
import { Modal } from '../../components/ui/Modal'
import { Spinner } from '../../components/ui/Spinner'

export default function BlockedSlotsPage() {
  const qc = useQueryClient()
  const [modalOpen, setModalOpen] = useState(false)
  const [filterProfId, setFilterProfId] = useState('')
  const [filterMonth, setFilterMonth] = useState('')

  const [form, setForm] = useState({
    professionalId: '',
    date: '',
    startTime: '',
    endTime: '',
    reason: '',
    allDay: true,
  })

  const { data: professionals = [] } = useQuery({
    queryKey: ['professionals'],
    queryFn: () => professionalsApi.list().then(r => r.data),
  })

  const { data: slots = [], isLoading } = useQuery({
    queryKey: ['blocked-slots', filterProfId, filterMonth],
    queryFn: () => blockedSlotsApi.list({
      ...(filterProfId && { professionalId: filterProfId }),
      ...(filterMonth && { month: filterMonth }),
    }).then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: () => blockedSlotsApi.create({
      professionalId: form.professionalId,
      date: form.date,
      startTime: form.allDay ? undefined : form.startTime || undefined,
      endTime: form.allDay ? undefined : form.endTime || undefined,
      reason: form.reason || undefined,
    }),
    onSuccess: () => {
      toast.success('Bloqueio criado!')
      qc.invalidateQueries({ queryKey: ['blocked-slots'] })
      setModalOpen(false)
      setForm({ professionalId: '', date: '', startTime: '', endTime: '', reason: '', allDay: true })
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Erro ao criar bloqueio.'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => blockedSlotsApi.delete(id),
    onSuccess: () => {
      toast.success('Bloqueio removido.')
      qc.invalidateQueries({ queryKey: ['blocked-slots'] })
    },
  })

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Bloqueios de Horário</h1>
          <p className="text-gray-500 text-sm mt-1">Feriados, folgas e intervalos especiais</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Novo bloqueio
        </button>
      </div>

      {/* Filtros */}
      <div className="card mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Profissional</label>
            <select value={filterProfId} onChange={e => setFilterProfId(e.target.value)} className="input">
              <option value="">Todos</option>
              {professionals.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Mês</label>
            <input
              type="month"
              value={filterMonth}
              onChange={e => setFilterMonth(e.target.value)}
              className="input"
            />
          </div>
        </div>
      </div>

      {/* Lista */}
      {isLoading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : !slots.length ? (
        <div className="card flex flex-col items-center justify-center py-12 text-gray-400">
          <Ban className="h-10 w-10 mb-2" />
          <p className="text-sm">Nenhum bloqueio cadastrado</p>
        </div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                  <th className="px-6 py-3">Profissional</th>
                  <th className="px-6 py-3">Data</th>
                  <th className="px-6 py-3">Horário</th>
                  <th className="px-6 py-3">Motivo</th>
                  <th className="px-6 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {slots.map(slot => {
                  const prof = professionals.find(p => p.id === slot.professionalId)
                  return (
                    <tr key={slot.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 font-medium text-gray-900">{prof?.name ?? '—'}</td>
                      <td className="px-6 py-4 capitalize">
                        {format(new Date(slot.date), "dd 'de' MMM 'de' yyyy", { locale: ptBR })}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {slot.startTime && slot.endTime ? `${slot.startTime} — ${slot.endTime}` : 'Dia inteiro'}
                      </td>
                      <td className="px-6 py-4 text-gray-500">{slot.reason || '—'}</td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => { if (confirm('Remover este bloqueio?')) deleteMutation.mutate(slot.id) }}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal criar bloqueio */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Novo bloqueio de horário">
        <div className="space-y-4">
          <div>
            <label className="label">Profissional *</label>
            <select
              value={form.professionalId}
              onChange={e => setForm(f => ({ ...f, professionalId: e.target.value }))}
              className="input"
            >
              <option value="">Selecione...</option>
              {professionals.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Data *</label>
            <input
              type="date"
              value={form.date}
              onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
              className="input"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.allDay}
              onChange={e => setForm(f => ({ ...f, allDay: e.target.checked }))}
              className="rounded"
            />
            <span className="text-sm text-gray-700">Bloquear o dia inteiro</span>
          </label>

          {!form.allDay && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Início</label>
                <input type="time" value={form.startTime} onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))} className="input" />
              </div>
              <div>
                <label className="label">Fim</label>
                <input type="time" value={form.endTime} onChange={e => setForm(f => ({ ...f, endTime: e.target.value }))} className="input" />
              </div>
            </div>
          )}

          <div>
            <label className="label">Motivo</label>
            <input
              className="input"
              value={form.reason}
              onChange={e => setForm(f => ({ ...f, reason: e.target.value }))}
              placeholder="Ex: Feriado Nacional, Folga, Reunião..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancelar</button>
            <button
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending || !form.professionalId || !form.date}
              className="btn-danger"
            >
              {createMutation.isPending ? <><Spinner size="sm" /> Salvando...</> : <><Ban className="h-4 w-4" /> Bloquear</>}
            </button>
          </div>
        </div>
      </Modal>
    </AdminLayout>
  )
}
