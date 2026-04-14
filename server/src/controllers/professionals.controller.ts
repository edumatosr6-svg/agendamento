import { Request, Response, NextFunction } from 'express'
import { body } from 'express-validator'
import { prisma } from '../services/prisma.service'
import { AppError } from '../middleware/errorHandler'

export const professionalValidation = [
  body('name').trim().notEmpty().withMessage('Nome obrigatório.'),
  body('email').isEmail().withMessage('Email inválido.'),
]

// GET /api/professionals
export async function listProfessionals(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const professionals = await prisma.professional.findMany({
      where: { isActive: true },
      include: { schedules: true },
      orderBy: { name: 'asc' },
    })
    res.json(professionals)
  } catch (err) {
    next(err)
  }
}

// GET /api/professionals/:id
export async function getProfessional(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const prof = await prisma.professional.findUnique({
      where: { id: req.params.id },
      include: { schedules: { where: { isActive: true } } },
    })
    if (!prof) throw new AppError('Profissional não encontrado.', 404)
    res.json(prof)
  } catch (err) {
    next(err)
  }
}

// POST /api/admin/professionals
export async function createProfessional(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, email, phone, bio, avatarUrl } = req.body
    const prof = await prisma.professional.create({
      data: { name, email, phone, bio, avatarUrl },
    })
    res.status(201).json(prof)
  } catch (err) {
    next(err)
  }
}

// PUT /api/admin/professionals/:id
export async function updateProfessional(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, email, phone, bio, avatarUrl, isActive } = req.body
    const prof = await prisma.professional.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined && { name }),
        ...(email !== undefined && { email }),
        ...(phone !== undefined && { phone }),
        ...(bio !== undefined && { bio }),
        ...(avatarUrl !== undefined && { avatarUrl }),
        ...(isActive !== undefined && { isActive }),
      },
    })
    res.json(prof)
  } catch (err) {
    next(err)
  }
}

// DELETE /api/admin/professionals/:id
export async function deleteProfessional(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await prisma.professional.update({
      where: { id: req.params.id },
      data: { isActive: false },
    })
    res.status(204).send()
  } catch (err) {
    next(err)
  }
}
