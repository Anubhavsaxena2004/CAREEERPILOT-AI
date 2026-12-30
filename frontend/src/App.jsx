import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './hooks/useAuth';
import AnswerAcePage from './pages/AnswerAcePage';
import ApplicationTrackerPage from './pages/ApplicationTrackerPage';
import ApprovalsPage from './pages/ApprovalsPage';
import CandidateProfilePage from './pages/CandidateProfilePage';
import DashboardPage from './pages/DashboardPage';
import LandingPage from './pages/LandingPage';
import LoginSignupPage from './pages/LoginSignupPage';
import NetworkNavigatorPage from './pages/NetworkNavigatorPage';
import OpportunityDetailsPage from './pages/OpportunityDetailsPage';
import OpportunityListingPage from './pages/OpportunityListingPage';
import PortfolioPathfinderPage from './pages/PortfolioPathfinderPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginSignupPage initialMode="login" />} />
          <Route path="/signup" element={<LoginSignupPage initialMode="signup" />} />

          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/opportunities" element={<OpportunityListingPage />} />
            <Route path="/opportunities/:id" element={<OpportunityDetailsPage />} />
            <Route path="/applications" element={<ApplicationTrackerPage />} />
            <Route path="/approvals" element={<ApprovalsPage />} />
            <Route path="/pathfinder" element={<PortfolioPathfinderPage />} />
            <Route path="/answerace" element={<AnswerAcePage />} />
            <Route path="/network" element={<NetworkNavigatorPage />} />
            <Route path="/profile" element={<CandidateProfilePage />} />

            {/* Redirects for merged legacy routes */}
            <Route path="/onboarding" element={<Navigate to="/dashboard" replace />} />
            <Route path="/resume" element={<Navigate to="/profile#resume-import" replace />} />
            <Route path="/matches" element={<Navigate to="/opportunities" replace />} />
            <Route path="/research" element={<Navigate to="/opportunities" replace />} />
            <Route path="/outreach" element={<Navigate to="/approvals?tab=outreach" replace />} />
            <Route path="/autofill" element={<Navigate to="/approvals?tab=autofill" replace />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
