import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { applicationService, opportunityService } from '../services/api';
import ApplicationAutofillPage from './ApplicationAutofillPage';

vi.mock('../services/api', async (importOriginal) => ({
  ...(await importOriginal()),
  applicationService: { autofill: vi.fn() },
  opportunityService: { list: vi.fn() },
}));

const FORM_URL = 'https://boards.greenhouse.io/acme/jobs/42';

function autofillResult({ applicationUrl = FORM_URL, ...autofill } = {}) {
  return {
    application: {
      status: 'ready_for_review',
      opportunity_detail: { application_url: applicationUrl },
    },
    autofill: {
      application_url: FORM_URL,
      job_open: true,
      field_mapping: { full_name: 'Alex Student', email: 'alex@example.com', skills: ['Python'] },
      form_fields: [
        { label: 'Email', required: true, status: 'filled', value: 'alex@example.com', options: [] },
        { label: 'Need a visa?', required: true, status: 'needs_answer', value: '', options: ['Yes', 'No'] },
      ],
      notes: [],
      ...autofill,
    },
  };
}

async function prepare(result) {
  applicationService.autofill.mockResolvedValue(result);
  render(<ApplicationAutofillPage />);
  fireEvent.click(await screen.findByRole('button', { name: /prepare autofill/i }));
  await screen.findByText('Mapped Application Fields');
}

describe('ApplicationAutofillPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    opportunityService.list.mockResolvedValue({
      results: [
        { id: 1, role: 'Backend Intern', company: { name: 'Acme' } },
        { id: 2, role: 'Data Intern', company: { name: 'Beta' } },
      ],
    });
  });

  it('shows which form questions still need the user and links to the form', async () => {
    await prepare(autofillResult());

    expect(screen.getByText('Need a visa? *')).toBeInTheDocument();
    expect(screen.getByText('Yes / No')).toBeInTheDocument();
    expect(screen.getByText('Needs your answer')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /open application page/i })).toHaveAttribute('href', FORM_URL);
  });

  it('clears the previous form when another opportunity is selected', async () => {
    await prepare(autofillResult());
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '2' } });

    expect(screen.queryByText('Need a visa? *')).not.toBeInTheDocument();
  });

  it('explains a closed job and hides the link when the opportunity has none', async () => {
    await prepare(
      autofillResult({
        applicationUrl: '',
        job_open: false,
        form_fields: [],
        notes: ['Greenhouse no longer lists this job.'],
      })
    );

    expect(screen.getByText('Greenhouse no longer lists this job.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /open application page/i })).not.toBeInTheDocument();
  });
});
