import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Menu,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';

import {
  AutofillVectorIllustration,
  HeroWorkspacePreview,
  MatchVectorIllustration,
  OutreachVectorIllustration,
  ProblemSolutionDiagram,
  ResumeVectorIllustration,
} from '../components/LandingIllustrations';
import { useAuth } from '../hooks/useAuth';

const SUPPORTED_ECOSYSTEM = [
  'Greenhouse',
  'Adzuna',
  'Jooble',
  'Remotive',
  'Arbeitnow',
  'PyMuPDF',
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    agent: 'ProfileAgent',
    title: 'Parse your resume into a reusable profile',
    description:
      'Upload a PDF resume once. PyMuPDF extracts text with SHA-256 deduplication and populates profile fields for you to review and confirm before saving.',
    illustration: ResumeVectorIllustration,
  },
  {
    step: '02',
    agent: 'DiscoveryAgent',
    title: 'Discover roles & compute evidence-based matches',
    description:
      'Search across Greenhouse boards, Adzuna, Jooble, Remotive, and Arbeitnow. Duplicate postings are removed and every role is scored against your actual skills with clear gaps.',
    illustration: MatchVectorIllustration,
  },
  {
    step: '03',
    agent: 'ResearchAgent + OutreachAgent',
    title: 'Research company stacks & draft tailored outreach',
    description:
      'Reads public company websites to identify technologies, connects them to your projects, and drafts personalized cold emails queued strictly for your review and approval.',
    illustration: OutreachVectorIllustration,
  },
  {
    step: '04',
    agent: 'ApplicationAgent',
    title: 'Review form autofill & track every application',
    description:
      'Inspects employer Greenhouse forms, maps known candidate facts, highlights custom questions needing your answer, and tracks progress from draft to offer.',
    illustration: AutofillVectorIllustration,
  },
];

