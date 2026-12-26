import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, ExternalLink, MapPin, Search } from 'lucide-react';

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

export default function OpportunityListingPage() {
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [query, setQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [source, setSource] = useState('sample');

  const fetchList = async (params = {}) => {
    setLoading(true);
    setError('');
    try {
      const data = await opportunityService.list(params);
      setOpportunities(data.results || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load opportunities.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, []);

  const handleSearchProviders = async (e) => {
    e.preventDefault();
    setSearching(true);
    setError('');
    setMessage('');
    try {
      const data = await opportunityService.search({
        sources: [source],
        location: locationFilter,
        limit: 10,
      });
      const problem = data.provider_errors?.[source];
      if (data.count > 0 || !problem) {
        setMessage(`Discovered and stored ${data.count} opportunity record(s) from "${source}".`);
      }
      // The provider already applied the location and may word it differently, for example
      // "Bangalore, Karnataka" for India. Filtering by it again would hide what was just found.
      await fetchList({ q: query });
      if (problem) setError(`${source}: ${problem}`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Opportunity search failed.'));
    } finally {
      setSearching(false);
    }
  };

  const handleFilter = (e) => {
    e.preventDefault();
    fetchList({ q: query, location: locationFilter });
  };

  return (
    <div>
      <PageHeader
        title="Opportunities"
        description="Discover roles from supported providers or filter stored opportunities."
      />

      <Card className="p-5 mb-6">
        <form onSubmit={handleSearchProviders} className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by role or skill..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="text"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            placeholder="Location (e.g. Remote)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="sample">Sample Provider (Offline)</option>
            <option value="adzuna">Adzuna (Live)</option>
            <option value="jooble">Jooble (Live)</option>
            <option value="greenhouse">Greenhouse (Live)</option>
            <option value="remotive">Remotive (Live)</option>
            <option value="arbeitnow">Arbeitnow (Live)</option>
          </select>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={handleFilter} className="flex-1">
              <Search className="w-4 h-4" /> Filter
            </Button>
            <Button type="submit" disabled={searching} className="flex-1">
              {searching ? 'Searching...' : 'Discover'}
            </Button>
          </div>
        </form>
      </Card>

      {error && (
        <Alert type="error" className="mb-4">
          {error}
        </Alert>
      )}
      {message && (
        <Alert type="success" className="mb-4">
          {message}
        </Alert>
      )}

      {loading ? (
        <LoadingSpinner label="Loading opportunities..." />
      ) : opportunities.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No opportunities stored yet"
          description="Select a provider above and click Discover to populate opportunities."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {opportunities.map((opp) => (
            <Card key={opp.id} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">{opp.role}</h2>
                    <p className="text-sm text-indigo-600 font-medium">{opp.company?.name}</p>
                  </div>
                  <Badge tone={opp.is_sample ? 'amber' : 'emerald'}>
                    {opp.is_sample ? 'DEMO DATA — Demo Opportunity' : opp.source || 'Stored'}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-2">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {opp.location || 'Remote'}
                  </span>
                  {opp.work_mode && <Badge tone="slate">{opp.work_mode}</Badge>}
                  {opp.experience_level && <Badge tone="slate">{opp.experience_level}</Badge>}
                </div>

                <p className="text-sm text-slate-600 mt-3 line-clamp-3">
                  {opp.description || 'No description provided.'}
                </p>

                {opp.requirements?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {opp.requirements.slice(0, 5).map((req) => (
                      <Badge key={req} tone="slate">
                        {req}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 mt-5 pt-3 border-t border-slate-100">
                <Link to={`/opportunities/${opp.id}`}>
                  <Button size="sm">View & Execute</Button>
                </Link>
                {opp.application_url && (
                  <a
                    href={opp.application_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-indigo-600"
                  >
                    Apply Link <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
