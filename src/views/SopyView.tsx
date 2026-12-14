import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  Layers,
  ListChecks,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { SOPY_COMPONENTS } from '../data/sopyData';
import { SopyKanbanColumn, SopyTask, TopicPriority } from '../types';
import { getSopyStats } from '../utils/metrics';
import {
  Modal,
  Panel,
  PriorityBadge,
  ProgressBar,
  SectionHeader,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  selectClass,
} from '../components/ui';

const KANBAN_COLUMNS: SopyKanbanColumn[] = [
  'Backlog',
  'To Do',
  'In Progress',
  'Testing',
  'Completed',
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
  } = useApp();

  const [tab, setTab] = useState<'kanban' | 'milestones' | 'architecture'>('kanban');
  const [milestoneFilter, setMilestoneFilter] = useState<string>('All');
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
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="SoPY Project Development Board"
        subtitle="Python-first AI coding agent · Modular, model-agnostic, sandboxed & test-validated (S0 → S13)"
        actions={
          <button type="button" onClick={() => setAddOpen(true)} className={btnPrimaryClass}>
            <Plus className="w-3.5 h-3.5" />
            New SoPY Task
          </button>
        }
      />

      {/* Summary & View Tabs */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex rounded-lg bg-[#12151b] border border-[#232834] p-1 self-start">
          <button
            type="button"
            onClick={() => setTab('kanban')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
              tab === 'kanban' ? 'bg-[#1d222c] text-[#e6edf3]' : 'text-[#9aa4b2] hover:text-[#e6edf3]'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            Kanban Board ({state.sopyTasks.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('milestones')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
              tab === 'milestones' ? 'bg-[#1d222c] text-[#e6edf3]' : 'text-[#9aa4b2] hover:text-[#e6edf3]'
            }`}
          >
            <ListChecks className="w-3.5 h-3.5" />
            Milestones S0–S13 ({stats.completedMilestones}/{stats.totalMilestones})
          </button>
          <button
            type="button"
            onClick={() => setTab('architecture')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
              tab === 'architecture' ? 'bg-[#1d222c] text-[#e6edf3]' : 'text-[#9aa4b2] hover:text-[#e6edf3]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Core Components (9)
          </button>
        </div>

        {tab === 'kanban' && (
          <div className="flex items-center gap-2">
            <select
              value={milestoneFilter}
              onChange={(e) => setMilestoneFilter(e.target.value)}
              className={selectClass}
              aria-label="Filter Kanban by milestone"
            >
              <option value="All">All Milestones (S0–S13)</option>
              {state.sopyMilestones.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.code}: {m.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* KANBAN VIEW */}
      {tab === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5 items-start">
          {KANBAN_COLUMNS.map((col) => {
            const colTasks = visibleTasks.filter((t) => t.column === col);
            return (
              <div
                key={col}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragTaskId) {
                    moveSopyTask(dragTaskId, col);
                    setDragTaskId(null);
                  }
                }}
                className="bg-[#0e1116] border border-[#232834] rounded-lg p-3 min-h-[320px] flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between px-1 pb-1 border-b border-[#232834]">
                  <span className="text-xs font-semibold text-[#e6edf3]">{col}</span>
                  <span className="text-[11px] font-mono text-[#687385] tabular-nums">
                    {colTasks.length}
                  </span>
                </div>

                {colTasks.length === 0 ? (
                  <div className="text-[11px] text-[#687385] text-center py-8 border border-dashed border-[#232834] rounded">
                    Drop or move tasks here
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {colTasks.map((task) => {
                      const ms = state.sopyMilestones.find((m) => m.id === task.milestoneId);
                      return (
                        <div
                          key={task.id}
                          draggable
                          onDragStart={() => setDragTaskId(task.id)}
                          className="p-3 rounded-md bg-[#12151b] border border-[#232834] hover:border-[#2f3646] space-y-2 cursor-grab active:cursor-grabbing"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/25">
                              {ms?.code ?? task.milestoneId}
                            </span>
                            <PriorityBadge priority={task.priority} />
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedTaskId(task.id)}
                            className="text-sm font-medium text-[#e6edf3] hover:text-sky-400 text-left block w-full cursor-pointer"
                          >
                            {task.title}
                          </button>

                          {task.description && (
                            <p className="text-xs text-[#9aa4b2] line-clamp-2">{task.description}</p>
                          )}

                          <div className="pt-1">
                            <select
                              value={task.column}
                              onChange={(e) =>
                                moveSopyTask(task.id, e.target.value as SopyKanbanColumn)
                              }
                              aria-label={`Move ${task.title}`}
                              className={`${selectClass} w-full text-[11px] py-1`}
                            >
                              {KANBAN_COLUMNS.map((c) => (
                                <option key={c} value={c}>
                                  {c}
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
      )}

      {/* MILESTONES VIEW (S0 - S13) */}
      {tab === 'milestones' && (
        <div className="space-y-4">
          {state.sopyMilestones.map((m) => {
            const mTasks = state.sopyTasks.filter((t) => t.milestoneId === m.id);
            const doneTasks = mTasks.filter((t) => t.column === 'Completed').length;
            const doneChecks = m.checklist.filter((c) => c.completed).length;
            const totalUnits = m.checklist.length + mTasks.length;
            const doneUnits = doneChecks + doneTasks;
            const pct = totalUnits > 0 ? Math.round((doneUnits / totalUnits) * 100) : 0;

            return (
              <Panel key={m.id} className="p-4 sm:p-5 space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/25">
                        {m.code}
                      </span>
                      <h3 className="text-base font-semibold text-[#e6edf3]">{m.title}</h3>
                    </div>
                    <p className="text-xs text-[#9aa4b2]">{m.description}</p>
                    <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                      {m.prerequisites.length > 0 && (
                        <span className="text-[#9aa4b2]">
                          Prereqs: <span className="font-mono text-[#e6edf3]">{m.prerequisites.join(', ')}</span>
                        </span>
                      )}
                      {m.roadmapConnections.map((rc) => (
                        <span
                          key={rc}
                          className="px-2 py-0.5 rounded bg-[#171b23] border border-[#232834] text-[#9aa4b2]"
                        >
                          Aligned: {rc}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="w-36 shrink-0">
                    <div className="flex justify-between text-xs mb-1 tabular-nums">
                      <span className="text-[#9aa4b2]">Progress</span>
                      <span className="font-mono text-[#e6edf3]">{pct}%</span>
                    </div>
                    <ProgressBar value={doneUnits} max={Math.max(1, totalUnits)} />
                    <button
                      type="button"
                      onClick={() => {
                        setMilestoneFilter(m.id);
                        setTab('kanban');
                      }}
                      className="text-[11px] text-sky-400 hover:underline mt-1.5 cursor-pointer"
                    >
                      View {mTasks.length} Kanban task(s)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#232834]">
                  <div>
                    <div className="text-[11px] font-mono uppercase text-[#687385] mb-2">
                      Completion Checklist
                    </div>
                    <div className="space-y-1.5">
                      {m.checklist.map((c) => (
                        <label
                          key={c.id}
                          className="flex items-start gap-2 text-xs cursor-pointer text-[#e6edf3]"
                        >
                          <input
                            type="checkbox"
                            checked={c.completed}
                            onChange={() => toggleSopyChecklist(m.id, c.id)}
                            className="mt-0.5 rounded border-[#2f3646] bg-[#0b0d10] text-sky-400"
                          />
                          <span className={c.completed ? 'line-through text-[#687385]' : ''}>
                            {c.text}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-mono uppercase text-[#687385] mb-2">
                      Deliverables
                    </div>
                    <ul className="space-y-1 text-xs text-[#9aa4b2] list-disc list-inside">
                      {m.deliverables.map((d, idx) => (
                        <li key={idx}>{d}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      {/* CORE ARCHITECTURE VIEW */}
      {tab === 'architecture' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SOPY_COMPONENTS.map((comp) => (
            <Panel key={comp.id} className="p-4 space-y-2.5">
              <h3 className="text-sm font-semibold text-[#e6edf3]">{comp.name}</h3>
              <p className="text-xs text-[#9aa4b2] leading-relaxed">{comp.summary}</p>
              <ul className="space-y-1 pt-2 border-t border-[#232834] text-xs text-[#9aa4b2] list-disc list-inside">
                {comp.responsibilities.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>
      )}

      {/* Task Editor Modal */}
      <Modal
        open={!!selectedTask}
        onClose={() => setSelectedTaskId(null)}
        title="Edit SoPY Task"
        maxWidth="max-w-lg"
      >
        {selectedTask && (
          <SopyTaskEditor
            task={selectedTask}
            milestones={state.sopyMilestones}
            onUpdate={(patch) => updateSopyTask(selectedTask.id, patch)}
            onDelete={() => {
              deleteSopyTask(selectedTask.id);
              setSelectedTaskId(null);
            }}
          />
        )}
      </Modal>

      {/* Add Task Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Create SoPY Task">
        <form onSubmit={handleCreateTask} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">Milestone</label>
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
            <label className="block text-xs text-[#9aa4b2] mb-1">Task Title</label>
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
              <label className="block text-xs text-[#9aa4b2] mb-1">Column</label>
              <select
                value={newColumn}
                onChange={(e) => setNewColumn(e.target.value as SopyKanbanColumn)}
                className={`${selectClass} w-full`}
              >
                {KANBAN_COLUMNS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#9aa4b2] mb-1">Priority</label>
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
            <label className="block text-xs text-[#9aa4b2] mb-1">Description</label>
            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">Acceptance Criteria</label>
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
              Create Task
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
  <div className="space-y-3.5">
    <div className="flex justify-end pb-2 border-b border-[#232834]">
      <button
        type="button"
        onClick={onDelete}
        className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
      >
        <Trash2 className="w-3.5 h-3.5" />
        Delete Task
      </button>
    </div>
    <div>
      <label className="block text-xs text-[#9aa4b2] mb-1">Title</label>
      <input
        type="text"
        value={task.title}
        onChange={(e) => onUpdate({ title: e.target.value })}
        className={inputClass}
      />
    </div>
    <div className="grid grid-cols-3 gap-3">
      <div>
        <label className="block text-xs text-[#9aa4b2] mb-1">Milestone</label>
        <select
          value={task.milestoneId}
          onChange={(e) => onUpdate({ milestoneId: e.target.value })}
          className={`${selectClass} w-full`}
        >
          {milestones.map((m) => (
            <option key={m.id} value={m.id}>
              {m.code}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs text-[#9aa4b2] mb-1">Status Column</label>
        <select
          value={task.column}
          onChange={(e) => onUpdate({ column: e.target.value as SopyKanbanColumn })}
          className={`${selectClass} w-full`}
        >
          {KANBAN_COLUMNS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs text-[#9aa4b2] mb-1">Priority</label>
        <select
          value={task.priority}
          onChange={(e) => onUpdate({ priority: e.target.value as TopicPriority })}
          className={`${selectClass} w-full`}
        >
          <option value="Essential">Essential</option>
          <option value="Important">Important</option>
          <option value="Advanced">Advanced</option>
        </select>
      </div>
    </div>
    <div>
      <label className="block text-xs text-[#9aa4b2] mb-1">Description</label>
      <textarea
        rows={3}
        value={task.description}
        onChange={(e) => onUpdate({ description: e.target.value })}
        className={inputClass}
      />
    </div>
    <div>
      <label className="block text-xs text-[#9aa4b2] mb-1">Acceptance Criteria</label>
      <input
        type="text"
        value={task.acceptanceCriteria}
        onChange={(e) => onUpdate({ acceptanceCriteria: e.target.value })}
        className={inputClass}
      />
    </div>
    <div>
      <label className="block text-xs text-[#9aa4b2] mb-1">Implementation Notes</label>
      <textarea
        rows={3}
        value={task.notes}
        onChange={(e) => onUpdate({ notes: e.target.value })}
        className={inputClass}
      />
    </div>
  </div>
);
