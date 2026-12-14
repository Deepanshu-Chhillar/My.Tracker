import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Bot,
  CalendarDays,
  CheckSquare,
  Code2,
  Cpu,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Settings,
  Sigma,
  X,
} from 'lucide-react';
import { NavSection } from '../types';
import { useApp } from '../store/AppContext';
import { getOverallRoadmapStats } from '../utils/metrics';

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'roadmap', label: 'AI/ML Roadmap', icon: <MapIcon className="w-4 h-4" /> },
  { id: 'math', label: 'Mathematics', icon: <Sigma className="w-4 h-4" /> },
  { id: 'dsa', label: 'DSA Tracker', icon: <Code2 className="w-4 h-4" /> },
  { id: 'sopy', label: 'SoPY Project', icon: <Bot className="w-4 h-4" /> },
  { id: 'calendar', label: 'Calendar', icon: <CalendarDays className="w-4 h-4" /> },
  { id: 'planner', label: 'Daily Planner', icon: <CheckSquare className="w-4 h-4" /> },
  { id: 'resources', label: 'Resources', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state, activeSection, navigate } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const overall = getOverallRoadmapStats(state.phases);

  const handleNav = (id: NavSection) => {
    navigate(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0e1116] border-r border-[#232834]">
      <div className="px-4 py-4 border-b border-[#232834] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400 font-mono text-xs font-semibold">
            AI
          </div>
          <div>
            <div className="text-sm font-semibold text-[#e6edf3] leading-tight">AI/ML Center</div>
            <div className="text-[11px] text-[#687385] font-mono">SoPY · Striver A2Z</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 text-[#9aa4b2] hover:text-[#e6edf3]"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors cursor-pointer ${
                active
                  ? 'bg-[#171b23] text-[#e6edf3] border border-[#2f3646] font-medium'
                  : 'text-[#9aa4b2] hover:text-[#e6edf3] hover:bg-[#141820] border border-transparent'
              }`}
            >
              <span className={active ? 'text-sky-400' : 'text-[#687385]'}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#232834] space-y-2.5 text-xs">
        <div className="bg-[#12151b] border border-[#232834] rounded-md p-2.5">
          <div className="flex items-center justify-between text-[#9aa4b2] mb-1">
            <span>Roadmap</span>
            <span className="font-mono text-[#e6edf3] tabular-nums">{overall.pct}%</span>
          </div>
          <div className="w-full h-1 bg-[#1d222c] rounded-full overflow-hidden">
            <div className="h-1 bg-sky-400" style={{ width: `${overall.pct}%` }} />
          </div>
          <div className="text-[11px] text-[#687385] mt-1.5 tabular-nums">
            {overall.completed} / {overall.total} topics
          </div>
        </div>

        <div className="flex items-center gap-2 px-1 text-[11px] text-[#687385]">
          <Cpu className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{state.profile.hardware.gpu}</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#0b0d10] text-[#e6edf3]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile header & drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 max-w-[80vw] h-full z-50">{sidebarContent}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#0e1116]/95 backdrop-blur-xs border-b border-[#232834]">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-1.5 rounded-md bg-[#171b23] border border-[#232834] text-[#e6edf3]"
            aria-label="Open navigation"
          >
            <Menu className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold">
            {NAV_ITEMS.find((i) => i.id === activeSection)?.label}
          </span>
          <span className="text-xs font-mono text-sky-400 tabular-nums">{overall.pct}%</span>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

