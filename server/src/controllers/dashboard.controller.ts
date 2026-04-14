import { Request, Response, NextFunction } from 'express'
import { prisma } from '../services/prisma.service'
import { toDateOnly } from '../utils/dateTime'

// GET /api/admin/dashboard?date=YYYY-MM-DD
export async function getDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dateStr = (req.query.date as string) || new Date().toISOString().split('T')[0]
    const targetDate = toDateOnly(dateStr)

    const [todayAppointments, weekStats, recentCancellations] = await Promise.all([
      // Agendamentos do dia
      prisma.appointment.findMany({
        where: { date: targetDate },
        include: { service: true, professional: true },
        orderBy: { startTime: 'asc' },
      }),

      // Stats da semana
      (async () => {
        const weekStart = new Date(targetDate)
        weekStart.setUTCDate(weekStart.getUTCDate() - weekStart.getUTCDay())
        const weekEnd = new Date(weekStart)
        weekEnd.setUTCDate(weekEnd.getUTCDate() + 7)

        return prisma.appointment.groupBy({
          by: ['status'],
          where: { date: { gte: weekStart, lt: weekEnd } },
          _count: { id: true },
        })
      })(),

      // Últimos cancelamentos
      prisma.appointment.findMany({
        where: { status: 'CANCELLED' },
        include: { service: true },
        orderBy: { cancelledAt: 'desc' },
        take: 5,
      }),
    ])

    // Receita estimada do dia (apenas CONFIRMED + COMPLETED)
    const revenue = todayAppointments
      .filter(a => ['CONFIRMED', 'COMPLETED'].includes(a.status))
      .reduce((sum, a) => sum + Number(a.service.price), 0)

    const countByStatus = Object.fromEntries(
      todayAppointments.reduce((map, a) => {
        map.set(a.status, (map.get(a.status) || 0) + 1)
        return map
      }, new Map<string, number>())
    )

    res.json({
      date: dateStr,
      today: {
        total: todayAppointments.length,
        confirmed: countByStatus['CONFIRMED'] || 0,
        cancelled: countByStatus['CANCELLED'] || 0,
        completed: countByStatus['COMPLETED'] || 0,
        noShow: countByStatus['NO_SHOW'] || 0,
        estimatedRevenue: revenue,
        appointments: todayAppointments,
      },
      week: weekStats.map(s => ({ status: s.status, count: s._count.id })),
      recentCancellations,
    })
  } catch (err) {
    next(err)
  }
}
