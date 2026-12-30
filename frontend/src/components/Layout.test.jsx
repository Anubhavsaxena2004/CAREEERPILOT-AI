import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { applicationService, outreachService } from '../services/api';
import Layout from './Layout';

const mockLogout = vi.fn();

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { name: 'Alex Student', email: 'alex@university.edu' },
    logout: mockLogout,
  }),
}));

vi.mock('../services/api', async (importOriginal) => ({
  ...(await importOriginal()),
  outreachService: { list: vi.fn() },
  applicationService: { list: vi.fn() },
}));

function renderLayout(initialRoute = '/dashboard') {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<div>Dashboard View</div>} />
          <Route path="/opportunities" element={<div>Opportunities View</div>} />
          <Route path="/applications" element={<div>Applications View</div>} />
          <Route path="/approvals" element={<div>Approvals View</div>} />
          <Route path="/profile" element={<div>Profile View</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('Layout App Shell', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1440 });
    outreachService.list.mockResolvedValue({ results: [] });
    applicationService.list.mockResolvedValue({ results: [] });
  });

  it('renders grouped destinations, hides zero approvals badge, and marks active page', async () => {
    renderLayout('/dashboard');

    expect(screen.getByText('JOB SEARCH')).toBeInTheDocument();
    expect(screen.getByText('REVIEW')).toBeInTheDocument();
    expect(screen.getByText('YOU')).toBeInTheDocument();

    const dashboardLink = screen.getByRole('link', { name: 'Dashboard' });
    expect(dashboardLink).toHaveAttribute('aria-current', 'page');

    await waitFor(() => {
      expect(outreachService.list).toHaveBeenCalled();
    });
    expect(screen.queryByLabelText(/pending approvals/i)).not.toBeInTheDocument();
  });

  it('shows pending approvals badge when drafts or ready applications exist', async () => {
    outreachService.list.mockResolvedValue({
      results: [
        { id: 1, status: 'pending_approval' },
        { id: 2, status: 'approved' },
      ],
    });
    applicationService.list.mockResolvedValue({
      results: [{ id: 10, status: 'ready_for_review' }],
    });

    renderLayout('/dashboard');

    const badges = await screen.findAllByLabelText('2 pending approvals');
    expect(badges.length).toBeGreaterThanOrEqual(1);
    expect(badges[0]).toHaveTextContent('2');
  });

  it('collapses sidebar to 72px icon rail with tooltips and persists choice', async () => {
    renderLayout('/dashboard');

    const collapseBtn = screen.getByRole('button', { name: 'Collapse sidebar' });
    fireEvent.click(collapseBtn);

    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
    expect(localStorage.getItem('careerpilot_sidebar_collapsed')).toBe('true');

    const tooltips = screen.getAllByRole('tooltip');
    expect(tooltips.some((t) => t.textContent === 'Approvals')).toBe(true);
  });

  it('opens account menu and triggers sign out', async () => {
    renderLayout('/dashboard');

    fireEvent.click(screen.getByRole('button', { name: 'Account menu' }));
    const menu = screen.getByRole('menu', { name: 'Account options' });
    expect(menu).toBeInTheDocument();

    fireEvent.click(screen.getByRole('menuitem', { name: /sign out/i }));
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
