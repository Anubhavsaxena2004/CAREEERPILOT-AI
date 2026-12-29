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
  agentService,
  applicationService,
  extractErrorMessage,
  opportunityService,
  outreachService,
} from '../services/api';
import { useAuth } from '../hooks/useAuth';

export default function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [jobsCount, setJobsCount] = useState(0);
  const [drafts, setDrafts] = useState([]);
  const [applications, setApplications] = useState([]);
  const [agentLogs, setAgentLogs] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      opportunityService.list(),
      outreachService.list(),
      applicationService.list(),
      agentService.logs(),
    ])
      .then(([oppsRes, outreachRes, appsRes, logsRes]) => {
        if (!active) return;
        const errors = [];

        if (oppsRes.status === 'fulfilled') {
          setJobsCount(oppsRes.value.count || 0);
        } else {
          errors.push(`Opportunities: ${extractErrorMessage(oppsRes.reason)}`);
        }

        if (outreachRes.status === 'fulfilled') {
          setDrafts(outreachRes.value.results || []);
        } else {
          errors.push(`Outreach: ${extractErrorMessage(outreachRes.reason)}`);
        }

        if (appsRes.status === 'fulfilled') {
          setApplications(appsRes.value.results || []);
        } else {
          errors.push(`Applications: ${extractErrorMessage(appsRes.reason)}`);
        }

        if (logsRes.status === 'fulfilled') {
          setAgentLogs(logsRes.value.results || []);
        } else {
          errors.push(`Agent Logs: ${extractErrorMessage(logsRes.reason)}`);
        }

        if (errors.length > 0) {
          setError(errors.join(' | '));
        }
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading dashboard metrics..." />;

  const pendingApprovals = drafts.filter((d) => d.status === 'pending_approval').length;
  const emailsSent = drafts.filter((d) => d.status === 'sent').length;
  const interviewsReceived = applications.filter((a) => a.status === 'interview').length;

  const isDemoMode = user?.email === 'demo@careerpilot.ai';

  return (
    <div>
      <PageHeader
        title="Mission Control"
        description="Overview of your autonomous career execution pipeline."
        actions={
          <div className="flex items-center gap-2">
            {isDemoMode && <Badge tone="amber">DEMO MODE</Badge>}
            <Link to="/opportunities">
              <Button size="sm">Discover Opportunities</Button>
            </Link>
          </div>
        }
      />

      {isDemoMode && (
        <Alert type="info" className="mb-5">
          <strong>DEMO MODE Active:</strong> You are exploring CareerPilot AI with seeded sample
          companies, demo opportunities, illustrative match scores, and sample outreach drafts.
        </Alert>
      )}

      {error && (
        <Alert type="error" className="mb-5">
          {error}
        </Alert>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-6">
        <StatCard
          label="Total Applications"
          value={applications.length}
          icon={Briefcase}
          hint="Tracked in SQLite"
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
          hint="Active interviews"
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
            <Badge tone="indigo">Live Logs</Badge>
          </div>
          {agentLogs.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No agent executions recorded yet. Search opportunities, research a company, or draft an email.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {agentLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{log.agent_name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {new Date(log.created_at).toLocaleString()}
                    </p>
                  </div>
                  <Badge tone={log.status === 'completed' ? 'emerald' : 'amber'}>
                    {log.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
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
