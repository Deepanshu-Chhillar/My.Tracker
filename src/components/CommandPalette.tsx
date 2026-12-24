import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  CalendarDays,
  CheckSquare,
  Cloud,
  Code2,
  Database,
  Download,
  FileText,
  FolderGit2,
  LayoutDashboard,
  Map as MapIcon,
  Moon,
  PanelLeft,
  Play,
  Search,
  Sigma,
  Sliders,
  Sun,
  Users,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { getNextRecommendedTopic } from '../utils/metrics';
import { getFriendNextRecommendedTopic } from '../utils/friendMetrics';
import { getTodayStr } from '../utils/date';

interface PaletteItem {
  id: string;
  group:
    | 'Actions'
    | 'Navigation'
    | 'Roadmap'
    | 'SoPY'
    | 'DSA'
    | 'Mathematics'
    | 'Projects'
    | 'Resources';
  title: string;
  subtitle?: string;
  badge?: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

export const CommandPalette: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const {
    activeWorkspace,
    switchWorkspace,
    state,
    friendState,
    setActiveFriendRoadmap,
    theme,
    toggleTheme,
    sidebarCollapsed,
    setSidebarCollapsed,
    navigate,
    notify,
  } = useApp();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const allItems = useMemo<PaletteItem[]>(() => {
    if (!open) return [];
    const items: PaletteItem[] = [];
    const isFriend = activeWorkspace === 'friend';

    items.push({
      id: 'act-switch-ws',
      group: 'Actions',
      title: isFriend ? 'Switch to My Workspace (AI/ML & SoPY)' : 'Switch to Friend Workspace (Java & Cloud)',
      subtitle: 'Change isolated learning workspace context',
      badge: 'Workspace',
      icon: <Users className="w-3.5 h-3.5 text-[#60b0d6]" />,
      onSelect: () => {
        switchWorkspace(isFriend ? 'personal' : 'friend');
        onClose();
      },
    });

    if (isFriend) {
      const friendNext = getFriendNextRecommendedTopic(
        friendState.roadmaps,
        friendState.activeRoadmapId,
      );
      if (friendNext) {
        items.push({
          id: 'act-continue-friend',
          group: 'Actions',
          title: `Continue Learning: ${friendNext.topic.title}`,
          subtitle: `${friendNext.roadmap.title} · Phase ${friendNext.phase.phaseNumber}`,
          badge: 'Recommended',
          icon: <Play className="w-3.5 h-3.5 text-[var(--accent)]" />,
          onSelect: () => {
            setActiveFriendRoadmap(friendNext.roadmap.id);
            navigate({
              section: 'friend-roadmap',
              phaseId: friendNext.phase.id,
              topicId: friendNext.topic.id,
            });
            onClose();
          },
        });
      }

      items.push(
        {
          id: 'act-theme',
          group: 'Actions',
          title: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`,
          subtitle: 'Toggle workspace color appearance',
          icon: theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />,
          onSelect: () => {
            toggleTheme();
            onClose();
          },
        },
        {
          id: 'act-export-friend',
          group: 'Actions',
          title: 'Export Friend Workspace JSON Backup',
          subtitle: 'Download Java + Cloud roadmaps, projects, planner & logs',
          icon: <Download className="w-3.5 h-3.5" />,
          onSelect: () => {
            const blob = new Blob([JSON.stringify(friendState, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `friend-cloud-workspace-${getTodayStr()}.json`;
            a.click();
            URL.revokeObjectURL(url);
            notify('Exported Friend Workspace backup JSON.');
            onClose();
          },
        },
      );

      const friendNav: { id: string; title: string; subtitle: string; icon: React.ReactNode; target: Parameters<typeof navigate>[0] }[] = [
        { id: 'fnav-dash', title: 'Go to Friend Dashboard', subtitle: 'Overview · Java & Cloud progress', icon: <LayoutDashboard className="w-3.5 h-3.5" />, target: 'friend-dashboard' },
        { id: 'fnav-road', title: 'Go to Java & Cloud Roadmaps', subtitle: 'Learning · 8 Phases & Cloud tracks', icon: <Cloud className="w-3.5 h-3.5" />, target: 'friend-roadmap' },
        { id: 'fnav-proj', title: 'Go to Project Milestones', subtitle: 'Projects · 8 Java-to-AWS milestones', icon: <FolderGit2 className="w-3.5 h-3.5" />, target: 'friend-projects' },
        { id: 'fnav-cal', title: 'Go to Friend Calendar', subtitle: 'Overview · Study sessions & deadlines', icon: <CalendarDays className="w-3.5 h-3.5" />, target: 'friend-calendar' },
        { id: 'fnav-plan', title: 'Go to Friend Daily Planner', subtitle: 'Overview · Daily targets & session logs', icon: <CheckSquare className="w-3.5 h-3.5" />, target: 'friend-planner' },
        { id: 'fnav-res', title: 'Go to Friend Resources', subtitle: 'Learning · Telusko, Kunal OOP & Docs', icon: <BookOpen className="w-3.5 h-3.5" />, target: 'friend-resources' },
        { id: 'fnav-ana', title: 'Go to Friend Analytics', subtitle: 'Insights · Isolated Java & Cloud charts', icon: <BarChart3 className="w-3.5 h-3.5" />, target: 'friend-analytics' },
        { id: 'fnav-rep', title: 'Go to Friend Progress Reports', subtitle: 'Insights · Exportable Markdown report', icon: <FileText className="w-3.5 h-3.5" />, target: 'friend-reports' },
        { id: 'fnav-pref', title: 'Go to Friend Preferences', subtitle: 'Settings · Profile & weekly goal', icon: <Sliders className="w-3.5 h-3.5" />, target: 'friend-preferences' },
        { id: 'fnav-data', title: 'Go to Friend Data Management', subtitle: 'Settings · JSON backups & reset', icon: <Database className="w-3.5 h-3.5" />, target: 'friend-data' },
      ];
      for (const n of friendNav) {
        items.push({
          id: n.id,
          group: 'Navigation',
          title: n.title,
          subtitle: n.subtitle,
          icon: n.icon,
          onSelect: () => {
            navigate(n.target);
            onClose();
          },
        });
      }

      for (const roadmap of friendState.roadmaps) {
        for (const phase of roadmap.phases) {
          for (const topic of phase.topics) {
            items.push({
              id: `froad-${roadmap.id}-${topic.id}`,
              group: 'Roadmap',
              title: topic.title,
              subtitle: `${roadmap.title} · P${phase.phaseNumber}: ${phase.title}`,
              badge: topic.status,
              icon: <Cloud className="w-3.5 h-3.5" />,
              onSelect: () => {
                setActiveFriendRoadmap(roadmap.id);
                navigate({ section: 'friend-roadmap', phaseId: phase.id, topicId: topic.id });
                onClose();
              },
            });
          }
        }
      }

      for (const proj of friendState.projects) {
        items.push({
          id: `fproj-${proj.id}`,
          group: 'Projects',
          title: `#${proj.order}: ${proj.title}`,
          subtitle: proj.techStack.join(' · '),
          badge: proj.status,
          icon: <FolderGit2 className="w-3.5 h-3.5" />,
          onSelect: () => {
            navigate('friend-projects');
            onClose();
          },
        });
      }

      for (const res of friendState.resources) {
        items.push({
          id: `fres-${res.id}`,
          group: 'Resources',
          title: res.title,
          subtitle: `${res.creator} · ${res.type}`,
          badge: res.completed ? 'Done' : res.category,
          icon: <BookOpen className="w-3.5 h-3.5" />,
          onSelect: () => {
            navigate('friend-resources');
            onClose();
          },
        });
      }

      return items;
    }

    const nextRec = getNextRecommendedTopic(state.phases);

    if (nextRec) {
      items.push({
        id: 'act-continue',
        group: 'Actions',
        title: `Continue Learning: ${nextRec.topic.title}`,
        subtitle: `Phase ${nextRec.phase.phaseNumber}: ${nextRec.phase.title}`,
        badge: 'Recommended',
        icon: <Play className="w-3.5 h-3.5 text-[var(--accent)]" />,
        onSelect: () => {
          navigate({ section: 'roadmap', phaseId: nextRec.phase.id, topicId: nextRec.topic.id });
          onClose();
        },
      });
    }

    items.push(
      {
        id: 'act-theme',
        group: 'Actions',
        title: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`,
        subtitle: 'Toggle workspace color appearance',
        icon: theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />,
        onSelect: () => {
          toggleTheme();
          onClose();
        },
      },
      {
        id: 'act-sidebar',
        group: 'Actions',
        title: sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar',
        subtitle: 'Toggle compact icon navigation',
        icon: <PanelLeft className="w-3.5 h-3.5" />,
        onSelect: () => {
          setSidebarCollapsed(!sidebarCollapsed);
          onClose();
        },
      },
      {
        id: 'act-export',
        group: 'Actions',
        title: 'Export JSON Workspace Backup',
        subtitle: 'Download all roadmap, DSA, SoPY, calendar & planner data',
        icon: <Download className="w-3.5 h-3.5" />,
        onSelect: () => {
          const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `aiml-command-center-backup-${getTodayStr()}.json`;
          a.click();
          URL.revokeObjectURL(url);
          notify('Exported workspace backup JSON.');
          onClose();
        },
      },
    );

    const navEntries: { id: PaletteItem['id']; title: string; subtitle: string; icon: React.ReactNode; target: Parameters<typeof navigate>[0] }[] = [
      { id: 'nav-dash', title: 'Go to Dashboard', subtitle: 'Overview · Priorities & Progress', icon: <LayoutDashboard className="w-3.5 h-3.5" />, target: 'dashboard' },
      { id: 'nav-cal', title: 'Go to Calendar', subtitle: 'Overview · Study sessions & deadlines', icon: <CalendarDays className="w-3.5 h-3.5" />, target: 'calendar' },
      { id: 'nav-plan', title: 'Go to Daily Planner', subtitle: 'Overview · Today’s targets & session logs', icon: <CheckSquare className="w-3.5 h-3.5" />, target: 'planner' },
      { id: 'nav-road', title: 'Go to AI/ML Roadmap', subtitle: 'Learning · Phases 0–8 & connected SoPY', icon: <MapIcon className="w-3.5 h-3.5" />, target: 'roadmap' },
      { id: 'nav-math', title: 'Go to Mathematics Track', subtitle: 'Learning · Linear algebra, calculus & probability', icon: <Sigma className="w-3.5 h-3.5" />, target: 'math' },
      { id: 'nav-dsa', title: 'Go to DSA Tracker', subtitle: 'Learning · Striver A2Z (Python)', icon: <Code2 className="w-3.5 h-3.5" />, target: 'dsa' },
      { id: 'nav-res', title: 'Go to Resources', subtitle: 'Learning · Docs, courses & papers', icon: <BookOpen className="w-3.5 h-3.5" />, target: 'resources' },
      { id: 'nav-sopy', title: 'Go to SoPY Workspace', subtitle: 'Projects · Kanban, S0–S13 & architecture', icon: <Bot className="w-3.5 h-3.5" />, target: 'sopy' },
      { id: 'nav-ana', title: 'Go to Analytics', subtitle: 'Insights · Study hours & completion charts', icon: <BarChart3 className="w-3.5 h-3.5" />, target: 'analytics' },
      { id: 'nav-rep', title: 'Go to Progress Reports', subtitle: 'Insights · Exportable Markdown status report', icon: <FileText className="w-3.5 h-3.5" />, target: 'reports' },
      { id: 'nav-pref', title: 'Go to Preferences', subtitle: 'Settings · Profile, hardware & study targets', icon: <Sliders className="w-3.5 h-3.5" />, target: 'preferences' },
      { id: 'nav-data', title: 'Go to Data Management', subtitle: 'Settings · Export, import & reset', icon: <Database className="w-3.5 h-3.5" />, target: 'data' },
    ];

    for (const n of navEntries) {
      items.push({
        id: n.id,
        group: 'Navigation',
        title: n.title,
        subtitle: n.subtitle,
        icon: n.icon,
        onSelect: () => {
          navigate(n.target);
          onClose();
        },
      });
    }

    for (const phase of state.phases) {
      for (const topic of phase.topics) {
        items.push({
          id: `road-${topic.id}`,
          group: 'Roadmap',
          title: topic.title,
          subtitle: `Phase ${phase.phaseNumber}: ${phase.title} · ${topic.module}`,
          badge: topic.status,
          icon: <MapIcon className="w-3.5 h-3.5" />,
          onSelect: () => {
            navigate({ section: 'roadmap', phaseId: phase.id, topicId: topic.id });
            onClose();
          },
        });
      }
    }

    for (const m of state.sopyMilestones) {
      items.push({
        id: `sopy-m-${m.id}`,
        group: 'SoPY',
        title: `${m.code}: ${m.title}`,
        subtitle: m.description,
        badge: 'Milestone',
        icon: <Bot className="w-3.5 h-3.5" />,
        onSelect: () => {
          navigate({ section: 'sopy', milestoneId: m.id });
          onClose();
        },
      });
    }

    for (const t of state.sopyTasks) {
      items.push({
        id: `sopy-t-${t.id}`,
        group: 'SoPY',
        title: t.title,
        subtitle: `SoPY Task · ${t.column}`,
        badge: t.column,
        icon: <Bot className="w-3.5 h-3.5" />,
        onSelect: () => {
          navigate('sopy');
          onClose();
        },
      });
    }

    for (const m of state.mathTopics) {
      items.push({
        id: `math-${m.id}`,
        group: 'Mathematics',
        title: m.title,
        subtitle: `${m.category} → ${m.connectedTopicLabel}`,
        badge: m.status,
        icon: <Sigma className="w-3.5 h-3.5" />,
        onSelect: () => {
          navigate('math');
          onClose();
        },
      });
    }

    for (const prob of state.dsaProblems) {
      items.push({
        id: `dsa-${prob.id}`,
        group: 'DSA',
        title: prob.name,
        subtitle: `${prob.topic} · ${prob.difficulty}`,
        badge: prob.status,
        icon: <Code2 className="w-3.5 h-3.5" />,
        onSelect: () => {
          navigate('dsa');
          onClose();
        },
      });
    }

    for (const res of state.resources) {
      items.push({
        id: `res-${res.id}`,
        group: 'Resources',
        title: res.title,
        subtitle: `${res.type} · ${res.category}`,
        icon: <BookOpen className="w-3.5 h-3.5" />,
        onSelect: () => {
          navigate('resources');
          onClose();
        },
      });
    }

    return items;
  }, [
    open,
    activeWorkspace,
    state,
    friendState,
    theme,
    sidebarCollapsed,
    switchWorkspace,
    setActiveFriendRoadmap,
    navigate,
    toggleTheme,
    setSidebarCollapsed,
    notify,
    onClose,
  ]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return allItems.filter((i) => i.group === 'Actions' || i.group === 'Navigation').slice(0, 14);
    }
    return allItems
      .filter((i) =>
        `${i.title} ${i.subtitle ?? ''} ${i.group} ${i.badge ?? ''}`.toLowerCase().includes(q),
      )
      .slice(0, 18);
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length > 0 ? (prev - 1 + results.length) % results.length : 0,
      );
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      results[activeIndex].onSelect();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="animate-modal-in w-full max-w-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--border-subtle)]">
          <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to view, roadmap topic, DSA problem, SoPY milestone, or action..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <span className="text-[10px] font-mono text-[var(--text-muted)] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            ESC
          </span>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-0.5">
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
              No matching commands, topics, or problems for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.onSelect}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`shrink-0 ${
                        selected ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {item.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {item.title}
                      </div>
                      {item.subtitle && (
                        <div className="text-[11px] text-[var(--text-secondary)] truncate">
                          {item.subtitle}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-main)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                      {item.badge ?? item.group}
                    </span>
                    {selected && <ArrowRight className="w-3.5 h-3.5 text-[var(--accent)]" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-main)]/60 flex items-center justify-between text-[11px] text-[var(--text-muted)] font-mono">
          <span>↑↓ navigate · ↵ open</span>
          <span>Ctrl+K / ⌘K</span>
        </div>
      </div>
    </div>
  );
};

