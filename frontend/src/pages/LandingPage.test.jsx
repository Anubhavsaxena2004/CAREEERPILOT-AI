import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from '../App';

describe('LandingPage', () => {
  it('renders at root / with problem overview, workflow stages, and Get Started CTAs', async () => {
    window.history.pushState({}, '', '/');
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        /Stop juggling job tabs/i
      );
    });

    expect(screen.getByText(/The Problem We Solve/i)).toBeInTheDocument();
    expect(screen.getByText(/Parse your resume into a reusable profile/i)).toBeInTheDocument();
    expect(screen.getByText(/Discover roles & compute evidence-based matches/i)).toBeInTheDocument();

    const getStartedLinks = screen.getAllByRole('link', { name: /Get Started/i });
    expect(getStartedLinks.length).toBeGreaterThanOrEqual(2);
    getStartedLinks.forEach((link) => {
      expect(link).toHaveAttribute('href', '/signup');
    });

    const signInLinks = screen.getAllByRole('link', { name: /Sign In/i });
    expect(signInLinks[0]).toHaveAttribute('href', '/login');
  });
});
