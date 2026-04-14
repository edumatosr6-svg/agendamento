import {
  format, startOfMonth, endOfMonth, eachDayOfInterval,
  isSameMonth, isSameDay, isToday, isPast, startOfDay,
  addMonths, subMonths, getDay,
} from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'

interface CalendarProps {
  selected: Date | null
  onSelect: (date: Date) => void
  /** Dias da semana disponíveis: 0=Dom..6=Sab */
  availableDays?: number[]
  disabledDates?: Date[]
}

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

export function Calendar({ selected, onSelect, availableDays, disabledDates = [] }: CalendarProps) {
  const [viewDate, setViewDate] = useState(new Date())

  const monthStart = startOfMonth(viewDate)
  const monthEnd = endOfMonth(viewDate)
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd })

  // Quantos dias em branco antes do primeiro dia
  const startPad = getDay(monthStart)

  function isDisabled(date: Date): boolean {
    if (isPast(startOfDay(date)) && !isToday(date)) return true
    if (availableDays && !availableDays.includes(getDay(date))) return true
    if (disabledDates.some(d => isSameDay(d, date))) return true
    return false
  }

  return (
    <div className="select-none">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setViewDate(subMonths(viewDate, 1))}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <ChevronLeft className="h-5 w-5 text-gray-600" />
        </button>
        <span className="font-semibold text-gray-800 capitalize">
          {format(viewDate, 'MMMM yyyy', { locale: ptBR })}
        </span>
        <button
          onClick={() => setViewDate(addMonths(viewDate, 1))}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <ChevronRight className="h-5 w-5 text-gray-600" />
        </button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 mb-1">
        {WEEKDAYS.map(d => (
          <div key={d} className="text-center text-xs font-medium text-gray-400 py-1">{d}</div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-1">
        {/* Padding */}
        {Array.from({ length: startPad }).map((_, i) => <div key={`pad-${i}`} />)}

        {days.map(day => {
          const disabled = isDisabled(day)
          const isSelected = selected && isSameDay(day, selected)
          const today = isToday(day)

          return (
            <button
              key={day.toISOString()}
              onClick={() => !disabled && onSelect(day)}
              disabled={disabled}
              className={[
                'h-9 w-full rounded-lg text-sm font-medium transition-colors',
                disabled
                  ? 'text-gray-300 cursor-not-allowed'
                  : 'hover:bg-primary-50 cursor-pointer',
                isSelected
                  ? 'bg-primary-600 text-white hover:bg-primary-700'
                  : today && !isSelected
                  ? 'border border-primary-400 text-primary-700'
                  : 'text-gray-700',
              ].join(' ')}
            >
              {format(day, 'd')}
            </button>
          )
        })}
      </div>
    </div>
  )
}
