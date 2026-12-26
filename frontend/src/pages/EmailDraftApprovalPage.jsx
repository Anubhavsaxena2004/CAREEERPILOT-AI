import { useEffect, useState } from 'react';
import { Check, Mail, X } from 'lucide-react';

import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingSpinner,
  PageHeader,
} from '../components/UI';
import { extractErrorMessage, outreachService } from '../services/api';

export default function EmailDraftApprovalPage() {
  const [drafts, setDrafts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [edits, setEdits] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadDrafts = async () => {
    try {
      const data = await outreachService.list();
      const list = data.results || [];
      setDrafts(list);
      const initialEdits = {};
      list.forEach((d) => {
        initialEdits[d.id] = { subject: d.subject, body: d.body };
      });
      setEdits(initialEdits);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load email drafts.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDrafts();
  }, []);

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
      await loadDrafts();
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
      setSuccess(`Draft ${action === 'approve' ? 'approved' : 'rejected'}.`);
      await loadDrafts();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update draft status.'));
    }
  };

  return (
    <div>
      <PageHeader
        title="Outreach & Approval"
        description="Review, edit, and explicitly approve AI-generated cold emails. No email is ever sent automatically."
      />

      <Card className="p-5 mb-6">
        <form onSubmit={handleGenerate} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Target company name for cold email draft..."
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <Button type="submit" disabled={generating}>
            {generating ? 'Generating...' : 'Generate Email Draft'}
          </Button>
        </form>
      </Card>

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

      {loading ? (
        <LoadingSpinner label="Loading outreach drafts..." />
      ) : drafts.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="No email drafts yet"
          description="Enter a company name above or draft an email from an opportunity details page."
        />
      ) : (
        <div className="space-y-4">
          {drafts.map((draft) => {
            const current = edits[draft.id] || { subject: draft.subject, body: draft.body };
            return (
              <Card key={draft.id} className="p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-sm font-semibold text-slate-900">
                      To: {draft.company_name}
                    </span>
                    {draft.contacts?.length > 0 && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        Suggested contacts:{' '}
                        {draft.contacts
                          .map((c) => [c.name, c.position, c.email].filter(Boolean).join(', '))
                          .join('; ')}
                      </p>
                    )}
                  </div>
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

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Subject</label>
                  <input
                    type="text"
                    value={current.subject}
                    onChange={(e) =>
                      setEdits((prev) => ({
                        ...prev,
                        [draft.id]: { ...current, subject: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Email Body</label>
                  <textarea
                    rows={6}
                    value={current.body}
                    onChange={(e) =>
                      setEdits((prev) => ({
                        ...prev,
                        [draft.id]: { ...current, body: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleDecision(draft.id, 'reject')}
                  >
                    <X className="w-4 h-4" /> Reject
                  </Button>
                  <Button
                    variant="success"
                    size="sm"
                    onClick={() => handleDecision(draft.id, 'approve')}
                  >
                    <Check className="w-4 h-4" /> Approve Draft
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
