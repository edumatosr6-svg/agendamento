import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { ChevronLeft, Save } from 'lucide-react'
import { professionalsApi, schedulesApi } from '../../services/api'
import { AdminLayout } from '../../components/AdminLayout'
import { Spinner } from '../../components/ui/Spinner'

const DAYS = [
  { key: 'MONDAY',    label: 'Segunda-feira' },
  { key: 'TUESDAY',   label: 'Terça-feira'   },
  { key: 'WEDNESDAY', label: 'Quarta-feira'  },
  { key: 'THURSDAY',  label: 'Quinta-feira'  },
  { key: 'FRIDAY',    label: 'Sexta-feira'   },
  { key: 'SATURDAY',  label: 'Sábado'        },
  { key: 'SUNDAY',    label: 'Domingo'       },
]

interface DaySchedule {
  dayOfWeek: string
  startTime: string
  endTime: string
  isActive: boolean
}

const DEFAULT: DaySchedule[] = DAYS.map(d => ({
  dayOfWeek: d.key,
  startTime: '09:00',
  endTime: '18:00',
  isActive: !['SUNDAY'].includes(d.key),
}))

export default function SchedulesPage() {
  const { id } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const [schedules, setSchedules] = useState<DaySchedule[]>(DEFAULT)

  const { data: professional } = useQuery({
    queryKey: ['professional', id],
    queryFn: () => professionalsApi.get(id!).then(r => r.data),
    enabled: !!id,
  })

  const { data: existing = [], isLoading } = useQuery({
    queryKey: ['schedules', id],
    queryFn: () => schedulesApi.list(id!).then(r => r.data),
    enabled: !!id,
  })

  useEffect(() => {
    if (existing.length) {
      setSchedules(DAYS.map(d => {
        const found = existing.find(e => e.dayOfWeek === d.key)
        return found
          ? { dayOfWeek: d.key, startTime: found.startTime, endTime: found.endTime, isActive: found.isActive }
          : { dayOfWeek: d.key, startTime: '09:00', endTime: '18:00', isActive: false }
      }))
    }
  }, [existing])

  const saveMutation = useMutation({
    mutationFn: () => schedulesApi.upsert(id!, schedules),
    onSuccess: () => {
      toast.success('Horários salvos!')
      qc.invalidateQueries({ queryKey: ['schedules', id] })
    },
    onError: () => toast.error('Erro ao salvar horários.'),
  })

  function update(dayKey: string, field: keyof DaySchedule, value: any) {
    setSchedules(prev => prev.map(s => s.dayOfWeek === dayKey ? { ...s, [field]: value } : s))
  }

  return (
    <AdminLayout>
      <div className="mb-6">
        <Link to="/admin/profissionais" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4">
          <ChevronLeft className="h-4 w-4" /> Voltar para profissionais
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">
          Horários — {professional?.name}
        </h1>
        <p className="text-gray-500 text-sm mt-1">Configure os dias e horários de atendimento</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : (
        <div className="card max-w-2xl">
          <div className="space-y-4">
            {DAYS.map(day => {
              const s = schedules.find(sc => sc.dayOfWeek === day.key)!
              return (
                <div key={day.key} className={`flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl border-2 transition-colors ${s.isActive ? 'border-primary-200 bg-primary-50' : 'border-gray-100 bg-gray-50'}`}>
                  <div className="flex items-center gap-3 sm:w-44">
                    <input
                      type="checkbox"
                      id={day.key}
                      checked={s.isActive}
                      onChange={e => update(day.key, 'isActive', e.target.checked)}
                      className="h-4 w-4 rounded text-primary-600 border-gray-300"
                    />
                    <label htmlFor={day.key} className={`text-sm font-medium cursor-pointer ${s.isActive ? 'text-gray-900' : 'text-gray-400'}`}>
                      {day.label}
                    </label>
                  </div>

                  {s.isActive ? (
                    <div className="flex items-center gap-3 flex-1">
                      <div>
                        <label className="text-xs text-gray-500 block mb-1">Início</label>
                        <input
                          type="time"
                          value={s.startTime}
                          onChange={e => update(day.key, 'startTime', e.target.value)}
                          className="input py-1.5 text-sm"
                        />
                      </div>
                      <span className="text-gray-400 mt-4">até</span>
                      <div>
                        <label className="text-xs text-gray-500 block mb-1">Fim</label>
                        <input
                          type="time"
                          value={s.endTime}
                          onChange={e => update(day.key, 'endTime', e.target.value)}
                          className="input py-1.5 text-sm"
                        />
                      </div>
                    </div>
                  ) : (
                    <span className="text-sm text-gray-400 italic">Folga</span>
                  )}
                </div>
              )
            })}
          </div>

          <button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            className="btn-primary mt-6"
          >
            {saveMutation.isPending ? <><Spinner size="sm" /> Salvando...</> : <><Save className="h-4 w-4" /> Salvar horários</>}
          </button>
        </div>
      )}
    </AdminLayout>
  )
}
