import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Briefcase,
  CheckSquare,
  Clock,
  Compass,
  Mail,
  Send,
} from 'lucide-react';

import {
  Alert,
  Badge,
  Button,
  Card,
  LoadingSpinner,
  PageHeader,
  StatCard,
} from '../components/UI';
import {
  extractErrorMessage,
  opportunityService,
  outreachService,
  previewMockService,
} from '../services/api';

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [jobsCount, setJobsCount] = useState(0);
  const [drafts, setDrafts] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.all([opportunityService.list(), outreachService.list()])
      .then(([opps, outreach]) => {
        if (!active) return;
        setJobsCount(opps.count || 0);
        setDrafts(outreach.results || []);
      })
      .catch((err) => active && setError(extractErrorMessage(err, 'Failed to load dashboard.')))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading dashboard metrics..." />;

  const previewApps = previewMockService.getApplications();
  const previewLogs = previewMockService.getAgentLogs();

  const pendingApprovals = drafts.filter((d) => d.status === 'pending_approval').length;
  const emailsSent = drafts.filter((d) => d.status === 'sent').length;
  const interviewsReceived = previewApps.filter((a) => a.status === 'Interview').length;

  return (
    <div>
      <PageHeader
        title="Mission Control"
        description="Overview of your autonomous career execution pipeline."
        actions={
          <Link to="/opportunities">
            <Button size="sm">Discover Opportunities</Button>
          </Link>
        }
      />

      {error && (
        <Alert type="error" className="mb-5">
          {error}
        </Alert>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-6">
        <StatCard
          label="Total Applications"
          value={previewApps.length}
          icon={Briefcase}
          hint="Preview tracker"
          tone="indigo"
        />
        <StatCard
          label="Jobs Discovered"
          value={jobsCount}
          icon={Compass}
          hint="Stored in SQLite"
          tone="sky"
        />
        <StatCard
          label="Emails Sent"
          value={emailsSent}
          icon={Send}
          hint="Approved & sent"
          tone="emerald"
        />
        <StatCard
          label="Interviews Received"
          value={interviewsReceived}
          icon={CheckSquare}
          hint="Preview tracker"
          tone="emerald"
        />
        <StatCard
          label="Pending Approvals"
          value={pendingApprovals}
          icon={Clock}
          hint="Drafts awaiting review"
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">Recent Agent Activity</h2>
            </div>
            <Badge tone="slate">Preview Feed</Badge>
          </div>
          <div className="divide-y divide-slate-100">
            {previewLogs.map((log) => (
              <div key={log.id} className="py-3 flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">{log.agent}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{log.action}</p>
                </div>
                <div className="text-right shrink-0">
                  <Badge tone={log.status === 'Completed' ? 'emerald' : 'amber'}>
                    {log.status}
                  </Badge>
                  <p className="text-[11px] text-slate-400 mt-1">{log.timestamp}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">Outreach Approval Queue</h2>
            </div>
            <Link to="/outreach" className="text-xs font-medium text-indigo-600 hover:underline">
              Review all
            </Link>
          </div>

          {drafts.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No email drafts generated yet. Research a company or open an opportunity to draft outreach.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {drafts.slice(0, 4).map((draft) => (
                <div key={draft.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{draft.subject}</p>
                    <p className="text-xs text-slate-500 truncate">{draft.company_name}</p>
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
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
