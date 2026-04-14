import { useLocation, Link } from 'react-router-dom'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { CheckCircle, CalendarDays, Clock, User, Scissors, Mail } from 'lucide-react'
import { Appointment } from '../../services/api'

export default function BookingSuccessPage() {
  const location = useLocation()
  const appointment: Appointment | undefined = location.state?.appointment

  if (!appointment) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-gray-500">Nenhum agendamento encontrado.</p>
        <Link to="/" className="btn-primary">Fazer agendamento</Link>
      </div>
    )
  }

  const date = new Date(appointment.date)

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-green-100 mb-4">
            <CheckCircle className="h-12 w-12 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Agendamento confirmado!</h1>
          <p className="text-gray-500 mt-2">
            Enviamos os detalhes para <strong>{appointment.clientEmail}</strong>
          </p>
        </div>

        <div className="card space-y-0 divide-y p-0 overflow-hidden">
          <div className="px-6 py-4 bg-gray-50">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Detalhes do agendamento</p>
          </div>
          <InfoRow icon={<Scissors className="h-5 w-5 text-primary-500" />} label="Serviço" value={appointment.service.name} />
          <InfoRow icon={<User className="h-5 w-5 text-primary-500" />} label="Profissional" value={appointment.professional.name} />
          <InfoRow
            icon={<CalendarDays className="h-5 w-5 text-primary-500" />}
            label="Data"
            value={format(date, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
          />
          <InfoRow icon={<Clock className="h-5 w-5 text-primary-500" />} label="Horário" value={`${appointment.startTime} — ${appointment.endTime}`} />
          <InfoRow icon={<Mail className="h-5 w-5 text-primary-500" />} label="Confirmação enviada para" value={appointment.clientEmail} />
        </div>

        <div className="mt-4 p-4 rounded-xl bg-blue-50 border border-blue-200 text-sm text-blue-800">
          <strong>Links de cancelamento e reagendamento</strong> foram enviados para o seu email.
          O cancelamento só é permitido com pelo menos 2h de antecedência.
        </div>

        <div className="mt-6 text-center">
          <Link to="/" className="btn-secondary">
            Fazer outro agendamento
          </Link>
        </div>
      </div>
    </div>
  )
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 px-6 py-4">
      {icon}
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-sm font-medium text-gray-900 capitalize">{value}</p>
      </div>
    </div>
  )
}
