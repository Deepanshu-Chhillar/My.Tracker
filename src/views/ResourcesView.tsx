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
  btnDangerClass,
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
  const { state, addResource, updateResource, deleteResource, navigate, notify } = useApp();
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
      notify('Resource updated.');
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
      notify('Resource added to library.');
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
    <div className="flex-1 flex flex-col lg:flex-row min-h-0">
      {/* Left Filter Rail */}
      <aside className="lg:w-60 shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-4 space-y-5">
        <div className="flex items-center justify-between lg:block">
          <h1 className="text-sm font-medium text-[var(--text-primary)]">Resource Library</h1>
          <p className="hidden lg:block text-[11px] text-[var(--text-muted)] mt-0.5">
            {state.resources.length} saved items
          </p>
        </div>

        <div className="space-y-1">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] px-2 mb-1">
            View
          </div>
          <button
            type="button"
            onClick={() => setBookmarkedOnly(false)}
            className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs cursor-pointer ${
              !bookmarkedOnly
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            All Resources
          </button>
          <button
            type="button"
            onClick={() => setBookmarkedOnly(true)}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs cursor-pointer ${
              bookmarkedOnly
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>Bookmarked</span>
            <span className="font-mono text-[10px] text-amber-400">
              {state.resources.filter((r) => r.bookmarked).length}
            </span>
          </button>
        </div>

        <div className="space-y-1">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] px-2 mb-1">
            Category
          </div>
          {(['All', ...CATEGORIES] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCatFilter(c)}
              className={`w-full text-left px-2.5 py-1 rounded-md text-xs cursor-pointer ${
                catFilter === c
                  ? 'bg-[var(--accent-muted)] text-[var(--text-primary)] font-medium'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </aside>

      {/* Main Searchable List */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-main)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-1 max-w-lg">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search docs, courses, repos, papers, notes..."
                className={`${inputClass} pl-8 py-1 text-xs`}
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className={`${selectClass} text-xs py-1`}
            >
              <option value="All">Type: All</option>
              {RESOURCE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <button type="button" onClick={openNew} className={btnPrimaryClass}>
            <Plus className="w-3.5 h-3.5" />
            Add Resource
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-5">
          {filtered.length === 0 ? (
            <EmptyState
              title="No resources match your filters"
              description="Add docs, courses, GitHub repos, research papers, or personal notes."
            />
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
              {filtered.map((res) => (
                <div
                  key={res.id}
                  className="py-4 flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                        {res.type}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-[var(--accent-muted)] border border-[var(--accent-border)] text-[var(--accent)]">
                        {res.category}
                      </span>
                      <h3 className="text-sm font-medium text-[var(--text-primary)]">{res.title}</h3>
                    </div>

                    {res.url && (
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[var(--accent)] hover:underline break-all"
                      >
                        <span>{res.url}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    )}

                    {res.notes && (
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-3xl">
                        {res.notes}
                      </p>
                    )}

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
                              className="text-[11px] px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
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
                            className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-rose-400 hover:underline cursor-pointer"
                          >
                            SoPY {mid.toUpperCase()}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateResource(res.id, { bookmarked: !res.bookmarked })}
                      className={`p-1.5 rounded border cursor-pointer transition-colors ${
                        res.bookmarked
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                      title="Toggle bookmark"
                    >
                      <Bookmark
                        className="w-3.5 h-3.5"
                        fill={res.bookmarked ? 'currentColor' : 'none'}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(res)}
                      className={`${btnSecondaryClass} text-xs py-1 px-2.5`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteResource(res.id);
                        notify('Resource removed.');
                      }}
                      className={`${btnDangerClass} py-1 px-2`}
                      aria-label="Delete resource"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Resource Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Resource' : 'Add Learning Resource'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Title</label>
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
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              URL (optional for Personal Notes)
            </label>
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
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Type</label>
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
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Category</label>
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
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Link to Roadmap Topic (optional, Ctrl/Cmd for multiple)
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
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Notes</label>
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
