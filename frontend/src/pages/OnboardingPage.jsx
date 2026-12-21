import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, Compass, FileText, UserCircle } from 'lucide-react';

import { Button, Card, LoadingSpinner, PageHeader } from '../components/UI';
import { opportunityService, profileService } from '../services/api';

export default function OnboardingPage() {
  const [profile, setProfile] = useState(null);
  const [oppCount, setOppCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([profileService.get(), opportunityService.list()])
      .then(([prof, opps]) => {
        if (!active) return;
        setProfile(prof);
        setOppCount(opps.count || 0);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading onboarding progress..." />;

  const hasSkills = (profile?.skills || []).length > 0;
  const hasPrefs = (profile?.preferred_roles || []).length > 0 || !!profile?.preferred_location;
  const hasOpps = oppCount > 0;

  const steps = [
    {
      title: '1. Upload your PDF Resume',
      description: 'Extract raw resume text securely using PyMuPDF so your background is ready.',
      done: hasSkills,
      to: '/resume',
      cta: 'Upload Resume',
      icon: FileText,
    },
    {
      title: '2. Complete your Candidate Profile',
      description: 'Add your skills, projects, education, preferred roles, and target location.',
      done: hasSkills && hasPrefs,
      to: '/profile',
      cta: 'Edit Profile',
      icon: UserCircle,
    },
    {
      title: '3. Discover & Match Opportunities',
      description: 'Search supported job providers and compute evidence-based match scores.',
      done: hasOpps,
      to: '/opportunities',
      cta: 'Discover Jobs',
      icon: Compass,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Onboarding"
        description="Set up your CareerPilot AI workspace in three focused steps."
      />

      <div className="space-y-4">
        {steps.map(({ title, description, done, to, cta, icon: Icon }) => (
          <Card key={title} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="mt-0.5">
                {done ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-300" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-indigo-600" />
                  <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
                </div>
                <p className="text-sm text-slate-500 mt-1">{description}</p>
              </div>
            </div>
            <Link to={to}>
              <Button variant={done ? 'secondary' : 'primary'} size="sm">
                {cta}
              </Button>
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
