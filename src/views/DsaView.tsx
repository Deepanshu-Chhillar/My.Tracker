import React, { useMemo, useState } from 'react';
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
  EmptyState,
  Modal,
  Panel,
  ProgressBar,
  SectionHeader,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  selectClass,
} from '../components/ui';

const DIFFICULTIES: DsaDifficulty[] = ['Easy', 'Medium', 'Hard'];
const STATUSES: DsaStatus[] = ['Todo', 'Attempted', 'Solved', 'Revisit'];

export const DsaView: React.FC = () => {
  const { state, updateDsaProblem, addDsaProblem, deleteDsaProblem } = useApp();
  const today = getTodayStr();
  const stats = getDsaStats(state);

  const [search, setSearch] = useState('');
  const [topicFilter, setTopicFilter] = useState<string>('All');
  const [diffFilter, setDiffFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [revisionOnly, setRevisionOnly] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  // New Problem form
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
    if (search.trim()) {
      const q = search.trim().toLowerCase();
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
  };

  const diffBadge = (d: DsaDifficulty) => {
    if (d === 'Easy') return 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25';
    if (d === 'Medium') return 'text-amber-300 bg-amber-500/10 border-amber-500/25';
    return 'text-rose-300 bg-rose-500/10 border-rose-500/25';
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="DSA Tracker · Striver A2Z (Python)"
        subtitle="Self-paced Python problem tracker across 17 core DSA topics. No forced daily quotas."
        actions={
          <button type="button" onClick={() => setAddOpen(true)} className={btnPrimaryClass}>
            <Plus className="w-3.5 h-3.5" />
            Add Problem
          </button>
        }
      />

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <Panel className="p-4">
          <div className="text-xs text-[#9aa4b2]">Solved / Target</div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">
            {stats.solvedCount}
            <span className="text-sm font-normal text-[#687385]"> / {stats.target}</span>
          </div>
          <div className="mt-2">
            <ProgressBar value={stats.solvedCount} max={stats.target} accentClass="bg-emerald-400" />
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-emerald-300">Easy</div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">
            {stats.byDifficulty.Easy.solved}
            <span className="text-sm font-normal text-[#687385]"> / {stats.byDifficulty.Easy.total}</span>
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-amber-300">Medium</div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">
            {stats.byDifficulty.Medium.solved}
            <span className="text-sm font-normal text-[#687385]"> / {stats.byDifficulty.Medium.total}</span>
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-rose-300">Hard</div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">
            {stats.byDifficulty.Hard.solved}
            <span className="text-sm font-normal text-[#687385]"> / {stats.byDifficulty.Hard.total}</span>
          </div>
        </Panel>

        <Panel className="p-4 col-span-2 lg:col-span-1">
          <div className="text-xs text-[#9aa4b2]">Needs Revision</div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">
            {stats.revisionCount}
          </div>
          <button
            type="button"
            onClick={() => setRevisionOnly((v) => !v)}
            className="text-[11px] text-sky-400 hover:underline mt-1 cursor-pointer"
          >
            {revisionOnly ? 'Show all problems' : 'Filter revision queue'}
          </button>
        </Panel>
      </div>

      {/* Topic-wise Completion Strip */}
      <Panel className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-mono uppercase tracking-wider text-[#9aa4b2]">
            Topic-wise Completion (Click to Filter)
          </h2>
          {topicFilter !== 'All' && (
            <button
              type="button"
              onClick={() => setTopicFilter('All')}
              className="text-xs text-sky-400 hover:underline cursor-pointer"
            >
              Clear Topic Filter
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {topicBreakdown.map((tb) => {
            const active = topicFilter === tb.topic;
            return (
              <button
                key={tb.topic}
                type="button"
                onClick={() => setTopicFilter(active ? 'All' : tb.topic)}
                className={`p-2 rounded-md border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-500/10 border-sky-400/50 text-[#e6edf3]'
                    : 'bg-[#0e1116] border-[#232834] text-[#9aa4b2] hover:border-[#2f3646]'
                }`}
              >
                <div className="text-xs font-medium truncate text-[#e6edf3]">{tb.topic}</div>
                <div className="text-[11px] font-mono text-[#687385] mt-0.5 tabular-nums">
                  {tb.solved} / {tb.total}
                </div>
                <div className="mt-1.5">
                  <ProgressBar value={tb.solved} max={tb.total} heightClass="h-1" />
                </div>
              </button>
            );
          })}
        </div>
      </Panel>

      {/* Filters */}
      <Panel className="p-3.5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#687385] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search problems or solution approaches..."
            className={`${inputClass} pl-9`}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            className={selectClass}
          >
            <option value="All">Topic: All</option>
            {allTopics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={diffFilter}
            onChange={(e) => setDiffFilter(e.target.value)}
            className={selectClass}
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
            className={selectClass}
          >
            <option value="All">Status: All</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs text-[#9aa4b2] px-2 cursor-pointer">
            <input
              type="checkbox"
              checked={revisionOnly}
              onChange={(e) => setRevisionOnly(e.target.checked)}
              className="rounded border-[#2f3646] bg-[#0b0d10]"
            />
            Revision Due
          </label>
        </div>
      </Panel>

      {/* Problem Table */}
      <Panel className="overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No problems match current filters"
              description="Try clearing filters or add a new DSA problem to your Python tracker."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#232834] bg-[#0e1116] text-[11px] font-mono uppercase text-[#687385]">
                  <th className="py-2.5 px-3.5">Problem</th>
                  <th className="py-2.5 px-3">Topic</th>
                  <th className="py-2.5 px-3">Difficulty</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Attempts</th>
                  <th className="py-2.5 px-3">Solved / Rev</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232834] text-sm">
                {filtered.map((p) => {
                  const needsRev =
                    p.status === 'Revisit' || (p.revisionDate && p.revisionDate <= today);
                  return (
                    <tr key={p.id} className="hover:bg-[#171b23]/50 transition-colors">
                      <td className="py-2.5 px-3.5 max-w-xs">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateDsaProblem(p.id, {
                                status: p.status === 'Solved' ? 'Todo' : 'Solved',
                                attempts: p.status === 'Solved' ? p.attempts : Math.max(1, p.attempts + 1),
                              })
                            }
                            title="Toggle Solved"
                            className={`shrink-0 cursor-pointer ${
                              p.status === 'Solved' ? 'text-emerald-400' : 'text-[#687385] hover:text-[#e6edf3]'
                            }`}
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedId(p.id)}
                            className="font-medium text-[#e6edf3] hover:text-sky-400 text-left truncate cursor-pointer"
                          >
                            {p.name}
                          </button>
                          <a
                            href={p.link}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#687385] hover:text-sky-400 shrink-0"
                            title="Open problem link"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#9aa4b2] whitespace-nowrap">{p.topic}</td>
                      <td className="py-2.5 px-3">
                        <span className={`inline-block text-[11px] px-2 py-0.5 rounded border ${diffBadge(p.difficulty)}`}>
                          {p.difficulty}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          value={p.status}
                          onChange={(e) =>
                            updateDsaProblem(p.id, { status: e.target.value as DsaStatus })
                          }
                          className={`${selectClass} text-xs py-1`}
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs text-[#9aa4b2] tabular-nums">
                        <div className="inline-flex items-center gap-1.5">
                          <span>{p.attempts}</span>
                          <button
                            type="button"
                            onClick={() => updateDsaProblem(p.id, { attempts: p.attempts + 1 })}
                            className="px-1.5 py-0.5 rounded bg-[#171b23] border border-[#232834] text-[10px] hover:text-[#e6edf3] cursor-pointer"
                          >
                            +1
                          </button>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs font-mono text-[#9aa4b2] whitespace-nowrap">
                        <div>{p.dateSolved ? formatShortDate(p.dateSolved) : '—'}</div>
                        {p.revisionDate && (
                          <div className={`text-[10px] flex items-center gap-1 ${needsRev ? 'text-amber-300' : 'text-[#687385]'}`}>
                            <RotateCcw className="w-2.5 h-2.5" />
                            Rev: {p.revisionDate}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedId(p.id)}
                          className={`${btnSecondaryClass} text-xs py-1 px-2.5`}
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Edit Problem Modal */}
      <Modal
        open={!!selectedProblem}
        onClose={() => setSelectedId(null)}
        title={selectedProblem?.name ?? ''}
        maxWidth="max-w-xl"
      >
        {selectedProblem && (
          <DsaProblemEditor
            problem={selectedProblem}
            allTopics={allTopics}
            onUpdate={(patch) => updateDsaProblem(selectedProblem.id, patch)}
            onDelete={() => {
              deleteDsaProblem(selectedProblem.id);
              setSelectedId(null);
            }}
          />
        )}
      </Modal>

      {/* Add Problem Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add DSA Problem (Python)">
        <form onSubmit={handleAdd} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">Problem Name</label>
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
              <label className="block text-xs text-[#9aa4b2] mb-1">Topic</label>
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
              <label className="block text-xs text-[#9aa4b2] mb-1">Difficulty</label>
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
            <label className="block text-xs text-[#9aa4b2] mb-1">Platform Link</label>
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
}> = ({ problem, allTopics, onUpdate, onDelete }) => {
  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between pb-2 border-b border-[#232834]">
        <a
          href={problem.link}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:underline"
        >
          Open on Platform <ExternalLink className="w-3 h-3" />
        </a>
        <button
          type="button"
          onClick={onDelete}
          className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-[#9aa4b2] mb-1">Problem Name</label>
          <input
            type="text"
            value={problem.name}
            onChange={(e) => onUpdate({ name: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-xs text-[#9aa4b2] mb-1">Platform URL</label>
          <input
            type="url"
            value={problem.link}
            onChange={(e) => onUpdate({ link: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs text-[#9aa4b2] mb-1">Topic</label>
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
          <label className="block text-xs text-[#9aa4b2] mb-1">Difficulty</label>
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
          <label className="block text-xs text-[#9aa4b2] mb-1">Status</label>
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
          <label className="block text-xs text-[#9aa4b2] mb-1">Attempts</label>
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
          <label className="block text-xs text-[#9aa4b2] mb-1">Date Solved</label>
          <input
            type="date"
            value={problem.dateSolved ?? ''}
            onChange={(e) => onUpdate({ dateSolved: e.target.value || undefined })}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-xs text-[#9aa4b2] mb-1">Revision Date</label>
          <input
            type="date"
            value={problem.revisionDate ?? ''}
            onChange={(e) => onUpdate({ revisionDate: e.target.value || undefined })}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className="block text-xs text-[#9aa4b2] mb-1">Python Solution Approach &amp; Complexity</label>
        <textarea
          rows={3}
          value={problem.approach}
          onChange={(e) => onUpdate({ approach: e.target.value })}
          placeholder="e.g. Prefix sum + dict O(n) time, O(n) space..."
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-xs text-[#9aa4b2] mb-1">Notes &amp; Edge Cases</label>
        <textarea
          rows={3}
          value={problem.notes}
          onChange={(e) => onUpdate({ notes: e.target.value })}
          placeholder="Mistakes made, tricky edge cases..."
          className={inputClass}
        />
      </div>
    </div>
  );
};

