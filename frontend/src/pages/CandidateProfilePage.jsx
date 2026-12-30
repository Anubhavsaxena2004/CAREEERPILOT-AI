import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { FileUp, Save, UserCircle } from 'lucide-react';

import EducationSection from '../components/profile/EducationSection';
import ExperienceSection from '../components/profile/ExperienceSection';
import ProfileCompletionCard from '../components/profile/ProfileCompletionCard';
import ProjectsSection from '../components/profile/ProjectsSection';
import ResumeImportSection from '../components/profile/ResumeImportSection';
import SkillsSection from '../components/profile/SkillsSection';
import {
  mergeExtractedProfileIntoDraft,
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

function UpdatedSectionWrapper({ updated, children }) {
  if (!updated) return children;
  return (
    <div className="relative rounded-[16px] ring-2 ring-[#B4F87C] ring-offset-2 ring-offset-[#F8F8F8]">
      <div className="flex items-center justify-end px-4 pt-2 -mb-2">
        <Badge tone="lime">Updated from Resume — Review</Badge>
      </div>
      {children}
    </div>
  );
}

export default function CandidateProfilePage() {
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [savedSnapshot, setSavedSnapshot] = useState(null);
  const [draft, setDraft] = useState(null);

  const [mergeMode, setMergeMode] = useState('merge');
  const [resumeBaseline, setResumeBaseline] = useState(null);
  const [resumeReview, setResumeReview] = useState(null);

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

  useEffect(() => {
    if (!loading && location.hash === '#resume-import') {
      document.getElementById('resume-import')?.scrollIntoView?.({ behavior: 'smooth' });
    }
  }, [loading, location.hash]);

  const isDirty =
    draft && savedSnapshot && JSON.stringify(draft) !== JSON.stringify(savedSnapshot);

  const applyResumeResult = (base, data, mode) => {
    const extractedProfile = data.extracted_profile || {
      skills: [],
      preferred_roles: [],
      preferred_location: '',
      education: [],
      experience: [],
      projects: [],
      extraction_method: 'heuristic',
      warnings: [],
    };
    const { nextDraft, changes, updatedSections } = mergeExtractedProfileIntoDraft(
      base,
      extractedProfile,
      mode
    );
    setDraft(nextDraft);
    setResumeReview({
      reused: Boolean(data.reused),
      extractedText: data.extracted_text || '',
      extractedProfile,
      changes,
      updatedSections,
    });
  };

  const handleResumeExtracted = (data) => {
    if (!draft) return;
    setError('');
    setSuccess('');
    const base = resumeBaseline || draft;
    setResumeBaseline(base);
    applyResumeResult(base, data, mergeMode);
  };

  const handleMergeModeChange = (nextMode) => {
    setMergeMode(nextMode);
    if (resumeReview && resumeBaseline) {
      applyResumeResult(
        resumeBaseline,
        {
          reused: resumeReview.reused,
          extracted_text: resumeReview.extractedText,
          extracted_profile: resumeReview.extractedProfile,
        },
        nextMode
      );
    }
  };

  const handleDiscardResumeUpdates = () => {
    if (resumeBaseline) {
      setDraft(resumeBaseline);
    } else if (savedSnapshot) {
      setDraft(savedSnapshot);
    }
    setResumeBaseline(null);
    setResumeReview(null);
    setError('');
    setSuccess('');
  };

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
      setResumeBaseline(null);
      setResumeReview(null);
      setSuccess('Candidate profile confirmed and saved.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save candidate profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (!savedSnapshot) return;
    setDraft(savedSnapshot);
    setResumeBaseline(null);
    setResumeReview(null);
    setError('');
    setSuccess('');
  };

  if (loading) return <LoadingSpinner label="Loading candidate profile..." />;
  if (!draft) {
    return (
      <Alert type="error">{error || 'Unable to load candidate profile.'}</Alert>
    );
  }

  const saveLabel = resumeReview ? 'Confirm & Save Changes' : 'Save Changes';
  const updatedSet = new Set(resumeReview?.updatedSections || []);

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Candidate Profile"
        description="Complete your profile using a PDF resume or edit sections directly, then confirm and save."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isDirty && <Badge tone="amber">Unsaved Changes</Badge>}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                document.getElementById('resume-import')?.scrollIntoView?.({ behavior: 'smooth' })
              }
            >
              <FileUp className="w-4 h-4 text-[#245C28]" />
              Import from Resume
            </Button>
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
              {saving ? 'Saving...' : saveLabel}
            </Button>
          </div>
        }
      />

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      <Card className="p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#EAF9E1] text-[#245C28] flex items-center justify-center">
            <UserCircle className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#080808]">{draft.userName || 'Student'}</h2>
            <p className="text-xs text-[#777777]">{draft.userEmail}</p>
          </div>
        </div>
        <Badge tone="emerald">Reusable Profile</Badge>
      </Card>

      <ProfileCompletionCard profile={draft} />

      <ResumeImportSection
        mergeMode={mergeMode}
        onMergeModeChange={handleMergeModeChange}
        onResumeExtracted={handleResumeExtracted}
        onDiscardResumeUpdates={handleDiscardResumeUpdates}
        onConfirmSave={handleSaveChanges}
        resumeReview={resumeReview}
        hasUnsavedChanges={Boolean(isDirty)}
        saving={saving}
      />

      <UpdatedSectionWrapper updated={updatedSet.has('skills')}>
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
      </UpdatedSectionWrapper>

      <UpdatedSectionWrapper updated={updatedSet.has('education')}>
        <EducationSection
          items={draft.education}
          onChange={(education) => setDraft({ ...draft, education })}
        />
      </UpdatedSectionWrapper>

      <UpdatedSectionWrapper updated={updatedSet.has('experience')}>
        <ExperienceSection
          items={draft.experience}
          onChange={(experience) => setDraft({ ...draft, experience })}
        />
      </UpdatedSectionWrapper>

      <UpdatedSectionWrapper updated={updatedSet.has('projects')}>
        <ProjectsSection
          items={draft.projects}
          onChange={(projects) => setDraft({ ...draft, projects })}
        />
      </UpdatedSectionWrapper>

      {isDirty ? (
        <div
          role="region"
          aria-label="Confirm profile changes"
          className="sticky bottom-3 z-20 rounded-[16px] bg-[#101010] text-white px-5 py-3.5 border border-[#262626] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <p className="text-xs sm:text-sm text-[#B0B0B0]">
            {resumeReview
              ? 'Review the resume-updated fields above, then confirm to save your profile.'
              : 'You have unsaved profile changes.'}
          </p>
          <div className="flex items-center justify-end gap-2 shrink-0">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={saving}
              onClick={handleCancel}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={handleSaveChanges}
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : saveLabel}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" disabled onClick={handleCancel}>
            Cancel
          </Button>
          <Button type="button" disabled onClick={handleSaveChanges}>
            <Save className="w-4 h-4" />
            {saveLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
