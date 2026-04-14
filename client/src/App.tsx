import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { PrivateRoute } from './components/PrivateRoute'

// Páginas públicas
import BookingPage from './pages/public/BookingPage'
import BookingSuccessPage from './pages/public/BookingSuccessPage'
import CancelPage from './pages/public/CancelPage'
import ReschedulePage from './pages/public/ReschedulePage'

// Páginas admin
import LoginPage from './pages/admin/LoginPage'
import DashboardPage from './pages/admin/DashboardPage'
import AppointmentsPage from './pages/admin/AppointmentsPage'
import ServicesPage from './pages/admin/ServicesPage'
import ProfessionalsPage from './pages/admin/ProfessionalsPage'
import SchedulesPage from './pages/admin/SchedulesPage'
import BlockedSlotsPage from './pages/admin/BlockedSlotsPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Público */}
          <Route path="/" element={<BookingPage />} />
          <Route path="/sucesso" element={<BookingSuccessPage />} />
          <Route path="/cancelar/:token" element={<CancelPage />} />
          <Route path="/reagendar/:token" element={<ReschedulePage />} />

          {/* Admin */}
          <Route path="/admin/login" element={<LoginPage />} />
          <Route element={<PrivateRoute />}>
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin/dashboard" element={<DashboardPage />} />
            <Route path="/admin/agendamentos" element={<AppointmentsPage />} />
            <Route path="/admin/servicos" element={<ServicesPage />} />
            <Route path="/admin/profissionais" element={<ProfessionalsPage />} />
            <Route path="/admin/profissionais/:id/horarios" element={<SchedulesPage />} />
            <Route path="/admin/bloqueios" element={<BlockedSlotsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
