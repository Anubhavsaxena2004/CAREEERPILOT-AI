import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Compass,
  GitBranch,
  Inbox,
  MapPin,
  Target,
} from 'lucide-react';

import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  SkeletonCard,
} from '../components/UI';
import { useAuth } from '../hooks/useAuth';
import {
  agentService,
  applicationService,
  extractErrorMessage,
  opportunityService,
  outreachService,
  profileService,
} from '../services/api';

const AGENT_STATUS = {
  completed: { label: 'Done', tone: 'emerald' },
  running: { label: 'Running', tone: 'lime' },
  pending: { label: 'Running', tone: 'lime' },
  failed: { label: 'Failed', tone: 'rose' },
};

const AGENT_LABELS = {
  profile_agent: 'Profile Extraction',
  discovery_agent: 'Opportunity Discovery',
  matching_service: 'Skill Matching',
  research_agent: 'Company Research',
  outreach_agent: 'Outreach Drafting',
  application_agent: 'Application Autofill',
};

function summarizeAgentOutput(log) {
  const out = log?.output_data;
  if (!out || typeof out !== 'object') return '';
  const parts = [];
  if (Array.isArray(out.filled_fields)) {
    parts.push(
      out.filled_fields.length > 0
        ? `Populated: ${out.filled_fields.join(', ').replaceAll('_', ' ')}`
        : out.preview_only
        ? 'Extracted profile preview for user review'
        : 'No empty fields needed updating'
    );
  }
  if (typeof out.matched_count === 'number') {
    parts.push(`Evaluated ${out.matched_count} opportunity record(s)`);
  }
  if (typeof out.stored_count === 'number') {
    parts.push(`Stored ${out.stored_count} listing(s)`);
  }
  if (typeof out.count === 'number') {
    parts.push(`Found ${out.count} listing(s)`);
  }
  if (out.extraction_method) {
    parts.push(`Method: ${out.extraction_method}`);
  }
  if (Array.isArray(out.warnings) && out.warnings.length > 0) {
    parts.push(`Notes: ${out.warnings.join('; ')}`);
  }
  if (Array.isArray(out.notes) && out.notes.length > 0) {
    parts.push(out.notes.join(' '));
  }
  if (out.reason) {
    parts.push(out.reason);
  }
  if (out.error) {
    parts.push(`Error: ${out.error}`);
  }
  return parts.join(' • ') || `Executed ${log.agent_name}`;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [matchingNow, setMatchingNow] = useState(false);

  const [profile, setProfile] = useState(null);
  const [opportunitiesCount, setOpportunitiesCount] = useState(0);
  const [matches, setMatches] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [applications, setApplications] = useState([]);
  const [agentLogs, setAgentLogs] = useState([]);
  const [expandedLogs, setExpandedLogs] = useState({});

  const [sectionErrors, setSectionErrors] = useState({});

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    const [profRes, oppsRes, matchRes, outreachRes, appsRes, logsRes] =
      await Promise.allSettled([
        profileService.get(),
        opportunityService.list(),
        opportunityService.getSavedMatches(),
        outreachService.list(),
        applicationService.list(),
        agentService.logs(),
      ]);

    const errors = {};

    if (profRes.status === 'fulfilled') {
      setProfile(profRes.value);
    } else {
      errors.profile = extractErrorMessage(profRes.reason, 'Failed to load profile.');
    }

    if (oppsRes.status === 'fulfilled') {
      setOpportunitiesCount(oppsRes.value?.count || 0);
    } else {
      errors.opportunities = extractErrorMessage(
        oppsRes.reason,
        'Failed to load opportunities.'
      );
    }

    if (matchRes.status === 'fulfilled') {
      setMatches(matchRes.value?.matches || []);
    } else {
      errors.matches = extractErrorMessage(matchRes.reason, 'Failed to load match scores.');
    }

    if (outreachRes.status === 'fulfilled') {
      setDrafts(outreachRes.value?.results || []);
    } else {
      errors.approvals = extractErrorMessage(outreachRes.reason, 'Failed to load drafts.');
    }

    if (appsRes.status === 'fulfilled') {
      setApplications(appsRes.value?.results || []);
    } else {
      errors.pipeline = extractErrorMessage(appsRes.reason, 'Failed to load applications.');
    }

    if (logsRes.status === 'fulfilled') {
      setAgentLogs(logsRes.value?.results || []);
    } else {
      errors.activity = extractErrorMessage(logsRes.reason, 'Failed to load agent logs.');
    }

    setSectionErrors(errors);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleCalculateMatches = async () => {
    setMatchingNow(true);
    try {
      const data = await opportunityService.match({});
      setMatches(data.matches || []);
      setSectionErrors((prev) => {
        const next = { ...prev };
        delete next.matches;
        return next;
      });
    } catch (err) {
      setSectionErrors((prev) => ({
        ...prev,
        matches: extractErrorMessage(err, 'Failed to calculate matches.'),
      }));
    } finally {
      setMatchingNow(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-8" aria-label="Loading dashboard">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard className="hidden xl:block" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard className="hidden xl:block" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      </div>
    );
  }

  const hasResumeOrProfile =
    (profile?.skills || []).length > 0 ||
    (profile?.education || []).length > 0 ||
    (profile?.experience || []).length > 0 ||
    (profile?.projects || []).length > 0;
  const hasPreferences =
    (profile?.preferred_roles || []).length > 0 ||
    Boolean((profile?.preferred_location || '').trim());
  const hasDiscovery = opportunitiesCount > 0;

  const isNewUser = !hasResumeOrProfile || !hasDiscovery;

  const pendingOutreach = drafts
    .filter((d) => d.status === 'pending_approval')
    .map((d) => ({
      id: `outreach-${d.id}`,
      type: 'Outreach',
      company: d.company_name,
      title: d.subject,
      preview: d.body,
      to: '/approvals?tab=outreach',
    }));

  const pendingAutofill = applications
    .filter((a) => a.status === 'ready_for_review')
    .map((a) => ({
      id: `autofill-${a.id}`,
      type: 'Autofill',
      company: a.opportunity_detail?.company?.name || 'Company',
      title: a.opportunity_detail?.role || 'Role application',
      preview: a.opportunity_detail?.location || 'Mapped fields ready for review',
      to: `/approvals?tab=autofill&opportunity=${a.opportunity}`,
    }));

  const approvalQueue = [...pendingOutreach, ...pendingAutofill];
  const topApprovals = approvalQueue.slice(0, 3);

  const isScoreAvailable = (m) =>
    m?.score_available !== false &&
    ((m?.matching_skills?.length || 0) > 0 ||
      (m?.missing_skills?.length || 0) > 0 ||
      Number(m?.score) > 0);

  const dedupedMatches = [];
  const seenOppIds = new Set();
  for (const m of matches) {
    const oppId = m?.opportunity?.id;
    if (oppId && seenOppIds.has(oppId)) continue;
    if (oppId) seenOppIds.add(oppId);
    dedupedMatches.push(m);
  }
  const scoredMatches = dedupedMatches.filter(isScoreAvailable);
  const topMatches = (scoredMatches.length > 0 ? scoredMatches : dedupedMatches).slice(0, 3);

  const pipelineStages = [
    {
      label: 'Discovered',
      count: opportunitiesCount,
      to: '/opportunities',
    },
    {
      label: 'Ready for review',
      count: applications.filter((a) => a.status === 'ready_for_review').length,
      to: '/applications?status=ready_for_review',
    },
    {
      label: 'Applied',
      count: applications.filter((a) => a.status === 'submitted').length,
      to: '/applications?status=submitted',
    },
    {
      label: 'Interview',
      count: applications.filter((a) => a.status === 'interview').length,
      to: '/applications?status=interview',
    },
    {
      label: 'Offer',
      count: applications.filter((a) => a.status === 'offer').length,
      to: '/applications?status=offer',
    },
  ];

  const checklistItems = [
    {
      label: 'Upload resume',
      done: hasResumeOrProfile,
      to: '/profile#resume-import',
      detail: hasResumeOrProfile
        ? 'Skills and resume data detected'
        : 'Extract skills and experience from a PDF',
    },
    {
      label: 'Set preferences',
      done: hasPreferences,
      to: '/profile',
      detail: hasPreferences
        ? 'Target roles or location configured'
        : 'Add preferred roles and location',
    },
    {
      label: 'Run first discovery',
      done: hasDiscovery,
      to: '/opportunities',
      detail: hasDiscovery
        ? `${opportunitiesCount} opportunities discovered`
        : 'Search job boards for matching roles',
    },
  ];
  const checklistDoneCount = checklistItems.filter((item) => item.done).length;

  return (
    <div className="space-y-8">
      {/* New User State vs Active Workspace State */}
      {isNewUser ? (
        <section aria-labelledby="setup-checklist-heading">
          {sectionErrors.profile && (
            <Alert type="error" onRetry={loadDashboard} className="mb-4">
              {sectionErrors.profile}
            </Alert>
          )}
          <Card className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
              <div>
                <h2 id="setup-checklist-heading" className="text-xl font-bold text-[#080808]">
                  Get your first matches
                </h2>
                <p className="text-sm text-[#777777] mt-1">
                  {checklistDoneCount} of {checklistItems.length} setup steps complete
                </p>
              </div>
              <Link to="/opportunities">
                <Button size="md">
                  <Compass className="w-4 h-4" aria-hidden="true" />
                  <span>Discover Opportunities</span>
                </Button>
              </Link>
            </div>

            <div className="space-y-3">
              {checklistItems.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-[12px] border border-[#EEEEEE] bg-[#F8F8F8] hover:border-[#080808] hover:bg-white transition-colors min-h-[48px]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.done ? (
                      <CheckCircle2 className="w-5 h-5 text-[#245C28] shrink-0" aria-hidden="true" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#888888] shrink-0" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#080808]">{item.label}</p>
                      <p className="text-xs text-[#777777] truncate">{item.detail}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#777777] shrink-0" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </Card>
        </section>
      ) : (
        <>
          {/* 2. Needs Your Approval */}
          <section aria-labelledby="approvals-heading">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <h2 id="approvals-heading" className="text-lg font-bold text-[#080808]">
                  Needs your approval
                </h2>
                {approvalQueue.length > 0 && (
                  <Badge tone="lime">{approvalQueue.length}</Badge>
                )}
              </div>
              <Link
                to="/approvals"
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#24752C] hover:underline min-h-[24px]"
              >
                <span>Review all</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            {sectionErrors.approvals ? (
              <Alert type="error" onRetry={loadDashboard}>
                {sectionErrors.approvals}
              </Alert>
            ) : topApprovals.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="Nothing waiting for your approval"
                description="Outreach drafts and prepared application autofills will appear here for your review before anything is acted on."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {topApprovals.map((item) => (
                  <Card key={item.id} className="p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone={item.type === 'Outreach' ? 'emerald' : 'amber'}>
                          {item.type}
                        </Badge>
                        <span className="text-xs font-medium text-[#777777] truncate">
                          {item.company}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-[#080808] line-clamp-1">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#777777] line-clamp-2">{item.preview}</p>
                    </div>

                    <div className="pt-2 border-t border-[#EEEEEE] flex justify-end">
                      <Link to={item.to}>
                        <Button size="sm">Review</Button>
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>

          {/* 3. Top Matches (Dark-Green Accent Cards) */}
          <section aria-labelledby="top-matches-heading">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 id="top-matches-heading" className="text-lg font-bold text-[#080808]">
                Top matches
              </h2>
              <Link
                to="/opportunities"
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#24752C] hover:underline min-h-[24px]"
              >
                <span>See all jobs</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            {sectionErrors.matches ? (
              <Alert type="error" onRetry={loadDashboard}>
                {sectionErrors.matches}
              </Alert>
            ) : topMatches.length === 0 ? (
              <EmptyState
                icon={Target}
                title="No match scores calculated yet"
                description="Run matching across your discovered opportunities to see ranked skill compatibility and explanations."
                action={
                  <Button onClick={handleCalculateMatches} disabled={matchingNow}>
                    <Target className="w-4 h-4" aria-hidden="true" />
                    <span>{matchingNow ? 'Calculating...' : 'Calculate Match Scores'}</span>
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {topMatches.map((match) => {
                  const opp = match.opportunity || {};
                  const companyName = opp.company?.name || 'Company';
                  const companyInitial = companyName.charAt(0).toUpperCase();
                  const chips = [
                    opp.work_mode,
                    opp.experience_level,
                    ...(match.matching_skills || []).slice(0, 2),
                  ].filter(Boolean);

                  const scoreReady = isScoreAvailable(match);

                  return (
                    <Link
                      key={match.id}
                      to={`/opportunities/${opp.id}?tab=match`}
                      className="group featured-gradient-card rounded-[16px] p-5 text-white border border-[#262626] flex flex-col justify-between gap-4 h-full min-w-0 hover:-translate-y-0.5 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#080808] focus-visible:ring-offset-2"
                    >
                      <div className="space-y-3 min-w-0">
                        <div className="flex flex-wrap items-start justify-between gap-2.5">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-10 h-10 rounded-[12px] bg-[#B4F87C] text-[#080808] font-bold text-base flex items-center justify-center shrink-0">
                              {companyInitial}
                            </div>
                            <div className="min-w-0 flex-1">
                              <h3 className="text-base font-bold text-white truncate">
                                {opp.role}
                              </h3>
                              <p className="text-xs text-[#B0B0B0] truncate">{companyName}</p>
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#B4F87C] text-[#080808] shrink-0 max-w-full">
                            {scoreReady ? `${match.score}% Match` : 'Match score unavailable'}
                          </span>
                        </div>

                        {chips.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {chips.slice(0, 3).map((chip) => (
                              <span
                                key={chip}
                                className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/10 text-white border border-white/15"
                              >
                                {chip}
                              </span>
                            ))}
                          </div>
                        )}

                        <p className="text-xs text-[#B0B0B0] line-clamp-2 leading-relaxed break-words">
                          {match.explanation}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs text-[#B0B0B0] pt-2 border-t border-white/15 min-w-0">
                        <span className="inline-flex items-center gap-1 min-w-0 flex-1">
                          <MapPin className="w-3.5 h-3.5 text-[#B4F87C] shrink-0" aria-hidden="true" />
                          <span className="truncate">{opp.location || 'Remote'}</span>
                        </span>
                        <span className="font-semibold text-[#B4F87C] inline-flex items-center gap-1 shrink-0 group-hover:translate-x-0.5 transition-transform">
                          View <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* 4. Two Columns: Agent Activity + Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section aria-labelledby="agent-activity-heading">
          <Card className="p-5 sm:p-6 h-full">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#EAF9E1] text-[#245C28] flex items-center justify-center">
                  <Activity className="w-4 h-4" aria-hidden="true" />
                </div>
                <h2 id="agent-activity-heading" className="text-base font-bold text-[#080808]">
                  Agent activity
                </h2>
              </div>
            </div>

            {sectionErrors.activity ? (
              <Alert type="error" onRetry={loadDashboard}>
                {sectionErrors.activity}
              </Alert>
            ) : agentLogs.length === 0 ? (
              <p className="text-sm text-[#777777] py-6 text-center">
                Nothing has run yet. Discover opportunities, research a company, or prepare an
                application to see activity here.
              </p>
            ) : (
              <ul className="divide-y divide-[#EEEEEE]">
                {agentLogs.slice(0, 6).map((log) => {
                  const statusMeta = AGENT_STATUS[log.status] || {
                    label: log.status,
                    tone: 'slate',
                  };
                  const isOpen = Boolean(expandedLogs[log.id]);
                  const summary = summarizeAgentOutput(log);
                  return (
                    <li key={log.id} className="py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                            <span className="text-sm font-semibold text-[#080808]">
                              {AGENT_LABELS[log.agent_name] || log.agent_name}
                            </span>
                          </div>
                          <p className="text-xs text-[#777777] mt-1">
                            {new Date(log.created_at).toLocaleString()}
                          </p>
                        </div>

                        {summary && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedLogs((prev) => ({
                                ...prev,
                                [log.id]: !prev[log.id],
                              }))
                            }
                            aria-expanded={isOpen}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[#245C28] hover:bg-[#EAF9E1] transition-colors shrink-0 min-h-[28px]"
                          >
                            <span>Why</span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        )}
                      </div>

                      {isOpen && summary && (
                        <p className="mt-2 text-xs text-[#777777] bg-[#F8F8F8] border border-[#EEEEEE] rounded-[10px] p-2.5">
                          {summary}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </section>

        <section aria-labelledby="pipeline-heading">
          <Card className="p-5 sm:p-6 h-full">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#EAF9E1] text-[#245C28] flex items-center justify-center">
                  <GitBranch className="w-4 h-4" aria-hidden="true" />
                </div>
                <h2 id="pipeline-heading" className="text-base font-bold text-[#080808]">
                  Pipeline
                </h2>
              </div>
              <Link
                to="/applications"
                className="text-xs font-semibold text-[#24752C] hover:underline"
              >
                Open tracker
              </Link>
            </div>

            {sectionErrors.pipeline ? (
              <Alert type="error" onRetry={loadDashboard}>
                {sectionErrors.pipeline}
              </Alert>
            ) : (
              <div className="space-y-2.5">
                {pipelineStages.map((stage) => (
                  <Link
                    key={stage.label}
                    to={stage.to}
                    className="flex items-center justify-between gap-3 px-4 py-3 rounded-[12px] bg-[#171717] text-white border border-[#262626] hover:border-[#B4F87C] transition-colors min-h-[44px]"
                  >
                    <span className="text-sm font-medium text-white">{stage.label}</span>
                    <span className="inline-flex items-center gap-2">
                      <span className="text-base font-bold text-[#B4F87C]">{stage.count}</span>
                      <ChevronRight className="w-4 h-4 text-[#B0B0B0]" aria-hidden="true" />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </section>
      </div>
    </div>
  );
}
