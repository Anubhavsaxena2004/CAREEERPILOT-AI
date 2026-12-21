import { useEffect, useState } from 'react';
import { ClipboardCheck } from 'lucide-react';

import {
  Alert,
  Badge,
  Card,
  EmptyState,
  LoadingSpinner,
  PageHeader,
} from '../components/UI';
import { applicationService, extractErrorMessage } from '../services/api';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'submitted', label: 'Applied' },
  { value: 'pending', label: 'Pending' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'interview', label: 'Interview' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'ready_for_review', label: 'Ready for Review' },
  { value: 'draft', label: 'Draft' },
  { value: 'offer', label: 'Offer' },
];

const STATUS_TONE = {
  draft: 'slate',
  ready_for_review: 'amber',
  pending: 'amber',
  submitted: 'indigo',
  contacted: 'sky',
  interview: 'emerald',
  rejected: 'rose',
  offer: 'emerald',
};

export default function ApplicationTrackerPage() {
  const [applications, setApplications] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadApplications = async (statusFilter = selectedStatus) => {
    setLoading(true);
    setError('');
    try {
      const params = statusFilter !== 'all' ? { status: statusFilter } : {};
      const data = await applicationService.list(params);
      setApplications(data.results || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load applications.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications(selectedStatus);
  }, [selectedStatus]);

  const handleStatusChange = async (appId, newStatus) => {
    setError('');
    try {
      await applicationService.updateStatus(appId, newStatus);
      await loadApplications(selectedStatus);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update application status.'));
    }
  };

  return (
    <div>
      <PageHeader
        title="Application Tracker"
        description="Track your applications and interview progress stored in SQLite."
      />

      {error && (
        <Alert type="error" className="mb-4">
          {error}
        </Alert>
      )}

      <div className="flex flex-wrap gap-2 mb-5">
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setSelectedStatus(opt.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              selectedStatus === opt.value
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading tracked applications..." />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No tracked applications"
          description="Use Application Autofill Review to prepare and track your first application."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Company</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Update Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      <div className="flex items-center gap-2">
                        <span>{app.opportunity_detail?.role}</span>
                        {app.opportunity_detail?.is_sample && (
                          <Badge tone="amber">Demo Application</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {app.opportunity_detail?.company?.name}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">
                      {app.opportunity_detail?.location || 'Remote'}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={STATUS_TONE[app.status] || 'slate'}>
                        {app.status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        value={app.status}
                        onChange={(e) => handleStatusChange(app.id, e.target.value)}
                        className="rounded-md border border-slate-300 px-2 py-1 text-xs bg-white focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="draft">Draft</option>
                        <option value="ready_for_review">Ready for Review</option>
                        <option value="pending">Pending</option>
                        <option value="submitted">Applied</option>
                        <option value="contacted">Contacted</option>
                        <option value="interview">Interview</option>
                        <option value="rejected">Rejected</option>
                        <option value="offer">Offer</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
