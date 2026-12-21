import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { profileService } from '../services/api';
import CandidateProfilePage from './CandidateProfilePage';

vi.mock('../services/api', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    profileService: {
      get: vi.fn(),
      update: vi.fn(),
    },
  };
});

const MOCK_PROFILE = {
  user_name: 'Hardik Talwar',
  user_email: 'demo@careerpilot.ai',
  skills: ['Python', 'Django', 'React.js'],
  preferred_roles: ['Full Stack Developer Intern'],
  preferred_location: 'Remote / India',
  education: [
    {
      degree: 'B.Tech Computer Science and Engineering (AI)',
      institution: 'BBDU',
      year: '2029',
      cgpa: '7.0',
    },
  ],
  experience: [
    {
      role: 'Social Media Intern',
      organization: 'Digital Growth Studio',
      start_date: 'May 2025',
      end_date: 'Aug 2025',
      description: 'Managed content and analytics.',
      responsibilities: ['Created weekly analytics reports'],
    },
  ],
  projects: [
    {
      name: 'CareerPilot AI',
      summary: 'Autonomous career execution platform.',
      technologies: ['Python', 'Django', 'React.js'],
      github_url: 'https://github.com/example/careerpilot',
    },
  ],
};

describe('CandidateProfilePage structured UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    profileService.get.mockResolvedValue(MOCK_PROFILE);
    profileService.update.mockImplementation(async (payload) => ({
      ...MOCK_PROFILE,
      ...payload,
    }));
  });

  it('renders structured cards and tags without raw JSON textareas', async () => {
    render(<CandidateProfilePage />);

    await waitFor(() => {
      expect(screen.getByText('B.Tech Computer Science and Engineering (AI)')).toBeInTheDocument();
    });

    expect(screen.getByText('BBDU')).toBeInTheDocument();
    expect(screen.getByText('Social Media Intern')).toBeInTheDocument();
    expect(screen.getByText('CareerPilot AI')).toBeInTheDocument();
    expect(screen.queryByText(/JSON array/i)).not.toBeInTheDocument();
  });

  it('allows adding education and saving structured JSON back to backend', async () => {
    render(<CandidateProfilePage />);

    await waitFor(() => {
      expect(screen.getByText('Add Education')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Add Education'));
    fireEvent.change(screen.getByPlaceholderText('B.Tech Computer Science and Engineering (AI)'), {
      target: { value: 'High School Diploma' },
    });
    fireEvent.change(screen.getByPlaceholderText('e.g. BBDU'), {
      target: { value: 'City Public School' },
    });
    fireEvent.click(screen.getByText('Save Education'));

    expect(screen.getByText('High School Diploma')).toBeInTheDocument();

    const saveButtons = screen.getAllByText('Save Changes');
    fireEvent.click(saveButtons[0]);

    await waitFor(() => {
      expect(profileService.update).toHaveBeenCalledTimes(1);
    });

    const sentPayload = profileService.update.mock.calls[0][0];
    expect(sentPayload.education).toHaveLength(2);
    expect(sentPayload.education[1]).toEqual({
      degree: 'High School Diploma',
      institution: 'City Public School',
    });
  });

  it('allows cancelling unsaved deletions', async () => {
    render(<CandidateProfilePage />);

    await waitFor(() => {
      expect(screen.getByLabelText('Delete B.Tech Computer Science and Engineering (AI)')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText('Delete B.Tech Computer Science and Engineering (AI)'));
    expect(
      screen.queryByText('B.Tech Computer Science and Engineering (AI)')
    ).not.toBeInTheDocument();

    const cancelButtons = screen.getAllByText('Cancel');
    fireEvent.click(cancelButtons[0]);

    expect(
      screen.getByText('B.Tech Computer Science and Engineering (AI)')
    ).toBeInTheDocument();
    expect(profileService.update).not.toHaveBeenCalled();
  });
});
