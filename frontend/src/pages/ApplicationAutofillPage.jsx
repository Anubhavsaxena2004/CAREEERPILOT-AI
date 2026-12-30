import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileCheck2 } from 'lucide-react';

import {
  Alert,
  Badge,
  Button,
  Card,
  SkeletonCard,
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

export function ApplicationAutofillPanel({
  initialOpportunityId = '',
  readyApplications = [],
  onUpdated,
}) {
  const [opportunities, setOpportunities] = useState([]);
  const [selectedOppId, setSelectedOppId] = useState(initialOpportunityId);
  const [loading, setLoading] = useState(true);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const loadOpportunities = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await opportunityService.list();
      const list = data.results || [];
      setOpportunities(list);
      if (initialOpportunityId) {
        setSelectedOppId(String(initialOpportunityId));
      } else if (list[0]) {
        setSelectedOppId(String(list[0].id));
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load opportunities.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOpportunities();
  }, [initialOpportunityId]);

  const handlePrepare = async (e) => {
    e.preventDefault();
    if (!selectedOppId) return;
    setPreparing(true);
    setError('');
    try {
      const data = await applicationService.autofill(Number(selectedOppId));
      setResult(data);
      window.dispatchEvent(new Event('careerpilot:approvals-updated'));
      onUpdated?.();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to prepare application autofill.'));
    } finally {
      setPreparing(false);
    }
  };

  if (loading) return <SkeletonCard lines={4} />;

  const autofill = result?.autofill;
  const mapping = autofill?.field_mapping;
  const formFields = autofill?.form_fields || [];
  const hasApplyLink = Boolean(result?.application?.opportunity_detail?.application_url);

  return (
    <div className="space-y-5">
      <Alert type="info">
        Human-in-the-loop safety: CareerPilot AI never submits applications automatically and hands
        control back to you if a site requires login or CAPTCHA verification.
      </Alert>

      {readyApplications.length > 0 && (
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-bold text-[#080808]">
              Applications Ready for Review ({readyApplications.length})
            </h2>
            <Link
              to="/applications?status=ready_for_review"
              className="text-xs font-semibold text-[#24752C] hover:underline"
            >
              View in Tracker
            </Link>
          </div>
          <div className="divide-y divide-[#EEEEEE]">
            {readyApplications.map((app) => (
              <div
                key={app.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#080808] truncate">
                    {app.opportunity_detail?.role}
                  </p>
                  <p className="text-xs text-[#777777] truncate">
                    {app.opportunity_detail?.company?.name}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setSelectedOppId(String(app.opportunity));
                    setResult(null);
                  }}
                >
                  Select for Autofill
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {error && (
        <Alert type="error" onRetry={loadOpportunities}>
          {error}
        </Alert>
      )}

      <Card className="p-5 sm:p-6 space-y-5 overflow-hidden">
        <form onSubmit={handlePrepare} className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
          <select
            value={selectedOppId}
            onChange={(e) => {
              setSelectedOppId(e.target.value);
              setResult(null);
            }}
            aria-label="Select opportunity for autofill"
            className="w-full min-w-0 max-w-full sm:flex-1 rounded-[12px] border border-[#E5E5E5] px-3 py-2 text-sm bg-white text-[#080808] focus:border-[#080808] focus:outline-none min-h-[40px] truncate"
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
          <Button
            type="submit"
            disabled={preparing || !selectedOppId}
            className="w-full sm:w-auto max-w-full shrink-0 text-center whitespace-normal"
          >
            <FileCheck2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{preparing ? 'Preparing...' : 'Prepare Autofill Mapping'}</span>
          </Button>
        </form>

        {result && mapping && (
          <div className="pt-4 border-t border-[#EEEEEE] space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#080808]">
                Mapped Application Fields
              </span>
              <Badge tone="emerald">
                {result.application?.status?.replaceAll('_', ' ')}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-[12px] bg-[#F8F8F8] border border-[#EEEEEE]">
                <p className="text-xs text-[#777777]">Full Name</p>
                <p className="text-sm font-medium text-[#080808] mt-0.5">{mapping.full_name}</p>
              </div>
              <div className="p-3.5 rounded-[12px] bg-[#F8F8F8] border border-[#EEEEEE]">
                <p className="text-xs text-[#777777]">Email</p>
                <p className="text-sm font-medium text-[#080808] mt-0.5">{mapping.email}</p>
              </div>
              <div className="p-3.5 rounded-[12px] bg-[#F8F8F8] border border-[#EEEEEE]">
                <p className="text-xs text-[#777777]">Phone</p>
                <p className="text-sm font-medium text-[#080808] mt-0.5">
                  {mapping.phone || 'Not found on your resume'}
                </p>
              </div>
              <div className="p-3.5 rounded-[12px] bg-[#F8F8F8] border border-[#EEEEEE]">
                <p className="text-xs text-[#777777]">Profile Links</p>
                <p className="text-sm font-medium text-[#080808] mt-0.5 break-words">
                  {[mapping.linkedin_url, mapping.github_url].filter(Boolean).join(', ') ||
                    'Not found on your resume'}
                </p>
              </div>
              <div className="p-3.5 rounded-[12px] bg-[#F8F8F8] border border-[#EEEEEE]">
                <p className="text-xs text-[#777777]">Preferred Location</p>
                <p className="text-sm font-medium text-[#080808] mt-0.5">
                  {mapping.preferred_location || 'Not set'}
                </p>
              </div>
              <div className="p-3.5 rounded-[12px] bg-[#F8F8F8] border border-[#EEEEEE]">
                <p className="text-xs text-[#777777]">Skills</p>
                <p className="text-sm font-medium text-[#080808] mt-0.5">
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
                <p className="text-sm font-semibold text-[#080808] mb-2">
                  Questions on the employer&apos;s form (* required)
                </p>
                <ul className="rounded-[12px] border border-[#EEEEEE] divide-y divide-[#EEEEEE]">
                  {formFields.map((field, index) => (
                    <li
                      key={index}
                      className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-4 p-3.5 min-w-0"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-[#080808] break-words">
                          {field.label}
                          {field.required && ' *'}
                        </p>
                        <p className="text-xs text-[#777777] mt-0.5 break-words">
                          {field.value || field.options.join(' / ')}
                        </p>
                      </div>
                      <Badge tone={FIELD_STATUS[field.status].tone} className="shrink-0 self-start">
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
                className="inline-block text-sm font-semibold text-[#24752C] hover:underline"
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

export default function ApplicationAutofillPage() {
  return <ApplicationAutofillPanel />;
}
