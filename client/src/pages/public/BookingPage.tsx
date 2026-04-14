import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { format, getDay } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import toast from 'react-hot-toast'
import { CalendarDays, Clock, User, Scissors, ChevronRight, ChevronLeft } from 'lucide-react'

import { servicesApi, professionalsApi, slotsApi, appointmentsApi, Service, Professional, TimeSlot } from '../../services/api'
import { Calendar } from '../../components/Calendar'
import { Spinner } from '../../components/ui/Spinner'

type Step = 'service' | 'professional' | 'datetime' | 'form' | 'review'

interface FormData {
  name: string
  email: string
  phone: string
  notes: string
}

const DAYS_MAP: Record<string, number> = {
  SUNDAY: 0, MONDAY: 1, TUESDAY: 2, WEDNESDAY: 3,
  THURSDAY: 4, FRIDAY: 5, SATURDAY: 6,
}

export default function BookingPage() {
  const navigate = useNavigate()

  const [step, setStep] = useState<Step>('service')
  const [selectedService, setSelectedService] = useState<Service | null>(null)
  const [selectedPro, setSelectedPro] = useState<Professional | null>(null)
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null)
  const [form, setForm] = useState<FormData>({ name: '', email: '', phone: '', notes: '' })

  const { data: services = [], isLoading: loadingServices } = useQuery({
    queryKey: ['services'],
    queryFn: () => servicesApi.list().then(r => r.data),
  })

  const { data: professionals = [], isLoading: loadingPros } = useQuery({
    queryKey: ['professionals'],
    queryFn: () => professionalsApi.list().then(r => r.data),
    enabled: step === 'professional',
  })

  const dateStr = selectedDate ? format(selectedDate, 'yyyy-MM-dd') : ''
  const { data: slotsData, isLoading: loadingSlots } = useQuery({
    queryKey: ['slots', selectedPro?.id, selectedService?.id, dateStr],
    queryFn: () => slotsApi.get(selectedPro!.id, selectedService!.id, dateStr).then(r => r.data),
    enabled: !!selectedPro && !!selectedService && !!dateStr,
  })

  const createMutation = useMutation({
    mutationFn: () => appointmentsApi.create({
      professionalId: selectedPro!.id,
      serviceId: selectedService!.id,
      date: dateStr,
      startTime: selectedSlot!.startTime,
      clientName: form.name,
      clientEmail: form.email,
      clientPhone: form.phone,
      notes: form.notes || undefined,
    }),
    onSuccess: (res) => {
      navigate('/sucesso', { state: { appointment: res.data } })
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || 'Erro ao criar agendamento.')
    },
  })

  // Dias disponíveis do profissional selecionado
  const availableDays = selectedPro
    ? selectedPro.schedules
        .filter(s => s.isActive)
        .map(s => DAYS_MAP[s.dayOfWeek])
    : undefined

  const STEPS: Step[] = ['service', 'professional', 'datetime', 'form', 'review']
  const stepIndex = STEPS.indexOf(step)

  function goBack() {
    if (stepIndex === 0) return
    setStep(STEPS[stepIndex - 1])
    setSelectedSlot(null)
  }

  const stepLabels = ['Serviço', 'Profissional', 'Data/Hora', 'Dados', 'Revisão']

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-blue-50">
      {/* Header */}
      <header className="bg-white border-b shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <CalendarDays className="h-7 w-7 text-primary-600" />
          <div>
            <h1 className="font-bold text-gray-900 text-lg leading-none">
              {import.meta.env.VITE_BUSINESS_NAME || 'Agendar Horário'}
            </h1>
            <p className="text-xs text-gray-500">Agendamento online rápido e fácil</p>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Step indicators */}
        <div className="flex items-center justify-between mb-8">
          {stepLabels.map((label, i) => (
            <div key={label} className="flex items-center">
              <div className="flex flex-col items-center">
                <div className={[
                  'h-8 w-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors',
                  i < stepIndex ? 'bg-primary-600 text-white' :
                  i === stepIndex ? 'bg-primary-600 text-white ring-4 ring-primary-100' :
                  'bg-gray-200 text-gray-500',
                ].join(' ')}>
                  {i < stepIndex ? '✓' : i + 1}
                </div>
                <span className={`text-xs mt-1 hidden sm:block ${i === stepIndex ? 'text-primary-700 font-medium' : 'text-gray-400'}`}>
                  {label}
                </span>
              </div>
              {i < stepLabels.length - 1 && (
                <div className={`h-0.5 w-8 sm:w-12 mx-1 sm:mx-2 ${i < stepIndex ? 'bg-primary-600' : 'bg-gray-200'}`} />
              )}
            </div>
          ))}
        </div>

        <div className="card">
          {/* STEP 1: Serviço */}
          {step === 'service' && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-1">Escolha o serviço</h2>
              <p className="text-sm text-gray-500 mb-6">Selecione o que você deseja agendar</p>
              {loadingServices ? (
                <div className="flex justify-center py-8"><Spinner /></div>
              ) : (
                <div className="space-y-3">
                  {services.map(s => (
                    <button
                      key={s.id}
                      onClick={() => { setSelectedService(s); setStep('professional') }}
                      className="w-full flex items-center justify-between p-4 rounded-xl border-2 border-gray-200 hover:border-primary-500 hover:bg-primary-50 transition-all text-left group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-primary-100 flex items-center justify-center">
                          <Scissors className="h-5 w-5 text-primary-600" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{s.name}</p>
                          {s.description && <p className="text-xs text-gray-500">{s.description}</p>}
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0 ml-4">
                        <p className="font-bold text-primary-700">R$ {Number(s.price).toFixed(2)}</p>
                        <p className="text-xs text-gray-500">{s.durationMins} min</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Profissional */}
          {step === 'professional' && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-1">Escolha o profissional</h2>
              <p className="text-sm text-gray-500 mb-6">Serviço: <strong>{selectedService?.name}</strong></p>
              {loadingPros ? (
                <div className="flex justify-center py-8"><Spinner /></div>
              ) : (
                <div className="space-y-3">
                  {professionals.map(p => (
                    <button
                      key={p.id}
                      onClick={() => { setSelectedPro(p); setStep('datetime') }}
                      className="w-full flex items-center gap-4 p-4 rounded-xl border-2 border-gray-200 hover:border-primary-500 hover:bg-primary-50 transition-all text-left"
                    >
                      <div className="h-12 w-12 rounded-full bg-gradient-to-br from-primary-400 to-primary-700 flex items-center justify-center text-white font-bold text-xl flex-shrink-0">
                        {p.avatarUrl
                          ? <img src={p.avatarUrl} className="h-12 w-12 rounded-full object-cover" alt={p.name} />
                          : p.name[0]}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{p.name}</p>
                        {p.bio && <p className="text-xs text-gray-500 line-clamp-2">{p.bio}</p>}
                      </div>
                      <ChevronRight className="h-5 w-5 text-gray-400 ml-auto flex-shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 3: Data e Horário */}
          {step === 'datetime' && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-1">Escolha a data e horário</h2>
              <p className="text-sm text-gray-500 mb-6">Profissional: <strong>{selectedPro?.name}</strong></p>

              <Calendar
                selected={selectedDate}
                onSelect={(d) => { setSelectedDate(d); setSelectedSlot(null) }}
                availableDays={availableDays}
              />

              {selectedDate && (
                <div className="mt-6">
                  <p className="text-sm font-medium text-gray-700 mb-3">
                    Horários disponíveis em{' '}
                    <strong className="capitalize">
                      {format(selectedDate, "EEEE, dd 'de' MMMM", { locale: ptBR })}
                    </strong>:
                  </p>
                  {loadingSlots ? (
                    <div className="flex justify-center py-4"><Spinner /></div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2">
                      {(slotsData?.slots || []).filter(s => s.available).map(slot => (
                        <button
                          key={slot.startTime}
                          onClick={() => setSelectedSlot(slot)}
                          className={[
                            'py-2 px-3 rounded-lg text-sm font-medium border-2 transition-all',
                            selectedSlot?.startTime === slot.startTime
                              ? 'border-primary-600 bg-primary-600 text-white'
                              : 'border-gray-200 hover:border-primary-400 text-gray-700',
                          ].join(' ')}
                        >
                          {slot.startTime}
                        </button>
                      ))}
                      {!loadingSlots && slotsData?.slots.filter(s => s.available).length === 0 && (
                        <p className="col-span-4 text-center text-gray-500 py-4">
                          Nenhum horário disponível neste dia.
                        </p>
                      )}
                    </div>
                  )}

                  {selectedSlot && (
                    <button
                      onClick={() => setStep('form')}
                      className="btn-primary w-full mt-6"
                    >
                      Continuar <ChevronRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: Dados do cliente */}
          {step === 'form' && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-1">Seus dados</h2>
              <p className="text-sm text-gray-500 mb-6">Preencha para confirmar o agendamento</p>
              <div className="space-y-4">
                <div>
                  <label className="label">Nome completo *</label>
                  <input
                    className="input"
                    placeholder="João Silva"
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">Email *</label>
                  <input
                    className="input"
                    type="email"
                    placeholder="joao@email.com"
                    value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">Telefone / WhatsApp *</label>
                  <input
                    className="input"
                    placeholder="(11) 99999-9999"
                    value={form.phone}
                    onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">Observações (opcional)</label>
                  <textarea
                    className="input resize-none"
                    rows={3}
                    placeholder="Alguma informação adicional..."
                    value={form.notes}
                    onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  />
                </div>
                <button
                  disabled={!form.name || !form.email || !form.phone}
                  onClick={() => setStep('review')}
                  className="btn-primary w-full"
                >
                  Revisar agendamento <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: Revisão */}
          {step === 'review' && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-1">Confirme seu agendamento</h2>
              <p className="text-sm text-gray-500 mb-6">Verifique os dados antes de confirmar</p>

              <div className="rounded-xl border border-gray-200 divide-y">
                <Row icon={<Scissors className="h-5 w-5 text-primary-600" />} label="Serviço" value={`${selectedService?.name} — R$ ${Number(selectedService?.price).toFixed(2)}`} />
                <Row icon={<User className="h-5 w-5 text-primary-600" />} label="Profissional" value={selectedPro?.name || ''} />
                <Row
                  icon={<CalendarDays className="h-5 w-5 text-primary-600" />}
                  label="Data"
                  value={selectedDate ? format(selectedDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR }) : ''}
                />
                <Row icon={<Clock className="h-5 w-5 text-primary-600" />} label="Horário" value={`${selectedSlot?.startTime} — ${selectedSlot?.endTime}`} />
                <Row icon={<User className="h-5 w-5 text-gray-400" />} label="Cliente" value={`${form.name} · ${form.email} · ${form.phone}`} />
              </div>

              <div className="mt-4 p-3 rounded-lg bg-yellow-50 border border-yellow-200 text-xs text-yellow-800">
                Após confirmar, você receberá um email com os detalhes e o link para cancelar ou reagendar.
              </div>

              <button
                onClick={() => createMutation.mutate()}
                disabled={createMutation.isPending}
                className="btn-primary w-full mt-6"
              >
                {createMutation.isPending ? <><Spinner size="sm" /> Confirmando...</> : 'Confirmar agendamento'}
              </button>
            </div>
          )}

          {/* Voltar */}
          {step !== 'service' && (
            <button
              onClick={goBack}
              className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mt-6 transition-colors"
            >
              <ChevronLeft className="h-4 w-4" /> Voltar
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 p-4">
      <div className="mt-0.5">{icon}</div>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-sm font-medium text-gray-900">{value}</p>
      </div>
    </div>
  )
}
