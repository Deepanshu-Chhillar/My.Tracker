import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  CheckSquare,
  CircleDot,
  Clock,
  ExternalLink,
  EyeOff,
  Layers,
  ListChecks,
  Lock,
  Plus,
  Search,
  SignalHigh,
  SignalLow,
  SignalMedium,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { SOPY_COMPONENTS } from '../data/sopyData';
import { SopyKanbanColumn, SopyTask, TopicPriority } from '../types';
import {
  getSopyMilestoneReadiness,
  getSopyNextAction,
  getSopyStats,
} from '../utils/metrics';
import { formatMonthDay, getTodayStr, uid } from '../utils/date';
import {
  Drawer,
  Modal,
  ProgressBar,
  SegmentedTabs,
  btnDangerClass,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  selectClass,
} from '../components/ui';

const KANBAN_COLUMNS: { id: SopyKanbanColumn; label: string; dot: string }[] = [
  { id: 'Backlog', label: 'Backlog', dot: 'bg-[var(--text-muted)]' },
  { id: 'To Do', label: 'To Do', dot: 'bg-[var(--text-secondary)]' },
  { id: 'In Progress', label: 'In Progress', dot: 'bg-[var(--accent)]' },
  { id: 'Testing', label: 'Review / Testing', dot: 'bg-amber-400' },
  { id: 'Completed', label: 'Completed', dot: 'bg-emerald-400' },
];

const SOPY_PREFS_KEY = 'aiml_sopy_ui_prefs_v1';

interface SopyUiPrefs {
  tab: 'kanban' | 'milestones' | 'architecture';
  milestoneFilter: string;
  priorityFilter: string;
  hideCompleted: boolean;
  showActivityRail: boolean;
}

function loadSopyPrefs(): SopyUiPrefs {
  try {
    const raw = localStorage.getItem(SOPY_PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        tab:
          p.tab === 'milestones' || p.tab === 'architecture' ? p.tab : 'kanban',
        milestoneFilter: typeof p.milestoneFilter === 'string' ? p.milestoneFilter : 'All',
        priorityFilter: typeof p.priorityFilter === 'string' ? p.priorityFilter : 'All',
        hideCompleted: Boolean(p.hideCompleted),
        showActivityRail: p.showActivityRail !== undefined ? Boolean(p.showActivityRail) : true,
      };
    }
  } catch {
    // ignore
  }
  return {
    tab: 'kanban',
    milestoneFilter: 'All',
    priorityFilter: 'All',
    hideCompleted: false,
    showActivityRail: true,
  };
}

