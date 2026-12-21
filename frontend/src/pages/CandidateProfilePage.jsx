import { useEffect, useState } from 'react';

import { Alert, Badge, Button, Card, LoadingSpinner, PageHeader } from '../components/UI';
import { extractErrorMessage, profileService } from '../services/api';

function toCsv(list) {
  return Array.isArray(list) ? list.join(', ') : '';
}

function fromCsv(str) {
  return str
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function CandidateProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [rolesText, setRolesText] = useState('');
  const [preferredLocation, setPreferredLocation] = useState('');
  const [educationText, setEducationText] = useState('[]');
  const [experienceText, setExperienceText] = useState('[]');
  const [projectsText, setProjectsText] = useState('[]');

  useEffect(() => {
    let active = true;
    profileService
      .get()
      .then((data) => {
        if (!active) return;
        setUserName(data.user_name || '');
        setUserEmail(data.user_email || '');
        setSkillsText(toCsv(data.skills));
        setRolesText(toCsv(data.preferred_roles));
        setPreferredLocation(data.preferred_location || '');
        setEducationText(JSON.stringify(data.education || [], null, 2));
        setExperienceText(JSON.stringify(data.experience || [], null, 2));
        setProjectsText(JSON.stringify(data.projects || [], null, 2));
      })
      .catch((err) => active && setError(extractErrorMessage(err, 'Failed to load profile.')))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    let education;
    let experience;
    let projects;
    try {
      education = JSON.parse(educationText || '[]');
      experience = JSON.parse(experienceText || '[]');
      projects = JSON.parse(projectsText || '[]');
      if (!Array.isArray(education) || !Array.isArray(experience) || !Array.isArray(projects)) {
        throw new Error('Education, experience, and projects must be JSON arrays.');
      }
    } catch (parseErr) {
      setError(parseErr.message);
      return;
    }

    setSaving(true);
    try {
      await profileService.update({
        skills: fromCsv(skillsText),
        preferred_roles: fromCsv(rolesText),
        preferred_location: preferredLocation.trim(),
        education,
        experience,
        projects,
      });
      setSuccess('Candidate profile updated.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading candidate profile..." />;

  return (
    <div>
      <PageHeader
        title="Candidate Profile"
        description="Maintain your reusable profile used for opportunity matching and outreach."
      />

      {error && (
        <Alert type="error" className="mb-4">
          {error}
        </Alert>
      )}
      {success && (
        <Alert type="success" className="mb-4">
          {success}
        </Alert>
      )}

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{userName}</h2>
            <p className="text-xs text-slate-500">{userEmail}</p>
          </div>
          <Badge tone="indigo">Reusable Profile</Badge>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Skills (comma-separated)
              </label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="Python, Django, React, SQL"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Preferred Roles (comma-separated)
              </label>
              <input
                type="text"
                value={rolesText}
                onChange={(e) => setRolesText(e.target.value)}
                placeholder="Backend Intern, Full-Stack Intern"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Preferred Location
            </label>
            <input
              type="text"
              value={preferredLocation}
              onChange={(e) => setPreferredLocation(e.target.value)}
              placeholder="Remote, San Francisco, New York"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Education (JSON array)
              </label>
              <textarea
                rows={5}
                value={educationText}
                onChange={(e) => setEducationText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Experience (JSON array)
              </label>
              <textarea
                rows={5}
                value={experienceText}
                onChange={(e) => setExperienceText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Projects (JSON array)
              </label>
              <textarea
                rows={5}
                value={projectsText}
                onChange={(e) => setProjectsText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Profile'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
