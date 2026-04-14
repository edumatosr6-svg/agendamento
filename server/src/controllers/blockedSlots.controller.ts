import { Request, Response, NextFunction } from 'express'
import { body, query } from 'express-validator'
import { prisma } from '../services/prisma.service'
import { AppError } from '../middleware/errorHandler'
import { toDateOnly } from '../utils/dateTime'

export const blockedSlotValidation = [
  body('professionalId').notEmpty().withMessage('Profissional obrigatório.'),
  body('date').isISO8601().withMessage('Data inválida.'),
  body('startTime').optional().matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('Hora de início inválida.'),
  body('endTime').optional().matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('Hora de fim inválida.'),
]

// GET /api/admin/blocked-slots?professionalId=&month=2025-04
export async function listBlockedSlots(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { professionalId, month } = req.query as Record<string, string>

    let dateFilter = {}
    if (month) {
      const [year, m] = month.split('-').map(Number)
      const start = new Date(Date.UTC(year, m - 1, 1))
      const end = new Date(Date.UTC(year, m, 1))
      dateFilter = { date: { gte: start, lt: end } }
    }

    const slots = await prisma.blockedSlot.findMany({
      where: {
        ...(professionalId ? { professionalId } : {}),
        ...dateFilter,
      },
      orderBy: { date: 'asc' },
    })
    res.json(slots)
  } catch (err) {
    next(err)
  }
}

// POST /api/admin/blocked-slots
export async function createBlockedSlot(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { professionalId, date, startTime, endTime, reason } = req.body

    const prof = await prisma.professional.findUnique({ where: { id: professionalId } })
    if (!prof) throw new AppError('Profissional não encontrado.', 404)

    const slot = await prisma.blockedSlot.create({
      data: {
        professionalId,
        date: toDateOnly(date),
        startTime: startTime || null,
        endTime: endTime || null,
        reason: reason || null,
      },
    })
    res.status(201).json(slot)
  } catch (err) {
    next(err)
  }
}

// DELETE /api/admin/blocked-slots/:id
export async function deleteBlockedSlot(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await prisma.blockedSlot.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (err) {
    next(err)
  }
}
