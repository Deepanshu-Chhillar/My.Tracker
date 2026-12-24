import React, { useState } from 'react';
import { ArrowUpRight, CheckCircle2, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { MathStatus, MathTopic } from '../types';
import { uid } from '../utils/date';
import {
  Drawer,
  Modal,
  ProgressBar,
  btnDangerClass,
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
  const { state, updateMathTopic, addMathTopic, deleteMathTopic, navigate, notify } = useApp();
  const [catFilter, setCatFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState<MathTopic['category']>('Linear Algebra');
  const [newPhaseId, setNewPhaseId] = useState('phase-4');
  const [newWhy, setNewWhy] = useState('');

  const doneCount = state.mathTopics.filter(
    (m) => m.status === 'Completed' || m.status === 'Already Known',
  ).length;
  const knownCount = state.mathTopics.filter((m) => m.status === 'Already Known').length;
  const totalCount = state.mathTopics.length;
  const remainingHours = state.mathTopics
    .filter((m) => m.status !== 'Completed' && m.status !== 'Already Known')
    .reduce((a, b) => a + b.estimatedHours, 0);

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
    notify('Added mathematics topic.');
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Header + Inline Progress */}
      <div className="px-5 sm:px-8 pt-6 pb-5 border-b border-[var(--border-subtle)] bg-[var(--bg-main)] space-y-4">
        <div className="max-w-[1360px] mx-auto flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-medium tracking-tight text-[var(--text-primary)]">
              Mathematics Foundations
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              Connects linear algebra, probability, and calculus directly to ML &amp; deep learning. Mark B.Tech topics Already Known to skip repetition.
            </p>
          </div>
          <button type="button" onClick={() => setAddOpen(true)} className={btnSecondaryClass}>
            <Plus className="w-3.5 h-3.5" />
            Add Math Topic
          </button>
        </div>

        <div className="max-w-[1360px] mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]/70">
          <div className="flex flex-wrap items-center gap-6 text-xs">
            <div>
              <span className="text-[var(--text-muted)] mr-2">Covered</span>
              <span className="font-mono text-[var(--text-primary)] tabular-nums">
                {doneCount}/{totalCount}
              </span>
            </div>
            <div>
              <span className="text-[var(--text-muted)] mr-2">Already Known</span>
              <span className="font-mono text-emerald-400 tabular-nums">{knownCount}</span>
            </div>
            <div>
              <span className="text-[var(--text-muted)] mr-2">Remaining Effort</span>
              <span className="font-mono text-[var(--text-primary)] tabular-nums">
                {remainingHours}h
              </span>
            </div>
            <div className="w-32">
              <ProgressBar value={doneCount} max={totalCount} heightClass="h-1" tone="success" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className={`${selectClass} text-xs py-1`}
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
              className={`${selectClass} text-xs py-1`}
            >
              <option value="All">Status: All</option>
              {MATH_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Structured Table */}
      <div className="flex-1 overflow-x-auto">
        <table className="w-full text-left border-collapse max-w-[1360px] mx-auto">
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] text-[11px] font-mono uppercase text-[var(--text-muted)]">
            <tr>
              <th className="py-2.5 px-5 sm:px-8">Topic</th>
              <th className="py-2.5 px-3">Category</th>
              <th className="py-2.5 px-3">AI/ML Application</th>
              <th className="py-2.5 px-3">B.Tech Shortcut</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-5 sm:px-8 text-right">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
            {filtered.map((item) => {
              const isKnown = item.status === 'Already Known';
              return (
                <tr key={item.id} className="hover:bg-[var(--bg-surface)] transition-colors">
                  <td className="py-3 px-5 sm:px-8">
                    <div className="font-medium text-[var(--text-primary)] text-xs sm:text-[13px]">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 max-w-md">
                      {item.whyItMatters}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                    {item.category}
                  </td>
                  <td className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() =>
                        navigate({
                          section: 'roadmap',
                          phaseId: item.connectedPhaseId,
                          topicId: item.connectedTopicId,
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs text-[var(--accent)] hover:underline cursor-pointer text-left"
                    >
                      <span>{item.connectedTopicLabel}</span>
                      <ArrowUpRight className="w-3 h-3 shrink-0" />
                    </button>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() =>
                        updateMathTopic(item.id, {
                          status: isKnown ? 'Not Started' : 'Already Known',
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs border transition-colors cursor-pointer ${
                        isKnown
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {isKnown ? 'Known' : 'Mark Known'}
                    </button>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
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
                  </td>
                  <td className="py-3 px-5 sm:px-8 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`${btnSecondaryClass} text-xs py-1 px-2.5`}
                    >
                      Notes {item.notes ? '•' : ''}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Topic Notes Drawer */}
      <Drawer
        open={!!selectedTopic}
        onClose={() => setSelectedId(null)}
        title={selectedTopic?.title ?? ''}
        subtitle={selectedTopic?.connectedTopicLabel}
      >
        {selectedTopic && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
              <span className="text-xs font-mono text-[var(--text-muted)]">
                {selectedTopic.category}
              </span>
              <button
                type="button"
                onClick={() => {
                  deleteMathTopic(selectedTopic.id);
                  setSelectedId(null);
                  notify('Math topic removed.');
                }}
                className={`${btnDangerClass} text-xs py-1 px-2.5`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Estimated Hours
              </label>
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
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                AI/ML Connection Explanation
              </label>
              <textarea
                rows={3}
                value={selectedTopic.whyItMatters}
                onChange={(e) =>
                  updateMathTopic(selectedTopic.id, { whyItMatters: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Personal Notes
              </label>
              <textarea
                rows={5}
                value={selectedTopic.notes}
                onChange={(e) => updateMathTopic(selectedTopic.id, { notes: e.target.value })}
                placeholder="Formulas, intuition, B.Tech revision notes..."
                className={inputClass}
              />
            </div>
            {selectedTopic.resources.length > 0 && (
              <div className="space-y-1.5">
                <label className="block text-xs text-[var(--text-secondary)]">Resources</label>
                {selectedTopic.resources.map((r) => (
                  <a
                    key={r.id}
                    href={r.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 text-xs text-[var(--accent)] hover:underline"
                  >
                    <span>{r.title}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Add Math Topic Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Mathematics Topic">
        <form onSubmit={handleAdd} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Title</label>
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
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Category</label>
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
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Connected AI/ML Phase
              </label>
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
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Why it matters in AI/ML
            </label>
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
