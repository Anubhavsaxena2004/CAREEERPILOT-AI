import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  CheckSquare,
  ChevronDown,
  ClipboardCheck,
  Compass,
  Home,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  UserCircle,
  Users,
  X,
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';
import { applicationService, outreachService } from '../services/api';

const SIDEBAR_STORAGE_KEY = 'careerpilot_sidebar_collapsed';

const NAV_GROUPS = [
  {
    id: 'main',
    label: null,
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    id: 'job-search',
    label: 'JOB SEARCH',
    items: [
      { to: '/opportunities', label: 'Opportunities', icon: Compass },
      { to: '/applications', label: 'Applications', icon: ClipboardCheck },
    ],
  },
  {
    id: 'review',
    label: 'REVIEW',
    items: [{ to: '/approvals', label: 'Approvals', icon: CheckSquare, showBadge: true }],
  },
  {
    id: 'ai-tools',
    label: 'AI CAREER TOOLS',
    items: [
      { to: '/pathfinder', label: 'Portfolio Pathfinder', icon: Layers },
      { to: '/answerace', label: 'AnswerAce', icon: MessageSquare },
      { to: '/network', label: 'Network Navigator', icon: Users },
    ],
  },
  {
    id: 'you',
    label: 'YOU',
    items: [{ to: '/profile', label: 'Profile', icon: UserCircle }],
  },
];

const MOBILE_BAR_ITEMS = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/opportunities', label: 'Jobs', icon: Compass },
  { to: '/approvals', label: 'Approvals', icon: CheckSquare, showBadge: true },
  { to: '/applications', label: 'Tracker', icon: ClipboardCheck },
  { to: '/profile', label: 'Profile', icon: UserCircle },
];

