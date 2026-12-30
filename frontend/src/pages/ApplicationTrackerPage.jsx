import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ClipboardCheck } from 'lucide-react';

import {
  Alert,
  Badge,
  Card,
  EmptyState,
  SkeletonCard,
} from '../components/UI';
import { applicationService, extractErrorMessage } from '../services/api';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'ready_for_review', label: 'Ready for Review' },
  { value: 'submitted', label: 'Applied' },
  { value: 'pending', label: 'Pending' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'interview', label: 'Interview' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'draft', label: 'Draft' },
  { value: 'offer', label: 'Offer' },
];

const STATUS_TONE = {
  draft: 'slate',
  ready_for_review: 'amber',
  pending: 'amber',
  submitted: 'emerald',
  contacted: 'sky',
  interview: 'lime',
  rejected: 'rose',
  offer: 'lime',
};

export default function ApplicationTrackerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') || 'all';

  const [applications, setApplications] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState(initialStatus);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const param = searchParams.get('status') || 'all';
    setSelectedStatus(param);
  }, [searchParams]);

  const loadApplications = useCallback(async (statusFilter = selectedStatus) => {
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
  }, [selectedStatus]);

  useEffect(() => {
    loadApplications(selectedStatus);
  }, [selectedStatus, loadApplications]);

  const handleFilterSelect = (statusValue) => {
    setSelectedStatus(statusValue);
    if (statusValue === 'all') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ status: statusValue }, { replace: true });
    }
  };

  const handleStatusChange = async (appId, newStatus) => {
    setError('');
    try {
      await applicationService.updateStatus(appId, newStatus);
      await loadApplications(selectedStatus);
      window.dispatchEvent(new Event('careerpilot:approvals-updated'));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update application status.'));
    }
  };

  return (
    <div className="space-y-5">
      {error && (
        <Alert type="error" onRetry={() => loadApplications(selectedStatus)}>
          {error}
        </Alert>
      )}

      <div className="flex flex-wrap gap-2">
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => handleFilterSelect(opt.value)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors min-h-[30px] ${
              selectedStatus === opt.value
                ? 'bg-[#B4F87C] text-[#080808] border-[#B4F87C]'
                : 'bg-white text-[#777777] border-[#EEEEEE] hover:text-[#080808] hover:bg-[#F8F8F8]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonCard lines={5} />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No tracked applications"
          description="Use Approvals -> Autofill to prepare and track your first application."
        />
      ) : (
        <Card className="overflow-hidden">
          {/* Mobile stacked cards */}
          <div className="md:hidden divide-y divide-[#EEEEEE]">
            {applications.map((app) => (
              <div key={app.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#080808] break-words">
                      {app.opportunity_detail?.role}
                    </p>
                    <p className="text-xs text-[#777777] mt-0.5">
                      {app.opportunity_detail?.company?.name} • {app.opportunity_detail?.location || 'Remote'}
                    </p>
                  </div>
                  <Badge tone={STATUS_TONE[app.status] || 'slate'}>
                    {app.status.replaceAll('_', ' ')}
                  </Badge>
                </div>
                {app.opportunity_detail?.is_sample && (
                  <Badge tone="amber">Demo Application</Badge>
                )}
                <select
                  value={app.status}
                  aria-label={`Update status for ${app.opportunity_detail?.role}`}
                  onChange={(e) => handleStatusChange(app.id, e.target.value)}
                  className="w-full rounded-[12px] border border-[#EEEEEE] px-3 py-2 text-xs bg-white min-h-[42px]"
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
              </div>
            ))}
          </div>

          {/* Desktop/Tablet table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="min-w-full divide-y divide-[#EEEEEE] text-sm">
              <thead className="bg-[#F8F8F8] text-left text-xs font-semibold text-[#777777] uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Company</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Update Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEEEEE] bg-white">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-[#F8F8F8]">
                    <td className="px-5 py-3.5 font-semibold text-[#080808]">
                      <div className="flex items-center gap-2">
                        <span>{app.opportunity_detail?.role}</span>
                        {app.opportunity_detail?.is_sample && (
                          <Badge tone="amber">Demo Application</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-[#777777]">
                      {app.opportunity_detail?.company?.name}
                    </td>
                    <td className="px-5 py-3.5 text-[#777777]">
                      {app.opportunity_detail?.location || 'Remote'}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={STATUS_TONE[app.status] || 'slate'}>
                        {app.status.replaceAll('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        value={app.status}
                        onChange={(e) => handleStatusChange(app.id, e.target.value)}
                        aria-label={`Update status for ${app.opportunity_detail?.role}`}
                        className="rounded-[10px] border border-[#E5E5E5] px-2.5 py-1.5 text-xs bg-white text-[#080808] focus:border-[#080808] focus:outline-none min-h-[32px]"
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
