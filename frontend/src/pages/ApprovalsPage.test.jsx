import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { applicationService, opportunityService, outreachService } from '../services/api';
import ApprovalsPage from './ApprovalsPage';

vi.mock('../services/api', async (importOriginal) => ({
  ...(await importOriginal()),
  outreachService: { list: vi.fn(), generate: vi.fn(), approve: vi.fn() },
  applicationService: { list: vi.fn(), autofill: vi.fn() },
  opportunityService: { list: vi.fn() },
}));

describe('ApprovalsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    outreachService.list.mockResolvedValue({
      results: [
        {
          id: 5,
          company_name: 'Stripe',
          subject: 'Application follow-up',
          body: 'Hello Stripe engineering team,\nI built CareerPilot AI...',
          contacts: [{ name: 'Jane Doe', position: 'Recruiter', email: 'jane@stripe.com' }],
          status: 'pending_approval',
        },
      ],
    });
    outreachService.approve.mockResolvedValue({ id: 5, status: 'approved' });
    applicationService.list.mockResolvedValue({ results: [] });
    opportunityService.list.mockResolvedValue({ results: [] });
  });

  it('shows recipient, subject, full body, attachments, and Approve/Edit/Reject without Approve all', async () => {
    render(
      <MemoryRouter>
        <ApprovalsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Stripe')).toBeInTheDocument();
    expect(screen.getByText(/jane@stripe\.com/i)).toBeInTheDocument();
    expect(screen.getByText(/Subject: Application follow-up/i)).toBeInTheDocument();
    expect(screen.getByText(/Attachments:/i)).toBeInTheDocument();
    expect(screen.queryByText(/Approve all/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    const subjectInput = screen.getByDisplayValue('Application follow-up');
    fireEvent.change(subjectInput, { target: { value: 'Updated Subject' } });

    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));

    await waitFor(() => {
      expect(outreachService.approve).toHaveBeenCalledWith(
        expect.objectContaining({
          draft_id: 5,
          action: 'approve',
          subject: 'Updated Subject',
        })
      );
    });
  });

  it('switches to Autofill tab', async () => {
    render(
      <MemoryRouter>
        <ApprovalsPage />
      </MemoryRouter>
    );

    await screen.findByText('Stripe');
    fireEvent.click(screen.getByRole('tab', { name: /Autofill/i }));

    expect(await screen.findByRole('button', { name: /prepare autofill/i })).toBeInTheDocument();
  });
});
