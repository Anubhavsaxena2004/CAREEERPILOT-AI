import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

import {
  Alert,
  Badge,
  Button,
  Card,
  LoadingSpinner,
  PageHeader,
} from '../components/UI';
import { profileService } from '../services/api';

export default function ApplicationAutofillPage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applicationUrl, setApplicationUrl] = useState('https://example.com/jobs/apply');
  const [reviewed, setReviewed] = useState(false);

  useEffect(() => {
    let active = true;
    profileService
      .get()
      .then((data) => active && setProfile(data))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading candidate mapping..." />;

  return (
    <div>
      <PageHeader
        title="Application Autofill Review"
        description="Inspect mapped candidate fields before any browser form automation runs."
        actions={<Badge tone="amber">Preview — Backend Autofill Endpoint Pending</Badge>}
      />

      <Alert type="info" className="mb-6">
        Human-in-the-loop safety: CareerPilot AI never submits applications automatically and hands
        control back to you if a site requires login or CAPTCHA verification.
      </Alert>

      <Card className="p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Target Application URL
          </label>
          <input
            type="url"
            value={applicationUrl}
            onChange={(e) => setApplicationUrl(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Full Name</p>
            <p className="text-sm font-medium text-slate-900 mt-0.5">{profile?.user_name}</p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Email</p>
            <p className="text-sm font-medium text-slate-900 mt-0.5">{profile?.user_email}</p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Preferred Location</p>
            <p className="text-sm font-medium text-slate-900 mt-0.5">
              {profile?.preferred_location || 'Not set'}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Skills</p>
            <p className="text-sm font-medium text-slate-900 mt-0.5">
              {(profile?.skills || []).join(', ') || 'None added'}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <span className="text-xs text-slate-500">
            {reviewed ? 'Fields marked as reviewed.' : 'Confirm mapped fields before proceeding.'}
          </span>
          <Button onClick={() => setReviewed(true)}>
            <Sparkles className="w-4 h-4" />
            {reviewed ? 'Reviewed & Ready' : 'Confirm Field Mapping'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
