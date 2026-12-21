import { useCallback, useEffect, useState } from 'react';
import { Save, UserCircle } from 'lucide-react';

import EducationSection from '../components/profile/EducationSection';
import ExperienceSection from '../components/profile/ExperienceSection';
import ProjectsSection from '../components/profile/ProjectsSection';
import SkillsSection from '../components/profile/SkillsSection';
import {
  normalizeEducationList,
  normalizeExperienceList,
  normalizeProjectsList,
  serializeEducationList,
  serializeExperienceList,
  serializeProjectsList,
} from '../components/profile/profileAdapters';
import { Alert, Badge, Button, Card, LoadingSpinner, PageHeader } from '../components/UI';
import { extractErrorMessage, profileService } from '../services/api';

function buildDraftFromResponse(data) {
  return {
    userName: data.user_name || '',
    userEmail: data.user_email || '',
    skills: Array.isArray(data.skills) ? data.skills.filter(Boolean) : [],
    preferredRoles: Array.isArray(data.preferred_roles)
      ? data.preferred_roles.filter(Boolean)
      : [],
    preferredLocation: data.preferred_location || '',
    education: normalizeEducationList(data.education),
    experience: normalizeExperienceList(data.experience),
    projects: normalizeProjectsList(data.projects),
  };
}

export default function CandidateProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [savedSnapshot, setSavedSnapshot] = useState(null);
  const [draft, setDraft] = useState(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await profileService.get();
      const normalized = buildDraftFromResponse(data);
      setSavedSnapshot(normalized);
      setDraft(normalized);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load candidate profile.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const isDirty =
    draft && savedSnapshot && JSON.stringify(draft) !== JSON.stringify(savedSnapshot);

  const handleSaveChanges = async () => {
    if (!draft) return;
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const payload = {
        skills: draft.skills,
        preferred_roles: draft.preferredRoles,
        preferred_location: draft.preferredLocation.trim(),
        education: serializeEducationList(draft.education),
        experience: serializeExperienceList(draft.experience),
        projects: serializeProjectsList(draft.projects),
      };
      const updated = await profileService.update(payload);
      const normalized = buildDraftFromResponse(updated);
      setSavedSnapshot(normalized);
      setDraft(normalized);
      setSuccess('Candidate profile saved successfully.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save candidate profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (!savedSnapshot) return;
    setDraft(savedSnapshot);
    setError('');
    setSuccess('');
  };

  if (loading) return <LoadingSpinner label="Loading candidate profile..." />;
  if (!draft) {
    return (
      <Alert type="error">{error || 'Unable to load candidate profile.'}</Alert>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Candidate Profile"
        description="Manage your structured profile used for opportunity matching, outreach, and autofill."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isDirty && <Badge tone="amber">Unsaved Changes</Badge>}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={!isDirty || saving}
              onClick={handleCancel}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!isDirty || saving}
              onClick={handleSaveChanges}
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        }
      />

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      <Card className="p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <UserCircle className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">{draft.userName || 'Student'}</h2>
            <p className="text-xs text-slate-500">{draft.userEmail}</p>
          </div>
        </div>
        <Badge tone="indigo">Reusable Profile</Badge>
      </Card>

      <SkillsSection
        skills={draft.skills}
        onSkillsChange={(skills) => setDraft({ ...draft, skills })}
        preferredRoles={draft.preferredRoles}
        onPreferredRolesChange={(preferredRoles) => setDraft({ ...draft, preferredRoles })}
        preferredLocation={draft.preferredLocation}
        onPreferredLocationChange={(preferredLocation) =>
          setDraft({ ...draft, preferredLocation })
        }
      />

      <EducationSection
        items={draft.education}
        onChange={(education) => setDraft({ ...draft, education })}
      />

      <ExperienceSection
        items={draft.experience}
        onChange={(experience) => setDraft({ ...draft, experience })}
      />

      <ProjectsSection
        items={draft.projects}
        onChange={(projects) => setDraft({ ...draft, projects })}
      />

      <div className="flex justify-end gap-2 pt-2">
        <Button
          type="button"
          variant="secondary"
          disabled={!isDirty || saving}
          onClick={handleCancel}
        >
          Cancel
        </Button>
        <Button type="button" disabled={!isDirty || saving} onClick={handleSaveChanges}>
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>
    </div>
  );
}
