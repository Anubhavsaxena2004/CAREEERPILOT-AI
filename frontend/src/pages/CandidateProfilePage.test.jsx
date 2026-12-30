import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { profileService, resumeService } from '../services/api';
import CandidateProfilePage from './CandidateProfilePage';

vi.mock('../services/api', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    profileService: {
      get: vi.fn(),
      update: vi.fn(),
    },
    resumeService: {
      upload: vi.fn(),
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
    render(
      <MemoryRouter>
        <CandidateProfilePage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('B.Tech Computer Science and Engineering (AI)')).toBeInTheDocument();
    });

    expect(screen.getByText('BBDU')).toBeInTheDocument();
    expect(screen.getByText('Social Media Intern')).toBeInTheDocument();
    expect(screen.getByText('CareerPilot AI')).toBeInTheDocument();
    expect(screen.queryByText(/JSON array/i)).not.toBeInTheDocument();
  });

  it('allows adding education and saving structured JSON back to backend', async () => {
    render(
      <MemoryRouter>
        <CandidateProfilePage />
      </MemoryRouter>
    );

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
    render(
      <MemoryRouter>
        <CandidateProfilePage />
      </MemoryRouter>
    );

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

  it('uploads a resume in preview mode, stages field updates, and saves only after user confirmation', async () => {
    resumeService.upload.mockResolvedValue({
      reused: false,
      extracted_text: 'Hardik Talwar\nSkills: Python, FastAPI, Docker',
      extracted_profile: {
        skills: ['Python', 'FastAPI', 'Docker'],
        preferred_roles: ['Backend Engineer'],
        preferred_location: '',
        education: [],
        experience: [],
        projects: [],
        extraction_method: 'heuristic',
        warnings: [],
      },
    });

    render(
      <MemoryRouter>
        <CandidateProfilePage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Create profile through your resume')).toBeInTheDocument();
    });

    const fileInput = screen.getByLabelText('Choose PDF resume');
    const pdfFile = new File(['%PDF-1.4 dummy'], 'resume.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [pdfFile] } });

    fireEvent.click(screen.getByRole('button', { name: /extract & preview updates/i }));

    await waitFor(() => {
      expect(resumeService.upload).toHaveBeenCalledWith(pdfFile, { preview: true });
    });

    expect(await screen.findByText('Resume Extraction Ready for Review')).toBeInTheDocument();
    expect(screen.getByText('Added 2 skills')).toBeInTheDocument();
    expect(screen.getByText('Added 1 preferred role')).toBeInTheDocument();
    expect(screen.getByText('FastAPI')).toBeInTheDocument();
    expect(screen.getByText('Docker')).toBeInTheDocument();

    // Not saved to backend yet until the user confirms
    expect(profileService.update).not.toHaveBeenCalled();

    const confirmButtons = screen.getAllByRole('button', { name: /confirm & save changes/i });
    fireEvent.click(confirmButtons[0]);

    await waitFor(() => {
      expect(profileService.update).toHaveBeenCalledTimes(1);
    });

    const sentPayload = profileService.update.mock.calls[0][0];
    expect(sentPayload.skills).toEqual(['Python', 'Django', 'React.js', 'FastAPI', 'Docker']);
    expect(sentPayload.preferred_roles).toEqual([
      'Full Stack Developer Intern',
      'Backend Engineer',
    ]);
    expect(await screen.findByText('Candidate profile confirmed and saved.')).toBeInTheDocument();
  });

  it('allows discarding staged resume updates before saving', async () => {
    resumeService.upload.mockResolvedValue({
      reused: true,
      extracted_text: 'Skills: GraphQL',
      extracted_profile: {
        skills: ['GraphQL'],
        preferred_roles: [],
        preferred_location: '',
        education: [],
        experience: [],
        projects: [],
        extraction_method: 'heuristic',
        warnings: [],
      },
    });

    render(
      <MemoryRouter>
        <CandidateProfilePage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Choose PDF resume')).toBeInTheDocument();
    });

    const pdfFile = new File(['%PDF-1.4 dummy'], 'resume.pdf', { type: 'application/pdf' });
    fireEvent.change(screen.getByLabelText('Choose PDF resume'), {
      target: { files: [pdfFile] },
    });
    fireEvent.click(screen.getByRole('button', { name: /extract & preview updates/i }));

    expect(await screen.findByText('GraphQL')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /discard resume updates/i }));

    expect(screen.queryByText('GraphQL')).not.toBeInTheDocument();
    expect(profileService.update).not.toHaveBeenCalled();
  });
});
