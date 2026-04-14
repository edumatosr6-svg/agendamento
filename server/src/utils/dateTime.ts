import { DayOfWeek } from '@prisma/client'

// Mapeia JS getDay() (0=Dom) para o enum Prisma
const DAY_MAP: Record<number, DayOfWeek> = {
  0: 'SUNDAY',
  1: 'MONDAY',
  2: 'TUESDAY',
  3: 'WEDNESDAY',
  4: 'THURSDAY',
  5: 'FRIDAY',
  6: 'SATURDAY',
}

export function jsDateToDayOfWeek(date: Date): DayOfWeek {
  return DAY_MAP[date.getDay()]
}

/** "09:30" → minutos desde meia-noite */
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

/** minutos → "09:30" */
export function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60).toString().padStart(2, '0')
  const m = (mins % 60).toString().padStart(2, '0')
  return `${h}:${m}`
}

/** Soma durationMins a um horário "HH:mm" */
export function addMinutes(time: string, mins: number): string {
  return minutesToTime(timeToMinutes(time) + mins)
}

/** Normaliza uma string de data para Date UTC zerando horas */
export function toDateOnly(input: string | Date): Date {
  const d = new Date(input)
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
}

/** Verifica se o cancelamento ainda é permitido (X horas antes) */
export function isCancellationAllowed(
  appointmentDate: Date,
  startTime: string,
  deadlineHours: number = Number(process.env.CANCEL_DEADLINE_HOURS ?? 2),
): boolean {
  const [h, m] = startTime.split(':').map(Number)
  const apptDateTime = new Date(appointmentDate)
  apptDateTime.setUTCHours(h, m, 0, 0)

  const deadlineMs = deadlineHours * 60 * 60 * 1000
  return Date.now() + deadlineMs <= apptDateTime.getTime()
}
