import { Appointment, BlockedSlot, Schedule } from '@prisma/client'
import { timeToMinutes, minutesToTime, addMinutes } from './dateTime'

const MIN_INTERVAL = Number(process.env.MIN_SLOT_INTERVAL_MINS ?? 15)

interface SlotOptions {
  schedule: Schedule | null
  appointments: Pick<Appointment, 'startTime' | 'endTime'>[]
  blockedSlots: Pick<BlockedSlot, 'startTime' | 'endTime'>[]
  serviceDurationMins: number
}

export interface TimeSlot {
  startTime: string
  endTime: string
  available: boolean
}

/**
 * Gera todos os slots possíveis para um dia, marcando disponibilidade.
 * Granularidade: MIN_INTERVAL minutos (padrão 15min).
 */
export function generateSlots(opts: SlotOptions): TimeSlot[] {
  const { schedule, appointments, blockedSlots, serviceDurationMins } = opts

  if (!schedule) return []

  const dayStart = timeToMinutes(schedule.startTime)
  const dayEnd = timeToMinutes(schedule.endTime)
  const slots: TimeSlot[] = []

  // Intervalos ocupados (appointments confirmados/pendentes)
  const busy: Array<[number, number]> = [
    ...appointments.map(a => [timeToMinutes(a.startTime), timeToMinutes(a.endTime)] as [number, number]),
    ...blockedSlots
      .filter(b => b.startTime && b.endTime)
      .map(b => [timeToMinutes(b.startTime!), timeToMinutes(b.endTime!)] as [number, number]),
  ]

  // Se o dia inteiro está bloqueado (slot sem hora)
  const fullDayBlocked = blockedSlots.some(b => !b.startTime || !b.endTime)
  if (fullDayBlocked) return []

  let cursor = dayStart
  while (cursor + serviceDurationMins <= dayEnd) {
    const slotEnd = cursor + serviceDurationMins
    const startStr = minutesToTime(cursor)
    const endStr = minutesToTime(slotEnd)

    const overlaps = busy.some(([bStart, bEnd]) => cursor < bEnd && slotEnd > bStart)

    slots.push({ startTime: startStr, endTime: endStr, available: !overlaps })
    cursor += MIN_INTERVAL
  }

  return slots
}

/** Verifica se um slot específico está livre */
export function isSlotAvailable(
  startTime: string,
  endTime: string,
  appointments: Pick<Appointment, 'startTime' | 'endTime'>[],
  blockedSlots: Pick<BlockedSlot, 'startTime' | 'endTime'>[],
): boolean {
  const newStart = timeToMinutes(startTime)
  const newEnd = timeToMinutes(endTime)

  const busy = [
    ...appointments.map(a => [timeToMinutes(a.startTime), timeToMinutes(a.endTime)] as [number, number]),
    ...blockedSlots
      .filter(b => b.startTime && b.endTime)
      .map(b => [timeToMinutes(b.startTime!), timeToMinutes(b.endTime!)] as [number, number]),
  ]

  return !busy.some(([bStart, bEnd]) => newStart < bEnd && newEnd > bStart)
}
