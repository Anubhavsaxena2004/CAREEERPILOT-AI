import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  FileCheck2,
  FileText,
  Globe,
  Mail,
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
import {
  companyService,
  extractErrorMessage,
  opportunityService,
  outreachService,
} from '../services/api';

const TABS = [
  { id: 'overview', label: 'Overview', icon: FileText },
  { id: 'match', label: 'Match Analysis', icon: Target },
  { id: 'research', label: 'Company Research', icon: Building2 },
];

export default function OpportunityDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');

  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'overview'
  );
  const [opportunity, setOpportunity] = useState(null);
  const [matchResult, setMatchResult] = useState(null);
  const [researchResult, setResearchResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState('');
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (TABS.some((t) => t.id === tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [oppRes, savedMatchesRes] = await Promise.allSettled([
        opportunityService.detail(id),
        opportunityService.getSavedMatches(),
      ]);
      if (oppRes.status === 'fulfilled') {
        setOpportunity(oppRes.value);
      } else {
        setError(extractErrorMessage(oppRes.reason, 'Opportunity not found.'));
      }

      if (savedMatchesRes.status === 'fulfilled') {
        const existing = (savedMatchesRes.value?.matches || []).find(
          (m) => String(m.opportunity?.id) === String(id)
        );
        if (existing) setMatchResult(existing);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next, { replace: true });
  };

  const handleComputeMatch = async () => {
    setBusyAction('match');
    setError('');
    setStatusMsg('');
    try {
      const data = await opportunityService.match({ opportunity_id: Number(id) });
      setMatchResult(data.matches?.[0] || null);
      setStatusMsg('Match score calculated.');
      window.dispatchEvent(new Event('careerpilot:approvals-updated'));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to compute match score.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleResearchCompany = async () => {
    if (!opportunity?.company?.id) return;
    setBusyAction('research');
    setError('');
    setStatusMsg('');
    try {
      const data = await companyService.research({
        company_id: opportunity.company.id,
        opportunity_id: opportunity.id,
      });
      setResearchResult(data);
      if (data.company) {
        setOpportunity((prev) => (prev ? { ...prev, company: data.company } : prev));
      }
      setStatusMsg('Company research updated.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to research company.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleGenerateOutreach = async () => {
    if (!opportunity?.company?.id) return;
    setBusyAction('outreach');
    setError('');
    setStatusMsg('');
    try {
      await outreachService.generate({
        company_id: opportunity.company.id,
        opportunity_id: opportunity.id,
      });
      window.dispatchEvent(new Event('careerpilot:approvals-updated'));
      navigate('/approvals?tab=outreach');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to generate outreach draft.'));
    } finally {
      setBusyAction('');
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <SkeletonCard lines={2} />
        <SkeletonCard lines={5} />
      </div>
    );
  }

  if (!opportunity) {
    return (
      <div className="space-y-4">
        <Alert type="error" onRetry={loadDetails}>
          {error || 'Opportunity not found.'}
        </Alert>
        <Link to="/opportunities" className="inline-block text-sm font-semibold text-[#24752C] hover:underline">
          Back to Opportunities
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/opportunities"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#777777] hover:text-[#080808]"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Opportunities</span>
      </Link>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-[#080808]">{opportunity.role}</h1>
              {opportunity.is_sample && <Badge tone="amber">Demo Opportunity</Badge>}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm text-[#777777]">
              <span className="font-semibold text-[#24752C]">{opportunity.company?.name}</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                {opportunity.location || 'Remote'}
              </span>
              {opportunity.work_mode && <Badge tone="slate">{opportunity.work_mode}</Badge>}
              {opportunity.experience_level && (
                <Badge tone="slate">{opportunity.experience_level}</Badge>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link to={`/approvals?tab=autofill&opportunity=${opportunity.id}`}>
              <Button size="sm">
                <FileCheck2 className="w-4 h-4" aria-hidden="true" />
                <span>Prepare Autofill</span>
              </Button>
            </Link>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleGenerateOutreach}
              disabled={!!busyAction}
            >
              <Mail className="w-4 h-4" aria-hidden="true" />
              <span>{busyAction === 'outreach' ? 'Drafting...' : 'Draft Cold Email'}</span>
            </Button>
            {opportunity.application_url && (
              <a href={opportunity.application_url} target="_blank" rel="noreferrer">
                <Button variant="secondary" size="sm">
                  <span>External Posting</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </Button>
              </a>
            )}
          </div>
        </div>
      </Card>

      {error && <Alert type="error">{error}</Alert>}
      {statusMsg && <Alert type="success">{statusMsg}</Alert>}

      <div
        role="tablist"
        aria-label="Opportunity sections"
        className="inline-flex flex-wrap rounded-[12px] bg-white border border-[#EEEEEE] p-1"
      >
        {TABS.map(({ id: tabId, label, icon: Icon }) => (
          <button
            key={tabId}
            type="button"
            role="tab"
            aria-selected={activeTab === tabId}
            onClick={() => switchTab(tabId)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-[10px] text-sm font-semibold transition-colors min-h-[36px] ${
              activeTab === tabId
                ? 'bg-[#B4F87C] text-[#080808]'
                : 'text-[#777777] hover:text-[#080808]'
            }`}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <Card role="tabpanel" aria-label="Role overview" className="p-6 space-y-5">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#777777] mb-2">
              Role Description
            </h2>
            <p className="text-sm text-[#080808] whitespace-pre-line leading-relaxed">
              {opportunity.description || 'No description available.'}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#777777] mb-2">
              Extracted Requirements
            </h2>
            {opportunity.requirements?.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {opportunity.requirements.map((req) => (
                  <Badge key={req} tone="emerald">
                    {req}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#777777]">No structured requirements extracted.</p>
            )}
          </div>
        </Card>
      )}

      {activeTab === 'match' && (
        <div role="tabpanel" aria-label="Match analysis" className="space-y-4">
          {!matchResult ? (
            <EmptyState
              icon={Target}
              title="Match score not calculated yet"
              description="Compare your structured skills and profile against this role's requirements."
              action={
                <Button onClick={handleComputeMatch} disabled={!!busyAction}>
                  <Target className="w-4 h-4" aria-hidden="true" />
                  <span>{busyAction === 'match' ? 'Calculating...' : 'Calculate Match Score'}</span>
                </Button>
              }
            />
          ) : (
            <Card className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#080808]">Evidence-Based Match Analysis</h2>
                  <p className="text-sm text-[#777777] mt-1">{matchResult.explanation}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {matchResult.score_available !== false &&
                  ((matchResult.matching_skills?.length || 0) > 0 ||
                    (matchResult.missing_skills?.length || 0) > 0 ||
                    Number(matchResult.score) > 0) ? (
                    <Badge tone={matchResult.score >= 60 ? 'lime' : 'emerald'}>
                      {matchResult.score}% Match
                    </Badge>
                  ) : (
                    <Badge tone="slate">Match score unavailable</Badge>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#EEEEEE]">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#245C28] mb-2">
                    Matching Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {matchResult.matching_skills?.length > 0 ? (
                      matchResult.matching_skills.map((s) => (
                        <Badge key={s} tone="emerald">
                          {s}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-[#777777]">None detected</span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#777777] mb-2">
                    Missing Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {matchResult.missing_skills?.length > 0 ? (
                      matchResult.missing_skills.map((s) => (
                        <Badge key={s} tone="slate">
                          {s}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-[#777777]">No gaps identified</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleComputeMatch}
                  disabled={!!busyAction}
                >
                  {busyAction === 'match' ? 'Recalculating...' : 'Recalculate Match'}
                </Button>
              </div>
            </Card>
          )}
        </div>
      )}

      {activeTab === 'research' && (
        <div role="tabpanel" aria-label="Company research" className="space-y-4">
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#080808]">
                  {opportunity.company?.name}
                </h2>
                {opportunity.company?.website && (
                  <a
                    href={opportunity.company.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#24752C] hover:underline mt-0.5"
                  >
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{opportunity.company.website}</span>
                  </a>
                )}
              </div>

              <Button onClick={handleResearchCompany} disabled={!!busyAction} size="sm">
                <Building2 className="w-4 h-4" aria-hidden="true" />
                <span>
                  {busyAction === 'research' ? 'Researching...' : 'Run Company Research'}
                </span>
              </Button>
            </div>

            <p className="text-sm text-[#080808] leading-relaxed">
              {researchResult?.research_summary ||
                opportunity.company?.description ||
                'No company research stored yet. Click "Run Company Research" to inspect their public site.'}
            </p>

            {researchResult?.extracted_technologies?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {researchResult.extracted_technologies.map((tech) => (
                  <Badge key={tech} tone="emerald">
                    {tech}
                  </Badge>
                ))}
              </div>
            )}

            {researchResult?.research?.required_skills?.length > 0 && (
              <p className="text-sm text-[#080808] bg-[#EAF9E1] border border-[#C8F5A8] rounded-[12px] p-3.5">
                <span className="font-semibold text-[#245C28]">
                  Your fit: {researchResult.research.candidate_match}%.
                </span>{' '}
                {researchResult.research.reason}
              </p>
            )}

            {researchResult?.fetch_note && (
              <p className="text-xs text-[#777777]">Note: {researchResult.fetch_note}</p>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
