import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, FileCheck2, Mail, Pencil, X } from 'lucide-react';

import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  SkeletonCard,
} from '../components/UI';
import {
  applicationService,
  extractErrorMessage,
  outreachService,
} from '../services/api';
import { ApplicationAutofillPanel } from './ApplicationAutofillPage';

export default function ApprovalsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'autofill' ? 'autofill' : 'outreach';
  const opportunityParam = searchParams.get('opportunity') || '';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [drafts, setDrafts] = useState([]);
  const [readyApps, setReadyApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [editingIds, setEditingIds] = useState({});
  const [edits, setEdits] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'autofill' || tabParam === 'outreach') {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const loadApprovals = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [outreachRes, appsRes] = await Promise.allSettled([
        outreachService.list(),
        applicationService.list({ status: 'ready_for_review' }),
      ]);
      if (outreachRes.status === 'fulfilled') {
        const list = outreachRes.value?.results || [];
        setDrafts(list);
        const initialEdits = {};
        list.forEach((d) => {
          initialEdits[d.id] = { subject: d.subject, body: d.body };
        });
        setEdits(initialEdits);
      } else {
        setError(extractErrorMessage(outreachRes.reason, 'Failed to load email drafts.'));
      }

      if (appsRes.status === 'fulfilled') {
        setReadyApps(appsRes.value?.results || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApprovals();
  }, [loadApprovals]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!companyName.trim()) return;
    setGenerating(true);
    setError('');
    setSuccess('');
    try {
      await outreachService.generate({ company_name: companyName.trim() });
      setCompanyName('');
      setSuccess('Personalized draft created and queued for your approval.');
      await loadApprovals();
      window.dispatchEvent(new Event('careerpilot:approvals-updated'));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to generate email draft.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleDecision = async (draftId, action) => {
    setError('');
    setSuccess('');
    try {
      const draftEdit = edits[draftId] || {};
      await outreachService.approve({
        draft_id: draftId,
        action,
        subject: draftEdit.subject,
        body: draftEdit.body,
      });
      setEditingIds((prev) => ({ ...prev, [draftId]: false }));
      setSuccess(`Draft ${action === 'approve' ? 'approved' : 'rejected'}.`);
      await loadApprovals();
      window.dispatchEvent(new Event('careerpilot:approvals-updated'));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update draft status.'));
    }
  };

  const pendingOutreachCount = drafts.filter((d) => d.status === 'pending_approval').length;

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Approval queues"
        className="inline-flex rounded-[12px] bg-white border border-[#EEEEEE] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'outreach'}
          onClick={() => switchTab('outreach')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-[10px] text-sm font-semibold transition-colors min-h-[36px] ${
            activeTab === 'outreach'
              ? 'bg-[#B4F87C] text-[#080808]'
              : 'text-[#777777] hover:text-[#080808]'
          }`}
        >
          <Mail className="w-4 h-4" aria-hidden="true" />
          <span>Outreach</span>
          {pendingOutreachCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[#101010] text-[#B4F87C]">
              {pendingOutreachCount}
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'autofill'}
          onClick={() => switchTab('autofill')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-[10px] text-sm font-semibold transition-colors min-h-[36px] ${
            activeTab === 'autofill'
              ? 'bg-[#B4F87C] text-[#080808]'
              : 'text-[#777777] hover:text-[#080808]'
          }`}
        >
          <FileCheck2 className="w-4 h-4" aria-hidden="true" />
          <span>Autofill</span>
          {readyApps.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[#101010] text-[#B4F87C]">
              {readyApps.length}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'outreach' ? (
        <div role="tabpanel" aria-label="Outreach approvals" className="space-y-5">
          <Alert type="info">
            Review recipient, subject, full body, and attachments before approving. CareerPilot AI
            never sends emails automatically.
          </Alert>

          <Card className="p-5">
            <form onSubmit={handleGenerate} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Target company name for cold email draft..."
                aria-label="Target company name"
                className="flex-1 rounded-[12px] border border-[#E5E5E5] px-3 py-2 text-sm text-[#080808] focus:border-[#080808] focus:outline-none min-h-[40px]"
              />
              <Button type="submit" disabled={generating}>
                {generating ? 'Generating...' : 'Generate Email Draft'}
              </Button>
            </form>
          </Card>

          {error && (
            <Alert type="error" onRetry={loadApprovals}>
              {error}
            </Alert>
          )}
          {success && <Alert type="success">{success}</Alert>}

          {loading ? (
            <div className="space-y-4">
              <SkeletonCard lines={4} />
              <SkeletonCard lines={4} />
            </div>
          ) : drafts.length === 0 ? (
            <EmptyState
              icon={Mail}
              title="No email drafts yet"
              description="Enter a company name above or draft an email from an opportunity's Company Research tab."
            />
          ) : (
            <div className="space-y-4">
              {drafts.map((draft) => {
                const current = edits[draft.id] || { subject: draft.subject, body: draft.body };
                const isEditing = Boolean(editingIds[draft.id]);
                const recipients =
                  draft.contacts?.length > 0
                    ? draft.contacts
                        .map((c) => [c.name, c.position, c.email].filter(Boolean).join(' • '))
                        .join('; ')
                    : `${draft.company_name} (no direct contact email found)`;

                return (
                  <Card key={draft.id} className="p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#080808]">{draft.company_name}</span>
                          <Badge
                            tone={
                              draft.status === 'approved'
                                ? 'emerald'
                                : draft.status === 'rejected'
                                ? 'rose'
                                : 'amber'
                            }
                          >
                            {draft.status.replace('_', ' ')}
                          </Badge>
                        </div>
                        <p className="text-xs text-[#777777]">
                          <span className="font-semibold text-[#080808]">Recipient:</span> {recipients}
                        </p>
                        <p className="text-xs text-[#777777]">
                          <span className="font-semibold text-[#080808]">Attachments:</span> None
                        </p>
                      </div>

                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          setEditingIds((prev) => ({ ...prev, [draft.id]: !prev[draft.id] }))
                        }
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isEditing ? 'Done editing' : 'Edit'}</span>
                      </Button>
                    </div>

                    {isEditing ? (
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-[#777777] mb-1">
                            Subject
                          </label>
                          <input
                            type="text"
                            value={current.subject}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [draft.id]: { ...current, subject: e.target.value },
                              }))
                            }
                            className="w-full rounded-[12px] border border-[#E5E5E5] px-3 py-2 text-sm text-[#080808] focus:border-[#080808] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#777777] mb-1">
                            Full Body
                          </label>
                          <textarea
                            rows={6}
                            value={current.body}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [draft.id]: { ...current, body: e.target.value },
                              }))
                            }
                            className="w-full rounded-[12px] border border-[#E5E5E5] p-3 text-sm text-[#080808] focus:border-[#080808] focus:outline-none"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-[12px] bg-[#F8F8F8] border border-[#EEEEEE] p-4 space-y-2">
                        <p className="text-sm font-semibold text-[#080808]">
                          Subject: {current.subject}
                        </p>
                        <p className="text-sm text-[#080808] whitespace-pre-wrap leading-relaxed">
                          {current.body}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap justify-end gap-2 pt-1">
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() => handleDecision(draft.id, 'reject')}
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                        <span>Reject</span>
                      </Button>
                      <Button
                        type="button"
                        variant="success"
                        size="sm"
                        onClick={() => handleDecision(draft.id, 'approve')}
                      >
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>Approve</span>
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div role="tabpanel" aria-label="Application autofill approvals">
          <ApplicationAutofillPanel
            initialOpportunityId={opportunityParam}
            readyApplications={readyApps}
            onUpdated={loadApprovals}
          />
        </div>
      )}
    </div>
  );
}
