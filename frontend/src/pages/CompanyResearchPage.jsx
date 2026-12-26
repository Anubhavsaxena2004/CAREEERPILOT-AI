import { useEffect, useState } from 'react';
import { Building2, Globe } from 'lucide-react';

import {
  Alert,
  Badge,
  Button,
  Card,
  LoadingSpinner,
  PageHeader,
} from '../components/UI';
import { companyService, extractErrorMessage } from '../services/api';

export default function CompanyResearchPage() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [latestResearch, setLatestResearch] = useState(null);

  const [companyName, setCompanyName] = useState('');
  const [website, setWebsite] = useState('');

  const loadCompanies = async () => {
    try {
      const data = await companyService.list();
      setCompanies(data.results || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load companies.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanies();
  }, []);

  const handleResearch = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const data = await companyService.research({
        company_name: companyName,
        website,
      });
      setLatestResearch(data);
      setCompanyName('');
      setWebsite('');
      await loadCompanies();
    } catch (err) {
      setError(extractErrorMessage(err, 'Company research failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Company Research"
        description="Extract public website metadata and technology stack summaries using BeautifulSoup."
      />

      <Card className="p-6 mb-6">
        <form onSubmit={handleResearch} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Company Name (e.g. Stripe)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="url"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="https://example.com (optional)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Researching...' : 'Run Company Research'}
          </Button>
        </form>
      </Card>

      {error && (
        <Alert type="error" className="mb-4">
          {error}
        </Alert>
      )}

      {latestResearch && (
        <Card className="p-6 mb-6 border-indigo-200 bg-indigo-50/40">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-base font-semibold text-slate-900">
              {latestResearch.company?.name}
            </h2>
            <Badge tone={latestResearch.website_fetched ? 'emerald' : 'amber'}>
              {latestResearch.website_fetched ? 'Website Parsed' : 'Summary Saved'}
            </Badge>
          </div>
          <p className="text-sm text-slate-700">{latestResearch.research_summary}</p>
          {latestResearch.extracted_technologies?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {latestResearch.extracted_technologies.map((tech) => (
                <Badge key={tech} tone="indigo">
                  {tech}
                </Badge>
              ))}
            </div>
          )}
          {latestResearch.research?.required_skills?.length > 0 && (
            <p className="text-sm text-slate-700 mt-3">
              <span className="font-medium">
                Your match: {latestResearch.research.candidate_match}%.
              </span>{' '}
              {latestResearch.research.reason}
            </p>
          )}
          {latestResearch.fetch_note && (
            <p className="text-xs text-slate-500 mt-2">Note: {latestResearch.fetch_note}</p>
          )}
        </Card>
      )}

      {loading ? (
        <LoadingSpinner label="Loading researched companies..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {companies.map((c) => (
            <Card key={c.id} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-sm font-semibold text-slate-900">{c.name}</h3>
                </div>
                <div className="flex items-center gap-2">
                  {c.description?.includes('[Sample Company Research]') && (
                    <Badge tone="amber">Sample Company Research</Badge>
                  )}
                  {c.website && (
                    <a
                      href={c.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline"
                    >
                      <Globe className="w-3.5 h-3.5" /> Website
                    </a>
                  )}
                </div>
              </div>
              <p className="text-sm text-slate-600 mt-2">
                {c.description || 'No research summary stored yet.'}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
