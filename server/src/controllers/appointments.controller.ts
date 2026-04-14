import { Request, Response, NextFunction } from 'express'
import { body } from 'express-validator'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { prisma } from '../services/prisma.service'
import { AppError } from '../middleware/errorHandler'
import { jsDateToDayOfWeek, toDateOnly, addMinutes, isCancellationAllowed } from '../utils/dateTime'
import { generateSlots, isSlotAvailable } from '../utils/slots'
import {
  sendConfirmationEmail,
  sendCancellationEmail,
  sendAdminNotificationEmail,
  sendRescheduleEmail,
} from '../services/email.service'

export const appointmentValidation = [
  body('professionalId').notEmpty().withMessage('Profissional obrigatório.'),
  body('serviceId').notEmpty().withMessage('Serviço obrigatório.'),
  body('date').isISO8601().withMessage('Data inválida.'),
  body('startTime').matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('Horário inválido.'),
  body('clientName').trim().notEmpty().withMessage('Nome obrigatório.'),
  body('clientEmail').isEmail().withMessage('Email inválido.'),
  body('clientPhone').trim().notEmpty().withMessage('Telefone obrigatório.'),
]

// ─── GET /api/slots ──────────────────────────────────────────────────────────
// Query: professionalId, serviceId, date (YYYY-MM-DD)
export async function getAvailableSlots(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { professionalId, serviceId, date } = req.query as Record<string, string>
    if (!professionalId || !serviceId || !date) {
      throw new AppError('professionalId, serviceId e date são obrigatórios.', 422)
    }

    const targetDate = toDateOnly(date)
    const dayOfWeek = jsDateToDayOfWeek(targetDate)

    const [service, schedule, appointments, blockedSlots] = await Promise.all([
      prisma.service.findUnique({ where: { id: serviceId } }),
      prisma.schedule.findUnique({
        where: { professionalId_dayOfWeek: { professionalId, dayOfWeek } },
      }),
      prisma.appointment.findMany({
        where: {
          professionalId,
          date: targetDate,
          status: { in: ['PENDING', 'CONFIRMED'] },
        },
        select: { startTime: true, endTime: true },
      }),
      prisma.blockedSlot.findMany({
        where: { professionalId, date: targetDate },
        select: { startTime: true, endTime: true },
      }),
    ])

    if (!service) throw new AppError('Serviço não encontrado.', 404)

    const slots = generateSlots({
      schedule: schedule && schedule.isActive ? schedule : null,
      appointments,
      blockedSlots,
      serviceDurationMins: service.durationMins,
    })

    res.json({ date, slots })
  } catch (err) {
    next(err)
  }
}

// ─── POST /api/appointments ──────────────────────────────────────────────────
export async function createAppointment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { professionalId, serviceId, date, startTime, clientName, clientEmail, clientPhone, notes } = req.body

    const targetDate = toDateOnly(date)
    const dayOfWeek = jsDateToDayOfWeek(targetDate)

    // Carrega tudo em paralelo
    const [service, schedule, appointments, blockedSlots] = await Promise.all([
      prisma.service.findUnique({ where: { id: serviceId, isActive: true } }),
      prisma.schedule.findUnique({
        where: { professionalId_dayOfWeek: { professionalId, dayOfWeek } },
      }),
      prisma.appointment.findMany({
        where: { professionalId, date: targetDate, status: { in: ['PENDING', 'CONFIRMED'] } },
        select: { startTime: true, endTime: true },
      }),
      prisma.blockedSlot.findMany({
        where: { professionalId, date: targetDate },
        select: { startTime: true, endTime: true },
      }),
    ])

    if (!service) throw new AppError('Serviço não encontrado ou inativo.', 404)
    if (!schedule || !schedule.isActive) throw new AppError('Profissional não atende neste dia.', 400)

    const endTime = addMinutes(startTime, service.durationMins)
    const available = isSlotAvailable(startTime, endTime, appointments, blockedSlots)
    if (!available) throw new AppError('Horário indisponível. Escolha outro horário.', 409)

    const appt = await prisma.appointment.create({
      data: {
        professionalId,
        serviceId,
        date: targetDate,
        startTime,
        endTime,
        clientName,
        clientEmail,
        clientPhone,
        notes,
        status: 'CONFIRMED',
      },
      include: { service: true, professional: true },
    })

    const dateFormatted = format(targetDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })

    // Envia emails em paralelo (sem bloquear a resposta)
    const adminEmail = process.env.SMTP_USER!
    Promise.all([
      sendConfirmationEmail({
        clientName,
        clientEmail,
        serviceName: appt.service.name,
        professionalName: appt.professional.name,
        date: dateFormatted,
        startTime,
        cancelToken: appt.cancelToken,
      }),
      sendAdminNotificationEmail({
        adminEmail,
        clientName,
        clientEmail,
        serviceName: appt.service.name,
        professionalName: appt.professional.name,
        date: dateFormatted,
        startTime,
        cancelToken: appt.cancelToken,
      }),
    ]).catch(err => console.error('[EMAIL ERROR]', err))

    res.status(201).json(appt)
  } catch (err) {
    next(err)
  }
}

