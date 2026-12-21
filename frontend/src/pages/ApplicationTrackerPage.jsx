import { useState } from 'react';
import { ClipboardCheck } from 'lucide-react';

import { Alert, Badge, Card, EmptyState, PageHeader } from '../components/UI';
import { previewMockService } from '../services/api';

const TRACKER_STATUSES = ['All', 'Applied', 'Pending', 'Contacted', 'Interview', 'Rejected'];

const STATUS_TONE = {
  Applied: 'indigo',
  Pending: 'amber',
  Contacted: 'sky',
  Interview: 'emerald',
  Rejected: 'rose',
};

export default function ApplicationTrackerPage() {
  const [selectedStatus, setSelectedStatus] = useState('All');
  const applications = previewMockService.getApplications();

  const filtered =
    selectedStatus === 'All'
      ? applications
      : applications.filter((a) => a.status === selectedStatus);

  return (
    <div>
      <PageHeader
        title="Application Tracker"
        description="Track submitted applications and interview progress across stages."
        actions={<Badge tone="amber">Preview Data — /api/applications/ Pending</Badge>}
      />

      <Alert type="info" className="mb-5">
        Displaying clearly labeled preview records until the backend application tracking API is connected.
      </Alert>

      <div className="flex flex-wrap gap-2 mb-5">
        {TRACKER_STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setSelectedStatus(status)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              selectedStatus === status
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title={`No ${selectedStatus} applications`}
          description="Applications matching this status will appear here."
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
                  <th className="px-5 py-3">Applied Date</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-medium text-slate-900">{app.role}</td>
                    <td className="px-5 py-3.5 text-slate-600">{app.company}</td>
                    <td className="px-5 py-3.5 text-slate-500">{app.location}</td>
                    <td className="px-5 py-3.5 text-slate-500">{app.appliedDate}</td>
                    <td className="px-5 py-3.5">
                      <Badge tone={STATUS_TONE[app.status] || 'slate'}>{app.status}</Badge>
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
