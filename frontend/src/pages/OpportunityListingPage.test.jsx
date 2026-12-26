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
});
