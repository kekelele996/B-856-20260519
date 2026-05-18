import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './stores/authStore'
import Layout from './components/Layout'
import ErrorBoundary from './components/ErrorBoundary'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Vehicles from './pages/Vehicles'
import Drivers from './pages/Drivers'
import Dispatch from './pages/Dispatch'
import Expenses from './pages/Expenses'
import Fueling from './pages/Fueling'
import VehicleRequest from './pages/VehicleRequest'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token } = useAuthStore()
  if (!token) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

function App() {
  return (
    <ErrorBoundary>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="vehicles" element={<Vehicles />} />
          <Route path="drivers" element={<Drivers />} />
          <Route path="vehicle-requests" element={<VehicleRequest />} />
          <Route path="dispatch" element={<Dispatch />} />
          <Route path="expenses" element={<Expenses />} />
          <Route path="fueling" element={<Fueling />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  )
}

export default App