export const SopyView: React.FC = () => {
  const {
    state,
    focusedMilestoneId,
    clearFocus,
    toggleSopyChecklist,
    addSopyTask,
    updateSopyTask,
    moveSopyTask,
    deleteSopyTask,
    addPlannerTask,
    addCalendarEvent,
    navigate,
    notify,
  } = useApp();

  const [prefs, setPrefs] = useState<SopyUiPrefs>(() => loadSopyPrefs());
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [newMilestoneId, setNewMilestoneId] = useState('s0');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newColumn, setNewColumn] = useState<SopyKanbanColumn>('To Do');
  const [newPriority, setNewPriority] = useState<TopicPriority>('Essential');
  const [newHours, setNewHours] = useState(4);
  const [newCriteria, setNewCriteria] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(SOPY_PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  useEffect(() => {
    if (focusedMilestoneId) {
      setPrefs((p) => ({ ...p, tab: 'milestones' }));
      clearFocus();
    }
  }, [focusedMilestoneId, clearFocus]);

  const stats = useMemo(() => getSopyStats(state), [state]);
  const nextAction = useMemo(() => getSopyNextAction(state), [state]);
  const activeReadiness = useMemo(
    () =>
      stats.activeMilestone
        ? getSopyMilestoneReadiness(state, stats.activeMilestone)
        : null,
    [state, stats.activeMilestone],
  );

  const taskMap = useMemo(
    () => new Map(state.sopyTasks.map((t) => [t.id, t])),
    [state.sopyTasks],
  );

  const allTopicsFlat = useMemo(() => {
    const list: { id: string; phaseId: string; label: string; status: string }[] = [];
    for (const p of state.phases) {
      for (const t of p.topics) {
        list.push({
          id: t.id,
          phaseId: p.id,
          label: `P${p.phaseNumber}: ${t.title}`,
          status: t.status,
        });
      }
    }
    return list;
  }, [state.phases]);
  const topicLookup = useMemo(
    () => new Map(allTopicsFlat.map((t) => [t.id, t])),
    [allTopicsFlat],
  );

  const selectedTask = state.sopyTasks.find((t) => t.id === selectedTaskId) ?? null;

  const visibleTasks = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return state.sopyTasks.filter((t) => {
      if (prefs.milestoneFilter !== 'All' && t.milestoneId !== prefs.milestoneFilter) return false;
      if (prefs.priorityFilter !== 'All' && t.priority !== prefs.priorityFilter) return false;
      if (prefs.hideCompleted && t.column === 'Completed') return false;
      if (q) {
        const hay = `${t.title} ${t.description} ${t.acceptanceCriteria} ${t.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.sopyTasks, prefs, deferredSearch]);

  const recentProjectActivity = useMemo(
    () =>
      [...state.sopyTasks]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 6),
    [state.sopyTasks],
  );

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addSopyTask({
      milestoneId: newMilestoneId,
      title: newTitle.trim(),
      description: newDesc.trim(),
      column: newColumn,
      priority: newPriority,
      estimatedHours: Math.max(1, Number(newHours) || 3),
      dependencies: [],
      linkedTopicIds: [],
      subtasks: [],
      testChecklist: [],
      acceptanceCriteria: newCriteria.trim() || 'Verified with automated pytest tests.',
      notes: '',
    });
    setAddOpen(false);
    setNewTitle('');
    setNewDesc('');
    setNewCriteria('');
    notify('Created SoPY engineering issue.');
  };

  const handleAddTaskToPlanner = (task: SopyTask) => {
    const today = getTodayStr();
    const ms = state.sopyMilestones.find((m) => m.id === task.milestoneId);
    addPlannerTask(today, {
      title: `${ms?.code ?? 'SoPY'}: ${task.title}`,
      category: 'SoPY',
      estimatedMinutes: 65,
      actualMinutes: 0,
      completed: false,
      linkedLabel: ms?.code,
      linkedSopyTaskId: task.id,
      notes: task.acceptanceCriteria,
    });
    notify(`Added "${task.title}" to today's Daily Planner.`);
  };

  const handleScheduleTask = (task: SopyTask) => {
    const today = getTodayStr();
    const ms = state.sopyMilestones.find((m) => m.id === task.milestoneId);
    addCalendarEvent({
      title: `${ms?.code ?? 'SoPY'}: ${task.title}`,
      date: task.dueDate ?? today,
      startTime: '20:00',
      durationMinutes: 60,
      category: 'SoPY',
      kind: 'SoPY Session',
      completed: false,
      notes: task.acceptanceCriteria,
    });
    notify(`Scheduled SoPY build session on Calendar (${task.dueDate ?? today}).`);
  };

  const priorityIcon = (p: TopicPriority) => {
    if (p === 'Essential') return <SignalHigh className="w-3.5 h-3.5 text-[var(--accent)]" />;
    if (p === 'Important') return <SignalMedium className="w-3.5 h-3.5 text-amber-400" />;
    return <SignalLow className="w-3.5 h-3.5 text-[var(--text-muted)]" />;
  };

  const visibleColumns = prefs.hideCompleted
    ? KANBAN_COLUMNS.filter((c) => c.id !== 'Completed')
    : KANBAN_COLUMNS;

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Workspace Header Bar */}
      <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-main)] flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg font-medium text-[var(--text-primary)]">
                SoPY Engineering Workspace
              </h1>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[var(--accent-muted)] text-[var(--accent)] border border-[var(--accent-border)]">
                {stats.activeMilestone?.code} Active
              </span>
              <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                v1 Release: {stats.coreCompletedMilestones}/{stats.coreMilestonesTotal} (S0–S11) ·{' '}
                {stats.completedTasks}/{stats.totalTasks} issues done
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Python-first modular AI coding agent · S0–S11 target first portfolio release · S12–S13 optional v2 extensions
            </p>
          </div>

          <div className="flex items-center gap-2">
            {prefs.tab === 'kanban' && (
              <button
                type="button"
                onClick={() =>
                  setPrefs((p) => ({ ...p, showActivityRail: !p.showActivityRail }))
                }
                className={`${btnSecondaryClass} hidden xl:inline-flex`}
              >
                <Activity className="w-3.5 h-3.5" />
                {prefs.showActivityRail ? 'Hide Milestone Rail' : 'Milestone Readiness'}
              </button>
            )}
            <button type="button" onClick={() => setAddOpen(true)} className={btnPrimaryClass}>
              <Plus className="w-3.5 h-3.5" />
              New Issue
            </button>
          </div>
        </div>

        {/* Next Action Recommendation Strip */}
        {nextAction && (
          <div className="p-3 rounded-xl bg-[var(--bg-surface)]/85 border border-[var(--accent-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase text-[var(--accent)]">
                <Sparkles className="w-3 h-3" />
                <span>Recommended Next SoPY Action</span>
                {nextAction.milestone && (
                  <span className="px-1.5 py-0.2 rounded bg-white/[0.06] text-[var(--text-primary)]">
                    {nextAction.milestone.code}
                  </span>
                )}
              </div>
              <div className="text-xs sm:text-sm font-medium text-[var(--text-primary)] truncate">
                {nextAction.task.title}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                Why: {nextAction.reason}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleAddTaskToPlanner(nextAction.task)}
                className={`${btnSecondaryClass} text-xs py-1`}
              >
                + Planner
              </button>
              <button
                type="button"
                onClick={() => setSelectedTaskId(nextAction.task.id)}
                className={`${btnPrimaryClass} text-xs py-1`}
              >
                Open Issue →
              </button>
            </div>
          </div>
        )}

        {/* Tabs + Filters */}
        <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
          <SegmentedTabs
            value={prefs.tab}
            onChange={(v) => setPrefs((p) => ({ ...p, tab: v as SopyUiPrefs['tab'] }))}
            items={[
              {
                id: 'kanban',
                label: 'Board',
                icon: <CheckSquare className="w-3.5 h-3.5" />,
                count: visibleTasks.length,
              },
              {
                id: 'milestones',
                label: 'Milestones S0–S13',
                icon: <ListChecks className="w-3.5 h-3.5" />,
                count: `${stats.completedMilestones}/${stats.totalMilestones}`,
              },
              {
                id: 'architecture',
                label: 'Core Architecture',
                icon: <Layers className="w-3.5 h-3.5" />,
                count: SOPY_COMPONENTS.length,
              },
            ]}
          />

          {prefs.tab === 'kanban' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[180px] sm:w-52">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search issues..."
                  className={`${inputClass} pl-8 py-1 text-xs`}
                />
              </div>
              <select
                value={prefs.milestoneFilter}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, milestoneFilter: e.target.value }))
                }
                className={`${selectClass} text-xs py-1`}
                aria-label="Filter Kanban by milestone"
              >
                <option value="All">All Milestones (S0–S13)</option>
                {state.sopyMilestones.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.code}: {m.title}
                  </option>
                ))}
              </select>
              <select
                value={prefs.priorityFilter}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, priorityFilter: e.target.value }))
                }
                className={`${selectClass} text-xs py-1`}
                aria-label="Filter by priority"
              >
                <option value="All">Priority: All</option>
                <option value="Essential">Essential</option>
                <option value="Important">Important</option>
                <option value="Advanced">Advanced</option>
              </select>
              <button
                type="button"
                onClick={() => setPrefs((p) => ({ ...p, hideCompleted: !p.hideCompleted }))}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${
                  prefs.hideCompleted
                    ? 'bg-[var(--accent-muted)] border-[var(--accent-border)] text-[var(--accent)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                <EyeOff className="w-3 h-3" />
                Hide Done
              </button>
            </div>
          )}
        </div>
      </div>

      {/* KANBAN WORKSPACE */}
      {prefs.tab === 'kanban' && (
        <div className="flex-1 flex min-h-0">
          <div className="flex-1 overflow-x-auto p-4 sm:p-5">
            <div
              className={`grid grid-cols-1 md:grid-cols-2 ${
                visibleColumns.length === 4 ? 'xl:grid-cols-4 xl:min-w-[820px]' : 'xl:grid-cols-5 xl:min-w-[980px]'
              } gap-3 min-w-0 h-full items-start`}
            >
              {visibleColumns.map((col) => {
                const colTasks = visibleTasks.filter((t) => t.column === col.id);
                return (
                  <div
                    key={col.id}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragTaskId) {
                        moveSopyTask(dragTaskId, col.id);
                        setDragTaskId(null);
                      }
                    }}
                    className="bg-[var(--bg-sidebar)]/70 border border-[var(--border-subtle)] rounded-lg p-2.5 min-h-[420px] flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between px-1.5 py-1 border-b border-[var(--border-subtle)]">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                        <span className="text-xs font-medium text-[var(--text-primary)]">
                          {col.label}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                        {colTasks.length}
                      </span>
                    </div>

                    {colTasks.length === 0 ? (
                      <div className="text-[11px] text-[var(--text-muted)] text-center py-10 border border-dashed border-[var(--border-subtle)] rounded">
                        No issues
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {colTasks.map((task) => {
                          const ms = state.sopyMilestones.find((m) => m.id === task.milestoneId);
                          const blockers = (task.dependencies ?? []).filter(
                            (did) => taskMap.get(did)?.column !== 'Completed',
                          );
                          const subDone = (task.subtasks ?? []).filter((s) => s.completed).length;
                          const subTotal = (task.subtasks ?? []).length;
                          const linkedCount = (task.linkedTopicIds ?? []).length;

                          return (
                            <div
                              key={task.id}
                              draggable
                              onDragStart={() => setDragTaskId(task.id)}
                              className="p-3 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all space-y-2 cursor-grab active:cursor-grabbing"
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[var(--text-secondary)]">
                                    <CircleDot className="w-2.5 h-2.5 text-[var(--accent)]" />
                                    {ms?.code ?? task.milestoneId}
                                  </span>
                                  {blockers.length > 0 && task.column !== 'Completed' && (
                                    <span
                                      title={`Blocked by ${blockers.length} unfinished issue(s)`}
                                      className="inline-flex items-center gap-0.5 text-[9px] font-mono px-1.5 py-0.2 rounded bg-rose-500/12 border border-rose-500/30 text-rose-300"
                                    >
                                      <Lock className="w-2.5 h-2.5" />
                                      {blockers.length}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  {task.estimatedHours && (
                                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                                      {task.estimatedHours}h
                                    </span>
                                  )}
                                  <span title={`Priority: ${task.priority}`}>
                                    {priorityIcon(task.priority)}
                                  </span>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => setSelectedTaskId(task.id)}
                                className="text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent)] text-left block w-full cursor-pointer leading-snug"
                              >
                                {task.title}
                              </button>

                              {(subTotal > 0 || linkedCount > 0 || task.dueDate) && (
                                <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-[var(--text-muted)]">
                                  {subTotal > 0 && (
                                    <span>
                                      ✓ {subDone}/{subTotal}
                                    </span>
                                  )}
                                  {linkedCount > 0 && (
                                    <span className="text-[var(--accent)]/85">
                                      {linkedCount} topic{linkedCount > 1 ? 's' : ''}
                                    </span>
                                  )}
                                  {task.dueDate && <span>due {formatMonthDay(task.dueDate)}</span>}
                                </div>
                              )}

                              <div className="pt-1">
                                <select
                                  value={task.column}
                                  onChange={(e) =>
                                    moveSopyTask(task.id, e.target.value as SopyKanbanColumn)
                                  }
                                  aria-label={`Move ${task.title}`}
                                  className={`${selectClass} w-full text-[11px] py-0.5`}
                                >
                                  {KANBAN_COLUMNS.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Collapsible Milestone Readiness & Activity Sidebar */}
          {prefs.showActivityRail && (
            <aside className="hidden xl:flex xl:w-84 shrink-0 border-l border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex-col overflow-y-auto p-5 space-y-6">
              {stats.activeMilestone && activeReadiness && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                      Milestone Readiness
                    </span>
                    <button
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, tab: 'milestones' }))}
                      className="text-[11px] text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      All S0–S13 →
                    </button>
                  </div>
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-[var(--accent)]">
                        {stats.activeMilestone.code} · {stats.activeMilestone.estimatedEffort ?? '12h'}
                      </span>
                      {stats.activeMilestone.relatedPhaseId && (
                        <button
                          type="button"
                          onClick={() =>
                            navigate({
                              section: 'roadmap',
                              phaseId: stats.activeMilestone!.relatedPhaseId,
                            })
                          }
                          className="text-[10px] font-mono text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
                        >
                          Phase Link →
                        </button>
                      )}
                    </div>
                    <h3 className="text-sm font-medium text-[var(--text-primary)] mt-0.5">
                      {stats.activeMilestone.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                      {stats.activeMilestone.description}
                    </p>
                  </div>

                  {/* Explicit Readiness Gates */}
                  <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1.5 text-[11px] font-mono">
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Linked Learning</span>
                      <span className="text-[var(--text-primary)]">
                        {activeReadiness.learningTopicsDone}/{activeReadiness.learningTopicsTotal}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Engineering Issues</span>
                      <span className="text-[var(--accent)]">
                        {activeReadiness.issuesDone}/{activeReadiness.issuesTotal}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Acceptance Checks</span>
                      <span className="text-emerald-400">
                        {activeReadiness.checklistDone}/{activeReadiness.checklistTotal}
                      </span>
                    </div>
                    {(activeReadiness.unmetPrereqMilestones.length > 0 ||
                      activeReadiness.blockingTaskCount > 0) && (
                      <div className="pt-1 border-t border-[var(--border-subtle)] text-amber-400 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 shrink-0" />
                        <span>
                          {activeReadiness.blockingTaskCount} blocked issue(s)
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5 pt-1">
                    {stats.activeMilestone.checklist.map((c) => (
                      <label
                        key={c.id}
                        className="flex items-start gap-2 text-xs cursor-pointer text-[var(--text-primary)]"
                      >
                        <input
                          type="checkbox"
                          checked={c.completed}
                          onChange={() => toggleSopyChecklist(stats.activeMilestone!.id, c.id)}
                          className="mt-0.5 rounded border-[var(--border-strong)] bg-[var(--bg-main)] accent-[var(--accent)]"
                        />
                        <span className={c.completed ? 'line-through text-[var(--text-muted)]' : ''}>
                          {c.text}
                        </span>
                      </label>
                    ))}
                  </div>
                </section>
              )}

              {/* Project Activity */}
              <section className="pt-5 border-t border-[var(--border-subtle)] space-y-3">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
                  Project Activity
                </span>
                <div className="space-y-2.5">
                  {recentProjectActivity.map((t) => {
                    const ms = state.sopyMilestones.find((m) => m.id === t.milestoneId);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTaskId(t.id)}
                        className="w-full text-left group cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
                          <span>
                            {ms?.code} · {t.column}
                          </span>
                          <span>{formatMonthDay(t.updatedAt.slice(0, 10))}</span>
                        </div>
                        <div className="text-xs text-[var(--text-primary)] group-hover:text-[var(--accent)] truncate mt-0.5">
                          {t.title}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </aside>
          )}
        </div>
      )}

      {/* MILESTONES S0-S13 */}
      {prefs.tab === 'milestones' && (
        <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6">
          <div className="max-w-5xl mx-auto divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
            {state.sopyMilestones.map((m) => {
              const mTasks = state.sopyTasks.filter((t) => t.milestoneId === m.id);
              const readiness = getSopyMilestoneReadiness(state, m);
              const totalUnits = readiness.checklistTotal + readiness.issuesTotal;
              const doneUnits = readiness.checklistDone + readiness.issuesDone;
              const pct = totalUnits > 0 ? Math.round((doneUnits / totalUnits) * 100) : 0;

              return (
                <div key={m.id} className="py-5 space-y-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-[var(--accent-muted)] text-[var(--accent)] border border-[var(--accent-border)]">
                          {m.code}
                        </span>
                        <h3 className="text-sm sm:text-base font-medium text-[var(--text-primary)]">
                          {m.title}
                        </h3>
                        {m.isOptionalForRelease ? (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.04] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                            v2 / Optional for 1st Release
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 text-emerald-400">
                            v1 Release Core
                          </span>
                        )}
                        {m.estimatedEffort && (
                          <span className="text-[10px] font-mono text-[var(--text-muted)]">
                            Est. {m.estimatedEffort}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">{m.description}</p>
                      {m.objective && (
                        <p className="text-xs text-[var(--text-muted)]">
                          Objective: {m.objective}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                        {m.prerequisites.length > 0 && (
                          <span className="text-[var(--text-secondary)]">
                            Prereqs:{' '}
                            <span className="font-mono text-[var(--text-primary)]">
                              {m.prerequisites.join(', ')}
                            </span>
                          </span>
                        )}
                        {m.relatedPhaseId && (
                          <button
                            type="button"
                            onClick={() =>
                              navigate({ section: 'roadmap', phaseId: m.relatedPhaseId })
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--accent-muted)] border border-[var(--accent-border)] text-[var(--accent)] hover:underline cursor-pointer"
                          >
                            <span>Aligned: {m.roadmapConnections[0] ?? m.relatedPhaseId}</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        )}
                        {readiness.learningTopicsTotal > 0 && (
                          <span className="px-2 py-0.5 rounded bg-white/[0.04] border border-[var(--border-subtle)] font-mono text-[var(--text-secondary)]">
                            Topics: {readiness.learningTopicsDone}/{readiness.learningTopicsTotal}
                          </span>
                        )}
                        {readiness.unmetPrereqMilestones.length > 0 && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 font-mono text-amber-300">
                            Waiting on {readiness.unmetPrereqMilestones.join(', ')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="w-40 shrink-0">
                      <div className="flex justify-between text-xs mb-1 tabular-nums">
                        <span className="text-[var(--text-secondary)]">
                          {readiness.isCompleted ? 'Completed' : 'Readiness'}
                        </span>
                        <span className="font-mono text-[var(--text-primary)]">{pct}%</span>
                      </div>
                      <ProgressBar
                        value={doneUnits}
                        max={Math.max(1, totalUnits)}
                        tone={readiness.isCompleted ? 'success' : 'accent'}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPrefs((p) => ({ ...p, milestoneFilter: m.id, tab: 'kanban' }))
                        }
                        className="text-[11px] text-[var(--accent)] hover:underline mt-1.5 cursor-pointer"
                      >
                        View {mTasks.length} board issue(s) →
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pl-2 border-l-2 border-[var(--border-subtle)]">
                    <div>
                      <div className="text-[10px] font-mono uppercase text-[var(--text-muted)] mb-2">
                        Completion Checklist
                      </div>
                      <div className="space-y-1.5">
                        {m.checklist.map((c) => (
                          <label
                            key={c.id}
                            className="flex items-start gap-2 text-xs cursor-pointer text-[var(--text-primary)]"
                          >
                            <input
                              type="checkbox"
                              checked={c.completed}
                              onChange={() => toggleSopyChecklist(m.id, c.id)}
                              className="mt-0.5 rounded border-[var(--border-strong)] bg-[var(--bg-main)] accent-[var(--accent)]"
                            />
                            <span className={c.completed ? 'line-through text-[var(--text-muted)]' : ''}>
                              {c.text}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] font-mono uppercase text-[var(--text-muted)] mb-2">
                        Deliverables
                      </div>
                      <ul className="space-y-1 text-xs text-[var(--text-secondary)] list-disc list-inside">
                        {m.deliverables.map((d, idx) => (
                          <li key={idx}>{d}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="text-[10px] font-mono uppercase text-[var(--text-muted)] mb-2">
                        Acceptance Criteria &amp; Docs
                      </div>
                      <ul className="space-y-1 text-xs text-[var(--text-secondary)] list-disc list-inside">
                        {(m.acceptanceCriteria ?? []).map((ac, idx) => (
                          <li key={idx}>{ac}</li>
                        ))}
                      </ul>
                      {(m.resources ?? []).length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {(m.resources ?? []).map((r) => (
                            <a
                              key={r.id}
                              href={r.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--accent)] hover:underline"
                            >
                              {r.title}
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CORE ARCHITECTURE */}
      {prefs.tab === 'architecture' && (
        <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[var(--border-subtle)]">
            {SOPY_COMPONENTS.map((comp) => (
              <div
                key={comp.id}
                className="p-5 border-r border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 space-y-2.5"
              >
                <h3 className="text-sm font-medium text-[var(--text-primary)]">{comp.name}</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{comp.summary}</p>
                <ul className="space-y-1 pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] list-disc list-inside">
                  {comp.responsibilities.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Rich Slide-Over Issue Inspector Drawer */}
      <Drawer
        open={!!selectedTask}
        onClose={() => setSelectedTaskId(null)}
        title={selectedTask?.title ?? ''}
        subtitle={
          selectedTask
            ? `${state.sopyMilestones.find((m) => m.id === selectedTask.milestoneId)?.code ?? ''} · ${selectedTask.column}`
            : undefined
        }
      >
        {selectedTask && (
          <SopyTaskEditor
            task={selectedTask}
            allTasks={state.sopyTasks}
            milestones={state.sopyMilestones}
            allTopics={allTopicsFlat}
            topicLookup={topicLookup}
            onUpdate={(patch) => updateSopyTask(selectedTask.id, patch)}
            onJumpTopic={(phaseId, topicId) => {
              setSelectedTaskId(null);
              navigate({ section: 'roadmap', phaseId, topicId });
            }}
            onAddPlanner={() => handleAddTaskToPlanner(selectedTask)}
            onSchedule={() => handleScheduleTask(selectedTask)}
            onDelete={() => {
              deleteSopyTask(selectedTask.id);
              setSelectedTaskId(null);
              notify('Issue deleted.');
            }}
          />
        )}
      </Drawer>

      {/* Create Issue Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Create SoPY Issue">
        <form onSubmit={handleCreateTask} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Milestone</label>
            <select
              value={newMilestoneId}
              onChange={(e) => setNewMilestoneId(e.target.value)}
              className={`${selectClass} w-full`}
            >
              {state.sopyMilestones.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.code}: {m.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Title</label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Implement hybrid repository retrieval"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Column</label>
              <select
                value={newColumn}
                onChange={(e) => setNewColumn(e.target.value as SopyKanbanColumn)}
                className={`${selectClass} w-full`}
              >
                {KANBAN_COLUMNS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Priority</label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TopicPriority)}
                className={`${selectClass} w-full`}
              >
                <option value="Essential">Essential</option>
                <option value="Important">Important</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Est. Hours</label>
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={newHours}
                onChange={(e) => setNewHours(Number(e.target.value))}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Description</label>
            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Acceptance Criteria
            </label>
            <input
              type="text"
              value={newCriteria}
              onChange={(e) => setNewCriteria(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryClass}>
              Create Issue
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

const SopyTaskEditor: React.FC<{
  task: SopyTask;
  allTasks: SopyTask[];
  milestones: { id: string; code: string; title: string }[];
  allTopics: { id: string; phaseId: string; label: string; status: string }[];
  topicLookup: Map<string, { id: string; phaseId: string; label: string; status: string }>;
  onUpdate: (patch: Partial<SopyTask>) => void;
  onJumpTopic: (phaseId: string, topicId: string) => void;
  onAddPlanner: () => void;
  onSchedule: () => void;
  onDelete: () => void;
}> = ({
  task,
  allTasks,
  milestones,
  allTopics,
  topicLookup,
  onUpdate,
  onJumpTopic,
  onAddPlanner,
  onSchedule,
  onDelete,
}) => {
  const [newSubtask, setNewSubtask] = useState('');
  const [newCheck, setNewCheck] = useState('');
  const [addTopicId, setAddTopicId] = useState('');
  const [addDepId, setAddDepId] = useState('');

  const blockers = (task.dependencies ?? []).filter(
    (did) => allTasks.find((t) => t.id === did)?.column !== 'Completed',
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
        <span className="text-[11px] font-mono text-[var(--text-muted)]">
          Updated {new Date(task.updatedAt).toLocaleDateString()}
        </span>
        <button type="button" onClick={onDelete} className={`${btnDangerClass} text-xs py-1 px-2.5`}>
          <Trash2 className="w-3.5 h-3.5" />
          Delete Issue
        </button>
      </div>

      {/* Connected Actions */}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onAddPlanner} className={`${btnSecondaryClass} justify-center text-xs`}>
          <CheckSquare className="w-3.5 h-3.5 text-[var(--accent)]" />
          Add to Planner
        </button>
        <button type="button" onClick={onSchedule} className={`${btnSecondaryClass} justify-center text-xs`}>
          <CalendarDays className="w-3.5 h-3.5 text-[var(--accent)]" />
          Schedule Build
        </button>
      </div>

      {blockers.length > 0 && task.column !== 'Completed' && (
        <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>Blocked by {blockers.length} unfinished dependency issue(s).</span>
        </div>
      )}

      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Title</label>
        <input
          type="text"
          value={task.title}
          onChange={(e) => onUpdate({ title: e.target.value })}
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">Milestone</label>
          <select
            value={task.milestoneId}
            onChange={(e) => onUpdate({ milestoneId: e.target.value })}
            className={`${selectClass} w-full text-xs`}
          >
            {milestones.map((m) => (
              <option key={m.id} value={m.id}>
                {m.code}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">Status</label>
          <select
            value={task.column}
            onChange={(e) => onUpdate({ column: e.target.value as SopyKanbanColumn })}
            className={`${selectClass} w-full text-xs`}
          >
            {KANBAN_COLUMNS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">Priority</label>
          <select
            value={task.priority}
            onChange={(e) => onUpdate({ priority: e.target.value as TopicPriority })}
            className={`${selectClass} w-full text-xs`}
          >
            <option value="Essential">Essential</option>
            <option value="Important">Important</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">
            Estimated Effort (hours)
          </label>
          <div className="relative">
            <Clock className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="number"
              min={0.5}
              step={0.5}
              value={task.estimatedHours ?? 4}
              onChange={(e) => onUpdate({ estimatedHours: Number(e.target.value) || 1 })}
              className={`${inputClass} pl-8`}
            />
          </div>
        </div>
        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">
            Optional Due Date
          </label>
          <input
            type="date"
            value={task.dueDate ?? ''}
            onChange={(e) => onUpdate({ dueDate: e.target.value || undefined })}
            className={inputClass}
          />
        </div>
      </div>

      {/* Linked Learning Topics */}
      <div className="space-y-2">
        <label className="block text-xs text-[var(--text-secondary)]">
          Linked Learning Topics (AI/ML Roadmap)
        </label>
        {(task.linkedTopicIds ?? []).length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {(task.linkedTopicIds ?? []).map((tid) => {
              const info = topicLookup.get(tid);
              if (!info) return null;
              return (
                <span
                  key={tid}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--accent-muted)] border border-[var(--accent-border)] text-[11px] text-[var(--text-primary)]"
                >
                  <button
                    type="button"
                    onClick={() => onJumpTopic(info.phaseId, info.id)}
                    className="hover:underline text-left cursor-pointer"
                  >
                    {info.label} ({info.status})
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate({
                        linkedTopicIds: (task.linkedTopicIds ?? []).filter((x) => x !== tid),
                      })
                    }
                    className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer ml-1"
                  >
                    ×
                  </button>
                </span>
              );
            })}
          </div>
        )}
        <div className="flex gap-2">
          <select
            value={addTopicId}
            onChange={(e) => setAddTopicId(e.target.value)}
            className={`${selectClass} flex-1 text-xs`}
          >
            <option value="">Link a learning topic...</option>
            {allTopics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              if (!addTopicId) return;
              const cur = task.linkedTopicIds ?? [];
              if (!cur.includes(addTopicId)) {
                onUpdate({ linkedTopicIds: [...cur, addTopicId] });
              }
              setAddTopicId('');
            }}
            className={btnSecondaryClass}
          >
            Link
          </button>
        </div>
      </div>

      {/* Issue Dependencies */}
      <div className="space-y-2">
        <label className="block text-xs text-[var(--text-secondary)]">
          Dependencies (Blocked By)
        </label>
        {(task.dependencies ?? []).length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {(task.dependencies ?? []).map((did) => {
              const dep = allTasks.find((t) => t.id === did);
              if (!dep) return null;
              return (
                <span
                  key={did}
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] border ${
                    dep.column === 'Completed'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}
                >
                  <span className="truncate max-w-[200px]">{dep.title}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate({
                        dependencies: (task.dependencies ?? []).filter((x) => x !== did),
                      })
                    }
                    className="hover:text-white cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              );
            })}
          </div>
        )}
        <div className="flex gap-2">
          <select
            value={addDepId}
            onChange={(e) => setAddDepId(e.target.value)}
            className={`${selectClass} flex-1 text-xs`}
          >
            <option value="">Add blocking dependency...</option>
            {allTasks
              .filter((t) => t.id !== task.id && !(task.dependencies ?? []).includes(t.id))
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.column})
                </option>
              ))}
          </select>
          <button
            type="button"
            onClick={() => {
              if (!addDepId) return;
              onUpdate({ dependencies: [...(task.dependencies ?? []), addDepId] });
              setAddDepId('');
            }}
            className={btnSecondaryClass}
          >
            Add
          </button>
        </div>
      </div>

      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Description</label>
        <textarea
          rows={3}
          value={task.description}
          onChange={(e) => onUpdate({ description: e.target.value })}
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">
          Acceptance Criteria
        </label>
        <textarea
          rows={2}
          value={task.acceptanceCriteria}
          onChange={(e) => onUpdate({ acceptanceCriteria: e.target.value })}
          className={inputClass}
        />
      </div>

      {/* Subtasks */}
      <div className="space-y-2">
        <label className="block text-xs text-[var(--text-secondary)]">Subtasks</label>
        <div className="space-y-1">
          {(task.subtasks ?? []).map((st) => (
            <div key={st.id} className="flex items-center justify-between gap-2 text-xs">
              <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                <input
                  type="checkbox"
                  checked={st.completed}
                  onChange={() =>
                    onUpdate({
                      subtasks: (task.subtasks ?? []).map((x) =>
                        x.id === st.id ? { ...x, completed: !x.completed } : x,
                      ),
                    })
                  }
                  className="rounded accent-[#c8ff4d]"
                />
                <span className={st.completed ? 'line-through text-[var(--text-muted)]' : ''}>
                  {st.text}
                </span>
              </label>
              <button
                type="button"
                onClick={() =>
                  onUpdate({
                    subtasks: (task.subtasks ?? []).filter((x) => x.id !== st.id),
                  })
                }
                className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={newSubtask}
            onChange={(e) => setNewSubtask(e.target.value)}
            placeholder="Add implementation subtask..."
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => {
              if (!newSubtask.trim()) return;
              onUpdate({
                subtasks: [
                  ...(task.subtasks ?? []),
                  { id: uid('sub'), text: newSubtask.trim(), completed: false },
                ],
              });
              setNewSubtask('');
            }}
            className={btnSecondaryClass}
          >
            Add
          </button>
        </div>
      </div>

      {/* Test / Review Checklist */}
      <div className="space-y-2">
        <label className="block text-xs text-[var(--text-secondary)]">
          Test &amp; Review Checklist
        </label>
        <div className="space-y-1">
          {(task.testChecklist ?? []).map((tc) => (
            <div key={tc.id} className="flex items-center justify-between gap-2 text-xs">
              <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                <input
                  type="checkbox"
                  checked={tc.completed}
                  onChange={() =>
                    onUpdate({
                      testChecklist: (task.testChecklist ?? []).map((x) =>
                        x.id === tc.id ? { ...x, completed: !x.completed } : x,
                      ),
                    })
                  }
                  className="rounded accent-[#c8ff4d]"
                />
                <span className={tc.completed ? 'line-through text-[var(--text-muted)]' : ''}>
                  {tc.text}
                </span>
              </label>
              <button
                type="button"
                onClick={() =>
                  onUpdate({
                    testChecklist: (task.testChecklist ?? []).filter((x) => x.id !== tc.id),
                  })
                }
                className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={newCheck}
            onChange={(e) => setNewCheck(e.target.value)}
            placeholder="Add pytest / edge-case verification check..."
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => {
              if (!newCheck.trim()) return;
              onUpdate({
                testChecklist: [
                  ...(task.testChecklist ?? []),
                  { id: uid('chk'), text: newCheck.trim(), completed: false },
                ],
              });
              setNewCheck('');
            }}
            className={btnSecondaryClass}
          >
            Add
          </button>
        </div>
      </div>

      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">
          Development Logs &amp; Notes
        </label>
        <textarea
          rows={4}
          value={task.notes}
          onChange={(e) => onUpdate({ notes: e.target.value })}
          placeholder="Architecture decisions, edge cases, pytest results..."
          className={inputClass}
        />
      </div>
    </div>
  );
};
