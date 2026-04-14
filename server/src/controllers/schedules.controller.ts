import { Request, Response, NextFunction } from 'express'
import { body } from 'express-validator'
import { DayOfWeek } from '@prisma/client'
import { prisma } from '../services/prisma.service'
import { AppError } from '../middleware/errorHandler'

const VALID_DAYS: DayOfWeek[] = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY']
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/

export const scheduleValidation = [
  body('dayOfWeek').isIn(VALID_DAYS).withMessage('Dia da semana inválido.'),
  body('startTime').matches(TIME_REGEX).withMessage('Hora de início inválida (HH:mm).'),
  body('endTime').matches(TIME_REGEX).withMessage('Hora de fim inválida (HH:mm).'),
]

// GET /api/admin/professionals/:profId/schedules
export async function listSchedules(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const schedules = await prisma.schedule.findMany({
      where: { professionalId: req.params.profId },
      orderBy: { dayOfWeek: 'asc' },
    })
    res.json(schedules)
  } catch (err) {
    next(err)
  }
}

// PUT /api/admin/professionals/:profId/schedules
// Substitui todos os horários de uma vez (upsert em massa)
export async function upsertSchedules(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { profId } = req.params
    const items: Array<{ dayOfWeek: DayOfWeek; startTime: string; endTime: string; isActive: boolean }> = req.body

    // Valida profissional existe
    const prof = await prisma.professional.findUnique({ where: { id: profId } })
    if (!prof) throw new AppError('Profissional não encontrado.', 404)

    const results = await Promise.all(
      items.map(item =>
        prisma.schedule.upsert({
          where: { professionalId_dayOfWeek: { professionalId: profId, dayOfWeek: item.dayOfWeek } },
          update: { startTime: item.startTime, endTime: item.endTime, isActive: item.isActive },
          create: { professionalId: profId, ...item },
        })
      )
    )

    res.json(results)
  } catch (err) {
    next(err)
  }
}
