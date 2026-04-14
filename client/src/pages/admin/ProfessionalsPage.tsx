import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Clock, User } from 'lucide-react'
import { professionalsApi, Professional } from '../../services/api'
import { AdminLayout } from '../../components/AdminLayout'
import { Modal } from '../../components/ui/Modal'
import { Spinner } from '../../components/ui/Spinner'

const EMPTY: Partial<Professional> = { name: '', email: '', phone: '', bio: '' }

export default function ProfessionalsPage() {
  const qc = useQueryClient()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Professional | null>(null)
  const [form, setForm] = useState<Partial<Professional>>(EMPTY)

  const { data: professionals = [], isLoading } = useQuery({
    queryKey: ['professionals-admin'],
    queryFn: () => professionalsApi.list().then(r => r.data),
  })

  function openCreate() { setEditing(null); setForm(EMPTY); setModalOpen(true) }
  function openEdit(p: Professional) { setEditing(p); setForm(p); setModalOpen(true) }

  const saveMutation = useMutation({
    mutationFn: () => editing
      ? professionalsApi.update(editing.id, form)
      : professionalsApi.create(form),
    onSuccess: () => {
      toast.success(editing ? 'Profissional atualizado!' : 'Profissional criado!')
      qc.invalidateQueries({ queryKey: ['professionals-admin'] })
      setModalOpen(false)
    },
    onError: () => toast.error('Erro ao salvar profissional.'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => professionalsApi.delete(id),
    onSuccess: () => {
      toast.success('Profissional desativado.')
      qc.invalidateQueries({ queryKey: ['professionals-admin'] })
    },
  })

  function f(field: keyof Professional, value: any) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Profissionais</h1>
          <p className="text-gray-500 text-sm mt-1">{professionals.length} cadastrado(s)</p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" /> Novo profissional
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {professionals.map(p => (
            <div key={p.id} className="card flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <div className="h-12 w-12 rounded-full bg-gradient-to-br from-primary-400 to-primary-700 flex items-center justify-center text-white font-bold text-xl flex-shrink-0">
                  {p.avatarUrl
                    ? <img src={p.avatarUrl} className="h-12 w-12 rounded-full object-cover" alt={p.name} />
                    : p.name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900">{p.name}</h3>
                  <p className="text-xs text-gray-500 truncate">{p.email}</p>
                  {p.phone && <p className="text-xs text-gray-500">{p.phone}</p>}
                </div>
              </div>

              {p.bio && <p className="text-xs text-gray-600 line-clamp-2">{p.bio}</p>}

              <div className="flex items-center gap-2 text-xs text-gray-500 border-t pt-3">
                <Clock className="h-4 w-4" />
                <span>{p.schedules.filter(s => s.isActive).length} dia(s) de atendimento</span>
              </div>

              <div className="flex gap-2">
                <Link
                  to={`/admin/profissionais/${p.id}/horarios`}
                  className="btn-secondary text-xs py-1.5 px-3 flex-1 justify-center"
                >
                  <Clock className="h-3.5 w-3.5" /> Horários
                </Link>
                <button
                  onClick={() => openEdit(p)}
                  className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-primary-600 transition-colors"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => { if (confirm('Desativar este profissional?')) deleteMutation.mutate(p.id) }}
                  className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-red-600 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar profissional' : 'Novo profissional'}
      >
        <div className="space-y-4">
          <div>
            <label className="label">Nome *</label>
            <input className="input" value={form.name || ''} onChange={e => f('name', e.target.value)} placeholder="Nome completo" />
          </div>
          <div>
            <label className="label">Email *</label>
            <input className="input" type="email" value={form.email || ''} onChange={e => f('email', e.target.value)} placeholder="email@exemplo.com" />
          </div>
          <div>
            <label className="label">Telefone</label>
            <input className="input" value={form.phone || ''} onChange={e => f('phone', e.target.value)} placeholder="(11) 99999-9999" />
          </div>
          <div>
            <label className="label">Bio</label>
            <textarea className="input resize-none" rows={3} value={form.bio || ''} onChange={e => f('bio', e.target.value)} placeholder="Breve descrição profissional..." />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancelar</button>
            <button
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending || !form.name || !form.email}
              className="btn-primary"
            >
              {saveMutation.isPending ? <><Spinner size="sm" /> Salvando...</> : 'Salvar'}
            </button>
          </div>
        </div>
      </Modal>
    </AdminLayout>
  )
}
