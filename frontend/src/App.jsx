// src/App.jsx
import { Routes, Route } from 'react-router-dom';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';

import DashboardPage from './pages/DashboardPage';
import ProtectedRoute from './components/auth/ProtectedRoute'


import ActivityPage from './pages/ActivityPage'; 
import VerificationPage from './pages/VerificationPage';
import TeamManagementPage from './pages/TeamManagementPage';
import PricingPage from './pages/PricingPage';
import { Toaster } from 'sonner';
function App() {
  return (
    <> {/* 2. Wrap everything in a fragment */}

    <Routes>
      <Route path="/" element={<VerificationPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify" element={<VerificationPage />} />
      <Route path="/pricing" element={<PricingPage />} />
       {/* Protected Route */}
      <Route 
        path="/dashboard" 
        element={
          // 2. Wrap the DashboardPage with ProtectedRoute
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        } 
      />
      <Route path="/team" element={<ProtectedRoute><TeamManagementPage /></ProtectedRoute>} /> 
      <Route path="/activity" element={<ProtectedRoute><ActivityPage /></ProtectedRoute>} /> 
    </Routes>
    <Toaster richColors /> {/* 3. Add the Toaster component here */}
    </>
  )
}

export default App