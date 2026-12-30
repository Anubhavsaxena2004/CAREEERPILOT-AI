import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { opportunityService } from '../services/api';
import OpportunityListingPage from './OpportunityListingPage';

vi.mock('../services/api', async (importOriginal) => ({
  ...(await importOriginal()),
  opportunityService: { list: vi.fn(), search: vi.fn() },
}));

async function discover(sourceName, response) {
  opportunityService.search.mockResolvedValue(response);
  render(
    <MemoryRouter>
      <OpportunityListingPage />
    </MemoryRouter>
  );
  fireEvent.change(screen.getByPlaceholderText(/location/i), { target: { value: 'India' } });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: sourceName } });
  fireEvent.click(screen.getByRole('button', { name: 'Discover' }));
}

describe('OpportunityListingPage discovery', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    opportunityService.list.mockResolvedValue({ results: [] });
  });

  it('explains why a provider returned nothing', async () => {
    await discover('adzuna', { count: 0, provider_errors: { adzuna: 'Not configured.' } });

    expect(await screen.findByText('adzuna: Not configured.')).toBeInTheDocument();
    expect(screen.queryByText(/discovered and stored/i)).not.toBeInTheDocument();
  });

  it('does not hide new results whose location is worded differently', async () => {
    await discover('jooble', { count: 3, provider_errors: {} });

    expect(await screen.findByText(/stored 3 opportunity record/i)).toBeInTheDocument();
    expect(opportunityService.search).toHaveBeenCalledWith({
      sources: ['jooble'],
      location: 'India',
      limit: 10,
    });
    expect(opportunityService.list).toHaveBeenLastCalledWith({ q: '' });
  });

  it('passes search query as preferred_roles during discovery and matches token stems', async () => {
    opportunityService.list
      .mockResolvedValueOnce({ results: [] })
      .mockResolvedValueOnce({ results: [] })
      .mockResolvedValueOnce({ results: [] });

    opportunityService.search.mockResolvedValue({
      count: 1,
      provider_errors: {},
      opportunities: [
        {
          id: 99,
          role: 'Full Stack Web Developer',
          location: 'Remote',
          description: 'Build modern React and Django web apps.',
          requirements: ['react', 'django'],
          company: { name: 'WebCo' },
        },
      ],
    });

    render(
      <MemoryRouter initialEntries={['/opportunities?q=web%20development']}>
        <OpportunityListingPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'remotive' } });
    fireEvent.click(screen.getByRole('button', { name: 'Discover' }));

    expect(await screen.findByText('Full Stack Web Developer')).toBeInTheDocument();
    expect(opportunityService.search).toHaveBeenCalledWith({
      sources: ['remotive'],
      location: '',
      limit: 10,
      preferred_roles: ['web development'],
    });
  });

  it('uses fuzzy matching to find roles even with spelling mistakes in search query', async () => {
    opportunityService.list.mockImplementation(async (params) => {
      if (params?.q) return { results: [] };
      return {
        results: [
          {
            id: 101,
            role: 'Full Stack Web Developer',
            location: 'Remote',
            description: 'Build web apps with React and Django.',
            requirements: ['react', 'django'],
            company: { name: 'Acme Web' },
          },
          {
            id: 102,
            role: 'Financial Analyst',
            location: 'Mumbai',
            description: 'Excel and accounting reports.',
            requirements: ['excel'],
            company: { name: 'FinCorp' },
          },
        ],
      };
    });

    render(
      <MemoryRouter initialEntries={['/opportunities?q=web%20devlopment']}>
        <OpportunityListingPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Full Stack Web Developer')).toBeInTheDocument();
    expect(screen.queryByText('Financial Analyst')).not.toBeInTheDocument();
  });
});
