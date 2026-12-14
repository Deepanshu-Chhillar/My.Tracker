import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Cpu,
  Edit3,
  ExternalLink,
  Link2,
  Map as MapIcon,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { RoadmapPhase, RoadmapTopic, TopicPriority, TopicStatus } from '../types';
import { getOverallRoadmapStats, getPhaseStats } from '../utils/metrics';
import { uid } from '../utils/date';
import {
  Drawer,
  EmptyState,
  Modal,
  PriorityBadge,
  ProgressBar,
  StatusBadge,
  btnDangerClass,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  selectClass,
} from '../components/ui';

const STATUS_OPTIONS: TopicStatus[] = ['Not Started', 'Learning', 'Practising', 'Completed'];
const PRIORITY_OPTIONS: TopicPriority[] = ['Essential', 'Important', 'Advanced'];

export const RoadmapView: React.FC = () => {
  const {
    state,
    focusedPhaseId,
    focusedTopicId,
    clearFocus,
    updateTopic,
    addTopic,
    deleteTopic,
    updatePhase,
    addPhase,
    updateProfile,
    notify,
  } = useApp();

  const [expandedPhases, setExpandedPhases] = useState<Record<string, boolean>>({ 'phase-1': true });
  const [selectedTopicRef, setSelectedTopicRef] = useState<{ phaseId: string; topicId: string } | null>(
    () => {
      const p1 = state.phases[0];
      return p1 && p1.topics[0] ? { phaseId: p1.id, topicId: p1.topics[0].id } : null;
    },
  );
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);

  const [addTopicPhaseId, setAddTopicPhaseId] = useState<string | null>(null);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicModule, setNewTopicModule] = useState('Core');
  const [newTopicPriority, setNewTopicPriority] = useState<TopicPriority>('Essential');
  const [newTopicHours, setNewTopicHours] = useState(4);
  const [newTopicTask, setNewTopicTask] = useState('');

  const [editingPhase, setEditingPhase] = useState<RoadmapPhase | null>(null);
  const [addPhaseOpen, setAddPhaseOpen] = useState(false);
  const [newPhaseTitle, setNewPhaseTitle] = useState('');
  const [newPhaseSubtitle, setNewPhaseSubtitle] = useState('');
  const [newPhaseGoal, setNewPhaseGoal] = useState('');
  const [newPhaseAssignment, setNewPhaseAssignment] = useState('');

  useEffect(() => {
    if (focusedPhaseId) {
      setExpandedPhases((prev) => ({ ...prev, [focusedPhaseId]: true }));
      if (focusedTopicId) {
        setSelectedTopicRef({ phaseId: focusedPhaseId, topicId: focusedTopicId });
        setMobileInspectorOpen(true);
      }
      clearFocus();
    }
  }, [focusedPhaseId, focusedTopicId, clearFocus]);

  const topicMap = useMemo(() => {
    const map = new Map<string, { phase: RoadmapPhase; topic: RoadmapTopic }>();
    for (const phase of state.phases) {
      for (const topic of phase.topics) {
        map.set(topic.id, { phase, topic });
      }
    }
    return map;
  }, [state.phases]);

  const overall = getOverallRoadmapStats(state.phases);
  const selectedData = selectedTopicRef ? topicMap.get(selectedTopicRef.topicId) : null;

  const togglePhase = (id: string) => {
    setExpandedPhases((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const selectTopic = (phaseId: string, topicId: string) => {
    setSelectedTopicRef({ phaseId, topicId });
    setMobileInspectorOpen(true);
  };

  const handleCreateTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addTopicPhaseId || !newTopicTitle.trim()) return;
    const topic: RoadmapTopic = {
      id: uid('topic'),
      title: newTopicTitle.trim(),
      module: newTopicModule.trim() || 'Core',
      subtopics: [],
      status: 'Not Started',
      priority: newTopicPriority,
      estimatedHours: Math.max(1, Number(newTopicHours) || 2),
      prerequisites: [],
      notes: '',
      resources: [],
      practicalTask: newTopicTask.trim() || 'Complete practical implementation and verify with tests.',
    };
    addTopic(addTopicPhaseId, topic);
    setExpandedPhases((prev) => ({ ...prev, [addTopicPhaseId]: true }));
    selectTopic(addTopicPhaseId, topic.id);
    setAddTopicPhaseId(null);
    setNewTopicTitle('');
    setNewTopicTask('');
    notify('Added topic to roadmap.');
  };

  const handleCreatePhase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhaseTitle.trim()) return;
    const nextNum =
      state.phases.length > 0 ? Math.max(...state.phases.map((p) => p.phaseNumber)) + 1 : 1;
    const phase: RoadmapPhase = {
      id: uid('phase'),
      phaseNumber: nextNum,
      title: newPhaseTitle.trim(),
      subtitle: newPhaseSubtitle.trim() || 'Custom learning phase',
      goal: newPhaseGoal.trim() || 'Define phase mastery goal',
      technologies: [],
      practicalAssignment: newPhaseAssignment.trim() || 'Complete capstone project for this phase.',
      milestoneTitle: `Phase ${nextNum} Milestone`,
      completionCriteria: ['All essential topics completed', 'Practical assignment verified'],
      topics: [],
    };
    addPhase(phase);
    setExpandedPhases((prev) => ({ ...prev, [phase.id]: true }));
    setAddPhaseOpen(false);
    setNewPhaseTitle('');
    setNewPhaseSubtitle('');
    setNewPhaseGoal('');
    setNewPhaseAssignment('');
    notify('Added new learning phase.');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Top Toolbar */}
      <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-main)] flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg font-medium text-[var(--text-primary)]">
                AI/ML Engineering Roadmap
              </h1>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[var(--accent-muted)] text-[var(--accent)] border border-[var(--accent-border)] tabular-nums">
                {overall.completed}/{overall.total} · {overall.pct}%
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
              {overall.completedHours}h / {overall.totalHours}h across {state.phases.length} sequential phases · Select any topic to inspect notes &amp; resources
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const allOpen = state.phases.every((p) => expandedPhases[p.id]);
                const next: Record<string, boolean> = {};
                state.phases.forEach((p) => {
                  next[p.id] = !allOpen;
                });
                setExpandedPhases(next);
              }}
              className={btnSecondaryClass}
            >
              {state.phases.every((p) => expandedPhases[p.id]) ? 'Collapse All' : 'Expand All'}
            </button>
            <button type="button" onClick={() => setAddPhaseOpen(true)} className={btnSecondaryClass}>
              <Plus className="w-3.5 h-3.5" />
              Add Phase
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topics, subtopics, technologies..."
              className={`${inputClass} pl-8 py-1 text-xs`}
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={`${selectClass} text-xs py-1`}
              aria-label="Filter by status"
            >
              <option value="All">Status: All</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className={`${selectClass} text-xs py-1`}
              aria-label="Filter by priority"
            >
              <option value="All">Priority: All</option>
              {PRIORITY_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Split Workspace: Vertical Timeline (Left) + Dedicated Topic Inspector (Right) */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Timeline Journey Pane */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-6">
          <div className="relative pl-6 sm:pl-8 space-y-6">
            <div className="absolute left-[11px] sm:left-[15px] top-3 bottom-3 w-px bg-[var(--border-subtle)]" />

            {state.phases.map((phase) => {
              const stats = getPhaseStats(phase);
              const isPinned = state.profile.pinnedPhaseId === phase.id;
              const query = deferredSearch.trim().toLowerCase();

              const filteredTopics = phase.topics.filter((t) => {
                if (statusFilter !== 'All' && t.status !== statusFilter) return false;
                if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
                if (query) {
                  const hay = `${t.title} ${t.module} ${t.subtopics.join(' ')} ${t.practicalTask}`.toLowerCase();
                  if (!hay.includes(query) && !phase.title.toLowerCase().includes(query)) return false;
                }
                return true;
              });

              const hasActiveFilter =
                statusFilter !== 'All' || priorityFilter !== 'All' || query.length > 0;
              if (hasActiveFilter && filteredTopics.length === 0) return null;

              const isExpanded = hasActiveFilter ? true : !!expandedPhases[phase.id];
              const phaseDone = stats.total > 0 && stats.completed === stats.total;
              const phaseActive =
                isPinned ||
                stats.learning > 0 ||
                stats.practising > 0 ||
                (stats.completed > 0 && !phaseDone);

              // Group filtered topics by module
              const moduleGroups = Array.from(
                filteredTopics.reduce((acc, topic) => {
                  const list = acc.get(topic.module) ?? [];
                  list.push(topic);
                  acc.set(topic.module, list);
                  return acc;
                }, new Map<string, RoadmapTopic[]>()),
              );

              return (
                <section key={phase.id} className="relative pb-5 border-b border-[var(--border-subtle)] last:border-b-0">
                  {/* Timeline Node */}
                  <div
                    className={`absolute -left-6 sm:-left-8 top-0.5 w-6 h-6 rounded-full border flex items-center justify-center text-[10px] font-mono z-10 ${
                      phaseDone
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-400'
                        : phaseActive
                        ? 'bg-[var(--accent-muted)] border-[var(--accent)] text-[var(--accent)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-muted)]'
                    }`}
                  >
                    {phaseDone ? <Check className="w-3 h-3" /> : phase.phaseNumber}
                  </div>

                  {/* Phase Header */}
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <button
                      type="button"
                      onClick={() => togglePhase(phase.id)}
                      className="flex items-start gap-2 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <span className="mt-0.5 text-[var(--text-muted)]">
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm sm:text-base font-medium text-[var(--text-primary)]">
                            Phase {phase.phaseNumber}: {phase.title}
                          </h2>
                          {phase.isOptionalForInitialJob && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                              Specialization
                            </span>
                          )}
                          {isPinned && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/25">
                              Pinned
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">{phase.subtitle}</p>
                      </div>
                    </button>

                    <div className="flex items-center gap-2.5 shrink-0 pl-6 sm:pl-0">
                      <div className="w-28">
                        <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-secondary)] mb-1 tabular-nums">
                          <span>
                            {stats.completed}/{stats.total}
                          </span>
                          <span>{stats.pct}%</span>
                        </div>
                        <ProgressBar
                          value={stats.completed}
                          max={stats.total}
                          heightClass="h-1"
                          tone={phaseDone ? 'success' : 'accent'}
                        />
                      </div>
                      <button
                        type="button"
                        title={isPinned ? 'Unpin active phase' : 'Pin as focus phase'}
                        onClick={() =>
                          updateProfile({ pinnedPhaseId: isPinned ? undefined : phase.id })
                        }
                        className={`p-1.5 rounded border cursor-pointer ${
                          isPinned
                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                            : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Edit phase"
                        onClick={() => setEditingPhase(phase)}
                        className="p-1.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Phase Body */}
                  {isExpanded && (
                    <div className="mt-4 pl-6 space-y-4">
                      {/* Phase Brief */}
                      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3 text-xs border-l-2 border-[var(--border-subtle)] pl-3.5">
                        <div>
                          <div className="text-[10px] font-mono uppercase text-[var(--text-muted)]">
                            Goal
                          </div>
                          <p className="text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                            {phase.goal}
                          </p>
                        </div>
                        <div>
                          <div className="text-[10px] font-mono uppercase text-[var(--text-muted)]">
                            Practical Assignment
                          </div>
                          <p className="text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                            {phase.practicalAssignment}
                          </p>
                        </div>
                        <div>
                          <div className="text-[10px] font-mono uppercase text-[var(--text-muted)]">
                            Completion Criteria
                          </div>
                          <ul className="text-[var(--text-secondary)] mt-0.5 space-y-0.5 list-disc list-inside">
                            {phase.completionCriteria.map((c, idx) => (
                              <li key={idx}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {phase.hardwareNote && (
                        <div className="flex items-start gap-2 px-3 py-2 rounded-md bg-amber-500/8 border border-amber-500/25 text-xs text-amber-300/95">
                          <Cpu className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                          <span>{phase.hardwareNote}</span>
                        </div>
                      )}

                      {phase.technologies.length > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap gap-1.5">
                            {phase.technologies.map((tech) => (
                              <span
                                key={tech}
                                className="px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] text-[11px]"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => setAddTopicPhaseId(phase.id)}
                            className={`${btnSecondaryClass} text-xs py-1 px-2.5`}
                          >
                            <Plus className="w-3 h-3" />
                            Add Topic
                          </button>
                        </div>
                      )}

                      {/* Module-grouped Topic List */}
                      {filteredTopics.length === 0 ? (
                        <EmptyState
                          title="No topics in this phase"
                          description="Add a topic to track progress and hours."
                        />
                      ) : (
                        <div className="space-y-3">
                          {moduleGroups.map(([moduleName, modTopics]) => (
                            <div key={moduleName}>
                              <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                                {moduleName}
                              </div>
                              <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-surface)] overflow-hidden">
                                {modTopics.map((topic) => {
                                  const isSelected = selectedTopicRef?.topicId === topic.id;
                                  const unmetPrereqs = topic.prerequisites.filter(
                                    (pid) => topicMap.get(pid)?.topic.status !== 'Completed',
                                  );
                                  return (
                                    <div
                                      key={topic.id}
                                      onClick={() => selectTopic(phase.id, topic.id)}
                                      className={`px-3 py-2 flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                                        isSelected
                                          ? 'bg-[var(--accent-muted)] border-l-2 border-l-[var(--accent)]'
                                          : 'hover:bg-[var(--bg-elevated)]/50'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                        <input
                                          type="checkbox"
                                          checked={topic.status === 'Completed'}
                                          onClick={(e) => e.stopPropagation()}
                                          onChange={(e) =>
                                            updateTopic(phase.id, topic.id, {
                                              status: e.target.checked ? 'Completed' : 'Not Started',
                                            })
                                          }
                                          aria-label={`Mark ${topic.title} completed`}
                                          className="rounded border-[var(--border-strong)] bg-[var(--bg-main)] accent-[var(--accent)] cursor-pointer shrink-0"
                                        />
                                        <span
                                          className={`text-xs sm:text-[13px] font-medium truncate ${
                                            topic.status === 'Completed'
                                              ? 'line-through text-[var(--text-muted)]'
                                              : 'text-[var(--text-primary)]'
                                          }`}
                                        >
                                          {topic.title}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-2 shrink-0">
                                        {unmetPrereqs.length > 0 && (
                                          <span
                                            title={`${unmetPrereqs.length} prerequisite(s) pending`}
                                            className="text-amber-400"
                                          >
                                            <AlertTriangle className="w-3 h-3" />
                                          </span>
                                        )}
                                        <span className="hidden sm:inline-block text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                                          {topic.estimatedHours}h
                                        </span>
                                        <PriorityBadge priority={topic.priority} />
                                        <select
                                          value={topic.status}
                                          onClick={(e) => e.stopPropagation()}
                                          onChange={(e) =>
                                            updateTopic(phase.id, topic.id, {
                                              status: e.target.value as TopicStatus,
                                            })
                                          }
                                          aria-label={`Status for ${topic.title}`}
                                          className={`${selectClass} text-[11px] py-0.5 px-1.5`}
                                        >
                                          {STATUS_OPTIONS.map((s) => (
                                            <option key={s} value={s}>
                                              {s}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>

        {/* Dedicated Right Topic Inspector Pane (Desktop) */}
        <aside className="hidden lg:flex lg:w-[400px] xl:w-[440px] shrink-0 border-l border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex-col sticky top-14 h-[calc(100vh-3.5rem)]">
          {selectedData ? (
            <>
              <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-[var(--accent)]">
                    Phase {selectedData.phase.phaseNumber} · {selectedData.topic.module}
                  </div>
                  <h3 className="text-sm font-medium text-[var(--text-primary)] truncate">
                    {selectedData.topic.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTopicRef(null)}
                  className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  aria-label="Close inspector"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5">
                <TopicDetailEditor
                  phase={selectedData.phase}
                  topic={selectedData.topic}
                  topicMap={topicMap}
                  onUpdate={(patch) =>
                    updateTopic(selectedData.phase.id, selectedData.topic.id, patch)
                  }
                  onJumpTopic={(phaseId, topicId) => {
                    setExpandedPhases((prev) => ({ ...prev, [phaseId]: true }));
                    selectTopic(phaseId, topicId);
                  }}
                  onDelete={() => {
                    deleteTopic(selectedData.phase.id, selectedData.topic.id);
                    setSelectedTopicRef(null);
                    notify('Topic removed.');
                  }}
                />
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <MapIcon className="w-6 h-6 text-[var(--text-muted)] mb-2" />
              <div className="text-sm font-medium text-[var(--text-primary)]">Topic Inspector</div>
              <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-xs">
                Click any topic in the timeline to inspect subtopics, prerequisites, practical tasks, notes, and resource links.
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* Mobile Slide-Over Topic Inspector */}
      <div className="lg:hidden">
        <Drawer
          open={mobileInspectorOpen && !!selectedData}
          onClose={() => setMobileInspectorOpen(false)}
          title={selectedData ? selectedData.topic.title : ''}
          subtitle={
            selectedData
              ? `Phase ${selectedData.phase.phaseNumber} · ${selectedData.topic.module}`
              : undefined
          }
        >
          {selectedData && (
            <TopicDetailEditor
              phase={selectedData.phase}
              topic={selectedData.topic}
              topicMap={topicMap}
              onUpdate={(patch) =>
                updateTopic(selectedData.phase.id, selectedData.topic.id, patch)
              }
              onJumpTopic={(phaseId, topicId) => {
                setExpandedPhases((prev) => ({ ...prev, [phaseId]: true }));
                selectTopic(phaseId, topicId);
              }}
              onDelete={() => {
                deleteTopic(selectedData.phase.id, selectedData.topic.id);
                setSelectedTopicRef(null);
                setMobileInspectorOpen(false);
                notify('Topic removed.');
              }}
            />
          )}
        </Drawer>
      </div>

      {/* Add Topic Modal */}
      <Modal open={!!addTopicPhaseId} onClose={() => setAddTopicPhaseId(null)} title="Add Roadmap Topic">
        <form onSubmit={handleCreateTopic} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Topic Title</label>
            <input
              type="text"
              required
              value={newTopicTitle}
              onChange={(e) => setNewTopicTitle(e.target.value)}
              placeholder="e.g. Structured Concurrency in Python"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Module</label>
              <input
                type="text"
                value={newTopicModule}
                onChange={(e) => setNewTopicModule(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Priority</label>
              <select
                value={newTopicPriority}
                onChange={(e) => setNewTopicPriority(e.target.value as TopicPriority)}
                className={`${selectClass} w-full`}
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Est. Hours</label>
              <input
                type="number"
                min={1}
                max={200}
                value={newTopicHours}
                onChange={(e) => setNewTopicHours(Number(e.target.value))}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Practical Task</label>
            <textarea
              rows={2}
              value={newTopicTask}
              onChange={(e) => setNewTopicTask(e.target.value)}
              placeholder="Hands-on exercise to verify mastery..."
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddTopicPhaseId(null)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryClass}>
              Add Topic
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Phase Modal */}
      <Modal
        open={!!editingPhase}
        onClose={() => setEditingPhase(null)}
        title={editingPhase ? `Edit Phase ${editingPhase.phaseNumber}` : ''}
        maxWidth="max-w-xl"
      >
        {editingPhase && (
          <PhaseEditor
            phase={editingPhase}
            onSave={(patch) => {
              updatePhase(editingPhase.id, patch);
              setEditingPhase(null);
              notify('Phase updated.');
            }}
            onCancel={() => setEditingPhase(null)}
          />
        )}
      </Modal>

      {/* Add Phase Modal */}
      <Modal open={addPhaseOpen} onClose={() => setAddPhaseOpen(false)} title="Add Learning Phase">
        <form onSubmit={handleCreatePhase} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Phase Title</label>
            <input
              type="text"
              required
              value={newPhaseTitle}
              onChange={(e) => setNewPhaseTitle(e.target.value)}
              placeholder="e.g. Custom Evaluation Systems"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Subtitle</label>
            <input
              type="text"
              value={newPhaseSubtitle}
              onChange={(e) => setNewPhaseSubtitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Goal</label>
            <textarea
              rows={2}
              value={newPhaseGoal}
              onChange={(e) => setNewPhaseGoal(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Practical Assignment</label>
            <textarea
              rows={2}
              value={newPhaseAssignment}
              onChange={(e) => setNewPhaseAssignment(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddPhaseOpen(false)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryClass}>
              Create Phase
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

const TopicDetailEditor: React.FC<{
  phase: RoadmapPhase;
  topic: RoadmapTopic;
  topicMap: Map<string, { phase: RoadmapPhase; topic: RoadmapTopic }>;
  onUpdate: (patch: Partial<RoadmapTopic>) => void;
  onJumpTopic: (phaseId: string, topicId: string) => void;
  onDelete: () => void;
}> = ({ topic, topicMap, onUpdate, onJumpTopic, onDelete }) => {
  const [resTitle, setResTitle] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [newSubtopic, setNewSubtopic] = useState('');

  const addLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resUrl.trim()) return;
    onUpdate({
      resources: [
        ...topic.resources,
        { id: uid('tr'), title: resTitle.trim() || resUrl.trim(), url: resUrl.trim() },
      ],
    });
    setResTitle('');
    setResUrl('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2">
          <StatusBadge status={topic.status} />
          <PriorityBadge priority={topic.priority} />
        </div>
        <button type="button" onClick={onDelete} className={`${btnDangerClass} py-1 px-2 text-xs`}>
          <Trash2 className="w-3.5 h-3.5" />
          Delete
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">Title</label>
          <input
            type="text"
            value={topic.title}
            onChange={(e) => onUpdate({ title: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">Module</label>
          <input
            type="text"
            value={topic.module}
            onChange={(e) => onUpdate({ module: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">Status</label>
          <select
            value={topic.status}
            onChange={(e) => onUpdate({ status: e.target.value as TopicStatus })}
            className={`${selectClass} w-full text-xs`}
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">Priority</label>
          <select
            value={topic.priority}
            onChange={(e) => onUpdate({ priority: e.target.value as TopicPriority })}
            className={`${selectClass} w-full text-xs`}
          >
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">Hours</label>
          <input
            type="number"
            min={0.5}
            step={0.5}
            value={topic.estimatedHours}
            onChange={(e) => onUpdate({ estimatedHours: Number(e.target.value) || 1 })}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
          Prerequisites (never auto-completed)
        </label>
        {topic.prerequisites.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No prerequisites.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {topic.prerequisites.map((pid) => {
              const target = topicMap.get(pid);
              if (!target) return null;
              const done = target.topic.status === 'Completed';
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => onJumpTopic(target.phase.id, target.topic.id)}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-[11px] border cursor-pointer ${
                    done
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                      : 'bg-amber-500/10 border-amber-500/25 text-amber-400'
                  }`}
                >
                  <span>
                    P{target.phase.phaseNumber}: {target.topic.title}
                  </span>
                  <span className="font-mono text-[10px] opacity-80">({target.topic.status})</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Subtopics</label>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {topic.subtopics.map((st, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
            >
              {st}
              <button
                type="button"
                onClick={() =>
                  onUpdate({ subtopics: topic.subtopics.filter((_, i) => i !== idx) })
                }
                className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={newSubtopic}
            onChange={(e) => setNewSubtopic(e.target.value)}
            placeholder="Add subtopic..."
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => {
              if (!newSubtopic.trim()) return;
              onUpdate({ subtopics: [...topic.subtopics, newSubtopic.trim()] });
              setNewSubtopic('');
            }}
            className={btnSecondaryClass}
          >
            Add
          </button>
        </div>
      </div>

      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Practical Task</label>
        <textarea
          rows={2}
          value={topic.practicalTask}
          onChange={(e) => onUpdate({ practicalTask: e.target.value })}
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Notes</label>
        <textarea
          rows={4}
          value={topic.notes}
          onChange={(e) => onUpdate({ notes: e.target.value })}
          placeholder="Key takeaways, commands, pitfalls..."
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Resource Links</label>
        {topic.resources.length > 0 && (
          <div className="space-y-1.5 mb-2.5">
            {topic.resources.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[var(--bg-main)] border border-[var(--border-subtle)] text-xs"
              >
                <a
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[var(--accent)] hover:underline truncate"
                >
                  <Link2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{r.title}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
                <button
                  type="button"
                  onClick={() =>
                    onUpdate({ resources: topic.resources.filter((x) => x.id !== r.id) })
                  }
                  className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
        <form onSubmit={addLink} className="space-y-2">
          <input
            type="text"
            value={resTitle}
            onChange={(e) => setResTitle(e.target.value)}
            placeholder="Link title (optional)"
            className={inputClass}
          />
          <div className="flex gap-2">
            <input
              type="url"
              value={resUrl}
              onChange={(e) => setResUrl(e.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
            <button type="submit" className={btnSecondaryClass}>
              Add
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const PhaseEditor: React.FC<{
  phase: RoadmapPhase;
  onSave: (patch: Partial<RoadmapPhase>) => void;
  onCancel: () => void;
}> = ({ phase, onSave, onCancel }) => {
  const [title, setTitle] = useState(phase.title);
  const [subtitle, setSubtitle] = useState(phase.subtitle);
  const [goal, setGoal] = useState(phase.goal);
  const [practicalAssignment, setPracticalAssignment] = useState(phase.practicalAssignment);
  const [hardwareNote, setHardwareNote] = useState(phase.hardwareNote ?? '');
  const [techStr, setTechStr] = useState(phase.technologies.join(', '));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      title: title.trim() || phase.title,
      subtitle: subtitle.trim(),
      goal: goal.trim(),
      practicalAssignment: practicalAssignment.trim(),
      hardwareNote: hardwareNote.trim() || undefined,
      technologies: techStr
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Phase Title</label>
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Subtitle</label>
        <input
          type="text"
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Goal</label>
        <textarea rows={2} value={goal} onChange={(e) => setGoal(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Practical Assignment</label>
        <textarea
          rows={2}
          value={practicalAssignment}
          onChange={(e) => setPracticalAssignment(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">
          Hardware / Cloud GPU Note
        </label>
        <textarea
          rows={2}
          value={hardwareNote}
          onChange={(e) => setHardwareNote(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">
          Technologies (comma-separated)
        </label>
        <input type="text" value={techStr} onChange={(e) => setTechStr(e.target.value)} className={inputClass} />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className={btnSecondaryClass}>
          Cancel
        </button>
        <button type="submit" className={btnPrimaryClass}>
          Save Phase
        </button>
      </div>
    </form>
  );
};
