import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  Bot,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Code2,
  Cpu,
  Database,
  FileText,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Sigma,
  Sliders,
  Sun,
  User,
  X,
} from 'lucide-react';
import { NavSection } from '../types';
import { useApp } from '../store/AppContext';
import { getNextRecommendedTopic, getOverallRoadmapStats } from '../utils/metrics';
import { CommandPalette } from './CommandPalette';
import { Button, EASE, Logo } from './baton/BatonPrimitives';
import { Tooltip } from './ui';

interface NavItem {
  id: NavSection;
  label: string;
  group: string;
  icon: React.ReactNode;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', group: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'calendar', label: 'Calendar', group: 'Overview', icon: <CalendarDays className="w-4 h-4" /> },
      { id: 'planner', label: 'Daily Planner', group: 'Overview', icon: <CheckSquare className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Learning',
    items: [
      { id: 'roadmap', label: 'AI/ML Roadmap', group: 'Learning', icon: <MapIcon className="w-4 h-4" /> },
      { id: 'math', label: 'Mathematics', group: 'Learning', icon: <Sigma className="w-4 h-4" /> },
      { id: 'dsa', label: 'DSA Tracker', group: 'Learning', icon: <Code2 className="w-4 h-4" /> },
      { id: 'resources', label: 'Resources', group: 'Learning', icon: <BookOpen className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Projects',
    items: [
      { id: 'sopy', label: 'SoPY Workspace', group: 'Projects', icon: <Bot className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Insights',
    items: [
      { id: 'analytics', label: 'Analytics', group: 'Insights', icon: <BarChart3 className="w-4 h-4" /> },
      { id: 'reports', label: 'Progress Reports', group: 'Insights', icon: <FileText className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Settings',
    items: [
      { id: 'preferences', label: 'Preferences', group: 'Settings', icon: <Sliders className="w-4 h-4" /> },
      { id: 'data', label: 'Data Management', group: 'Settings', icon: <Database className="w-4 h-4" /> },
    ],
  },
];

const FLAT_NAV = NAV_GROUPS.flatMap((g) => g.items);

export const Layout: React.FC<{ children: React.ReactNode; showNav?: boolean }> = ({
  children,
  showNav = true,
}) => {
  const {
    state,
    activeSection,
    navigate,
    theme,
    toggleTheme,
    sidebarCollapsed,
    setSidebarCollapsed,
    toasts,
    dismissToast,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [moreNavOpen, setMoreNavOpen] = useState(false);

  const quickMenuRef = useRef<HTMLDivElement | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const moreNavRef = useRef<HTMLDivElement | null>(null);

  const overall = getOverallRoadmapStats(state.phases);
  const nextRec = getNextRecommendedTopic(state.phases);
  const isDashboard = activeSection === 'dashboard';

  const currentNavMeta =
    FLAT_NAV.find((i) => i.id === activeSection) ??
    (activeSection === 'settings'
      ? { id: 'settings' as NavSection, label: 'Preferences', group: 'Settings', icon: <Sliders className="w-4 h-4" /> }
      : FLAT_NAV[0]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (quickMenuRef.current && !quickMenuRef.current.contains(e.target as Node)) {
        setQuickMenuOpen(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
      if (moreNavRef.current && !moreNavRef.current.contains(e.target as Node)) {
        setMoreNavOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleNav = (id: NavSection) => {
    navigate(id);
    setMobileOpen(false);
    setMoreNavOpen(false);
  };

  const isNavItemActive = (id: NavSection) => {
    if (activeSection === 'settings' && id === 'preferences') return true;
    return activeSection === id;
  };

  const renderSidebarInner = (collapsed: boolean, isMobile = false) => (
    <div className="flex flex-col h-full bg-[var(--bg-sidebar)] backdrop-blur-xl border-r border-[var(--border-subtle)] select-none">
      {/* Brand Header */}
      <div
        className={`h-14 px-3.5 border-b border-[var(--border-subtle)] flex items-center ${
          collapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        {!collapsed && (
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="text-left cursor-pointer"
          >
            <Logo label="Baton × AI" className="text-[15px] text-[var(--text-primary)]" />
          </button>
        )}

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.06] cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <Tooltip label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} side="right">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!collapsed)}
              className="p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.06] transition-colors cursor-pointer"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </Tooltip>
        )}
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 px-2.5 py-3 space-y-4 overflow-y-auto">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <div className="px-2.5 mb-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                {group.label}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = isNavItemActive(item.id);
                const btn = (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`relative w-full flex items-center ${
                      collapsed ? 'justify-center px-0 py-2' : 'gap-2.5 px-2.5 py-1.5'
                    } rounded-lg text-[13px] transition-all cursor-pointer ${
                      active
                        ? 'bg-white/[0.07] text-[var(--text-primary)] border border-[var(--border-subtle)] font-medium'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.04] border border-transparent'
                    }`}
                  >
                    {active && !collapsed && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-[var(--accent)]" />
                    )}
                    <span className={active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}>
                      {item.icon}
                    </span>
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );

                return collapsed ? (
                  <div key={item.id} className="flex justify-center">
                    <Tooltip label={item.label} side="right">
                      {btn}
                    </Tooltip>
                  </div>
                ) : (
                  btn
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Profile & Progress */}
      <div className="p-2.5 border-t border-[var(--border-subtle)] space-y-2">
        {!collapsed ? (
          <div className="bg-white/[0.03] border border-[var(--border-subtle)] rounded-xl p-2.5 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[var(--text-secondary)]">Roadmap</span>
              <span className="font-mono text-[var(--accent)] tabular-nums">{overall.pct}%</span>
            </div>
            <div className="w-full h-1 bg-white/[0.07] rounded-full overflow-hidden">
              <div
                className="h-1 bg-gradient-to-r from-[#8fc22f] to-[#c8ff4d] transition-all duration-300"
                style={{ width: `${overall.pct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
              <span>
                {overall.completed}/{overall.total}
              </span>
              <span className="truncate max-w-[115px]">{state.profile.hardware.gpu}</span>
            </div>
          </div>
        ) : (
          <Tooltip label={`Roadmap: ${overall.pct}% (${overall.completed}/${overall.total})`} side="right">
            <div className="w-full py-1.5 flex justify-center text-[11px] font-mono text-[var(--accent)] bg-white/[0.03] border border-[var(--border-subtle)] rounded-lg">
              {overall.pct}%
            </div>
          </Tooltip>
        )}

        <button
          type="button"
          onClick={() => handleNav('preferences')}
          className={`w-full flex items-center ${
            collapsed ? 'justify-center py-1.5' : 'gap-2.5 px-2 py-1.5'
          } rounded-lg hover:bg-white/[0.04] transition-colors cursor-pointer`}
          title={state.profile.name}
        >
          <div className="w-6 h-6 rounded-full bg-[var(--accent)] text-[#0a0c07] flex items-center justify-center text-[11px] font-semibold shrink-0">
            D
          </div>
          {!collapsed && (
            <div className="text-left min-w-0">
              <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                {state.profile.name}
              </div>
              <div className="text-[10px] text-[var(--text-muted)] truncate">
                {state.profile.targetRole}
              </div>
            </div>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex text-[var(--text-primary)] relative z-10">
      {/* Desktop Collapsible Sidebar (shown on Workspace views) */}
      {!isDashboard && (
        <aside
          className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 ease-out z-20 ${
            sidebarCollapsed ? 'w-[64px]' : 'w-60'
          }`}
        >
          {renderSidebarInner(sidebarCollapsed)}
        </aside>
      )}

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.25, ease: EASE }}
              className="relative w-64 max-w-[82vw] h-full z-50"
            >
              {renderSidebarInner(false, true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0">
        {isDashboard ? (
          /* Baton Fixed Top Nav on Home / Dashboard */
          <motion.header
            className="fixed inset-x-0 top-0 z-50 bg-gradient-to-b from-void/95 via-void/80 to-void/40 backdrop-blur-md"
            initial={{ opacity: 0, y: -12 }}
            animate={showNav ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <div className="frame relative flex h-16 items-center justify-between md:h-[clamp(64px,5.6vw,96px)]">
              <button
                type="button"
                onClick={() => handleNav('dashboard')}
                className="text-[18px] md:text-[clamp(17px,1.3vw,24px)] cursor-pointer"
                aria-label="Home"
              >
                <Logo label="Baton × AI" />
              </button>

              <nav className="hidden items-center gap-[2vw] lg:flex" aria-label="Primary">
                {(
                  [
                    ['Roadmap', 'roadmap'],
                    ['DSA', 'dsa'],
                    ['SoPY', 'sopy'],
                    ['Calendar', 'calendar'],
                    ['Analytics', 'analytics'],
                  ] as [string, NavSection][]
                ).map(([label, target]) => (
                  <button
                    key={target}
                    type="button"
                    onClick={() => handleNav(target)}
                    className="text-[clamp(13px,0.95vw,17px)] text-ink/65 transition-colors hover:text-ink cursor-pointer"
                  >
                    {label}
                  </button>
                ))}

                <div className="relative" ref={moreNavRef}>
                  <button
                    type="button"
                    onClick={() => setMoreNavOpen((v) => !v)}
                    className="inline-flex items-center gap-1 text-[clamp(13px,0.95vw,17px)] text-ink/65 transition-colors hover:text-ink cursor-pointer"
                  >
                    Workspace
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  {moreNavOpen && (
                    <div className="animate-modal-in glass absolute left-0 mt-3 w-52 rounded-xl p-1.5 z-50">
                      {(
                        [
                          ['Daily Planner', 'planner'],
                          ['Mathematics', 'math'],
                          ['Resources', 'resources'],
                          ['Progress Reports', 'reports'],
                          ['Preferences', 'preferences'],
                          ['Data Management', 'data'],
                        ] as [string, NavSection][]
                      ).map(([label, target]) => (
                        <button
                          key={target}
                          type="button"
                          onClick={() => handleNav(target)}
                          className="w-full text-left px-3 py-1.5 rounded-lg text-xs text-ink/80 hover:text-lime hover:bg-white/[0.06] cursor-pointer"
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </nav>

              <div className="flex items-center gap-2.5 md:gap-[0.8vw]">
                <span className="hidden items-center gap-2 whitespace-nowrap rounded-full border border-white/10 bg-black/30 px-[1em] py-[0.55em] font-mono text-[clamp(11px,0.85vw,15px)] text-ink/90 xl:inline-flex">
                  <span className="live-dot h-2 w-2 rounded-full bg-lime" />
                  local-first saved
                </span>

                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 font-mono text-xs text-ink/80 hover:border-lime/40 hover:text-lime transition-colors cursor-pointer"
                  title="Command Palette (Ctrl+K)"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">⌘K</span>
                </button>

                <Button
                  onClick={() =>
                    nextRec
                      ? navigate({
                          section: 'roadmap',
                          phaseId: nextRec.phase.id,
                          topicId: nextRec.topic.id,
                        })
                      : navigate('roadmap')
                  }
                  className="h-9 px-4 text-[13px] md:h-[clamp(38px,2.7vw,50px)] md:px-[1.5em] md:text-[clamp(13px,0.95vw,17px)]"
                >
                  Continue
                </Button>

                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/5 lg:hidden cursor-pointer"
                  aria-label="Open menu"
                >
                  <Menu className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.header>
        ) : (
          /* Sticky Top Workspace Bar for Sub-Pages */
          <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 border-b border-[var(--border-subtle)] bg-[#040504]/85 backdrop-blur-md flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-1.5 rounded-full bg-white/[0.05] border border-[var(--border-subtle)] text-[var(--text-primary)] cursor-pointer"
                aria-label="Open navigation"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0">
                <button
                  type="button"
                  onClick={() => handleNav('dashboard')}
                  className="hidden sm:inline text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer"
                >
                  Overview
                </button>
                <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-[var(--text-muted)]" />
                <span className="font-medium text-[var(--text-primary)] truncate">
                  {currentNavMeta.label}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                title="Open Command Palette (Ctrl+K)"
              >
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <span className="hidden md:inline">Search or jump...</span>
                <kbd className="hidden sm:inline-block font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/[0.05] text-[var(--text-muted)]">
                  ⌘K
                </kbd>
              </button>

              <div className="relative" ref={quickMenuRef}>
                <button
                  type="button"
                  onClick={() => setQuickMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] text-xs font-medium transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Quick Action</span>
                </button>

                {quickMenuOpen && (
                  <div className="animate-modal-in glass absolute right-0 mt-2 w-52 rounded-xl p-1.5 z-50">
                    {[
                      { label: 'Plan Today’s Study', section: 'planner' as NavSection, icon: <CheckSquare className="w-3.5 h-3.5" /> },
                      { label: 'Schedule Calendar Event', section: 'calendar' as NavSection, icon: <CalendarDays className="w-3.5 h-3.5" /> },
                      { label: 'Create SoPY Issue', section: 'sopy' as NavSection, icon: <Bot className="w-3.5 h-3.5" /> },
                      { label: 'Track DSA Problem', section: 'dsa' as NavSection, icon: <Code2 className="w-3.5 h-3.5" /> },
                      { label: 'Save Resource / Note', section: 'resources' as NavSection, icon: <BookOpen className="w-3.5 h-3.5" /> },
                    ].map((act) => (
                      <button
                        key={act.label}
                        type="button"
                        onClick={() => {
                          navigate(act.section);
                          setQuickMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.06] transition-colors cursor-pointer text-left"
                      >
                        <span className="text-[var(--accent)]">{act.icon}</span>
                        <span>{act.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                className="p-1.5 rounded-full bg-white/[0.04] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                aria-label="Toggle color theme"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((v) => !v)}
                  className="p-1.5 rounded-full bg-white/[0.04] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  aria-label="Profile menu"
                >
                  <User className="w-4 h-4" />
                </button>

                {profileMenuOpen && (
                  <div className="animate-modal-in glass absolute right-0 mt-2 w-64 rounded-xl p-3 z-50 space-y-2.5">
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        {state.profile.name}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        {state.profile.degree}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white/[0.04] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] space-y-1 font-mono">
                      <div className="flex items-center gap-1.5 text-[var(--accent)]">
                        <Cpu className="w-3 h-3" />
                        <span>Hardware Profile</span>
                      </div>
                      <div>{state.profile.hardware.cpu}</div>
                      <div>{state.profile.hardware.gpu}</div>
                      <div>{state.profile.hardware.ram}</div>
                    </div>
                    <div className="pt-1 border-t border-[var(--border-subtle)] flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          navigate('preferences');
                          setProfileMenuOpen(false);
                        }}
                        className="text-left text-xs px-2 py-1.5 rounded-lg hover:bg-white/[0.05] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Preferences
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigate('data');
                          setProfileMenuOpen(false);
                        }}
                        className="text-left text-xs px-2 py-1.5 rounded-lg hover:bg-white/[0.05] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Data Management &amp; Backups
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>
        )}

        {/* Main View Area */}
        <main className={`flex-1 flex flex-col min-w-0 ${!isDashboard ? 'veil bg-void/72' : ''}`}>
          <div key={activeSection} className="animate-view-in flex-1 flex flex-col min-w-0">
            {children}
          </div>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 max-w-sm">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="animate-modal-in glass flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-full text-xs text-[var(--text-primary)]"
            >
              <div className="flex items-center gap-2">
                {t.tone === 'error' ? (
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-lime shrink-0" />
                )}
                <span>{t.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
