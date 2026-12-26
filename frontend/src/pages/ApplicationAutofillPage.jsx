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
import {
  applicationService,
  extractErrorMessage,
  opportunityService,
} from '../services/api';

const FIELD_STATUS = {
  filled: { label: 'Filled', tone: 'emerald' },
  attach: { label: 'Attach file', tone: 'sky' },
  needs_answer: { label: 'Needs your answer', tone: 'amber' },
};

export default function ApplicationAutofillPage() {
  const [opportunities, setOpportunities] = useState([]);
  const [selectedOppId, setSelectedOppId] = useState('');
  const [loading, setLoading] = useState(true);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    opportunityService
      .list()
      .then((data) => {
        if (!active) return;
        const list = data.results || [];
        setOpportunities(list);
        if (list[0]) setSelectedOppId(String(list[0].id));
      })
      .catch((err) => active && setError(extractErrorMessage(err, 'Failed to load opportunities.')))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const handlePrepare = async (e) => {
    e.preventDefault();
    if (!selectedOppId) return;
    setPreparing(true);
    setError('');
    try {
      const data = await applicationService.autofill(Number(selectedOppId));
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to prepare application autofill.'));
    } finally {
      setPreparing(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading opportunities for autofill..." />;

  const autofill = result?.autofill;
  const mapping = autofill?.field_mapping;
  const formFields = autofill?.form_fields || [];
  const hasApplyLink = Boolean(result?.application?.opportunity_detail?.application_url);

  return (
    <div>
      <PageHeader
        title="Application Autofill Review"
        description="Prepare mapped candidate fields for an opportunity and create a reviewable application draft."
      />

      <Alert type="info" className="mb-6">
        Human-in-the-loop safety: CareerPilot AI never submits applications automatically and hands
        control back to you if a site requires login or CAPTCHA verification.
      </Alert>

      {error && (
        <Alert type="error" className="mb-4">
          {error}
        </Alert>
      )}

      <Card className="p-6 space-y-5">
        <form onSubmit={handlePrepare} className="flex flex-col sm:flex-row gap-3">
          <select
            value={selectedOppId}
            onChange={(e) => {
              setSelectedOppId(e.target.value);
              setResult(null);
            }}
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
          >
            {opportunities.length === 0 ? (
              <option value="">No opportunities discovered yet</option>
            ) : (
              opportunities.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.role} — {o.company?.name}
                </option>
              ))
            )}
          </select>
          <Button type="submit" disabled={preparing || !selectedOppId}>
            <Sparkles className="w-4 h-4" />
            {preparing ? 'Preparing...' : 'Prepare Autofill Mapping'}
          </Button>
        </form>

        {result && mapping && (
          <div className="pt-4 border-t border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">
                Mapped Application Fields
              </span>
              <Badge tone="emerald">
                {result.application?.status?.replaceAll('_', ' ')}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Full Name</p>
                <p className="text-sm font-medium text-slate-900 mt-0.5">{mapping.full_name}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Email</p>
                <p className="text-sm font-medium text-slate-900 mt-0.5">{mapping.email}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Phone</p>
                <p className="text-sm font-medium text-slate-900 mt-0.5">
                  {mapping.phone || 'Not found on your resume'}
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Profile Links</p>
                <p className="text-sm font-medium text-slate-900 mt-0.5 break-words">
                  {[mapping.linkedin_url, mapping.github_url].filter(Boolean).join(', ') ||
                    'Not found on your resume'}
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Preferred Location</p>
                <p className="text-sm font-medium text-slate-900 mt-0.5">
                  {mapping.preferred_location || 'Not set'}
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Skills</p>
                <p className="text-sm font-medium text-slate-900 mt-0.5">
                  {(mapping.skills || []).join(', ') || 'None added'}
                </p>
              </div>
            </div>

            {autofill.notes?.map((note) => (
              <Alert key={note} type={autofill.job_open === false ? 'warning' : 'info'}>
                {note}
              </Alert>
            ))}

            {formFields.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-slate-900 mb-2">
                  Questions on the employer&apos;s form (* required)
                </p>
                <ul className="rounded-lg border border-slate-200 divide-y divide-slate-200">
                  {formFields.map((field, index) => (
                    <li key={index} className="flex items-start justify-between gap-4 p-3.5">
                      <div>
                        <p className="text-sm text-slate-900">
                          {field.label}
                          {field.required && ' *'}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 break-words">
                          {field.value || field.options.join(' / ')}
                        </p>
                      </div>
                      <Badge tone={FIELD_STATUS[field.status].tone} className="shrink-0">
                        {FIELD_STATUS[field.status].label}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {hasApplyLink && (
              <a
                href={autofill.application_url}
                target="_blank"
                rel="noreferrer"
                className="inline-block text-sm font-medium text-indigo-600 hover:underline"
              >
                Open application page
              </a>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
