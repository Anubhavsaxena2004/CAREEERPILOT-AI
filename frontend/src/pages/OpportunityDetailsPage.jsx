import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, ExternalLink, Mail, Sparkles, Target } from 'lucide-react';

import {
  Alert,
  Badge,
  Button,
  Card,
  LoadingSpinner,
  PageHeader,
} from '../components/UI';
import {
  companyService,
  extractErrorMessage,
  opportunityService,
  outreachService,
} from '../services/api';

export default function OpportunityDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [opportunity, setOpportunity] = useState(null);
  const [matchResult, setMatchResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState('');
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    let active = true;
    opportunityService
      .detail(id)
      .then((data) => active && setOpportunity(data))
      .catch((err) => active && setError(extractErrorMessage(err, 'Opportunity not found.')))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id]);

  const handleComputeMatch = async () => {
    setBusyAction('match');
    setError('');
    setStatusMsg('');
    try {
      const data = await opportunityService.match({ opportunity_id: Number(id) });
      setMatchResult(data.matches?.[0] || null);
      setStatusMsg('Match score calculated.');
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
      await companyService.research({
        company_id: opportunity.company.id,
        opportunity_id: opportunity.id,
      });
      setStatusMsg('Company research updated. Redirecting to Company Research...');
      setTimeout(() => navigate('/research'), 600);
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
      setStatusMsg('Outreach draft created for approval. Redirecting...');
      setTimeout(() => navigate('/outreach'), 600);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to generate outreach draft.'));
    } finally {
      setBusyAction('');
    }
  };

  if (loading) return <LoadingSpinner label="Loading opportunity details..." />;
  if (!opportunity) {
    return (
      <div>
        <Alert type="error">{error || 'Opportunity not found.'}</Alert>
        <Link to="/opportunities" className="inline-block mt-4 text-sm text-indigo-600 hover:underline">
          Back to Opportunities
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link
        to="/opportunities"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Opportunities
      </Link>

      <PageHeader
        title={opportunity.role}
        description={`${opportunity.company?.name} • ${opportunity.location || 'Remote'}`}
        actions={
          opportunity.application_url && (
            <a href={opportunity.application_url} target="_blank" rel="noreferrer">
              <Button variant="secondary" size="sm">
                External Posting <ExternalLink className="w-3.5 h-3.5" />
              </Button>
            </a>
          )
        }
      />

      {error && (
        <Alert type="error" className="mb-4">
          {error}
        </Alert>
      )}
      {statusMsg && (
        <Alert type="success" className="mb-4">
          {statusMsg}
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-6 space-y-5">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Role Description
            </h2>
            <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
              {opportunity.description || 'No description available.'}
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Extracted Requirements
            </h2>
            {opportunity.requirements?.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {opportunity.requirements.map((req) => (
                  <Badge key={req} tone="indigo">
                    {req}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No structured requirements extracted.</p>
            )}
          </div>

          {matchResult && (
            <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-indigo-950">Match Score</span>
                <Badge tone="indigo">{matchResult.score}%</Badge>
              </div>
              <p className="text-sm text-indigo-900 mt-2">{matchResult.explanation}</p>
            </div>
          )}
        </Card>

        <Card className="p-6 space-y-3 h-fit">
          <h2 className="text-base font-semibold text-slate-900 mb-2">AI Execution Actions</h2>
          <Button
            onClick={handleComputeMatch}
            disabled={!!busyAction}
            className="w-full justify-start"
          >
            <Target className="w-4 h-4" />
            {busyAction === 'match' ? 'Calculating...' : 'Calculate Match Score'}
          </Button>
          <Button
            variant="secondary"
            onClick={handleResearchCompany}
            disabled={!!busyAction}
            className="w-full justify-start"
          >
            <Building2 className="w-4 h-4" />
            {busyAction === 'research' ? 'Researching...' : 'Research Company'}
          </Button>
          <Button
            variant="secondary"
            onClick={handleGenerateOutreach}
            disabled={!!busyAction}
            className="w-full justify-start"
          >
            <Mail className="w-4 h-4" />
            {busyAction === 'outreach' ? 'Drafting...' : 'Draft Cold Email'}
          </Button>
          <Link to="/autofill" className="block">
            <Button variant="secondary" className="w-full justify-start">
              <Sparkles className="w-4 h-4" />
              Review Application Autofill
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}
