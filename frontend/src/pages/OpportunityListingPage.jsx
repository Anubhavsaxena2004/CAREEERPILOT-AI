import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Compass,
  ExternalLink,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';

import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  SkeletonCard,
} from '../components/UI';
import { extractErrorMessage, opportunityService } from '../services/api';
import { fuzzyScoreText } from '../utils/fuzzySearch';

export default function OpportunityListingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const initialSource = searchParams.get('source') || 'sample';

  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [failedAction, setFailedAction] = useState('list');
  const [message, setMessage] = useState('');

  const [query, setQuery] = useState(initialQ);
  const [locationFilter, setLocationFilter] = useState('');
  const [source, setSource] = useState(initialSource);
  const [selectedCompanies, setSelectedCompanies] = useState([]);
  const [selectedWorkMode, setSelectedWorkMode] = useState('any');
  const [selectedExperience, setSelectedExperience] = useState('any');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const activeListIdRef = useRef(0);
  const activeSearchIdRef = useRef(0);

  const fetchList = useCallback(async (params = {}) => {
    const reqId = ++activeListIdRef.current;
    setLoading(true);
    setError('');
    try {
      const data = await opportunityService.list(params);
      let rows = data.results || [];
      // Keep fuzzy-match fallback strictly scoped to the selected provider
      if (params.q && params.q.trim() && rows.length === 0) {
        const scopedParams = params.source ? { source: params.source } : {};
        const allData = await opportunityService.list(scopedParams);
        rows = allData.results || [];
      }
      if (reqId !== activeListIdRef.current) return [];
      setOpportunities(rows);
      return rows;
    } catch (err) {
      if (reqId !== activeListIdRef.current) return [];
      setOpportunities([]);
      setFailedAction('list');
      setError(extractErrorMessage(err, 'Failed to load opportunities.'));
      return [];
    } finally {
      if (reqId === activeListIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const qParam = searchParams.get('q') || '';
    const sourceParam = searchParams.get('source') || 'sample';
    setQuery(qParam);
    setSource(sourceParam);
    const params = { source: sourceParam };
    if (qParam) params.q = qParam;
    fetchList(params);
  }, [searchParams, fetchList]);

  const handleProviderChange = (nextSource) => {
    setSource(nextSource);
    setOpportunities([]);
    setSelectedCompanies([]);
    setError('');
    setMessage('');
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('source', nextSource);
    setSearchParams(nextParams, { replace: true });
  };

  const runDiscovery = async (overrideQuery) => {
    if (searching) return;
    const activeQuery = typeof overrideQuery === 'string' ? overrideQuery : query;
    const activeSource = source;
    const searchReqId = ++activeSearchIdRef.current;
    setSearching(true);
    setError('');
    setMessage('');
    setSelectedCompanies([]);
    try {
      if (activeSource === 'sample') {
        const listParams = { source: 'sample' };
        if (activeQuery.trim()) listParams.q = activeQuery.trim();
        const rows = await fetchList(listParams);
        if (searchReqId === activeSearchIdRef.current) {
          setMessage(`Loaded ${rows.length} stored sample opportunity record(s).`);
        }
        return;
      }

      const payload = {
        sources: [activeSource],
        location: locationFilter,
        limit: 10,
      };
      if (activeQuery.trim()) {
        payload.preferred_roles = [activeQuery.trim()];
      }

      const data = await opportunityService.search(payload);
      if (searchReqId !== activeSearchIdRef.current) return;

      const problem = data.provider_errors?.[activeSource];
      if (problem && data.count === 0) {
        setOpportunities([]);
        setFailedAction('discover');
        setError(`${activeSource}: ${problem}`);
        return;
      }

      if (data.count > 0 || !problem) {
        setMessage(`Discovered and stored ${data.count} opportunity record(s) from "${activeSource}".`);
      }

      const fetched = await fetchList({ q: activeQuery, source: activeSource });
      if (searchReqId !== activeSearchIdRef.current) return;
      if (fetched.length === 0 && Array.isArray(data.opportunities) && data.opportunities.length > 0) {
        setOpportunities(data.opportunities);
      }
      if (problem) {
        setFailedAction('discover');
        setError(`${activeSource}: ${problem}`);
      }
    } catch (err) {
      if (searchReqId !== activeSearchIdRef.current) return;
      setOpportunities([]);
      setFailedAction('discover');
      setError(extractErrorMessage(err, 'Opportunity search failed.'));
    } finally {
      if (searchReqId === activeSearchIdRef.current) {
        setSearching(false);
      }
    }
  };

  const handleSearchProviders = async (e) => {
    e.preventDefault();
    await runDiscovery();
  };

  const handleApplyServerFilter = (e) => {
    e?.preventDefault();
    setMobileFilterOpen(false);
    const next = new URLSearchParams(searchParams);
    if (query.trim()) {
      next.set('q', query.trim());
    } else {
      next.delete('q');
    }
    next.set('source', source);
    setSearchParams(next, { replace: true });
    fetchList({ q: query, source });
  };

  const availableCompanies = useMemo(() => {
    const names = new Set();
    opportunities.forEach((o) => {
      if (o.company?.name) names.add(o.company.name);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [opportunities]);

  const availableWorkModes = useMemo(() => {
    const modes = new Set();
    opportunities.forEach((o) => {
      if (o.work_mode) modes.add(o.work_mode);
    });
    return Array.from(modes);
  }, [opportunities]);

  const availableExperienceLevels = useMemo(() => {
    const levels = new Set();
    opportunities.forEach((o) => {
      if (o.experience_level) levels.add(o.experience_level);
    });
    return Array.from(levels);
  }, [opportunities]);

  const toggleCompany = (name) => {
    setSelectedCompanies((prev) =>
      prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name]
    );
  };

  const clearAllFilters = () => {
    setQuery('');
    setLocationFilter('');
    setSelectedCompanies([]);
    setSelectedWorkMode('any');
    setSelectedExperience('any');
    const next = new URLSearchParams();
    next.set('source', source);
    setSearchParams(next, { replace: true });
    fetchList({ source });
  };

  const filteredOpportunities = useMemo(() => {
    const hasQuery = Boolean(query.trim());
    const scored = [];

    for (const opp of opportunities) {
      if (
        selectedCompanies.length > 0 &&
        !selectedCompanies.includes(opp.company?.name)
      ) {
        continue;
      }
      if (selectedWorkMode !== 'any' && opp.work_mode !== selectedWorkMode) {
        continue;
      }
      if (selectedExperience !== 'any' && opp.experience_level !== selectedExperience) {
        continue;
      }
      if (locationFilter.trim()) {
        const loc = (opp.location || '').toLowerCase();
        if (!loc.includes(locationFilter.trim().toLowerCase())) {
          continue;
        }
      }

      if (hasQuery) {
        const titleCompanyHay = `${opp.role || ''} ${opp.company?.name || ''} ${(
          opp.requirements || []
        ).join(' ')}`;
        const fullHay = `${titleCompanyHay} ${opp.description || ''}`;
        const titleScore = fuzzyScoreText(titleCompanyHay, query);
        const fullScore = fuzzyScoreText(fullHay, query);
        const bestScore = Math.max(titleScore * 1.2, fullScore);
        if (bestScore <= 0) continue;
        scored.push({ opp, score: bestScore });
      } else {
        scored.push({ opp, score: 1 });
      }
    }

    if (hasQuery) {
      scored.sort((a, b) => b.score - a.score);
    }
    return scored.map((entry) => entry.opp);
  }, [opportunities, selectedCompanies, selectedWorkMode, selectedExperience, locationFilter, query]);

  const filterPanelContent = (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#888888] mb-1">
          Find Matching Jobs
        </p>
        <h2 className="text-base font-bold text-[#080808]">Filters</h2>
      </div>

      <form onSubmit={handleApplyServerFilter} className="space-y-4">
        <div>
          <label htmlFor="opp-search-input" className="block text-xs font-semibold text-[#080808] mb-1.5">
            Keyword or Role
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="opp-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by role or skill..."
              className="w-full pl-9 pr-3 py-2 rounded-[12px] border border-[#E5E5E5] bg-[#F8F8F8] text-sm text-[#080808] focus:bg-white focus:border-[#080808] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="opp-location-input" className="block text-xs font-semibold text-[#080808] mb-1.5">
            Location
          </label>
          <input
            id="opp-location-input"
            type="text"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            placeholder="Location (e.g. Remote)"
            className="w-full px-3 py-2 rounded-[12px] border border-[#E5E5E5] bg-[#F8F8F8] text-sm text-[#080808] focus:bg-white focus:border-[#080808] focus:outline-none"
          />
        </div>

        {availableCompanies.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-[#080808] mb-2">Companies</p>
            {selectedCompanies.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {selectedCompanies.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => toggleCompany(name)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#EAF9E1] text-[#245C28] border border-[#C8F5A8] min-h-[26px]"
                    aria-label={`Remove company filter ${name}`}
                  >
                    <span>{name}</span>
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
              {availableCompanies
                .filter((name) => !selectedCompanies.includes(name))
                .slice(0, 8)
                .map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => toggleCompany(name)}
                    className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#F8F8F8] text-[#777777] border border-[#EEEEEE] hover:text-[#080808] hover:border-[#080808] min-h-[26px]"
                  >
                    + {name}
                  </button>
                ))}
            </div>
          </div>
        )}

        {availableExperienceLevels.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-[#080808] mb-2">Experience Level</p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedExperience('any')}
                className={`px-3 py-1 rounded-full text-xs font-medium border min-h-[28px] ${
                  selectedExperience === 'any'
                    ? 'bg-[#B4F87C] text-[#080808] border-[#B4F87C] font-semibold'
                    : 'bg-[#F8F8F8] text-[#777777] border-[#EEEEEE] hover:text-[#080808]'
                }`}
              >
                Any
              </button>
              {availableExperienceLevels.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSelectedExperience(lvl)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border min-h-[28px] ${
                    selectedExperience === lvl
                      ? 'bg-[#B4F87C] text-[#080808] border-[#B4F87C] font-semibold'
                      : 'bg-[#F8F8F8] text-[#777777] border-[#EEEEEE] hover:text-[#080808]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        )}

        {availableWorkModes.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-[#080808] mb-2">Job Type</p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedWorkMode('any')}
                className={`px-3 py-1 rounded-full text-xs font-medium border min-h-[28px] ${
                  selectedWorkMode === 'any'
                    ? 'bg-[#B4F87C] text-[#080808] border-[#B4F87C] font-semibold'
                    : 'bg-[#F8F8F8] text-[#777777] border-[#EEEEEE] hover:text-[#080808]'
                }`}
              >
                Any
              </button>
              {availableWorkModes.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setSelectedWorkMode(mode)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border min-h-[28px] ${
                    selectedWorkMode === mode
                      ? 'bg-[#B4F87C] text-[#080808] border-[#B4F87C] font-semibold'
                      : 'bg-[#F8F8F8] text-[#777777] border-[#EEEEEE] hover:text-[#080808]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <Button type="submit" variant="secondary" size="sm" className="flex-1">
            Apply
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearAllFilters}
            className="flex-1"
          >
            Reset
          </Button>
        </div>
      </form>
    </div>
  );

  return (
    <div className="flex flex-col md:flex-row gap-6 items-start">
      {/* Desktop / Tablet Left Filter Panel */}
      <aside aria-label="Job filters" className="hidden md:block w-[272px] shrink-0">
        <Card className="p-5">{filterPanelContent}</Card>
      </aside>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Job filters"
        >
          <div
            className="fixed inset-0 bg-[#080808]/50"
            onClick={() => setMobileFilterOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-80 max-w-[85vw] h-full bg-white border-r border-[#EEEEEE] p-5 overflow-y-auto">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="p-1.5 rounded-lg text-[#777777] hover:text-[#080808]"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanelContent}
          </div>
        </div>
      )}

      {/* Right Results Area */}
      <div className="flex-1 min-w-0 w-full space-y-5">
        <Card className="p-4 sm:p-5">
          <form
            onSubmit={handleSearchProviders}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
          >
            <div className="flex items-center gap-2 md:hidden">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setMobileFilterOpen(true)}
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>Filters</span>
              </Button>
            </div>

            <select
              value={source}
              onChange={(e) => handleProviderChange(e.target.value)}
              aria-label="Discovery provider"
              className="w-full min-w-0 max-w-full sm:flex-1 rounded-[12px] border border-[#E5E5E5] px-3 py-2 text-sm bg-white text-[#080808] focus:border-[#080808] focus:outline-none min-h-[40px]"
            >
              <option value="sample">Sample Provider (Offline)</option>
              <option value="arbeitnow">Arbeitnow (Live, no key needed)</option>
              <option value="greenhouse">Greenhouse (Live, no key needed)</option>
              <option value="adzuna">Adzuna (Live, API key)</option>
              <option value="jooble">Jooble (Live, API key)</option>
            </select>

            <Button type="submit" disabled={searching} className="w-full sm:w-auto">
              <Compass className="w-4 h-4" aria-hidden="true" />
              <span>{searching ? 'Searching...' : 'Discover'}</span>
            </Button>
          </form>
        </Card>

        {error && (
          <Alert
            type="error"
            onRetry={() =>
              failedAction === 'discover'
                ? runDiscovery(query)
                : fetchList({ ...(query ? { q: query } : {}), source })
            }
          >
            {error}
          </Alert>
        )}
        {message && <Alert type="success">{message}</Alert>}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SkeletonCard lines={4} />
            <SkeletonCard lines={4} />
            <SkeletonCard lines={4} />
            <SkeletonCard lines={4} />
          </div>
        ) : filteredOpportunities.length === 0 ? (
          <EmptyState
            icon={Compass}
            title="No matching opportunities found"
            description={
              query.trim()
                ? `No stored opportunities matched "${query.trim()}". Click below to search the selected provider or reset filters.`
                : 'Choose a provider above and click Discover to load opportunities.'
            }
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button onClick={() => runDiscovery(query)} disabled={searching}>
                  <Compass className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {query.trim()
                      ? `Search "${query.trim()}" via ${source}`
                      : `Discover from ${source}`}
                  </span>
                </Button>
                {(opportunities.length > 0 || query.trim()) && (
                  <Button variant="secondary" onClick={clearAllFilters}>
                    Reset Filters
                  </Button>
                )}
              </div>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredOpportunities.map((opp) => (
              <Card key={opp.id} className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-[#080808] truncate">{opp.role}</h2>
                      <p className="text-sm text-[#24752C] font-semibold truncate">
                        {opp.company?.name}
                      </p>
                    </div>
                    <Badge tone={opp.is_sample ? 'amber' : 'emerald'} className="shrink-0">
                      {opp.is_sample ? 'Demo Opportunity' : opp.source || 'Stored'}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#777777] mt-2.5">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      {opp.location || 'Remote'}
                    </span>
                    {opp.work_mode && <Badge tone="slate">{opp.work_mode}</Badge>}
                    {opp.experience_level && <Badge tone="slate">{opp.experience_level}</Badge>}
                  </div>

                  <p className="text-sm text-[#777777] mt-3 line-clamp-3">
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

                <div className="flex items-center justify-between gap-2 mt-5 pt-3 border-t border-[#EEEEEE]">
                  <Link to={`/opportunities/${opp.id}`}>
                    <Button size="sm">View Details</Button>
                  </Link>
                  {opp.application_url && (
                    <a
                      href={opp.application_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#777777] hover:text-[#245C28]"
                    >
                      Apply Link <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
