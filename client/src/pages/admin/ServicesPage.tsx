import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Scissors } from 'lucide-react'
import { servicesApi, Service } from '../../services/api'
import { AdminLayout } from '../../components/AdminLayout'
import { Modal } from '../../components/ui/Modal'
import { Spinner } from '../../components/ui/Spinner'

const EMPTY: Partial<Service> = { name: '', description: '', durationMins: 30, price: '0', isActive: true }

export default function ServicesPage() {
  const qc = useQueryClient()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Service | null>(null)
  const [form, setForm] = useState<Partial<Service>>(EMPTY)

  const { data: services = [], isLoading } = useQuery({
    queryKey: ['services-admin'],
    queryFn: () => servicesApi.listAll().then(r => r.data),
  })

  function openCreate() { setEditing(null); setForm(EMPTY); setModalOpen(true) }
  function openEdit(s: Service) { setEditing(s); setForm(s); setModalOpen(true) }

  const saveMutation = useMutation({
    mutationFn: () => editing
      ? servicesApi.update(editing.id, form)
      : servicesApi.create(form),
    onSuccess: () => {
      toast.success(editing ? 'Serviço atualizado!' : 'Serviço criado!')
      qc.invalidateQueries({ queryKey: ['services-admin'] })
      setModalOpen(false)
    },
    onError: () => toast.error('Erro ao salvar serviço.'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => servicesApi.delete(id),
    onSuccess: () => {
      toast.success('Serviço desativado.')
      qc.invalidateQueries({ queryKey: ['services-admin'] })
    },
    onError: () => toast.error('Erro ao desativar serviço.'),
  })

  function f(field: keyof Service, value: any) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Serviços</h1>
          <p className="text-gray-500 text-sm mt-1">{services.length} serviço(s) cadastrado(s)</p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" /> Novo serviço
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map(s => (
            <div key={s.id} className={`card flex flex-col gap-3 ${!s.isActive ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between">
                <div className="h-10 w-10 rounded-lg bg-primary-100 flex items-center justify-center">
                  <Scissors className="h-5 w-5 text-primary-600" />
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEdit(s)}
                    className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-primary-600 transition-colors"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => { if (confirm('Desativar este serviço?')) deleteMutation.mutate(s.id) }}
                    className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-gray-900">{s.name}</h3>
                  {!s.isActive && (
                    <span className="badge bg-gray-100 text-gray-500">Inativo</span>
                  )}
                </div>
                {s.description && <p className="text-xs text-gray-500 mt-1 line-clamp-2">{s.description}</p>}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-sm">
                <span className="text-gray-500">{s.durationMins} min</span>
                <span className="font-bold text-primary-700">R$ {Number(s.price).toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar serviço' : 'Novo serviço'}
      >
        <div className="space-y-4">
          <div>
            <label className="label">Nome *</label>
            <input className="input" value={form.name || ''} onChange={e => f('name', e.target.value)} placeholder="Ex: Corte de Cabelo" />
          </div>
          <div>
            <label className="label">Descrição</label>
            <textarea className="input resize-none" rows={2} value={form.description || ''} onChange={e => f('description', e.target.value)} placeholder="Descrição breve..." />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Duração (min) *</label>
              <input className="input" type="number" min={5} step={5} value={form.durationMins || 30} onChange={e => f('durationMins', Number(e.target.value))} />
            </div>
            <div>
              <label className="label">Preço (R$) *</label>
              <input className="input" type="number" min={0} step={0.01} value={form.price || 0} onChange={e => f('price', e.target.value)} />
            </div>
          </div>
          {editing && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isActive ?? true} onChange={e => f('isActive', e.target.checked)} className="rounded" />
              <span className="text-sm text-gray-700">Serviço ativo</span>
            </label>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancelar</button>
            <button
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending || !form.name}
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