function getRouteMeta(pathname) {
  if (pathname.startsWith('/opportunities/')) {
    return { title: 'Opportunity Details', subtitle: 'Overview, match analysis & company research' };
  }
  if (pathname.startsWith('/opportunities')) {
    return { title: 'Opportunities', subtitle: 'Discover roles and filter matches' };
  }
  if (pathname.startsWith('/applications')) {
    return { title: 'Applications', subtitle: 'Track stages from draft to offer' };
  }
  if (pathname.startsWith('/approvals')) {
    return { title: 'Approvals', subtitle: 'Review outreach drafts & application autofill' };
  }
  if (pathname.startsWith('/pathfinder')) {
    return { title: 'Portfolio Pathfinder', subtitle: 'AI project blueprints & roadmaps' };
  }
  if (pathname.startsWith('/answerace')) {
    return { title: 'AnswerAce', subtitle: 'AI interview answer coach & STAR feedback' };
  }
  if (pathname.startsWith('/network')) {
    return { title: 'Network Navigator', subtitle: 'Referral & outreach assistant' };
  }
  if (pathname.startsWith('/profile')) {
    return { title: 'Profile', subtitle: 'Resume extraction, skills & preferences' };
  }
  return { title: 'Dashboard', subtitle: null };
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(() => {
    try {
      const stored = localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (stored !== null) return stored === 'true';
      return typeof window !== 'undefined' && window.innerWidth < 1280;
    } catch {
      return false;
    }
  });
  const [hasStoredPref, setHasStoredPref] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) !== null;
    } catch {
      return false;
    }
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [pendingCount, setPendingCount] = useState(0);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const avatarMenuRef = useRef(null);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const q = params.get('q') || '';
    if (location.pathname.startsWith('/opportunities')) {
      setSearchTerm(q);
    }
  }, [location.pathname, location.search]);

  const loadPendingCount = useCallback(async () => {
    try {
      const [outreachRes, appsRes] = await Promise.allSettled([
        outreachService.list(),
        applicationService.list({ status: 'ready_for_review' }),
      ]);
      const outreachPending =
        outreachRes.status === 'fulfilled'
          ? (outreachRes.value?.results || []).filter((d) => d.status === 'pending_approval')
              .length
          : 0;
      const autofillPending =
        appsRes.status === 'fulfilled' ? (appsRes.value?.results || []).length : 0;
      setPendingCount(outreachPending + autofillPending);
    } catch {
      setPendingCount(0);
    }
  }, []);

  useEffect(() => {
    loadPendingCount();
    const handleRefresh = () => loadPendingCount();
    window.addEventListener('careerpilot:approvals-updated', handleRefresh);
    return () => window.removeEventListener('careerpilot:approvals-updated', handleRefresh);
  }, [loadPendingCount, location.pathname]);

  useEffect(() => {
    if (hasStoredPref) return undefined;
    const handleResize = () => {
      setCollapsed(window.innerWidth < 1280);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [hasStoredPref]);

  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileDrawerOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileDrawerOpen]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(e.target)) {
        setAvatarMenuOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setAvatarMenuOpen(false);
        setMobileDrawerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const toggleSidebar = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
        setHasStoredPref(true);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleLogout = () => {
    setAvatarMenuOpen(false);
    logout();
    navigate('/login');
  };

  const handleTopSearch = (e) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    navigate(trimmed ? `/opportunities?q=${encodeURIComponent(trimmed)}` : '/opportunities');
  };

  const firstName = (user?.name || '').trim().split(/\s+/)[0] || 'there';
  const userInitial = (user?.name || user?.email || 'S').trim().charAt(0).toUpperCase();
  const routeMeta = getRouteMeta(location.pathname);

  return (
    <div className="h-screen flex bg-[#F8F8F8] text-[#080808] overflow-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-[12px] focus:bg-[#B4F87C] focus:text-[#080808] focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* Tablet (72px rail) & Desktop (240px collapsible) Stationary Sidebar */}
      <aside
        aria-label="Sidebar navigation"
        className={`hidden md:flex flex-col h-full shrink-0 bg-white border-r border-[#EEEEEE] transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[240px]'
        }`}
      >
        <div
          className={`flex items-center border-b border-[#EEEEEE] shrink-0 h-16 ${
            collapsed ? 'justify-center px-2 gap-1' : 'justify-between px-4'
          }`}
        >
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#080808] rounded-lg"
            aria-label="CareerPilot AI Dashboard"
          >
            <div className="w-9 h-9 rounded-[12px] bg-[#080808] flex items-center justify-center text-[#B4F87C] shrink-0">
              <Briefcase className="w-4 h-4" aria-hidden="true" />
            </div>
            {!collapsed && (
              <span className="font-bold text-[#080808] text-[15px] tracking-tight truncate">
                CareerPilot AI
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={toggleSidebar}
            className="p-1.5 rounded-[10px] text-[#777777] hover:text-[#080808] hover:bg-[#F8F8F8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#080808] min-w-[28px] min-h-[28px] flex items-center justify-center"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav
          aria-label="Main navigation"
          className={`flex-1 min-h-0 px-3 py-3 space-y-3 ${
            collapsed ? 'overflow-visible' : 'overflow-y-auto'
          }`}
        >
          {NAV_GROUPS.map((group) => (
            <div key={group.id} className="space-y-1">
              {group.label && !collapsed && (
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#888888] mb-1.5">
                  {group.label}
                </p>
              )}
              {group.items.map(({ to, label, icon: Icon, showBadge }) => (
                <NavLink
                  key={to}
                  to={to}
                  aria-label={label}
                  title={collapsed ? label : undefined}
                  className={({ isActive }) =>
                    `group relative flex items-center rounded-[12px] text-sm font-medium transition-colors min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#080808] focus-visible:ring-offset-2 ${
                      collapsed ? 'justify-center px-2 py-2' : 'justify-between px-3 py-2'
                    } ${
                      isActive
                        ? 'bg-[#B4F87C] text-[#080808] font-semibold'
                        : 'text-[#080808] hover:bg-[#F8F8F8] hover:text-[#245C28]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#245C28]"
                        />
                      )}
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        {!collapsed && <span className="truncate">{label}</span>}
                      </span>

                      {showBadge && pendingCount > 0 && !collapsed && (
                        <span
                          aria-label={`${pendingCount} pending approvals`}
                          className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#101010] text-[#B4F87C]"
                        >
                          {pendingCount}
                        </span>
                      )}

                      {showBadge && pendingCount > 0 && collapsed && (
                        <span
                          aria-label={`${pendingCount} pending approvals`}
                          className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold bg-[#101010] text-[#B4F87C] flex items-center justify-center"
                        >
                          {pendingCount}
                        </span>
                      )}

                      {collapsed && (
                        <span
                          role="tooltip"
                          className="pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-[#101010] text-white text-xs font-medium whitespace-nowrap opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-all z-50"
                        >
                          {label}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-[#EEEEEE] shrink-0">
          {collapsed ? (
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
              className="group relative w-full flex items-center justify-center p-2.5 rounded-[12px] text-[#080808] hover:bg-[#F8F8F8] hover:text-[#245C28] transition-colors min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#080808]"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span
                role="tooltip"
                className="pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-[#101010] text-white text-xs font-medium whitespace-nowrap opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-all z-50"
              >
                Sign out
              </span>
            </button>
          ) : (
            <div className="space-y-2">
              <div className="px-2">
                <p className="text-xs font-semibold text-[#080808] truncate">
                  {user?.name || 'Student'}
                </p>
                <p className="text-[11px] text-[#777777] truncate">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[12px] text-xs font-semibold text-[#080808] hover:bg-[#F8F8F8] hover:text-[#245C28] transition-colors min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#080808]"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Right Content Area: Slim Top Bar + Independently Scrollable Main */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <header className="shrink-0 h-16 bg-white border-b border-[#EEEEEE] px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-3 z-30">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileDrawerOpen}
              className="md:hidden p-2 rounded-[12px] text-[#080808] hover:bg-[#F8F8F8] min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#080808]"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="text-base sm:text-lg font-bold text-[#080808] truncate leading-tight">
                {routeMeta.title}
              </p>
              <p className="text-xs text-[#777777] truncate">
                {routeMeta.subtitle || `Welcome back, ${firstName}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <form onSubmit={handleTopSearch} className="hidden sm:block relative">
              <Search
                className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search jobs..."
                aria-label="Search stored jobs"
                className="w-48 lg:w-64 pl-9 pr-3 py-1.5 rounded-[12px] bg-[#F8F8F8] border border-[#E5E5E5] text-sm text-[#080808] placeholder:text-[#888888] focus:bg-white focus:border-[#080808] focus:outline-none"
              />
            </form>

            <div className="relative" ref={avatarMenuRef}>
              <button
                type="button"
                onClick={() => setAvatarMenuOpen((prev) => !prev)}
                aria-label="Account menu"
                aria-expanded={avatarMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 p-1 pr-2.5 rounded-full bg-[#F8F8F8] border border-[#EEEEEE] hover:border-[#D8D8D8] transition-colors min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#080808]"
              >
                <span className="w-7 h-7 rounded-full bg-[#080808] text-[#B4F87C] text-xs font-bold flex items-center justify-center">
                  {userInitial}
                </span>
                <span className="hidden lg:inline text-xs font-semibold text-[#080808] max-w-[110px] truncate">
                  {user?.name || 'Account'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#777777]" aria-hidden="true" />
              </button>

              {avatarMenuOpen && (
                <div
                  role="menu"
                  aria-label="Account options"
                  className="absolute right-0 mt-2 w-52 rounded-[16px] bg-white border border-[#EEEEEE] shadow-lg p-2 z-50"
                >
                  <div className="px-3 py-2 border-b border-[#EEEEEE] mb-1">
                    <p className="text-xs font-semibold text-[#080808] truncate">
                      {user?.name || 'Student'}
                    </p>
                    <p className="text-[11px] text-[#777777] truncate">{user?.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    role="menuitem"
                    onClick={() => setAvatarMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-[10px] text-xs font-medium text-[#080808] hover:bg-[#EAF9E1] hover:text-[#245C28] min-h-[36px]"
                  >
                    <UserCircle className="w-4 h-4 text-[#245C28]" aria-hidden="true" />
                    <span>Profile &amp; Resume</span>
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-[10px] text-xs font-medium text-[#080808] hover:bg-[#F8F8F8] min-h-[36px]"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden p-4 sm:p-6 lg:p-8 pb-24 md:pb-8 focus:outline-none"
        >
          <div className="max-w-7xl w-full mx-auto">
            <Outlet />
          </div>
        </main>

        {/* Mobile Navigation Drawer (< 768px) */}
        {mobileDrawerOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Mobile navigation drawer">
            <div
              className="fixed inset-0 bg-[#080808]/50 backdrop-blur-[1px]"
              onClick={() => setMobileDrawerOpen(false)}
            />
            <div className="relative z-10 w-[280px] max-w-[85vw] h-full bg-white border-r border-[#EEEEEE] flex flex-col shadow-2xl">
              <div className="flex items-center justify-between px-4 h-16 border-b border-[#EEEEEE] shrink-0">
                <Link
                  to="/dashboard"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex items-center gap-2.5 min-w-0"
                >
                  <div className="w-9 h-9 rounded-[12px] bg-[#080808] flex items-center justify-center text-[#B4F87C] shrink-0">
                    <Briefcase className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span className="font-bold text-[#080808] text-[15px] tracking-tight truncate">
                    CareerPilot AI
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-[10px] text-[#777777] hover:text-[#080808] hover:bg-[#F8F8F8] min-w-[44px] min-h-[44px] flex items-center justify-center"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="px-3 pt-3 pb-1 sm:hidden">
                <form
                  onSubmit={(e) => {
                    handleTopSearch(e);
                    setMobileDrawerOpen(false);
                  }}
                  className="relative"
                >
                  <Search
                    className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search jobs..."
                    aria-label="Search stored jobs"
                    className="w-full pl-9 pr-3 py-2 rounded-[14px] bg-[#F8F8F8] border border-[#E5E5E5] text-sm text-[#080808] placeholder:text-[#888888] focus:bg-white focus:border-[#080808] focus:outline-none min-h-[42px]"
                  />
                </form>
              </div>

              <nav aria-label="Mobile drawer navigation" className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-4">
                {NAV_GROUPS.map((group) => (
                  <div key={group.id} className="space-y-1">
                    {group.label && (
                      <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#888888] mb-1">
                        {group.label}
                      </p>
                    )}
                    {group.items.map(({ to, label, icon: Icon, showBadge }) => (
                      <NavLink
                        key={to}
                        to={to}
                        onClick={() => setMobileDrawerOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center justify-between px-3 py-2.5 rounded-[12px] text-sm font-medium min-h-[44px] transition-colors ${
                            isActive
                              ? 'bg-[#B4F87C] text-[#080808] font-semibold'
                              : 'text-[#080808] hover:bg-[#F8F8F8]'
                          }`
                        }
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span className="truncate">{label}</span>
                        </span>
                        {showBadge && pendingCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#101010] text-[#B4F87C]">
                            {pendingCount}
                          </span>
                        )}
                      </NavLink>
                    ))}
                  </div>
                ))}
              </nav>

              <div className="p-3 border-t border-[#EEEEEE] shrink-0 space-y-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <div className="px-2">
                  <p className="text-xs font-semibold text-[#080808] truncate">
                    {user?.name || 'Student'}
                  </p>
                  <p className="text-[11px] text-[#777777] truncate">{user?.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    handleLogout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[12px] text-xs font-semibold text-[#080808] hover:bg-[#F8F8F8] min-h-[44px]"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Bottom Bar (< 768px) */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden shrink-0 bg-white border-t border-[#EEEEEE] px-1 py-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1 z-30"
        >
          {MOBILE_BAR_ITEMS.map(({ to, label, icon: Icon, showBadge }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-[12px] text-[11px] font-medium min-h-[48px] transition-colors ${
                  isActive
                    ? 'text-[#080808] bg-[#B4F87C] font-semibold'
                    : 'text-[#777777] hover:text-[#080808]'
                }`
              }
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{label}</span>
              {showBadge && pendingCount > 0 && (
                <span
                  aria-label={`${pendingCount} pending approvals`}
                  className="absolute top-1 right-2.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold bg-[#101010] text-[#B4F87C] flex items-center justify-center"
                >
                  {pendingCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
