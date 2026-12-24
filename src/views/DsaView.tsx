import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { DSA_TOPICS } from '../data/dsaData';
import { DsaDifficulty, DsaProblem, DsaStatus } from '../types';
import { getDsaStats } from '../utils/metrics';
import { formatShortDate, getTodayStr, uid } from '../utils/date';
import {
  Drawer,
  EmptyState,
  Modal,
  ProgressBar,
  btnDangerClass,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  selectClass,
} from '../components/ui';

const DIFFICULTIES: DsaDifficulty[] = ['Easy', 'Medium', 'Hard'];
const STATUSES: DsaStatus[] = ['Todo', 'Attempted', 'Solved', 'Revisit'];

export const DsaView: React.FC = () => {
  const { state, updateDsaProblem, addDsaProblem, deleteDsaProblem, updateProfile, notify } =
    useApp();
  const today = getTodayStr();
  const stats = getDsaStats(state, today);

  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [topicFilter, setTopicFilter] = useState<string>('All');
  const [diffFilter, setDiffFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [revisionOnly, setRevisionOnly] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newTopic, setNewTopic] = useState<string>(DSA_TOPICS[0]);
  const [newDiff, setNewDiff] = useState<DsaDifficulty>('Medium');
  const [newLink, setNewLink] = useState('');

  const allTopics = useMemo(() => {
    const set = new Set<string>(DSA_TOPICS);
    state.dsaProblems.forEach((p) => set.add(p.topic));
    return Array.from(set);
  }, [state.dsaProblems]);

  const topicBreakdown = useMemo(() => {
    return allTopics.map((topic) => {
      const items = state.dsaProblems.filter((p) => p.topic === topic);
      const solved = items.filter((p) => p.status === 'Solved').length;
      return { topic, total: items.length, solved };
    });
  }, [allTopics, state.dsaProblems]);

  const filtered = state.dsaProblems.filter((p) => {
    if (topicFilter !== 'All' && p.topic !== topicFilter) return false;
    if (diffFilter !== 'All' && p.difficulty !== diffFilter) return false;
    if (statusFilter !== 'All' && p.status !== statusFilter) return false;
    if (revisionOnly) {
      const due = p.status === 'Revisit' || (p.revisionDate && p.revisionDate <= today);
      if (!due) return false;
    }
    if (deferredSearch.trim()) {
      const q = deferredSearch.trim().toLowerCase();
      if (!`${p.name} ${p.topic} ${p.approach}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const selectedProblem = state.dsaProblems.find((p) => p.id === selectedId) ?? null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addDsaProblem({
      id: uid('dsa'),
      name: newName.trim(),
      topic: newTopic,
      difficulty: newDiff,
      link: newLink.trim() || 'https://leetcode.com/',
      status: 'Todo',
      notes: '',
      approach: '',
      attempts: 0,
    });
    setAddOpen(false);
    setNewName('');
    setNewLink('');
    notify('Added problem to DSA Tracker.');
  };

  const diffMeta = (d: DsaDifficulty) => {
    if (d === 'Easy') return { text: 'text-emerald-400', dot: 'bg-emerald-400' };
    if (d === 'Medium') return { text: 'text-amber-400', dot: 'bg-amber-400' };
    return { text: 'text-rose-400', dot: 'bg-rose-400' };
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0">
      {/* Left Topic Navigation Rail */}
      <aside className="lg:w-68 shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex flex-col lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)]">
        {/* Progress Summary Block */}
        <div className="p-4 border-b border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-primary)]">Striver A2Z (Python)</span>
            <span className="text-xs font-mono text-emerald-400 tabular-nums">
              {stats.solvedCount}/{stats.target}
            </span>
          </div>
          <ProgressBar value={stats.solvedCount} max={stats.target} tone="success" />
          <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono tabular-nums">
            <div className="text-emerald-400">
              E {stats.byDifficulty.Easy.solved}/{stats.byDifficulty.Easy.total}
            </div>
            <div className="text-amber-400 text-center">
              M {stats.byDifficulty.Medium.solved}/{stats.byDifficulty.Medium.total}
            </div>
            <div className="text-rose-400 text-right">
              H {stats.byDifficulty.Hard.solved}/{stats.byDifficulty.Hard.total}
            </div>
          </div>
          <div className="p-2 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[var(--text-secondary)]">Weekly Pace (parallel)</span>
              <span className="font-mono text-[var(--accent)] tabular-nums">
                {stats.solvedThisWeek}/{stats.weeklyTarget} this wk
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--text-muted)]">
              <span>Target / week:</span>
              <div className="flex items-center gap-1">
                {[3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => updateProfile({ dsaWeeklyTarget: n })}
                    className={`px-1.5 py-0.5 rounded font-mono border cursor-pointer ${
                      stats.weeklyTarget === n
                        ? 'bg-[var(--accent-muted)] border-[var(--accent-border)] text-[var(--accent)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRevisionOnly((v) => !v)}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs border transition-colors cursor-pointer ${
              revisionOnly
                ? 'bg-amber-500/12 border-amber-500/35 text-amber-400'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <RotateCcw className="w-3 h-3" />
              Revision Queue
            </span>
            <span className="font-mono tabular-nums">{stats.revisionCount}</span>
          </button>
        </div>

        {/* Scrollable Topic List */}
        <div className="p-2.5 overflow-x-auto lg:overflow-y-auto flex lg:flex-col gap-1">
          <button
            type="button"
            onClick={() => setTopicFilter('All')}
            className={`shrink-0 flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
              topicFilter === 'All'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] font-medium'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/50 border border-transparent'
            }`}
          >
            <span>All Topics</span>
            <span className="font-mono text-[11px] text-[var(--text-muted)] ml-2 tabular-nums">
              {stats.solvedCount}/{stats.total}
            </span>
          </button>

          {topicBreakdown.map((tb) => {
            const active = topicFilter === tb.topic;
            const pct = tb.total > 0 ? Math.round((tb.solved / tb.total) * 100) : 0;
            return (
              <button
                key={tb.topic}
                type="button"
                onClick={() => setTopicFilter(active ? 'All' : tb.topic)}
                className={`shrink-0 px-2.5 py-1.5 rounded-md text-left transition-colors cursor-pointer border ${
                  active
                    ? 'bg-[var(--accent-muted)] border-[var(--accent-border)] text-[var(--text-primary)]'
                    : 'border-transparent hover:bg-[var(--bg-elevated)]/50 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate">{tb.topic}</span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums shrink-0">
                    {tb.solved}/{tb.total}
                  </span>
                </div>
                <div className="hidden lg:block w-full h-0.5 bg-[var(--bg-elevated)] rounded-full overflow-hidden mt-1.5">
                  <div
                    className="h-full bg-emerald-500 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Problem Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Search & Filters Toolbar */}
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-main)] flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-base font-medium text-[var(--text-primary)]">
              {topicFilter === 'All' ? 'All DSA Problems' : topicFilter}
            </h1>
            <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
              {filtered.length} problem(s)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px] sm:w-64">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search problem or approach..."
                className={`${inputClass} pl-8 py-1 text-xs`}
              />
            </div>

            <select
              value={diffFilter}
              onChange={(e) => setDiffFilter(e.target.value)}
              className={`${selectClass} text-xs py-1`}
            >
              <option value="All">Difficulty: All</option>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={`${selectClass} text-xs py-1`}
            >
              <option value="All">Status: All</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <button type="button" onClick={() => setAddOpen(true)} className={btnPrimaryClass}>
              <Plus className="w-3.5 h-3.5" />
              Add Problem
            </button>
          </div>
        </div>

        {/* Full-Width Problem Table */}
        <div className="flex-1 overflow-auto">
          {filtered.length === 0 ? (
            <div className="p-8">
              <EmptyState
                title="No problems match current filters"
                description="Clear active filters or add a new Python DSA problem."
              />
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-[var(--bg-sidebar)] border-b border-[var(--border-subtle)] text-[11px] font-mono uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="py-2.5 px-5">Problem</th>
                  <th className="py-2.5 px-3">Topic</th>
                  <th className="py-2.5 px-3">Difficulty</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Attempts</th>
                  <th className="py-2.5 px-3">Solved / Revision</th>
                  <th className="py-2.5 px-5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                {filtered.map((p) => {
                  const needsRev =
                    p.status === 'Revisit' || (p.revisionDate && p.revisionDate <= today);
                  const dm = diffMeta(p.difficulty);
                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-[var(--bg-surface)] transition-colors group"
                    >
                      <td className="py-2.5 px-5 max-w-sm">
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateDsaProblem(p.id, {
                                status: p.status === 'Solved' ? 'Todo' : 'Solved',
                                attempts:
                                  p.status === 'Solved'
                                    ? p.attempts
                                    : Math.max(1, p.attempts + 1),
                              })
                            }
                            title="Toggle Solved"
                            className={`shrink-0 cursor-pointer transition-colors ${
                              p.status === 'Solved'
                                ? 'text-emerald-400'
                                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedId(p.id)}
                            className="text-xs sm:text-[13px] font-medium text-[var(--text-primary)] hover:text-[var(--accent)] text-left truncate cursor-pointer"
                          >
                            {p.name}
                          </button>
                          <a
                            href={p.link}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[var(--text-muted)] hover:text-[var(--accent)] shrink-0"
                            title="Open problem link"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                        {p.topic}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`inline-flex items-center gap-1.5 text-xs ${dm.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${dm.dot}`} />
                          {p.difficulty}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          value={p.status}
                          onChange={(e) =>
                            updateDsaProblem(p.id, { status: e.target.value as DsaStatus })
                          }
                          className={`${selectClass} text-xs py-0.5`}
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                        <div className="inline-flex items-center gap-1.5">
                          <span>{p.attempts}</span>
                          <button
                            type="button"
                            onClick={() => updateDsaProblem(p.id, { attempts: p.attempts + 1 })}
                            className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[10px] hover:border-[var(--border-strong)] cursor-pointer"
                          >
                            +1
                          </button>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs font-mono text-[var(--text-secondary)] whitespace-nowrap">
                        <div>{p.dateSolved ? formatShortDate(p.dateSolved) : '—'}</div>
                        {p.revisionDate && (
                          <div
                            className={`text-[10px] flex items-center gap-1 ${
                              needsRev ? 'text-amber-400' : 'text-[var(--text-muted)]'
                            }`}
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                            {p.revisionDate}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedId(p.id)}
                          className={`${btnSecondaryClass} text-xs py-1 px-2.5`}
                        >
                          Notes
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Slide-Over Problem Inspector Drawer */}
      <Drawer
        open={!!selectedProblem}
        onClose={() => setSelectedId(null)}
        title={selectedProblem?.name ?? ''}
        subtitle={
          selectedProblem ? `${selectedProblem.topic} · ${selectedProblem.difficulty}` : undefined
        }
      >
        {selectedProblem && (
          <DsaProblemEditor
            problem={selectedProblem}
            allTopics={allTopics}
            onUpdate={(patch) => updateDsaProblem(selectedProblem.id, patch)}
            onDelete={() => {
              deleteDsaProblem(selectedProblem.id);
              setSelectedId(null);
              notify('Problem removed.');
            }}
          />
        )}
      </Drawer>

      {/* Add Problem Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add DSA Problem (Python)">
        <form onSubmit={handleAdd} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Problem Name</label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Subarray Sum Equals K"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Topic</label>
              <select
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                className={`${selectClass} w-full`}
              >
                {allTopics.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Difficulty</label>
              <select
                value={newDiff}
                onChange={(e) => setNewDiff(e.target.value as DsaDifficulty)}
                className={`${selectClass} w-full`}
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Platform Link</label>
            <input
              type="url"
              value={newLink}
              onChange={(e) => setNewLink(e.target.value)}
              placeholder="https://leetcode.com/problems/..."
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryClass}>
              Add Problem
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

const DsaProblemEditor: React.FC<{
  problem: DsaProblem;
  allTopics: string[];
  onUpdate: (patch: Partial<DsaProblem>) => void;
  onDelete: () => void;
}> = ({ problem, allTopics, onUpdate, onDelete }) => (
  <div className="space-y-4">
    <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
      <a
        href={problem.link}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 text-xs text-[var(--accent)] hover:underline"
      >
        Open on Platform <ExternalLink className="w-3 h-3" />
      </a>
      <button type="button" onClick={onDelete} className={`${btnDangerClass} text-xs py-1 px-2.5`}>
        <Trash2 className="w-3.5 h-3.5" />
        Delete
      </button>
    </div>

    <div className="space-y-3">
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Problem Name</label>
        <input
          type="text"
          value={problem.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          className={inputClass}
        />
      </div>
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Platform URL</label>
        <input
          type="url"
          value={problem.link}
          onChange={(e) => onUpdate({ link: e.target.value })}
          className={inputClass}
        />
      </div>
    </div>

    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Topic</label>
        <select
          value={problem.topic}
          onChange={(e) => onUpdate({ topic: e.target.value })}
          className={`${selectClass} w-full`}
        >
          {allTopics.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Difficulty</label>
        <select
          value={problem.difficulty}
          onChange={(e) => onUpdate({ difficulty: e.target.value as DsaDifficulty })}
          className={`${selectClass} w-full`}
        >
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Status</label>
        <select
          value={problem.status}
          onChange={(e) => onUpdate({ status: e.target.value as DsaStatus })}
          className={`${selectClass} w-full`}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Attempts</label>
        <input
          type="number"
          min={0}
          value={problem.attempts}
          onChange={(e) => onUpdate({ attempts: Number(e.target.value) || 0 })}
          className={inputClass}
        />
      </div>
    </div>

    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Date Solved</label>
        <input
          type="date"
          value={problem.dateSolved ?? ''}
          onChange={(e) => onUpdate({ dateSolved: e.target.value || undefined })}
          className={inputClass}
        />
      </div>
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Revision Date</label>
        <input
          type="date"
          value={problem.revisionDate ?? ''}
          onChange={(e) => onUpdate({ revisionDate: e.target.value || undefined })}
          className={inputClass}
        />
      </div>
    </div>

    <div>
      <label className="block text-xs text-[var(--text-secondary)] mb-1">
        Python Solution Approach &amp; Complexity
      </label>
      <textarea
        rows={4}
        value={problem.approach}
        onChange={(e) => onUpdate({ approach: e.target.value })}
        placeholder="e.g. Prefix sum + dict O(n) time, O(n) space..."
        className={inputClass}
      />
    </div>

    <div>
      <label className="block text-xs text-[var(--text-secondary)] mb-1">Notes &amp; Edge Cases</label>
      <textarea
        rows={4}
        value={problem.notes}
        onChange={(e) => onUpdate({ notes: e.target.value })}
        placeholder="Mistakes made, tricky edge cases..."
        className={inputClass}
      />
    </div>
  </div>
);
