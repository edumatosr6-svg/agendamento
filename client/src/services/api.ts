import axios from 'axios'

export const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Injeta token em todas as requisições autenticadas
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Redireciona para login em 401
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401 && window.location.pathname.startsWith('/admin')) {
      localStorage.removeItem('token')
      window.location.href = '/admin/login'
    }
    return Promise.reject(err)
  },
)

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Service {
  id: string
  name: string
  description: string | null
  durationMins: number
  price: string
  isActive: boolean
}

export interface Professional {
  id: string
  name: string
  email: string
  phone: string | null
  bio: string | null
  avatarUrl: string | null
  isActive: boolean
  schedules: Schedule[]
}

export interface Schedule {
  id: string
  professionalId: string
  dayOfWeek: string
  startTime: string
  endTime: string
  isActive: boolean
}

export interface TimeSlot {
  startTime: string
  endTime: string
  available: boolean
}

export interface Appointment {
  id: string
  professionalId: string
  serviceId: string
  date: string
  startTime: string
  endTime: string
  clientName: string
  clientEmail: string
  clientPhone: string
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'NO_SHOW'
  notes: string | null
  cancelToken: string
  cancelledAt: string | null
  cancelReason: string | null
  service: Service
  professional: Professional
}

export interface BlockedSlot {
  id: string
  professionalId: string
  date: string
  startTime: string | null
  endTime: string | null
  reason: string | null
}

// ─── API calls ───────────────────────────────────────────────────────────────

// Auth
export const authApi = {
  login: (email: string, password: string) =>
    api.post<{ token: string; user: { id: string; name: string; email: string; role: string } }>('/auth/login', { email, password }),
  me: () => api.get('/auth/me'),
}

// Serviços (público)
export const servicesApi = {
  list: () => api.get<Service[]>('/services?active=true'),
  listAll: () => api.get<Service[]>('/services'),
  get: (id: string) => api.get<Service>(`/services/${id}`),
  create: (data: Partial<Service>) => api.post<Service>('/admin/services', data),
  update: (id: string, data: Partial<Service>) => api.put<Service>(`/admin/services/${id}`, data),
  delete: (id: string) => api.delete(`/admin/services/${id}`),
}

// Profissionais
export const professionalsApi = {
  list: () => api.get<Professional[]>('/professionals'),
  get: (id: string) => api.get<Professional>(`/professionals/${id}`),
  create: (data: Partial<Professional>) => api.post<Professional>('/admin/professionals', data),
  update: (id: string, data: Partial<Professional>) => api.put<Professional>(`/admin/professionals/${id}`, data),
  delete: (id: string) => api.delete(`/admin/professionals/${id}`),
}

// Horários
export const schedulesApi = {
  list: (profId: string) => api.get<Schedule[]>(`/admin/professionals/${profId}/schedules`),
  upsert: (profId: string, data: Partial<Schedule>[]) =>
    api.put<Schedule[]>(`/admin/professionals/${profId}/schedules`, data),
}

// Bloqueios
export const blockedSlotsApi = {
  list: (params?: { professionalId?: string; month?: string }) =>
    api.get<BlockedSlot[]>('/admin/blocked-slots', { params }),
  create: (data: Partial<BlockedSlot>) => api.post<BlockedSlot>('/admin/blocked-slots', data),
  delete: (id: string) => api.delete(`/admin/blocked-slots/${id}`),
}

// Slots disponíveis
export const slotsApi = {
  get: (professionalId: string, serviceId: string, date: string) =>
    api.get<{ date: string; slots: TimeSlot[] }>('/slots', {
      params: { professionalId, serviceId, date },
    }),
}

// Agendamentos
export const appointmentsApi = {
  create: (data: {
    professionalId: string
    serviceId: string
    date: string
    startTime: string
    clientName: string
    clientEmail: string
    clientPhone: string
    notes?: string
  }) => api.post<Appointment>('/appointments', data),

  getByToken: (token: string) => api.get<Appointment>(`/appointments/cancel/${token}`),
  cancelByToken: (token: string, reason?: string) =>
    api.post(`/appointments/cancel/${token}`, { reason }),
  rescheduleByToken: (token: string, date: string, startTime: string) =>
    api.post<Appointment>(`/appointments/reschedule/${token}`, { date, startTime }),

  // Admin
  list: (params?: { date?: string; status?: string; professionalId?: string; page?: number; limit?: number }) =>
    api.get<{ data: Appointment[]; total: number; page: number; limit: number }>('/admin/appointments', { params }),
  updateStatus: (id: string, status: string) =>
    api.patch<Appointment>(`/admin/appointments/${id}/status`, { status }),
}

// Dashboard
export const dashboardApi = {
  get: (date?: string) => api.get('/admin/dashboard', { params: { date } }),
}
