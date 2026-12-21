import { useEffect, useState } from 'react';
import { Target } from 'lucide-react';

import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingSpinner,
  PageHeader,
} from '../components/UI';
import { extractErrorMessage, opportunityService } from '../services/api';

export default function MatchExplanationPage() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasRun, setHasRun] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    opportunityService
      .getSavedMatches()
      .then((data) => {
        if (!active) return;
        const list = data.matches || [];
        setMatches(list);
        if (list.length > 0) setHasRun(true);
      })
      .catch((err) => active && setError(extractErrorMessage(err, 'Failed to load saved matches.')))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const handleRunMatching = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await opportunityService.match({});
      setMatches(data.matches || []);
      setHasRun(true);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to run candidate-opportunity matching.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Match Explanation"
        description="Evidence-based compatibility scores comparing your skills with stored opportunities."
        actions={
          <Button onClick={handleRunMatching} disabled={loading}>
            <Target className="w-4 h-4" />
            {loading ? 'Matching...' : 'Run Matching Across Opportunities'}
          </Button>
        }
      />

      {error && (
        <Alert type="error" className="mb-4">
          {error}
        </Alert>
      )}

      {loading ? (
        <LoadingSpinner label="Computing evidence-based match scores..." />
      ) : !hasRun ? (
        <EmptyState
          icon={Target}
          title="Ready to analyze your fit"
          description="Click 'Run Matching Across Opportunities' to calculate skill overlap and gaps."
          action={<Button onClick={handleRunMatching}>Run Matching</Button>}
        />
      ) : matches.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No opportunities to match"
          description="Discover opportunities first, then return here to compute match scores."
        />
      ) : (
        <div className="space-y-4">
          {matches.map((match) => (
            <Card key={match.id} className="p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {match.opportunity?.role}
                  </h2>
                  <p className="text-sm text-indigo-600">{match.opportunity?.company?.name}</p>
                </div>
                <div className="flex items-center gap-2">
                  {match.opportunity?.is_sample && (
                    <Badge tone="amber">Sample AI Analysis</Badge>
                  )}
                  <Badge tone={match.score >= 60 ? 'emerald' : match.score >= 30 ? 'amber' : 'slate'}>
                    {match.score}% Match
                  </Badge>
                </div>
              </div>

              <p className="text-sm text-slate-700 mb-4">{match.explanation}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                <div>
                  <p className="text-xs font-medium text-emerald-700 uppercase tracking-wider mb-1.5">
                    Matching Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {match.matching_skills?.length > 0 ? (
                      match.matching_skills.map((s) => (
                        <Badge key={s} tone="emerald">
                          {s}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">None detected</span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-medium text-rose-700 uppercase tracking-wider mb-1.5">
                    Missing Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {match.missing_skills?.length > 0 ? (
                      match.missing_skills.map((s) => (
                        <Badge key={s} tone="rose">
                          {s}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">No gaps identified</span>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
