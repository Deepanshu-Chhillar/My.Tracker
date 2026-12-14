import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckSquare,
  CircleDot,
  Layers,
  ListChecks,
  Plus,
  SignalHigh,
  SignalLow,
  SignalMedium,
  Trash2,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { SOPY_COMPONENTS } from '../data/sopyData';
import { SopyKanbanColumn, SopyTask, TopicPriority } from '../types';
import { getSopyStats } from '../utils/metrics';
import { formatMonthDay } from '../utils/date';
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
    notify,
  } = useApp();

  const [tab, setTab] = useState<'kanban' | 'milestones' | 'architecture'>('kanban');
  const [milestoneFilter, setMilestoneFilter] = useState<string>('All');
  const [showActivityRail, setShowActivityRail] = useState(true);
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [newMilestoneId, setNewMilestoneId] = useState('s0');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newColumn, setNewColumn] = useState<SopyKanbanColumn>('To Do');
  const [newPriority, setNewPriority] = useState<TopicPriority>('Essential');
  const [newCriteria, setNewCriteria] = useState('');

  useEffect(() => {
    if (focusedMilestoneId) {
      setTab('milestones');
      clearFocus();
    }
  }, [focusedMilestoneId, clearFocus]);

  const stats = getSopyStats(state);
  const selectedTask = state.sopyTasks.find((t) => t.id === selectedTaskId) ?? null;

  const visibleTasks = state.sopyTasks.filter(
    (t) => milestoneFilter === 'All' || t.milestoneId === milestoneFilter,
  );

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
      acceptanceCriteria: newCriteria.trim() || 'Verified with automated pytest tests.',
      notes: '',
    });
    setAddOpen(false);
    setNewTitle('');
    setNewDesc('');
    setNewCriteria('');
    notify('Created SoPY issue.');
  };

  const priorityIcon = (p: TopicPriority) => {
    if (p === 'Essential') return <SignalHigh className="w-3.5 h-3.5 text-[var(--accent)]" />;
    if (p === 'Important') return <SignalMedium className="w-3.5 h-3.5 text-amber-400" />;
    return <SignalLow className="w-3.5 h-3.5 text-[var(--text-muted)]" />;
  };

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
                {stats.completedMilestones}/{stats.totalMilestones} milestones · {stats.completedTasks}/{stats.totalTasks} issues done
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Python-first AI coding agent · Modular, model-agnostic, sandboxed &amp; test-validated (S0 → S13)
            </p>
          </div>

          <div className="flex items-center gap-2">
            {tab === 'kanban' && (
              <button
                type="button"
                onClick={() => setShowActivityRail((v) => !v)}
                className={`${btnSecondaryClass} hidden xl:inline-flex`}
              >
                <Activity className="w-3.5 h-3.5" />
                {showActivityRail ? 'Hide Overview' : 'Project Overview'}
              </button>
            )}
            <button type="button" onClick={() => setAddOpen(true)} className={btnPrimaryClass}>
              <Plus className="w-3.5 h-3.5" />
              New Issue
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <SegmentedTabs
            value={tab}
            onChange={(v) => setTab(v as typeof tab)}
            items={[
              {
                id: 'kanban',
                label: 'Board',
                icon: <CheckSquare className="w-3.5 h-3.5" />,
                count: state.sopyTasks.length,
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

          {tab === 'kanban' && (
            <select
              value={milestoneFilter}
              onChange={(e) => setMilestoneFilter(e.target.value)}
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
          )}
        </div>
      </div>

      {/* KANBAN WORKSPACE */}
      {tab === 'kanban' && (
        <div className="flex-1 flex min-h-0">
          <div className="flex-1 overflow-x-auto p-4 sm:p-5">
            <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-3 min-w-0 xl:min-w-[980px] h-full items-start">
              {KANBAN_COLUMNS.map((col) => {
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
                          return (
                            <div
                              key={task.id}
                              draggable
                              onDragStart={() => setDragTaskId(task.id)}
                              className="p-3 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all space-y-2 cursor-grab active:cursor-grabbing"
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[var(--text-secondary)]">
                                  <CircleDot className="w-2.5 h-2.5 text-[var(--accent)]" />
                                  {ms?.code ?? task.milestoneId}
                                </span>
                                <span title={`Priority: ${task.priority}`}>
                                  {priorityIcon(task.priority)}
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() => setSelectedTaskId(task.id)}
                                className="text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent)] text-left block w-full cursor-pointer leading-snug"
                              >
                                {task.title}
                              </button>

                              {task.acceptanceCriteria && (
                                <p className="text-[11px] text-[var(--text-muted)] line-clamp-1">
                                  {task.acceptanceCriteria}
                                </p>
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

          {/* Project Overview & Activity Rail (Desktop XL) */}
          {showActivityRail && (
            <aside className="hidden xl:flex xl:w-80 shrink-0 border-l border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex-col overflow-y-auto p-5 space-y-6">
              {/* Active Milestone Checklist */}
              {stats.activeMilestone && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                      Active Milestone
                    </span>
                    <button
                      type="button"
                      onClick={() => setTab('milestones')}
                      className="text-[11px] text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      All S0–S13 →
                    </button>
                  </div>
                  <div>
                    <div className="text-xs font-mono text-[var(--accent)]">
                      {stats.activeMilestone.code}
                    </div>
                    <h3 className="text-sm font-medium text-[var(--text-primary)] mt-0.5">
                      {stats.activeMilestone.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                      {stats.activeMilestone.description}
                    </p>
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
      {tab === 'milestones' && (
        <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6">
          <div className="max-w-5xl mx-auto divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
            {state.sopyMilestones.map((m) => {
              const mTasks = state.sopyTasks.filter((t) => t.milestoneId === m.id);
              const doneTasks = mTasks.filter((t) => t.column === 'Completed').length;
              const doneChecks = m.checklist.filter((c) => c.completed).length;
              const totalUnits = m.checklist.length + mTasks.length;
              const doneUnits = doneChecks + doneTasks;
              const pct = totalUnits > 0 ? Math.round((doneUnits / totalUnits) * 100) : 0;

              return (
                <div key={m.id} className="py-5 space-y-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-[var(--accent-muted)] text-[var(--accent)] border border-[var(--accent-border)]">
                          {m.code}
                        </span>
                        <h3 className="text-sm sm:text-base font-medium text-[var(--text-primary)]">
                          {m.title}
                        </h3>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">{m.description}</p>
                      <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                        {m.prerequisites.length > 0 && (
                          <span className="text-[var(--text-secondary)]">
                            Prereqs:{' '}
                            <span className="font-mono text-[var(--text-primary)]">
                              {m.prerequisites.join(', ')}
                            </span>
                          </span>
                        )}
                        {m.roadmapConnections.map((rc) => (
                          <span
                            key={rc}
                            className="px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                          >
                            Aligned: {rc}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="w-36 shrink-0">
                      <div className="flex justify-between text-xs mb-1 tabular-nums">
                        <span className="text-[var(--text-secondary)]">Progress</span>
                        <span className="font-mono text-[var(--text-primary)]">{pct}%</span>
                      </div>
                      <ProgressBar
                        value={doneUnits}
                        max={Math.max(1, totalUnits)}
                        tone={pct === 100 ? 'success' : 'accent'}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setMilestoneFilter(m.id);
                          setTab('kanban');
                        }}
                        className="text-[11px] text-[var(--accent)] hover:underline mt-1.5 cursor-pointer"
                      >
                        Filter {mTasks.length} board issue(s) →
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-2 border-l-2 border-[var(--border-subtle)]">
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
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CORE ARCHITECTURE */}
      {tab === 'architecture' && (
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

      {/* Slide-Over Issue Inspector Drawer */}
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
            milestones={state.sopyMilestones}
            onUpdate={(patch) => updateSopyTask(selectedTask.id, patch)}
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
              placeholder="e.g. Implement AST symbol extractor for Python modules"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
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
  milestones: { id: string; code: string; title: string }[];
  onUpdate: (patch: Partial<SopyTask>) => void;
  onDelete: () => void;
}> = ({ task, milestones, onUpdate, onDelete }) => (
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
    <div>
      <label className="block text-xs text-[var(--text-secondary)] mb-1">Title</label>
      <input
        type="text"
        value={task.title}
        onChange={(e) => onUpdate({ title: e.target.value })}
        className={inputClass}
      />
    </div>
    <div className="grid grid-cols-3 gap-2.5">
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
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Column</label>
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
      <label className="block text-xs text-[var(--text-secondary)] mb-1">Acceptance Criteria</label>
      <input
        type="text"
        value={task.acceptanceCriteria}
        onChange={(e) => onUpdate({ acceptanceCriteria: e.target.value })}
        className={inputClass}
      />
    </div>
    <div>
      <label className="block text-xs text-[var(--text-secondary)] mb-1">
        Development Logs &amp; Notes
      </label>
      <textarea
        rows={4}
        value={task.notes}
        onChange={(e) => onUpdate({ notes: e.target.value })}
        placeholder="Architecture decisions, edge cases, test results..."
        className={inputClass}
      />
    </div>
  </div>
);