const SAFETY_PILLARS = [
  {
    icon: Bot,
    title: 'Works without API keys',
    description:
      'Every agent ships with built-in parsers and heuristics. Add Gemini, OpenAI, Tavily, or Hunter.io keys later only when you want extra providers.',
  },
  {
    icon: ShieldCheck,
    title: 'Human approval before action',
    description:
      'CareerPilot AI never sends cold emails on its own and never auto-submits employer forms. You review, edit, and stay in complete control.',
  },
  {
    icon: ClipboardCheck,
    title: 'Full per-user audit trail',
    description:
      'Every agent run, match explanation, outreach decision, and application status change is isolated per account and logged transparently.',
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const primaryCtaTo = isAuthenticated ? '/dashboard' : '/signup';
  const primaryCtaLabel = isAuthenticated ? 'Open Workspace' : 'Get Started';

  return (
    <div className="min-h-screen bg-white text-[#080808] overflow-x-hidden">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#EEEEEE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#080808] flex items-center justify-center text-[#B4F87C]">
              <Briefcase className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <span className="font-semibold text-[#080808] text-sm sm:text-base tracking-tight block leading-none">
                CareerPilot AI
              </span>
              <span className="text-[11px] text-[#777777] block mt-0.5">
                Autonomous Career Platform
              </span>
            </div>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#080808]"
          >
            <a href="#problem" className="hover:text-[#245C28] transition-colors">
              Why CareerPilot
            </a>
            <a href="#how-it-works" className="hover:text-[#245C28] transition-colors">
              How It Works
            </a>
            <a href="#safety" className="hover:text-[#245C28] transition-colors">
              Safety &amp; Agents
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            {!isAuthenticated && (
              <Link
                to="/login"
                className="px-4 py-2 rounded-lg text-sm font-medium text-[#080808] bg-white border border-[#EEEEEE] hover:bg-[#F8F8F8] hover:text-[#245C28] transition-colors"
              >
                Sign In
              </Link>
            )}
            <Link
              to={primaryCtaTo}
              className="group inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#B4F87C] text-[#080808] hover:bg-[#A3EC67] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245C28] focus-visible:ring-offset-2"
            >
              <span>{primaryCtaLabel}</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-[#080808] hover:bg-[#F8F8F8]"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#EEEEEE] bg-white px-4 py-4 space-y-3">
            <a
              href="#problem"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-[#080808] hover:text-[#245C28] py-1.5"
            >
              Why CareerPilot
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-[#080808] hover:text-[#245C28] py-1.5"
            >
              How It Works
            </a>
            <a
              href="#safety"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-[#080808] hover:text-[#245C28] py-1.5"
            >
              Safety &amp; Agents
            </a>
            <div className="pt-2 border-t border-[#EEEEEE] flex flex-col gap-2">
              {!isAuthenticated && (
                <Link
                  to="/login"
                  className="w-full text-center px-4 py-2 rounded-lg text-sm font-medium border border-[#EEEEEE] text-[#080808]"
                >
                  Sign In
                </Link>
              )}
              <Link
                to={primaryCtaTo}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#B4F87C] text-[#080808]"
              >
                <span>{primaryCtaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative pt-12 pb-16 sm:pt-20 sm:pb-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-6 space-y-6 animate-fade-up">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EAF9E1] border border-[#C8F5A8] text-[#245C28] text-xs font-semibold">
                  <span className="w-2 h-2 rounded-full bg-[#245C28] animate-pulse-soft" />
                  <span>5-Agent Career Execution Platform for Students</span>
                </div>

                <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#080808] leading-[1.12]">
                  Stop juggling job tabs.{' '}
                  <span className="text-[#24752C]">Execute applications with clarity.</span>
                </h1>

                <p className="text-base sm:text-lg text-[#777777] leading-relaxed max-w-xl">
                  Job hunting breaks down across scattered boards, generic cold emails, and repetitive
                  application forms. CareerPilot AI turns one PDF resume into evidence-based role
                  matches, company stack research, human-approved outreach drafts, and ready-to-review
                  autofill mappings.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1 animate-fade-up-delay-1">
                  <Link
                    to={primaryCtaTo}
                    className="group inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-[#B4F87C] text-[#080808] hover:bg-[#A3EC67] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245C28] focus-visible:ring-offset-2"
                  >
                    <span>{isAuthenticated ? 'Go to Dashboard' : 'Get Started Free'}</span>
                    <ArrowRight
                      className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>

                  <a
                    href="#how-it-works"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-white text-[#080808] border border-[#EEEEEE] hover:bg-[#F8F8F8] hover:border-[#D8D8D8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#080808] focus-visible:ring-offset-2"
                  >
                    <Compass className="w-4 h-4 text-[#245C28]" aria-hidden="true" />
                    <span>See How It Works</span>
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs sm:text-sm text-[#777777] animate-fade-up-delay-2">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#245C28]" aria-hidden="true" />
                    Runs without API keys
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#245C28]" aria-hidden="true" />
                    Explicit outreach approval
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#245C28]" aria-hidden="true" />
                    Zero auto-submissions
                  </span>
                </div>
              </div>

              <div className="lg:col-span-6 animate-fade-up-delay-1">
                <HeroWorkspacePreview />
              </div>
            </div>
          </div>
        </section>

        {/* Supported Providers & Stack Strip */}
        <section
          aria-label="Supported job sources and tools"
          className="border-y border-[#EEEEEE] bg-[#F8F8F8] py-7"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#888888] shrink-0">
              Discovers &amp; prepares across
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2">
              {SUPPORTED_ECOSYSTEM.map((item) => (
                <span
                  key={item}
                  className="text-sm font-semibold tracking-tight text-[#080808]"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Problem & Solution Dark Showcase Section (#101010) */}
        <section id="problem" className="py-16 sm:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl bg-[#101010] text-white p-6 sm:p-10 lg:p-14 border border-[#222222] overflow-hidden relative">
              <div
                aria-hidden="true"
                className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#B4F87C]/10 blur-3xl pointer-events-none"
              />

              <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-6 space-y-5">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#B4F87C]">
                    <UserCheck className="w-4 h-4" aria-hidden="true" />
                    The Problem We Solve
                  </span>

                  <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-white">
                    Manual job hunting wastes energy on busywork, not{' '}
                    <span className="text-[#B4F87C]">real preparation.</span>
                  </h2>

                  <p className="text-sm sm:text-base text-[#B0B0B0] leading-relaxed">
                    Students often apply blindly without knowing which skills they already cover,
                    send unresearched cold emails, and lose track of where each application stands.
                    CareerPilot AI unifies the entire workflow into one structured workspace.
                  </p>

                  <div className="grid grid-cols-3 gap-3 pt-2">
                    <div className="rounded-2xl bg-[#171717] border border-[#262626] p-4 transition-transform duration-200 hover:-translate-y-0.5">
                      <p className="text-2xl font-bold text-white">5</p>
                      <p className="text-xs text-[#B0B0B0] mt-1">Specialized AI Agents</p>
                    </div>
                    <div className="rounded-2xl bg-[#171717] border border-[#262626] p-4 transition-transform duration-200 hover:-translate-y-0.5">
                      <p className="text-2xl font-bold text-white">6</p>
                      <p className="text-xs text-[#B0B0B0] mt-1">Job Discovery Sources</p>
                    </div>
                    <div className="rounded-2xl bg-[#171717] border border-[#262626] p-4 transition-transform duration-200 hover:-translate-y-0.5">
                      <p className="text-2xl font-bold text-[#B4F87C]">100%</p>
                      <p className="text-xs text-[#B0B0B0] mt-1">Human-Controlled</p>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <div className="rounded-2xl bg-[#171717] border border-[#262626] p-4">
                    <ProblemSolutionDiagram />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works — 4 Illustrated Workflow Cards */}
        <section id="how-it-works" className="pb-16 sm:pb-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#24752C]">
                How CareerPilot AI Works
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#101010] mt-2">
                From raw PDF resume to interview-ready applications in four clear stages
              </h2>
              <p className="text-sm sm:text-base text-[#777777] mt-3">
                Each stage is powered by an auditable agent that explains its reasoning and keeps
                you in charge of every external action.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {WORKFLOW_STEPS.map(({ step, agent, title, description, illustration: Illustration }) => (
                <div
                  key={step}
                  className="group rounded-2xl bg-white border border-[#EEEEEE] p-6 hover:border-[#D8D8D8] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between gap-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#245C28] bg-[#EAF9E1] border border-[#C8F5A8] px-2.5 py-1 rounded-full">
                        Step {step}
                      </span>
                      <span className="text-xs font-medium text-[#888888]">{agent}</span>
                    </div>

                    <div className="transition-transform duration-300 group-hover:scale-[1.015]">
                      <Illustration />
                    </div>

                    <h3 className="text-lg font-semibold text-[#101010] mt-5">{title}</h3>
                    <p className="text-sm text-[#777777] mt-2 leading-relaxed">{description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Safety & Architecture Features */}
        <section id="safety" className="py-16 bg-[#F8F8F8] border-t border-[#EEEEEE]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#24752C]">
                Built For Trust
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#101010] mt-2">
                Autonomous execution without losing control
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {SAFETY_PILLARS.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="rounded-2xl bg-white border border-[#EEEEEE] p-6 hover:-translate-y-1 hover:border-[#D8D8D8] transition-all duration-300"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#EAF9E1] text-[#245C28] border border-[#C8F5A8] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-[#101010]">{title}</h3>
                  <p className="text-sm text-[#777777] mt-2 leading-relaxed">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final Conversion CTA Banner */}
        <section className="py-16 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl bg-[#101010] text-white p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 border border-[#222222]">
              <div className="max-w-2xl space-y-3">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Ready to simplify your{' '}
                  <span className="text-[#B4F87C]">career search?</span>
                </h2>
                <p className="text-sm sm:text-base text-[#B0B0B0] leading-relaxed">
                  Upload your resume, build your structured profile, and let CareerPilot AI organize
                  discovery, company research, outreach drafts, and autofill prep in minutes.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full lg:w-auto">
                <Link
                  to={primaryCtaTo}
                  className="group inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-[#B4F87C] text-[#080808] hover:bg-[#A3EC67] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B4F87C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101010]"
                >
                  <span>{isAuthenticated ? 'Go to Dashboard' : 'Get Started Free'}</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
                {!isAuthenticated && (
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center px-5 py-3 rounded-xl text-sm font-semibold bg-white text-[#080808] hover:bg-[#F8F8F8] transition-colors"
                  >
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer (#101010) */}
      <footer className="bg-[#101010] border-t border-[#222222] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#B0B0B0]">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-[#B4F87C]" aria-hidden="true" />
            <span className="font-semibold text-white">CareerPilot AI</span>
            <span>— Autonomous AI Career Execution Platform</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#problem" className="hover:text-[#B4F87C] transition-colors">
              Problem &amp; Solution
            </a>
            <a href="#how-it-works" className="hover:text-[#B4F87C] transition-colors">
              How It Works
            </a>
            <Link to="/login" className="hover:text-[#B4F87C] transition-colors">
              Sign In
            </Link>
            <Link
              to="/signup"
              className="font-semibold text-[#B4F87C] hover:underline transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
