import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import {
  FriendLearningCategory,
  FriendResource,
  FriendResourceType,
} from '../../types';
import { FRIEND_CATEGORY_COLORS, getFriendResourceStats } from '../../utils/friendMetrics';
import {
  EmptyState,
  Modal,
  ProgressBar,
  btnDangerClass,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  selectClass,
} from '../../components/ui';

const RESOURCE_TYPES: FriendResourceType[] = [
  'YouTube Course',
  'Documentation',
  'Tutorial',
  'GitHub Repo',
  'Course',
  'Personal Note',
];

const CATEGORIES: (FriendLearningCategory | 'General')[] = [
  'Java',
  'Spring Boot',
  'AWS & Cloud',
  'DevOps',
  'Linux & Networking',
  'Project',
  'General',
];

export const FriendResourcesView: React.FC = () => {
  const {
    friendState,
    setActiveFriendRoadmap,
    addFriendResource,
    updateFriendResource,
    deleteFriendResource,
    navigate,
    notify,
  } = useApp();

  const stats = getFriendResourceStats(friendState);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [catFilter, setCatFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Completed'>('All');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FriendResource | null>(null);

  const [title, setTitle] = useState('');
  const [creator, setCreator] = useState('');
  const [url, setUrl] = useState('');
  const [type, setType] = useState<FriendResourceType>('YouTube Course');
  const [category, setCategory] = useState<FriendLearningCategory | 'General'>('Java');
  const [roadmapId, setRoadmapId] = useState<string>(friendState.activeRoadmapId);
  const [linkedTopicIds, setLinkedTopicIds] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  const topicLookup = useMemo(() => {
    const map = new Map<string, { roadmapId: string; phaseId: string; label: string }>();
    for (const r of friendState.roadmaps) {
      for (const p of r.phases) {
        for (const t of p.topics) {
          map.set(t.id, {
            roadmapId: r.id,
            phaseId: p.id,
            label: `P${p.phaseNumber}: ${t.title}`,
          });
        }
      }
    }
    return map;
  }, [friendState.roadmaps]);

  const activeRoadmapTopics = useMemo(() => {
    const rm = friendState.roadmaps.find((r) => r.id === roadmapId) ?? friendState.roadmaps[0];
    return rm ? rm.phases.flatMap((p) => p.topics.map((t) => ({ id: t.id, label: `P${p.phaseNumber}: ${t.title}` }))) : [];
  }, [friendState.roadmaps, roadmapId]);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setCreator('');
    setUrl('');
    setType('YouTube Course');
    setCategory('Java');
    setRoadmapId(friendState.activeRoadmapId);
    setLinkedTopicIds([]);
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (res: FriendResource) => {
    setEditing(res);
    setTitle(res.title);
    setCreator(res.creator);
    setUrl(res.url);
    setType(res.type);
    setCategory(res.category);
    setRoadmapId(res.roadmapId ?? friendState.activeRoadmapId);
    setLinkedTopicIds(res.linkedTopicIds);
    setNotes(res.notes);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editing) {
      updateFriendResource(editing.id, {
        title: title.trim(),
        creator: creator.trim() || 'Self / Docs',
        url: url.trim(),
        type,
        category,
        roadmapId,
        linkedTopicIds,
        notes,
      });
      notify('Friend resource updated.');
    } else {
      addFriendResource({
        title: title.trim(),
        creator: creator.trim() || 'Self / Docs',
        url: url.trim(),
        type,
        category,
        roadmapId,
        linkedTopicIds,
        notes,
        completed: false,
        bookmarked: false,
      });
      notify('Added resource to Friend Workspace.');
    }
    setModalOpen(false);
  };

  const filtered = friendState.resources.filter((r) => {
    if (typeFilter !== 'All' && r.type !== typeFilter) return false;
    if (catFilter !== 'All' && r.category !== catFilter) return false;
    if (statusFilter === 'Completed' && !r.completed) return false;
    if (statusFilter === 'Pending' && r.completed) return false;
    if (bookmarkedOnly && !r.bookmarked) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!`${r.title} ${r.creator} ${r.notes} ${r.url}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="flex-1 flex flex-col">
      <div className="px-5 sm:px-8 pt-6 pb-5 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]">
        <div className="max-w-[1440px] mx-auto flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-medium tracking-tight text-[var(--text-primary)]">
              Friend Learning Resources
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              Verified Telusko Java, Kunal Kushwaha OOP, Spring Boot, AWS &amp; Docker references linked to topics.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-44">
              <div className="flex justify-between text-[11px] font-mono text-[var(--text-secondary)] mb-1">
                <span>Completed</span>
                <span>
                  {stats.completed}/{stats.total}
                </span>
              </div>
              <ProgressBar value={stats.completed} max={stats.total} heightClass="h-1" />
            </div>
            <button type="button" onClick={openNew} className={btnPrimaryClass}>
              <Plus className="w-3.5 h-3.5" />
              Add Resource
            </button>
          </div>
        </div>

        <div className="max-w-[1440px] mx-auto mt-4 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, creator (Telusko, Kunal)..."
              className={`${inputClass} pl-8 py-1.5 text-xs`}
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className={`${selectClass} text-xs py-1.5`}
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
            className={`${selectClass} text-xs py-1.5`}
          >
            <option value="All">Category: All</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | 'Pending' | 'Completed')}
            className={`${selectClass} text-xs py-1.5`}
          >
            <option value="All">Status: All</option>
            <option value="Pending">Status: Pending</option>
            <option value="Completed">Status: Completed</option>
          </select>
          <button
            type="button"
            onClick={() => setBookmarkedOnly((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
              bookmarkedOnly
                ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            Bookmarked
          </button>
        </div>
      </div>

      <div className="flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-8 py-6">
        {filtered.length === 0 ? (
          <EmptyState
            title="No matching resources"
            description="Adjust filters or add a new playlist, doc, or note."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((res) => {
              const catBadge =
                res.category !== 'General'
                  ? FRIEND_CATEGORY_COLORS[res.category].badge
                  : 'bg-white/[0.06] text-[var(--text-secondary)] border-[var(--border-subtle)]';
              return (
                <div
                  key={res.id}
                  className="glass rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        <span className={`px-2 py-0.5 text-[10px] font-mono rounded-full border ${catBadge}`}>
                          {res.category}
                        </span>
                        <span className="px-2 py-0.5 text-[10px] font-mono rounded-full bg-white/[0.04] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                          {res.type}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateFriendResource(res.id, { bookmarked: !res.bookmarked })}
                          className={`p-1 rounded cursor-pointer ${
                            res.bookmarked ? 'text-amber-400' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                          title="Toggle bookmark"
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <h3
                        className={`text-sm font-medium ${
                          res.completed
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {res.title}
                      </h3>
                      <div className="text-[11px] font-mono text-[#60b0d6] mt-0.5">
                        {res.creator}
                      </div>
                    </div>

                    {res.notes && (
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {res.notes}
                      </p>
                    )}

                    {res.linkedTopicIds.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {res.linkedTopicIds.slice(0, 4).map((tid) => {
                          const meta = topicLookup.get(tid);
                          if (!meta) return null;
                          return (
                            <button
                              key={tid}
                              type="button"
                              onClick={() => {
                                setActiveFriendRoadmap(meta.roadmapId);
                                navigate({
                                  section: 'friend-roadmap',
                                  phaseId: meta.phaseId,
                                  topicId: tid,
                                });
                              }}
                              className="px-1.5 py-0.5 rounded bg-white/[0.04] border border-[var(--border-subtle)] text-[10px] font-mono text-[var(--text-secondary)] hover:text-[#60b0d6] cursor-pointer"
                            >
                              {meta.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={res.completed}
                        onChange={(e) =>
                          updateFriendResource(res.id, { completed: e.target.checked })
                        }
                        className="rounded accent-[#c8ff4d] cursor-pointer"
                      />
                      <span>{res.completed ? 'Completed' : 'Mark done'}</span>
                    </label>

                    <div className="flex items-center gap-2">
                      {res.url && (
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-mono text-[#60b0d6] hover:underline"
                        >
                          Open
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(res)}
                        className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteFriendResource(res.id);
                          notify('Resource deleted.');
                        }}
                        className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                        aria-label="Delete resource"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Friend Resource' : 'Add Friend Resource'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Telusko Spring Boot Full Course"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Creator / Organization
              </label>
              <input
                type="text"
                value={creator}
                onChange={(e) => setCreator(e.target.value)}
                placeholder="Telusko / Kunal Kushwaha / AWS"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">URL</label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as FriendResourceType)}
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
                onChange={(e) => setCategory(e.target.value as FriendLearningCategory | 'General')}
                className={`${selectClass} w-full`}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Roadmap</label>
              <select
                value={roadmapId}
                onChange={(e) => setRoadmapId(e.target.value)}
                className={`${selectClass} w-full`}
              >
                {friendState.roadmaps.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Linked Topics (optional)
            </label>
            <div className="max-h-28 overflow-y-auto border border-[var(--border-subtle)] rounded-lg p-2 space-y-1 bg-[var(--bg-main)]">
              {activeRoadmapTopics.map((t) => {
                const checked = linkedTopicIds.includes(t.id);
                return (
                  <label key={t.id} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setLinkedTopicIds((prev) =>
                          e.target.checked ? [...prev, t.id] : prev.filter((x) => x !== t.id),
                        )
                      }
                      className="rounded accent-[#60b0d6]"
                    />
                    <span className="truncate text-[var(--text-secondary)]">{t.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex justify-between items-center pt-2">
            {editing ? (
              <button
                type="button"
                onClick={() => {
                  deleteFriendResource(editing.id);
                  setModalOpen(false);
                  notify('Resource deleted.');
                }}
                className={btnDangerClass}
              >
                Delete
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>
                Cancel
              </button>
              <button type="submit" className={btnPrimaryClass}>
                Save
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};

