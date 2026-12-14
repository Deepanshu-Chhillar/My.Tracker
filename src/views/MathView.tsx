import React, { useState } from 'react';
import { ArrowUpRight, CheckCircle2, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { MathStatus, MathTopic } from '../types';
import { uid } from '../utils/date';
import {
  Modal,
  Panel,
  ProgressBar,
  SectionHeader,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  selectClass,
} from '../components/ui';

const MATH_STATUSES: MathStatus[] = [
  'Already Known',
  'Not Started',
  'Learning',
  'Practising',
  'Completed',
];

const MATH_CATEGORIES: MathTopic['category'][] = [
  'Linear Algebra',
  'Probability & Statistics',
  'Calculus & Optimization',
];

export const MathView: React.FC = () => {
  const { state, updateMathTopic, addMathTopic, deleteMathTopic, navigate } = useApp();
  const [catFilter, setCatFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState<MathTopic['category']>('Linear Algebra');
  const [newPhaseId, setNewPhaseId] = useState('phase-5');
  const [newWhy, setNewWhy] = useState('');

  const doneCount = state.mathTopics.filter(
    (m) => m.status === 'Completed' || m.status === 'Already Known',
  ).length;
  const knownCount = state.mathTopics.filter((m) => m.status === 'Already Known').length;
  const totalCount = state.mathTopics.length;

  const filtered = state.mathTopics.filter((m) => {
    if (catFilter !== 'All' && m.category !== catFilter) return false;
    if (statusFilter !== 'All' && m.status !== statusFilter) return false;
    return true;
  });

  const selectedTopic = state.mathTopics.find((m) => m.id === selectedId) ?? null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const phase = state.phases.find((p) => p.id === newPhaseId);
    addMathTopic({
      id: uid('math'),
      title: newTitle.trim(),
      category: newCat,
      status: 'Not Started',
      estimatedHours: 3,
      connectedPhaseId: newPhaseId,
      connectedTopicLabel: phase ? `Phase ${phase.phaseNumber} → ${phase.title}` : 'AI/ML Roadmap',
      whyItMatters: newWhy.trim() || 'Supports mathematical intuition in ML and deep learning.',
      notes: '',
      resources: [],
    });
    setAddOpen(false);
    setNewTitle('');
    setNewWhy('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Mathematics for AI & ML"
        subtitle="Focused bridge from B.Tech engineering math directly to where each concept powers ML and deep learning."
        actions={
          <button type="button" onClick={() => setAddOpen(true)} className={btnSecondaryClass}>
            <Plus className="w-3.5 h-3.5" />
            Add Math Topic
          </button>
        }
      />

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Panel className="p-4">
          <div className="text-xs text-[#9aa4b2]">Covered (Completed + Already Known)</div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">
            {doneCount} <span className="text-sm font-normal text-[#687385]">/ {totalCount}</span>
          </div>
          <div className="mt-2.5">
            <ProgressBar value={doneCount} max={totalCount} />
          </div>
        </Panel>
        <Panel className="p-4">
          <div className="text-xs text-[#9aa4b2]">Marked Already Known (B.Tech)</div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">{knownCount}</div>
          <div className="text-[11px] text-[#687385] mt-1">Skipped from active study queue</div>
        </Panel>
        <Panel className="p-4">
          <div className="text-xs text-[#9aa4b2]">Remaining to Refresh / Learn</div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">
            {totalCount - doneCount}
          </div>
          <div className="text-[11px] text-[#687385] mt-1">
            {state.mathTopics
              .filter((m) => m.status !== 'Completed' && m.status !== 'Already Known')
              .reduce((a, b) => a + b.estimatedHours, 0)}
            h estimated remaining
          </div>
        </Panel>
      </div>

      {/* Filters */}
      <Panel className="p-3.5 flex flex-wrap items-center gap-2.5">
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className={selectClass}
        >
          <option value="All">Category: All</option>
          {MATH_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={selectClass}
        >
          <option value="All">Status: All</option>
          {MATH_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </Panel>

      {/* Topics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filtered.map((item) => {
          const isDone = item.status === 'Completed' || item.status === 'Already Known';
          return (
            <Panel key={item.id} className="p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono text-[#687385]">{item.category}</span>
                    <h3 className="text-sm font-semibold text-[#e6edf3] mt-0.5">{item.title}</h3>
                  </div>
                  <select
                    value={item.status}
                    onChange={(e) =>
                      updateMathTopic(item.id, { status: e.target.value as MathStatus })
                    }
                    className={`${selectClass} text-xs py-1`}
                    aria-label={`Status for ${item.title}`}
                  >
                    {MATH_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="text-xs text-[#9aa4b2] mt-2 leading-relaxed">{item.whyItMatters}</p>

                <button
                  type="button"
                  onClick={() => navigate({ section: 'roadmap', phaseId: item.connectedPhaseId })}
                  className="mt-2.5 inline-flex items-center gap-1 text-xs text-sky-400 hover:underline cursor-pointer"
                >
                  <span>Used in: {item.connectedTopicLabel}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>

              <div className="flex items-center justify-between pt-2.5 border-t border-[#232834]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateMathTopic(item.id, {
                        status: item.status === 'Already Known' ? 'Not Started' : 'Already Known',
                      })
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs border transition-colors cursor-pointer ${
                      item.status === 'Already Known'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : 'bg-[#171b23] border-[#232834] text-[#9aa4b2] hover:text-[#e6edf3]'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    {item.status === 'Already Known' ? 'Known (B.Tech)' : 'Mark Already Known'}
                  </button>
                  {isDone && item.status === 'Completed' && (
                    <span className="text-[11px] font-mono text-emerald-400">Completed</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className="text-xs text-[#9aa4b2] hover:text-[#e6edf3] cursor-pointer"
                >
                  Notes &amp; Links {item.notes ? '•' : ''}
                </button>
              </div>
            </Panel>
          );
        })}
      </div>

      {/* Topic Notes Modal */}
      <Modal
        open={!!selectedTopic}
        onClose={() => setSelectedId(null)}
        title={selectedTopic?.title ?? ''}
      >
        {selectedTopic && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#9aa4b2]">{selectedTopic.connectedTopicLabel}</span>
              <button
                type="button"
                onClick={() => {
                  deleteMathTopic(selectedTopic.id);
                  setSelectedId(null);
                }}
                className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
            <div>
              <label className="block text-xs text-[#9aa4b2] mb-1">Estimated Hours</label>
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={selectedTopic.estimatedHours}
                onChange={(e) =>
                  updateMathTopic(selectedTopic.id, { estimatedHours: Number(e.target.value) || 1 })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs text-[#9aa4b2] mb-1">AI/ML Connection Explanation</label>
              <textarea
                rows={2}
                value={selectedTopic.whyItMatters}
                onChange={(e) => updateMathTopic(selectedTopic.id, { whyItMatters: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs text-[#9aa4b2] mb-1">Personal Notes</label>
              <textarea
                rows={4}
                value={selectedTopic.notes}
                onChange={(e) => updateMathTopic(selectedTopic.id, { notes: e.target.value })}
                placeholder="Formulas, intuition, B.Tech revision notes..."
                className={inputClass}
              />
            </div>
            {selectedTopic.resources.length > 0 && (
              <div className="space-y-1">
                <label className="block text-xs text-[#9aa4b2]">Resources</label>
                {selectedTopic.resources.map((r) => (
                  <a
                    key={r.id}
                    href={r.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 text-xs text-sky-400 hover:underline"
                  >
                    <span>{r.title}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Add Math Topic Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Mathematics Topic">
        <form onSubmit={handleAdd} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">Title</label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Singular Value Decomposition (SVD)"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#9aa4b2] mb-1">Category</label>
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as MathTopic['category'])}
                className={`${selectClass} w-full`}
              >
                {MATH_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#9aa4b2] mb-1">Connected AI/ML Phase</label>
              <select
                value={newPhaseId}
                onChange={(e) => setNewPhaseId(e.target.value)}
                className={`${selectClass} w-full`}
              >
                {state.phases.map((p) => (
                  <option key={p.id} value={p.id}>
                    Phase {p.phaseNumber}: {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">Why it matters in AI/ML</label>
            <textarea
              rows={2}
              value={newWhy}
              onChange={(e) => setNewWhy(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryClass}>
              Add Topic
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

