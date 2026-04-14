import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  CalendarDays, DollarSign, XCircle, CheckCircle,
  Clock, TrendingUp, ChevronLeft, ChevronRight, User,
} from 'lucide-react'
import { dashboardApi } from '../../services/api'
import { AdminLayout } from '../../components/AdminLayout'
import { Badge } from '../../components/ui/Badge'
import { Spinner } from '../../components/ui/Spinner'

export default function DashboardPage() {
  const [date, setDate] = useState(new Date())
  const dateStr = format(date, 'yyyy-MM-dd')

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', dateStr],
    queryFn: () => dashboardApi.get(dateStr).then(r => r.data),
  })

  function changeDay(days: number) {
    setDate(d => { const n = new Date(d); n.setDate(n.getDate() + days); return n })
  }

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Visão geral dos agendamentos</p>
      </div>

      {/* Date navigator */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => changeDay(-1)} className="p-2 rounded-lg hover:bg-gray-200 transition-colors">
          <ChevronLeft className="h-5 w-5 text-gray-600" />
        </button>
        <div className="text-center">
          <p className="font-semibold text-gray-900 capitalize">
            {format(date, "EEEE, dd 'de' MMMM", { locale: ptBR })}
          </p>
          <button
            onClick={() => setDate(new Date())}
            className="text-xs text-primary-600 hover:underline"
          >
            Hoje
          </button>
        </div>
        <button onClick={() => changeDay(1)} className="p-2 rounded-lg hover:bg-gray-200 transition-colors">
          <ChevronRight className="h-5 w-5 text-gray-600" />
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <KpiCard
              icon={<CalendarDays className="h-6 w-6 text-blue-600" />}
              bg="bg-blue-50"
              label="Total hoje"
              value={data?.today.total ?? 0}
            />
            <KpiCard
              icon={<CheckCircle className="h-6 w-6 text-green-600" />}
              bg="bg-green-50"
              label="Confirmados"
              value={data?.today.confirmed ?? 0}
            />
            <KpiCard
              icon={<XCircle className="h-6 w-6 text-red-600" />}
              bg="bg-red-50"
              label="Cancelamentos"
              value={data?.today.cancelled ?? 0}
            />
            <KpiCard
              icon={<DollarSign className="h-6 w-6 text-emerald-600" />}
              bg="bg-emerald-50"
              label="Receita estimada"
              value={`R$ ${(data?.today.estimatedRevenue ?? 0).toFixed(2)}`}
            />
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Agendamentos do dia */}
            <div className="lg:col-span-2 card p-0 overflow-hidden">
              <div className="px-6 py-4 border-b flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">Agendamentos do dia</h2>
                <span className="text-sm text-gray-500">{data?.today.appointments.length} no total</span>
              </div>
              {data?.today.appointments.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                  <CalendarDays className="h-10 w-10 mb-2" />
                  <p className="text-sm">Nenhum agendamento neste dia</p>
                </div>
              ) : (
                <div className="divide-y">
                  {data?.today.appointments.map((appt: any) => (
                    <div key={appt.id} className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50">
                      <div className="flex-shrink-0 text-center min-w-[48px]">
                        <p className="text-sm font-bold text-primary-700">{appt.startTime}</p>
                        <p className="text-xs text-gray-400">{appt.endTime}</p>
                      </div>
                      <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                        <User className="h-4 w-4 text-gray-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-gray-900 truncate">{appt.clientName}</p>
                        <p className="text-xs text-gray-500 truncate">{appt.service.name} · {appt.professional.name}</p>
                      </div>
                      <Badge status={appt.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sidebar stats */}
            <div className="space-y-4">
              {/* Week stats */}
              <div className="card">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary-600" />
                  Esta semana
                </h3>
                <div className="space-y-3">
                  {(data?.week || []).map((s: any) => (
                    <div key={s.status} className="flex items-center justify-between">
                      <Badge status={s.status} />
                      <span className="font-bold text-gray-900">{s.count}</span>
                    </div>
                  ))}
                  {!data?.week.length && (
                    <p className="text-sm text-gray-400">Sem dados desta semana</p>
                  )}
                </div>
              </div>

              {/* Cancelamentos recentes */}
              <div className="card">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <XCircle className="h-5 w-5 text-red-500" />
                  Cancelamentos recentes
                </h3>
                <div className="space-y-3">
                  {(data?.recentCancellations || []).map((c: any) => (
                    <div key={c.id} className="text-sm">
                      <p className="font-medium text-gray-900 truncate">{c.clientName}</p>
                      <p className="text-xs text-gray-500">{c.service.name} · {format(new Date(c.date), 'dd/MM')}</p>
                    </div>
                  ))}
                  {!data?.recentCancellations.length && (
                    <p className="text-sm text-gray-400">Nenhum cancelamento recente</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </AdminLayout>
  )
}

function KpiCard({ icon, bg, label, value }: { icon: React.ReactNode; bg: string; label: string; value: string | number }) {
  return (
    <div className="card flex items-center gap-4">
      <div className={`h-12 w-12 rounded-xl ${bg} flex items-center justify-center flex-shrink-0`}>
        {icon}
      </div>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  )
}
