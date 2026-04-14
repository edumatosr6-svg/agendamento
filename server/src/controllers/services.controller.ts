import { Request, Response, NextFunction } from 'express'
import { body } from 'express-validator'
import { prisma } from '../services/prisma.service'
import { AppError } from '../middleware/errorHandler'

export const serviceValidation = [
  body('name').trim().notEmpty().withMessage('Nome do serviço obrigatório.'),
  body('durationMins').isInt({ min: 5 }).withMessage('Duração mínima de 5 minutos.'),
  body('price').isFloat({ min: 0 }).withMessage('Preço inválido.'),
]

// GET /api/services
export async function listServices(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const onlyActive = req.query.active === 'true'
    const services = await prisma.service.findMany({
      where: onlyActive ? { isActive: true } : undefined,
      orderBy: { name: 'asc' },
    })
    res.json(services)
  } catch (err) {
    next(err)
  }
}

// GET /api/services/:id
export async function getService(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const service = await prisma.service.findUnique({ where: { id: req.params.id } })
    if (!service) throw new AppError('Serviço não encontrado.', 404)
    res.json(service)
  } catch (err) {
    next(err)
  }
}

// POST /api/admin/services
export async function createService(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, description, durationMins, price } = req.body
    const service = await prisma.service.create({
      data: { name, description, durationMins: Number(durationMins), price: Number(price) },
    })
    res.status(201).json(service)
  } catch (err) {
    next(err)
  }
}

// PUT /api/admin/services/:id
export async function updateService(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, description, durationMins, price, isActive } = req.body
    const service = await prisma.service.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(durationMins !== undefined && { durationMins: Number(durationMins) }),
        ...(price !== undefined && { price: Number(price) }),
        ...(isActive !== undefined && { isActive }),
      },
    })
    res.json(service)
  } catch (err) {
    next(err)
  }
}

// DELETE /api/admin/services/:id
export async function deleteService(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Soft delete — apenas desativa
    await prisma.service.update({
      where: { id: req.params.id },
      data: { isActive: false },
    })
    res.status(204).send()
  } catch (err) {
    next(err)
  }
}
