import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import './App.css';

// Components
import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './components/Home';
import TalentManagement from './components/TalentManagement';
import ContractManagement from './components/ContractManagement';
import AttendanceManagement from './components/AttendanceManagement';
import FinanceManagement from './components/FinanceManagement';
import ScheduleManagement from './components/ScheduleManagement';
import PayrollDashboard from './components/PayrollDashboard';
import PayslipViewer from './components/PayslipViewer';
import SHUDashboard from './components/SHUDashboard';
import DiamondTracker from './components/DiamondTracker';
import AffiliateManager from './components/AffiliateManager';
import RevenueReport from './components/RevenueReport';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import ReportDashboard from './components/ReportDashboard';
import ErrorBoundary from './components/ErrorBoundary';

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Router>
          <div className="App">
            <Routes>
            {/* Public routes */}
            <Route path="/login" element={<LoginPage />} />
            
            {/* Protected routes */}
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/talents" 
              element={
                <ProtectedRoute>
                  <TalentManagement />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/contracts" 
              element={
                <ProtectedRoute>
                  <ContractManagement />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/attendance" 
              element={
                <ProtectedRoute>
                  <AttendanceManagement />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/finance" 
              element={
                <ProtectedRoute>
                  <FinanceManagement />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/schedules" 
              element={
                <ProtectedRoute>
                  <ScheduleManagement />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/payroll" 
              element={
                <ProtectedRoute>
                  <PayrollDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/payroll/:payrollId/payslip" 
              element={
                <ProtectedRoute>
                  <PayslipViewer />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/shu" 
              element={
                <ProtectedRoute>
                  <SHUDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/diamond-tracker" 
              element={
                <ProtectedRoute>
                  <DiamondTracker />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/affiliate-manager" 
              element={
                <ProtectedRoute>
                  <AffiliateManager />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/revenue-report" 
              element={
                <ProtectedRoute>
                  <RevenueReport />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/analytics" 
              element={
                <ProtectedRoute>
                  <AnalyticsDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/reports" 
              element={
                <ProtectedRoute>
                  <ReportDashboard />
                </ProtectedRoute>
              } 
            />
            
            {/* Home route - redirect based on auth status */}
            <Route path="/" element={<Home />} />
            
            {/* Catch all route */}
            <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;