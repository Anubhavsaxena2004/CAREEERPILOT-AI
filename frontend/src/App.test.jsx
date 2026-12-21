import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from './App';
import { extractErrorMessage } from './services/api';

describe('CareerPilot AI Frontend', () => {
  it('redirects unauthenticated users to the Sign In screen', async () => {
    window.history.pushState({}, '', '/dashboard');
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText('Sign in to your autonomous career workspace')).toBeInTheDocument();
    });
  });

  it('renders Sign Up mode at /signup', async () => {
    window.history.pushState({}, '', '/signup');
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText('Create your student account to get started')).toBeInTheDocument();
      expect(screen.getByLabelText('Full Name')).toBeInTheDocument();
    });
  });

  it('extracts readable API error messages', () => {
    expect(extractErrorMessage({ response: { data: { detail: 'Invalid PDF.' } } })).toBe(
      'Invalid PDF.'
    );
    expect(
      extractErrorMessage({ response: { data: { email: ['Email already exists.'] } } })
    ).toBe('email: Email already exists.');
  });
});
