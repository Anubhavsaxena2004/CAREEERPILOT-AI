import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  agentService,
  applicationService,
  opportunityService,
  outreachService,
  profileService,
} from '../services/api';
import DashboardPage from './DashboardPage';

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { name: 'Alex Student', email: 'alex@university.edu' },
  }),
}));

vi.mock('../services/api', async (importOriginal) => ({
  ...(await importOriginal()),
  profileService: { get: vi.fn() },
  opportunityService: { list: vi.fn(), getSavedMatches: vi.fn(), match: vi.fn() },
  outreachService: { list: vi.fn() },
  applicationService: { list: vi.fn() },
  agentService: { logs: vi.fn() },
}));

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows new-user checklist and Discover Opportunities CTA before data exists', async () => {
    profileService.get.mockResolvedValue({
      skills: [],
      preferred_roles: [],
      preferred_location: '',
      education: [],
      experience: [],
      projects: [],
    });
    opportunityService.list.mockResolvedValue({ count: 0, results: [] });
    opportunityService.getSavedMatches.mockResolvedValue({ matches: [] });
    outreachService.list.mockResolvedValue({ results: [] });
    applicationService.list.mockResolvedValue({ results: [] });
    agentService.logs.mockResolvedValue({ results: [] });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Get your first matches')).toBeInTheDocument();
    expect(screen.getByText('0 of 3 setup steps complete')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Discover Opportunities/i })).toHaveAttribute(
      'href',
      '/opportunities'
    );
    expect(screen.queryByText('Needs your approval')).not.toBeInTheDocument();
  });

  it('shows approvals queue, top gradient matches, expandable agent activity, and pipeline links', async () => {
    profileService.get.mockResolvedValue({
      skills: ['Python', 'React'],
      preferred_roles: ['Backend Engineer'],
      preferred_location: 'Remote',
      education: [],
      experience: [],
      projects: [],
    });
    opportunityService.list.mockResolvedValue({ count: 4, results: [] });
    opportunityService.getSavedMatches.mockResolvedValue({
      matches: [
        {
          id: 1,
          score: 88,
          matching_skills: ['Python'],
          missing_skills: [],
          explanation: 'Strong backend overlap.',
          opportunity: {
            id: 42,
            role: 'Backend Intern',
            location: 'Remote',
            work_mode: 'Remote',
            is_sample: true,
            company: { name: 'Acme' },
          },
        },
      ],
    });
    outreachService.list.mockResolvedValue({
      results: [
        {
          id: 7,
          company_name: 'Acme',
          subject: 'Backend Intern Inquiry',
          body: 'Hi Acme team...',
          status: 'pending_approval',
        },
      ],
    });
    applicationService.list.mockResolvedValue({
      results: [{ id: 9, status: 'interview', opportunity: 42, opportunity_detail: {} }],
    });
    agentService.logs.mockResolvedValue({
      results: [
        {
          id: 11,
          agent_name: 'matching_service',
          status: 'completed',
          output_data: { matched_count: 4 },
          created_at: '2026-12-30T10:00:00Z',
        },
      ],
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Needs your approval')).toBeInTheDocument();
    expect(screen.getByText('Backend Intern Inquiry')).toBeInTheDocument();
    expect(screen.getByText('Backend Intern')).toBeInTheDocument();
    expect(screen.getByText('88% Match')).toBeInTheDocument();
    expect(screen.queryByText('Illustrative demo score')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /why/i }));
    expect(screen.getByText(/Evaluated 4 opportunity record/i)).toBeInTheDocument();

    const interviewLink = screen.getByRole('link', { name: /Interview/i });
    expect(interviewLink).toHaveAttribute('href', '/applications?status=interview');
  });
});
