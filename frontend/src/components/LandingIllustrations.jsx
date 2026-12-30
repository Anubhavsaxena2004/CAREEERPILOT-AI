import { CheckCircle2, FileCheck2, FileText, Mail, ShieldCheck, Target } from 'lucide-react';

/**
 * Workspace Mockup styled in the monochrome + #B4F87C lime-green SaaS palette.
 */
export function HeroWorkspacePreview() {
  return (
    <div className="relative mx-auto w-full max-w-xl animate-float-slow">
      {/* Subtle Geometric Grid & Lime Glow Backdrop */}
      <svg
        aria-hidden="true"
        viewBox="0 0 520 440"
        className="absolute -inset-6 w-[calc(100%+3rem)] h-[calc(100%+3rem)] pointer-events-none select-none"
      >
        <defs>
          <radialGradient id="cp-hero-glow" cx="55%" cy="45%" r="52%">
            <stop offset="0%" stopColor="#B4F87C" stopOpacity="0.28" />
            <stop offset="65%" stopColor="#EAF9E1" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
          <pattern id="cp-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.2" fill="#D8D8D8" fillOpacity="0.7" />
          </pattern>
        </defs>
        <rect width="520" height="440" fill="url(#cp-dot-grid)" rx="28" />
        <circle cx="285" cy="215" r="205" fill="url(#cp-hero-glow)" />
        <path
          d="M420 55 C470 95, 495 165, 468 230"
          fill="none"
          stroke="#245C28"
          strokeOpacity="0.22"
          strokeWidth="1.8"
          strokeDasharray="6 6"
        />
        <circle cx="468" cy="230" r="5" fill="#B4F87C" stroke="#245C28" strokeWidth="1.5" />
      </svg>

      {/* Main Window Card */}
      <div className="relative rounded-2xl bg-white border border-[#D8D8D8] shadow-xl shadow-[#080808]/5 overflow-hidden">
        {/* Window Chrome */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#101010] text-white border-b border-[#242424]">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-[#3A3A3A]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#555555]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#B4F87C]" />
          </div>
          <span className="text-[11px] font-medium text-[#B0B0B0] tracking-wide">
            CareerPilot AI — Mission Control
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#171717] text-[#B4F87C] text-[10px] font-semibold border border-[#2C2C2C]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#B4F87C] animate-pulse-soft" />
            5 Agents Ready
          </span>
        </div>

        <div className="grid grid-cols-12">
          {/* Mini Left Sidebar */}
          <div className="hidden sm:flex sm:col-span-4 flex-col justify-between bg-white text-[#080808] p-3.5 border-r border-[#EEEEEE]">
            <div className="space-y-1.5 text-xs">
              <div className="px-2.5 py-1.5 rounded-md bg-[#B4F87C] text-[#080808] font-semibold flex items-center gap-2">
                <Target className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Match Analysis</span>
              </div>
              <div className="px-2.5 py-1.5 rounded-md text-[#080808] flex items-center gap-2">
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Resume &amp; Profile</span>
              </div>
              <div className="px-2.5 py-1.5 rounded-md text-[#080808] flex items-center gap-2">
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Outreach Queue</span>
              </div>
              <div className="px-2.5 py-1.5 rounded-md text-[#080808] flex items-center gap-2">
                <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Autofill Review</span>
              </div>
            </div>

            <div className="mt-6 p-3 rounded-lg bg-[#171717] text-white border border-[#262626]">
              <p className="text-[10px] uppercase tracking-wider text-[#B0B0B0]">Profile Fit</p>
              <p className="text-sm font-semibold text-white mt-0.5">100% Ready</p>
              <div className="h-1.5 w-full bg-[#2C2C2C] rounded-full mt-2 overflow-hidden">
                <div className="h-full w-full bg-[#B4F87C] rounded-full" />
              </div>
            </div>
          </div>

          {/* Main Workspace Preview */}
          <div className="col-span-12 sm:col-span-8 p-4 sm:p-5 bg-[#F8F8F8] space-y-3.5">
            <div className="rounded-xl bg-white border border-[#EEEEEE] p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#080808]">Backend Engineer Intern</p>
                  <p className="text-[11px] text-[#24752C] font-medium">Stripe • Remote</p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#B4F87C] text-[#080808]">
                  88% Match
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {['Python', 'Django', 'REST APIs', 'SQL'].map((skill) => (
                  <span
                    key={skill}
                    className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#EAF9E1] text-[#245C28] border border-[#C8F5A8]"
                  >
                    {skill}
                  </span>
                ))}
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#F8F8F8] text-[#777777] border border-[#EEEEEE]">
                  Gap: Kubernetes
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-white border border-[#EEEEEE] p-3.5">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-xs font-semibold text-[#080808]">
                  Outreach Draft — Human Approval
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#F8F8F8] text-[#080808] border border-[#D8D8D8]">
                  Pending Review
                </span>
              </div>
              <p className="text-[11px] text-[#777777] leading-relaxed">
                Referenced your <span className="font-medium text-[#080808]">CareerPilot AI</span>{' '}
                project &amp; Stripe&apos;s Python/API stack. Ready for your approval before sending.
              </p>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[#EAF9E1] border border-[#C8F5A8] px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs text-[#245C28] font-medium">
                <ShieldCheck className="w-4 h-4 text-[#245C28] shrink-0" aria-hidden="true" />
                <span>Greenhouse form mapped • 7/9 fields filled</span>
              </div>
              <CheckCircle2 className="w-4 h-4 text-[#245C28] shrink-0" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>

      {/* Floating Accent Chip */}
      <div className="hidden sm:flex items-center gap-2.5 absolute -bottom-4 -left-4 rounded-xl bg-[#171717] text-white border border-[#2A2A2A] px-3.5 py-2.5 shadow-lg">
        <div className="w-8 h-8 rounded-lg bg-[#B4F87C] text-[#080808] flex items-center justify-center">
          <Target className="w-4 h-4" aria-hidden="true" />
        </div>
        <div>
          <p className="text-[11px] font-semibold text-white">Evidence-Based Matching</p>
          <p className="text-[10px] text-[#B0B0B0]">Zero black-box guesses</p>
        </div>
      </div>
    </div>
  );
}

/**
 * Vector Illustration 1: PDF Resume -> Structured Candidate Profile
 */
export function ResumeVectorIllustration() {
  return (
    <svg viewBox="0 0 240 130" className="w-full h-32" aria-hidden="true">
      <rect x="8" y="8" width="224" height="114" rx="14" fill="#F8F8F8" stroke="#EEEEEE" />
      <rect x="22" y="24" width="64" height="82" rx="8" fill="#FFFFFF" stroke="#D8D8D8" strokeWidth="1.5" />
      <rect x="30" y="34" width="24" height="8" rx="3" fill="#EAF9E1" />
      <text x="34" y="40.5" fontSize="6" fontWeight="700" fill="#245C28">PDF</text>
      <rect x="30" y="49" width="46" height="4" rx="2" fill="#080808" />
      <rect x="30" y="58" width="38" height="4" rx="2" fill="#D8D8D8" />
      <rect x="30" y="67" width="44" height="4" rx="2" fill="#D8D8D8" />
      <rect x="30" y="76" width="32" height="4" rx="2" fill="#D8D8D8" />
      <rect x="30" y="88" width="46" height="8" rx="4" fill="#EAF9E1" />

      <path d="M94 65 H122" stroke="#245C28" strokeWidth="2" strokeDasharray="4 3" />
      <path d="M118 60 L125 65 L118 70" fill="none" stroke="#245C28" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      <rect x="132" y="22" width="86" height="86" rx="10" fill="#FFFFFF" stroke="#C8F5A8" strokeWidth="1.5" />
      <circle cx="150" cy="40" r="8" fill="#EAF9E1" />
      <circle cx="150" cy="38.5" r="2.8" fill="#245C28" />
      <path d="M144.5 45 C146 42.5, 154 42.5, 155.5 45" fill="#245C28" />
      <rect x="164" y="35" width="42" height="4.5" rx="2" fill="#080808" />
      <rect x="164" y="43" width="30" height="3.5" rx="1.75" fill="#777777" />
      <rect x="142" y="57" width="28" height="12" rx="6" fill="#EAF9E1" stroke="#C8F5A8" />
      <rect x="174" y="57" width="34" height="12" rx="6" fill="#B4F87C" />
      <rect x="142" y="75" width="66" height="7" rx="3.5" fill="#F8F8F8" stroke="#EEEEEE" />
      <rect x="142" y="87" width="52" height="7" rx="3.5" fill="#F8F8F8" stroke="#EEEEEE" />
    </svg>
  );
}

/**
 * Vector Illustration 2: Multi-provider Discovery & Evidence Skill Matching
 */
export function MatchVectorIllustration() {
  return (
    <svg viewBox="0 0 240 130" className="w-full h-32" aria-hidden="true">
      <rect x="8" y="8" width="224" height="114" rx="14" fill="#F8F8F8" stroke="#EEEEEE" />
      <rect x="20" y="22" width="102" height="24" rx="7" fill="#FFFFFF" stroke="#C8F5A8" strokeWidth="1.5" />
      <rect x="28" y="29" width="48" height="4.5" rx="2" fill="#080808" />
      <rect x="28" y="37" width="34" height="3.5" rx="1.75" fill="#24752C" />
      <rect x="92" y="28" width="24" height="12" rx="6" fill="#B4F87C" />
      <text x="96" y="36.5" fontSize="6.5" fontWeight="700" fill="#080808">88%</text>

      <rect x="20" y="53" width="102" height="24" rx="7" fill="#FFFFFF" stroke="#EEEEEE" />
      <rect x="28" y="60" width="44" height="4.5" rx="2" fill="#777777" />
      <rect x="28" y="68" width="30" height="3.5" rx="1.75" fill="#D8D8D8" />
      <rect x="92" y="59" width="24" height="12" rx="6" fill="#EAF9E1" />
      <text x="96" y="67.5" fontSize="6.5" fontWeight="700" fill="#245C28">74%</text>

      <rect x="20" y="84" width="102" height="24" rx="7" fill="#FFFFFF" stroke="#EEEEEE" />
      <rect x="28" y="91" width="52" height="4.5" rx="2" fill="#777777" />
      <rect x="28" y="99" width="28" height="3.5" rx="1.75" fill="#D8D8D8" />

      <rect x="134" y="22" width="86" height="86" rx="10" fill="#171717" />
      <circle cx="177" cy="54" r="20" fill="none" stroke="#2D2D2D" strokeWidth="6" />
      <circle
        cx="177"
        cy="54"
        r="20"
        fill="none"
        stroke="#B4F87C"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray="125.6"
        strokeDashoffset="18"
        transform="rotate(-90 177 54)"
      />
      <text x="167" y="57" fontSize="9.5" fontWeight="700" fill="#FFFFFF">88%</text>
      <rect x="146" y="84" width="28" height="10" rx="5" fill="#B4F87C" />
      <rect x="178" y="84" width="30" height="10" rx="5" fill="#2D2D2D" />
    </svg>
  );
}

/**
 * Vector Illustration 3: Website Tech Research & Human-Approved Outreach
 */
export function OutreachVectorIllustration() {
  return (
    <svg viewBox="0 0 240 130" className="w-full h-32" aria-hidden="true">
      <rect x="8" y="8" width="224" height="114" rx="14" fill="#F8F8F8" stroke="#EEEEEE" />
      <rect x="20" y="22" width="76" height="86" rx="9" fill="#FFFFFF" stroke="#D8D8D8" />
      <rect x="20" y="22" width="76" height="14" rx="9" fill="#101010" />
      <circle cx="29" cy="29" r="2" fill="#555555" />
      <circle cx="35" cy="29" r="2" fill="#888888" />
      <circle cx="41" cy="29" r="2" fill="#B4F87C" />
      <rect x="28" y="45" width="52" height="5" rx="2.5" fill="#080808" />
      <rect x="28" y="55" width="60" height="4" rx="2" fill="#D8D8D8" />
      <rect x="28" y="64" width="26" height="10" rx="5" fill="#EAF9E1" />
      <rect x="57" y="64" width="28" height="10" rx="5" fill="#EAF9E1" />
      <rect x="28" y="82" width="58" height="16" rx="5" fill="#F8F8F8" stroke="#EEEEEE" />

      <rect x="108" y="22" width="112" height="86" rx="10" fill="#FFFFFF" stroke="#C8F5A8" strokeWidth="1.5" />
      <rect x="118" y="31" width="56" height="5" rx="2.5" fill="#080808" />
      <rect x="180" y="29" width="30" height="10" rx="5" fill="#F8F8F8" stroke="#D8D8D8" />
      <rect x="118" y="44" width="92" height="4" rx="2" fill="#D8D8D8" />
      <rect x="118" y="52" width="84" height="4" rx="2" fill="#D8D8D8" />
      <rect x="118" y="60" width="72" height="4" rx="2" fill="#D8D8D8" />
      <rect x="148" y="80" width="28" height="16" rx="5" fill="#101010" />
      <rect x="180" y="80" width="30" height="16" rx="5" fill="#B4F87C" />
      <path d="M190 88 L193.5 91.5 L200 84.5" fill="none" stroke="#080808" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Vector Illustration 4: Greenhouse Form Autofill & Application Tracker
 */
export function AutofillVectorIllustration() {
  return (
    <svg viewBox="0 0 240 130" className="w-full h-32" aria-hidden="true">
      <rect x="8" y="8" width="224" height="114" rx="14" fill="#F8F8F8" stroke="#EEEEEE" />
      <rect x="24" y="20" width="192" height="90" rx="10" fill="#FFFFFF" stroke="#D8D8D8" strokeWidth="1.5" />
      <rect x="36" y="32" width="76" height="5" rx="2.5" fill="#080808" />
      <rect x="36" y="40" width="110" height="4" rx="2" fill="#888888" />
      <rect x="166" y="33" width="38" height="12" rx="6" fill="#B4F87C" />
      <text x="175" y="41.5" fontSize="6" fontWeight="700" fill="#080808">Filled</text>
      <line x1="36" y1="53" x2="204" y2="53" stroke="#EEEEEE" />

      <rect x="36" y="61" width="64" height="5" rx="2.5" fill="#080808" />
      <rect x="36" y="69" width="84" height="4" rx="2" fill="#888888" />
      <rect x="166" y="62" width="38" height="12" rx="6" fill="#EAF9E1" stroke="#C8F5A8" />
      <text x="173" y="70.5" fontSize="6" fontWeight="700" fill="#245C28">Attach</text>
      <line x1="36" y1="81" x2="204" y2="81" stroke="#EEEEEE" />

      <rect x="36" y="88" width="88" height="5" rx="2.5" fill="#080808" />
      <rect x="36" y="96" width="68" height="4" rx="2" fill="#888888" />
      <rect x="158" y="89" width="46" height="12" rx="6" fill="#171717" />
      <text x="167" y="97.5" fontSize="6" fontWeight="700" fill="#FFFFFF">Review</text>
    </svg>
  );
}

/**
 * Pipeline Vector Diagram for the Dark "Problem -> Solution" Showcase (#101010)
 */
export function ProblemSolutionDiagram() {
  return (
    <svg viewBox="0 0 420 260" className="w-full h-auto" aria-hidden="true">
      <rect x="10" y="14" width="175" height="232" rx="16" fill="#171717" stroke="#2D2D2D" />
      <text x="26" y="38" fontSize="10" fontWeight="700" fill="#B0B0B0" letterSpacing="0.8">MANUAL JOB HUNT</text>

      <rect x="26" y="54" width="143" height="36" rx="8" fill="#101010" stroke="#333333" strokeDasharray="4 3" />
      <text x="38" y="70" fontSize="9.5" fontWeight="600" fill="#FFFFFF">12+ Open Job Tabs</text>
      <text x="38" y="82" fontSize="8" fill="#888888">Duplicate listings, no fit score</text>

      <rect x="26" y="102" width="143" height="36" rx="8" fill="#101010" stroke="#333333" strokeDasharray="4 3" />
      <text x="38" y="118" fontSize="9.5" fontWeight="600" fill="#FFFFFF">Generic Cold Emails</text>
      <text x="38" y="130" fontSize="8" fill="#888888">Zero company stack research</text>

      <rect x="26" y="150" width="143" height="36" rx="8" fill="#101010" stroke="#333333" strokeDasharray="4 3" />
      <text x="38" y="166" fontSize="9.5" fontWeight="600" fill="#FFFFFF">Repetitive Form Typing</text>
      <text x="38" y="178" fontSize="8" fill="#888888">Lost track of applications</text>

      <rect x="26" y="200" width="143" height="28" rx="8" fill="#222222" stroke="#3A3A3A" />
      <text x="46" y="217" fontSize="9" fontWeight="600" fill="#B0B0B0">High Effort • Low Signal</text>

      {/* Connector */}
      <path d="M192 130 H226" stroke="#B4F87C" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M220 123 L228 130 L220 137" fill="none" stroke="#B4F87C" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

      {/* CareerPilot Way */}
      <rect x="234" y="14" width="176" height="232" rx="16" fill="#171717" stroke="#B4F87C" strokeWidth="1.5" />
      <text x="250" y="38" fontSize="10" fontWeight="700" fill="#B4F87C" letterSpacing="0.8">CAREERPILOT PIPELINE</text>

      <rect x="250" y="54" width="144" height="36" rx="8" fill="#202020" stroke="#333333" />
      <text x="262" y="70" fontSize="9.5" fontWeight="600" fill="#FFFFFF">Single Structured Profile</text>
      <text x="262" y="82" fontSize="8" fill="#B0B0B0">PDF parsed once, reviewed first</text>

      <rect x="250" y="102" width="144" height="36" rx="8" fill="#202020" stroke="#333333" />
      <text x="262" y="118" fontSize="9.5" fontWeight="600" fill="#FFFFFF">Skill Overlap + Company Fit</text>
      <text x="262" y="130" fontSize="8" fill="#B0B0B0">Clear match % and gap analysis</text>

      <rect x="250" y="150" width="144" height="36" rx="8" fill="#202020" stroke="#333333" />
      <text x="262" y="166" fontSize="9.5" fontWeight="600" fill="#FFFFFF">Tailored Drafts &amp; Autofill</text>
      <text x="262" y="178" fontSize="8" fill="#B0B0B0">Human-approved before action</text>

      <rect x="250" y="200" width="144" height="28" rx="8" fill="#B4F87C" />
      <text x="266" y="217" fontSize="9" fontWeight="700" fill="#080808">Focused • Transparent • Yours</text>
    </svg>
  );
}
