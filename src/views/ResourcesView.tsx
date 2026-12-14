import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { LearningCategory, LibraryResource, ResourceType } from '../types';
import {
  EmptyState,
  Modal,
  Panel,
  SectionHeader,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  selectClass,
} from '../components/ui';

const RESOURCE_TYPES: ResourceType[] = [
  'Documentation',
  'YouTube Course',
  'Tutorial',
  'GitHub Repo',
  'Research Paper',
  'Personal Note',
];

const CATEGORIES: (LearningCategory | 'General')[] = [
  'AI',
  'ML',
  'DSA',
  'Mathematics',
  'SoPY',
  'General',
];

export const ResourcesView: React.FC = () => {
  const { state, addResource, updateResource, deleteResource, navigate } = useApp();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [catFilter, setCatFilter] = useState<string>('All');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LibraryResource | null>(null);

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [type, setType] = useState<ResourceType>('Documentation');
  const [category, setCategory] = useState<LearningCategory | 'General'>('AI');
  const [linkedTopicIds, setLinkedTopicIds] = useState<string[]>([]);
  const [linkedMilestoneIds, setLinkedMilestoneIds] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  const topicLookup = useMemo(() => {
    const map = new Map<string, { phaseId: string; label: string }>();
    for (const p of state.phases) {
      for (const t of p.topics) {
        map.set(t.id, { phaseId: p.id, label: `P${p.phaseNumber}: ${t.title}` });
      }
    }
    return map;
  }, [state.phases]);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setUrl('');
    setType('Documentation');
    setCategory('AI');
    setLinkedTopicIds([]);
    setLinkedMilestoneIds([]);
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (res: LibraryResource) => {
    setEditing(res);
    setTitle(res.title);
    setUrl(res.url);
    setType(res.type);
    setCategory(res.category);
    setLinkedTopicIds(res.linkedTopicIds);
    setLinkedMilestoneIds(res.linkedMilestoneIds);
    setNotes(res.notes);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editing) {
      updateResource(editing.id, {
        title: title.trim(),
        url: url.trim(),
        type,
        category,
        linkedTopicIds,
        linkedMilestoneIds,
        notes,
      });
    } else {
      addResource({
        title: title.trim(),
        url: url.trim(),
        type,
        category,
        linkedTopicIds,
        linkedMilestoneIds,
        notes,
        bookmarked: false,
      });
    }
    setModalOpen(false);
  };

  const filtered = state.resources.filter((r) => {
    if (typeFilter !== 'All' && r.type !== typeFilter) return false;
    if (catFilter !== 'All' && r.category !== catFilter) return false;
    if (bookmarkedOnly && !r.bookmarked) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!`${r.title} ${r.notes} ${r.url}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Resource Library & Notes"
        subtitle="Documentation, courses, repos, papers, and personal technical notes linked to your roadmap."
        actions={
          <button type="button" onClick={openNew} className={btnPrimaryClass}>
            <Plus className="w-3.5 h-3.5" />
            Add Resource
          </button>
        }
      />

      <Panel className="p-3.5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#687385] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search resources, notes, URLs..."
            className={`${inputClass} pl-9`}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className={selectClass}
          >
            <option value="All">Type: All</option>
            {RESOURCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className={selectClass}
          >
            <option value="All">Category: All</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs text-[#9aa4b2] px-2 cursor-pointer">
            <input
              type="checkbox"
              checked={bookmarkedOnly}
              onChange={(e) => setBookmarkedOnly(e.target.checked)}
              className="rounded border-[#2f3646] bg-[#0b0d10]"
            />
            Bookmarked
          </label>
        </div>
      </Panel>

      {filtered.length === 0 ? (
        <EmptyState
          title="No resources match your filters"
          description="Add docs, courses, GitHub repos, research papers, or personal notes."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((res) => (
            <Panel key={res.id} className="p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#171b23] border border-[#232834] text-[#9aa4b2]">
                      {res.type}
                    </span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/25 text-sky-300">
                      {res.category}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateResource(res.id, { bookmarked: !res.bookmarked })}
                    className={`p-1 rounded cursor-pointer ${
                      res.bookmarked ? 'text-amber-400' : 'text-[#687385] hover:text-[#e6edf3]'
                    }`}
                    title="Toggle bookmark"
                  >
                    <Bookmark className="w-4 h-4" fill={res.bookmarked ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#e6edf3]">{res.title}</h3>
                  {res.url && (
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-sky-400 hover:underline mt-0.5 break-all"
                    >
                      <span>{res.url}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  )}
                </div>

                {res.notes && <p className="text-xs text-[#9aa4b2] leading-relaxed">{res.notes}</p>}

                {(res.linkedTopicIds.length > 0 || res.linkedMilestoneIds.length > 0) && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {res.linkedTopicIds.map((tid) => {
                      const info = topicLookup.get(tid);
                      if (!info) return null;
                      return (
                        <button
                          key={tid}
                          type="button"
                          onClick={() =>
                            navigate({ section: 'roadmap', phaseId: info.phaseId, topicId: tid })
                          }
                          className="text-[11px] px-2 py-0.5 rounded bg-[#0e1116] border border-[#232834] text-[#9aa4b2] hover:text-sky-400 cursor-pointer"
                        >
                          {info.label}
                        </button>
                      );
                    })}
                    {res.linkedMilestoneIds.map((mid) => (
                      <button
                        key={mid}
                        type="button"
                        onClick={() => navigate({ section: 'sopy', milestoneId: mid })}
                        className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#0e1116] border border-[#232834] text-rose-300/90 hover:underline cursor-pointer"
                      >
                        SoPY {mid.toUpperCase()}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-[#232834]">
                <button
                  type="button"
                  onClick={() => openEdit(res)}
                  className={`${btnSecondaryClass} text-xs py-1 px-2.5`}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => deleteResource(res.id)}
                  className="p-1.5 rounded bg-[#171b23] border border-[#232834] text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  aria-label="Delete resource"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </Panel>
          ))}
        </div>
      )}

      {/* Add / Edit Resource Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Resource' : 'Add Learning Resource'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. PyTorch Autograd Mechanics"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">URL (optional for Personal Notes)</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#9aa4b2] mb-1">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ResourceType)}
                className={`${selectClass} w-full`}
              >
                {RESOURCE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#9aa4b2] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as LearningCategory | 'General')}
                className={`${selectClass} w-full`}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">
              Link to Roadmap Topic (optional, hold Ctrl/Cmd for multiple)
            </label>
            <select
              multiple
              value={linkedTopicIds}
              onChange={(e) =>
                setLinkedTopicIds(Array.from(e.target.selectedOptions, (o) => o.value))
              }
              className={`${selectClass} w-full h-28`}
            >
              {state.phases.flatMap((p) =>
                p.topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    P{p.phaseNumber}: {t.title}
                  </option>
                )),
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">Notes</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryClass}>
              {editing ? 'Save Changes' : 'Add Resource'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