// ─── GET /api/appointments/cancel/:token ─────────────────────────────────────
// Busca dados do agendamento pelo cancelToken (público)
export async function getAppointmentByToken(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const appt = await prisma.appointment.findUnique({
      where: { cancelToken: req.params.token },
      include: { service: true, professional: true },
    })
    if (!appt) throw new AppError('Agendamento não encontrado.', 404)
    res.json(appt)
  } catch (err) {
    next(err)
  }
}

// ─── POST /api/appointments/cancel/:token ────────────────────────────────────
export async function cancelByToken(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const appt = await prisma.appointment.findUnique({
      where: { cancelToken: req.params.token },
      include: { service: true },
    })
    if (!appt) throw new AppError('Agendamento não encontrado.', 404)
    if (appt.status === 'CANCELLED') throw new AppError('Agendamento já cancelado.', 400)
    if (appt.status === 'COMPLETED') throw new AppError('Agendamento já concluído.', 400)

    if (!isCancellationAllowed(appt.date, appt.startTime)) {
      throw new AppError(
        `Cancelamento só permitido até ${process.env.CANCEL_DEADLINE_HOURS ?? 2}h antes do horário.`,
        400,
      )
    }

    const updated = await prisma.appointment.update({
      where: { id: appt.id },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancelReason: req.body.reason || null,
      },
      include: { service: true },
    })

    const dateFormatted = format(appt.date, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })
    sendCancellationEmail({
      clientName: appt.clientName,
      clientEmail: appt.clientEmail,
      serviceName: appt.service.name,
      date: dateFormatted,
      startTime: appt.startTime,
    }).catch(err => console.error('[EMAIL ERROR]', err))

    res.json({ message: 'Agendamento cancelado.', appointment: updated })
  } catch (err) {
    next(err)
  }
}

// ─── POST /api/appointments/reschedule/:token ────────────────────────────────
export async function rescheduleByToken(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { date, startTime } = req.body
    const appt = await prisma.appointment.findUnique({
      where: { cancelToken: req.params.token },
      include: { service: true, professional: true },
    })
    if (!appt) throw new AppError('Agendamento não encontrado.', 404)
    if (appt.status === 'CANCELLED') throw new AppError('Agendamento cancelado. Faça um novo.', 400)
    if (appt.status === 'COMPLETED') throw new AppError('Agendamento já concluído.', 400)

    if (!isCancellationAllowed(appt.date, appt.startTime)) {
      throw new AppError('Reagendamento não permitido com menos de 2h de antecedência.', 400)
    }

    const targetDate = toDateOnly(date)
    const dayOfWeek = jsDateToDayOfWeek(targetDate)

    const [schedule, appointments, blockedSlots] = await Promise.all([
      prisma.schedule.findUnique({
        where: { professionalId_dayOfWeek: { professionalId: appt.professionalId, dayOfWeek } },
      }),
      prisma.appointment.findMany({
        where: {
          professionalId: appt.professionalId,
          date: targetDate,
          status: { in: ['PENDING', 'CONFIRMED'] },
          id: { not: appt.id }, // exclui o próprio agendamento
        },
        select: { startTime: true, endTime: true },
      }),
      prisma.blockedSlot.findMany({
        where: { professionalId: appt.professionalId, date: targetDate },
        select: { startTime: true, endTime: true },
      }),
    ])

    if (!schedule || !schedule.isActive) throw new AppError('Profissional não atende neste dia.', 400)

    const endTime = addMinutes(startTime, appt.service.durationMins)
    if (!isSlotAvailable(startTime, endTime, appointments, blockedSlots)) {
      throw new AppError('Horário indisponível. Escolha outro.', 409)
    }

    const updated = await prisma.appointment.update({
      where: { id: appt.id },
      data: { date: targetDate, startTime, endTime },
      include: { service: true, professional: true },
    })

    const dateFormatted = format(targetDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })
    sendRescheduleEmail({
      clientName: appt.clientName,
      clientEmail: appt.clientEmail,
      serviceName: appt.service.name,
      professionalName: appt.professional.name,
      date: dateFormatted,
      startTime,
      cancelToken: appt.cancelToken,
    }).catch(err => console.error('[EMAIL ERROR]', err))

    res.json(updated)
  } catch (err) {
    next(err)
  }
}

// ─── ADMIN ───────────────────────────────────────────────────────────────────

// GET /api/admin/appointments
export async function listAppointments(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { date, status, professionalId, page = '1', limit = '20' } = req.query as Record<string, string>

    const where: any = {}
    if (date) where.date = toDateOnly(date)
    if (status) where.status = status
    if (professionalId) where.professionalId = professionalId

    const skip = (Number(page) - 1) * Number(limit)

    const [appointments, total] = await Promise.all([
      prisma.appointment.findMany({
        where,
        include: { service: true, professional: true },
        orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
        skip,
        take: Number(limit),
      }),
      prisma.appointment.count({ where }),
    ])

    res.json({ data: appointments, total, page: Number(page), limit: Number(limit) })
  } catch (err) {
    next(err)
  }
}

// PATCH /api/admin/appointments/:id/status
export async function updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { status } = req.body
    const validStatuses = ['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW']
    if (!validStatuses.includes(status)) throw new AppError('Status inválido.', 422)

    const appt = await prisma.appointment.update({
      where: { id: req.params.id },
      data: {
        status,
        ...(status === 'CANCELLED' && { cancelledAt: new Date() }),
      },
    })
    res.json(appt)
  } catch (err) {
    next(err)
  }
}
