import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { format, getDay } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import toast from 'react-hot-toast'
import { RefreshCw, CalendarDays, CheckCircle, XCircle } from 'lucide-react'
import { appointmentsApi, slotsApi } from '../../services/api'
import { Calendar } from '../../components/Calendar'
import { Spinner } from '../../components/ui/Spinner'

const DAYS_MAP: Record<string, number> = {
  SUNDAY: 0, MONDAY: 1, TUESDAY: 2, WEDNESDAY: 3,
  THURSDAY: 4, FRIDAY: 5, SATURDAY: 6,
}

export default function ReschedulePage() {
  const { token } = useParams<{ token: string }>()
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [selectedTime, setSelectedTime] = useState<string | null>(null)
  const [rescheduled, setRescheduled] = useState(false)

  const { data: appt, isLoading } = useQuery({
    queryKey: ['appointment-reschedule', token],
    queryFn: () => appointmentsApi.getByToken(token!).then(r => r.data),
    enabled: !!token,
  })

  const dateStr = selectedDate ? format(selectedDate, 'yyyy-MM-dd') : ''
  const { data: slotsData, isLoading: loadingSlots } = useQuery({
    queryKey: ['slots-reschedule', appt?.professionalId, appt?.serviceId, dateStr],
    queryFn: () => slotsApi.get(appt!.professionalId, appt!.serviceId, dateStr).then(r => r.data),
    enabled: !!appt && !!dateStr,
  })

  const mutation = useMutation({
    mutationFn: () => appointmentsApi.rescheduleByToken(token!, dateStr, selectedTime!),
    onSuccess: () => setRescheduled(true),
    onError: (err: any) => toast.error(err.response?.data?.error || 'Erro ao reagendar.'),
  })

  if (isLoading) return <div className="min-h-screen flex items-center justify-center"><Spinner size="lg" /></div>

  if (!appt) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card text-center max-w-sm w-full">
          <XCircle className="h-12 w-12 text-red-500 mx-auto mb-3" />
          <p className="font-semibold">Agendamento não encontrado.</p>
          <Link to="/" className="btn-primary mt-4 inline-flex">Voltar</Link>
        </div>
      </div>
    )
  }

  if (rescheduled) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card text-center max-w-sm w-full">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-green-100 mb-4 mx-auto">
            <CheckCircle className="h-10 w-10 text-green-600" />
          </div>
          <h1 className="text-xl font-bold mb-2">Reagendado com sucesso!</h1>
          <p className="text-gray-500 text-sm mb-6">
            Novo horário: <strong>{selectedTime}</strong> em{' '}
            <strong>{selectedDate && format(selectedDate, "dd/MM/yyyy")}</strong>
          </p>
          <Link to="/" className="btn-primary w-full justify-center">Voltar ao início</Link>
        </div>
      </div>
    )
  }

  const availableDays = appt.professional.schedules
    .filter(s => s.isActive)
    .map(s => DAYS_MAP[s.dayOfWeek])

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-6">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary-100 mb-3">
            <RefreshCw className="h-8 w-8 text-primary-600" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">Reagendar horário</h1>
          <p className="text-gray-500 text-sm mt-1">
            {appt.service.name} com {appt.professional.name}
          </p>
        </div>

        <div className="card mb-4">
          <p className="text-sm font-medium text-gray-700 mb-4">Escolha a nova data:</p>
          <Calendar
            selected={selectedDate}
            onSelect={(d) => { setSelectedDate(d); setSelectedTime(null) }}
            availableDays={availableDays}
          />

          {selectedDate && (
            <div className="mt-5">
              <p className="text-sm font-medium text-gray-700 mb-3">
                Horários disponíveis em{' '}
                <span className="capitalize">{format(selectedDate, "dd 'de' MMMM", { locale: ptBR })}</span>:
              </p>
              {loadingSlots ? (
                <div className="flex justify-center py-3"><Spinner /></div>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {(slotsData?.slots || []).filter(s => s.available).map(slot => (
                    <button
                      key={slot.startTime}
                      onClick={() => setSelectedTime(slot.startTime)}
                      className={[
                        'py-2 px-3 rounded-lg text-sm font-medium border-2 transition-all',
                        selectedTime === slot.startTime
                          ? 'border-primary-600 bg-primary-600 text-white'
                          : 'border-gray-200 hover:border-primary-400 text-gray-700',
                      ].join(' ')}
                    >
                      {slot.startTime}
                    </button>
                  ))}
                  {!loadingSlots && !slotsData?.slots.some(s => s.available) && (
                    <p className="col-span-4 text-center text-gray-400 py-4 text-sm">
                      Sem horários disponíveis neste dia.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {selectedDate && selectedTime && (
          <button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
            className="btn-primary w-full"
          >
            {mutation.isPending ? <><Spinner size="sm" /> Reagendando...</> : `Confirmar novo horário — ${selectedTime}`}
          </button>
        )}
      </div>
    </div>
  )
}
