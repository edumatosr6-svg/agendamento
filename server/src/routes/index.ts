import { Router } from 'express'
import { authenticate } from '../middleware/auth'
import { validate } from '../middleware/validate'

// Controllers
import { login, me, loginValidation } from '../controllers/auth.controller'
import {
  listServices, getService, createService, updateService, deleteService, serviceValidation,
} from '../controllers/services.controller'
import {
  listProfessionals, getProfessional, createProfessional, updateProfessional, deleteProfessional,
  professionalValidation,
} from '../controllers/professionals.controller'
import { listSchedules, upsertSchedules } from '../controllers/schedules.controller'
import {
  listBlockedSlots, createBlockedSlot, deleteBlockedSlot, blockedSlotValidation,
} from '../controllers/blockedSlots.controller'
import {
  getAvailableSlots, createAppointment, appointmentValidation,
  getAppointmentByToken, cancelByToken, rescheduleByToken,
  listAppointments, updateStatus,
} from '../controllers/appointments.controller'
import { getDashboard } from '../controllers/dashboard.controller'

export const router = Router()

// =============================================================================
// ROTAS PÚBLICAS
// =============================================================================

/**
 * @route  POST /api/auth/login
 * @desc   Login do administrador
 * @body   { email, password }
 */
router.post('/auth/login', loginValidation, validate, login)

/**
 * @route  GET /api/services
 * @desc   Lista serviços ativos (visível ao cliente)
 * @query  active=true
 */
router.get('/services', listServices)

/**
 * @route  GET /api/services/:id
 * @desc   Detalhes de um serviço
 */
router.get('/services/:id', getService)

/**
 * @route  GET /api/professionals
 * @desc   Lista profissionais ativos com seus horários
 */
router.get('/professionals', listProfessionals)

/**
 * @route  GET /api/professionals/:id
 * @desc   Detalhes de um profissional
 */
router.get('/professionals/:id', getProfessional)

/**
 * @route  GET /api/slots
 * @desc   Horários disponíveis para agendamento
 * @query  professionalId, serviceId, date (YYYY-MM-DD)
 */
router.get('/slots', getAvailableSlots)

/**
 * @route  POST /api/appointments
 * @desc   Criar novo agendamento (cliente)
 * @body   { professionalId, serviceId, date, startTime, clientName, clientEmail, clientPhone, notes? }
 */
router.post('/appointments', appointmentValidation, validate, createAppointment)

/**
 * @route  GET /api/appointments/cancel/:token
 * @desc   Busca agendamento pelo cancelToken (para exibir na página de cancelamento)
 */
router.get('/appointments/cancel/:token', getAppointmentByToken)

/**
 * @route  POST /api/appointments/cancel/:token
 * @desc   Cancela agendamento via link do email
 * @body   { reason? }
 */
router.post('/appointments/cancel/:token', cancelByToken)

/**
 * @route  GET /api/appointments/reschedule/:token
 * @desc   Busca agendamento para reagendamento
 */
router.get('/appointments/reschedule/:token', getAppointmentByToken)

/**
 * @route  POST /api/appointments/reschedule/:token
 * @desc   Reagenda agendamento via link do email
 * @body   { date, startTime }
 */
router.post('/appointments/reschedule/:token', rescheduleByToken)

// =============================================================================
// ROTAS PROTEGIDAS (Admin)
// =============================================================================

router.use('/admin', authenticate)

/**
 * @route  GET /api/auth/me
 * @desc   Dados do usuário autenticado
 */
router.get('/auth/me', authenticate, me)

/**
 * @route  GET /api/admin/dashboard
 * @desc   Resumo do dia para o dashboard
 * @query  date? (YYYY-MM-DD, padrão=hoje)
 */
router.get('/admin/dashboard', getDashboard)

// ─── Serviços (admin) ────────────────────────────────────────────────────────
router.post('/admin/services', serviceValidation, validate, createService)
router.put('/admin/services/:id', updateService)
router.delete('/admin/services/:id', deleteService)

// ─── Profissionais (admin) ───────────────────────────────────────────────────
router.post('/admin/professionals', professionalValidation, validate, createProfessional)
router.put('/admin/professionals/:id', updateProfessional)
router.delete('/admin/professionals/:id', deleteProfessional)

// ─── Horários (admin) ────────────────────────────────────────────────────────
/**
 * @route  GET /api/admin/professionals/:profId/schedules
 * @desc   Lista horários de um profissional
 */
router.get('/admin/professionals/:profId/schedules', listSchedules)

/**
 * @route  PUT /api/admin/professionals/:profId/schedules
 * @desc   Salva/atualiza grade de horários de um profissional
 * @body   Array<{ dayOfWeek, startTime, endTime, isActive }>
 */
router.put('/admin/professionals/:profId/schedules', upsertSchedules)

// ─── Bloqueios (admin) ───────────────────────────────────────────────────────
/**
 * @route  GET  /api/admin/blocked-slots
 * @query  professionalId?, month? (YYYY-MM)
 */
router.get('/admin/blocked-slots', listBlockedSlots)
router.post('/admin/blocked-slots', blockedSlotValidation, validate, createBlockedSlot)
router.delete('/admin/blocked-slots/:id', deleteBlockedSlot)

// ─── Agendamentos (admin) ────────────────────────────────────────────────────
/**
 * @route  GET /api/admin/appointments
 * @query  date?, status?, professionalId?, page?, limit?
 */
router.get('/admin/appointments', listAppointments)

/**
 * @route  PATCH /api/admin/appointments/:id/status
 * @body   { status: 'PENDING'|'CONFIRMED'|'CANCELLED'|'COMPLETED'|'NO_SHOW' }
 */
router.patch('/admin/appointments/:id/status', updateStatus)
