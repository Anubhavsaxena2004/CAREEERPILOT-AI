import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Briefcase, UserCheck } from 'lucide-react';

import { Alert, Badge, Button, Card } from '../components/UI';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage } from '../services/api';

const SHOW_DEMO_MODE =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO_MODE === 'true';


export default function LoginSignupPage({ initialMode = 'login' }) {
  const { isAuthenticated, login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await register(name, email, password);
        navigate('/onboarding');
      } else {
        await login(email, password);
        navigate('/dashboard');
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Authentication failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F8F8] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md mb-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777777] hover:text-[#245C28] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
        </Link>
      </div>
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center mb-6">
        <div className="mx-auto w-11 h-11 rounded-[12px] bg-[#080808] flex items-center justify-center text-[#B4F87C]">
          <Briefcase className="w-5 h-5" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-[#080808] tracking-tight">
          CareerPilot AI
        </h1>
        <p className="mt-1 text-sm text-[#777777]">
          {mode === 'login'
            ? 'Sign in to your autonomous career workspace'
            : 'Create your student account to get started'}
        </p>
      </div>

      <Card className="sm:mx-auto sm:w-full sm:max-w-md p-6 sm:p-8">
        <div className="flex rounded-[12px] bg-[#F8F8F8] border border-[#EEEEEE] p-1 mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex-1 py-1.5 text-sm font-semibold rounded-[10px] transition-colors ${
              mode === 'login' ? 'bg-white text-[#080808] border border-[#EEEEEE]' : 'text-[#777777]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`flex-1 py-1.5 text-sm font-semibold rounded-[10px] transition-colors ${
              mode === 'signup' ? 'bg-white text-[#080808] border border-[#EEEEEE]' : 'text-[#777777]'
            }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <Alert type="error" className="mb-4">
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-[#080808] mb-1">
                Full Name
              </label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Student"
                className="w-full rounded-[12px] border border-[#E5E5E5] px-3 py-2 text-sm text-[#080808] focus:border-[#080808] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-[#080808] mb-1">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@university.edu"
              className="w-full rounded-[12px] border border-[#E5E5E5] px-3 py-2 text-sm text-[#080808] focus:border-[#080808] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-[#080808] mb-1">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full rounded-[12px] border border-[#E5E5E5] px-3 py-2 text-sm text-[#080808] focus:border-[#080808] focus:outline-none"
            />
          </div>

          <Button type="submit" disabled={submitting} className="w-full mt-2">
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </Button>
        </form>

        {SHOW_DEMO_MODE && mode === 'login' && (
          <div className="mt-6 pt-5 border-t border-[#EEEEEE]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#777777]">
                Demo Mode
              </span>
              <Badge tone="emerald">Local Evaluation</Badge>
            </div>
            <div className="rounded-[12px] bg-[#F8F8F8] border border-[#EEEEEE] p-3 text-xs text-[#777777] space-y-1 mb-3">
              <p>
                <span className="font-medium text-[#080808]">Email:</span> demo@careerpilot.ai
              </p>
              <p>
                <span className="font-medium text-[#080808]">Password:</span> Demo@12345
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={() => {
                setEmail('demo@careerpilot.ai');
                setPassword('Demo@12345');
                setError('');
              }}
            >
              <UserCheck className="w-4 h-4 text-[#245C28]" />
              Try Demo Account
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
