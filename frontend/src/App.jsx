import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './hooks/useAuth';
import ApplicationAutofillPage from './pages/ApplicationAutofillPage';
import ApplicationTrackerPage from './pages/ApplicationTrackerPage';
import CandidateProfilePage from './pages/CandidateProfilePage';
import CompanyResearchPage from './pages/CompanyResearchPage';
import DashboardPage from './pages/DashboardPage';
import EmailDraftApprovalPage from './pages/EmailDraftApprovalPage';
import LoginSignupPage from './pages/LoginSignupPage';
import MatchExplanationPage from './pages/MatchExplanationPage';
import OnboardingPage from './pages/OnboardingPage';
import OpportunityDetailsPage from './pages/OpportunityDetailsPage';
import OpportunityListingPage from './pages/OpportunityListingPage';
import ResumeUploadPage from './pages/ResumeUploadPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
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
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="/resume" element={<ResumeUploadPage />} />
            <Route path="/profile" element={<CandidateProfilePage />} />
            <Route path="/opportunities" element={<OpportunityListingPage />} />
            <Route path="/opportunities/:id" element={<OpportunityDetailsPage />} />
            <Route path="/matches" element={<MatchExplanationPage />} />
            <Route path="/research" element={<CompanyResearchPage />} />
            <Route path="/outreach" element={<EmailDraftApprovalPage />} />
            <Route path="/autofill" element={<ApplicationAutofillPage />} />
            <Route path="/applications" element={<ApplicationTrackerPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
