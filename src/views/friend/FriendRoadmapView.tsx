import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Cloud,
  Edit3,
  ExternalLink,
  Link2,
  Map as MapIcon,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import {
  FriendRoadmap,
  FriendRoadmapCategory,
  RoadmapPhase,
  RoadmapTopic,
  TopicPriority,
  TopicStatus,
} from '../../types';
import {
  FRIEND_ROADMAP_TEMPLATES,
  instantiateTemplateRoadmap,
} from '../../data/friendCloudData';
import {
  getFriendActiveRoadmap,
  getOverallRoadmapStats,
  getPhaseStats,
} from '../../utils/friendMetrics';
import { uid } from '../../utils/date';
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
} from '../../components/ui';

const STATUS_OPTIONS: TopicStatus[] = ['Not Started', 'Learning', 'Practising', 'Completed'];
const PRIORITY_OPTIONS: TopicPriority[] = ['Essential', 'Important', 'Advanced'];
const ROADMAP_CATEGORIES: FriendRoadmapCategory[] = [
  'Java & Backend',
  'Cloud',
  'DevOps',
  'Linux & Networking',
  'System Design',
  'Custom',
];

export const FriendRoadmapView: React.FC = () => {
  const {
    friendState,
    focusedPhaseId,
    focusedTopicId,
    clearFocus,
    setActiveFriendRoadmap,
    createFriendRoadmap,
    deleteFriendRoadmap,
    updateFriendRoadmapMeta,
    updateFriendTopic,
    addFriendTopic,
    deleteFriendTopic,
    updateFriendPhase,
    addFriendPhase,
    deleteFriendPhase,
    notify,
  } = useApp();

  const activeRoadmap: FriendRoadmap = getFriendActiveRoadmap(friendState);

  const [expandedPhases, setExpandedPhases] = useState<Record<string, boolean>>(() => {
    const first = activeRoadmap.phases[0]?.id;
    return first ? { [first]: true } : {};
  });
  const [selectedTopicRef, setSelectedTopicRef] = useState<{
    phaseId: string;
    topicId: string;
  } | null>(() => {
    const p1 = activeRoadmap.phases[0];
    return p1 && p1.topics[0] ? { phaseId: p1.id, topicId: p1.topics[0].id } : null;
  });
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);

  // Add New Cloud Roadmap modal
  const [addRoadmapOpen, setAddRoadmapOpen] = useState(false);
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<string>('aws-advanced');
  const [customRoadmapTitle, setCustomRoadmapTitle] = useState('');
  const [customRoadmapSubtitle, setCustomRoadmapSubtitle] = useState('');
  const [customRoadmapCategory, setCustomRoadmapCategory] = useState<FriendRoadmapCategory>('Cloud');

  // Add Topic / Phase modals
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

  // Reset phase expansion & selection when switching roadmaps
  useEffect(() => {
    const first = activeRoadmap.phases[0];
    if (first) {
      setExpandedPhases((prev) => (prev[first.id] ? prev : { ...prev, [first.id]: true }));
      if (!selectedTopicRef || !activeRoadmap.phases.some((p) => p.id === selectedTopicRef.phaseId)) {
        setSelectedTopicRef(first.topics[0] ? { phaseId: first.id, topicId: first.topics[0].id } : null);
      }
    } else {
      setSelectedTopicRef(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoadmap.id]);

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
    for (const phase of activeRoadmap.phases) {
      for (const topic of phase.topics) {
        map.set(topic.id, { phase, topic });
      }
    }
    return map;
  }, [activeRoadmap.phases]);

  const overall = getOverallRoadmapStats(activeRoadmap.phases);
  const selectedData = selectedTopicRef ? topicMap.get(selectedTopicRef.topicId) : null;

  const togglePhase = (id: string) => {
    setExpandedPhases((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const selectTopic = (phaseId: string, topicId: string) => {
    setSelectedTopicRef({ phaseId, topicId });
    setMobileInspectorOpen(true);
  };

  const handleCreateRoadmap = (e: React.FormEvent) => {
    e.preventDefault();
    const newId = uid('roadmap');
    if (selectedTemplateKey === 'custom') {
      if (!customRoadmapTitle.trim()) return;
      const custom: FriendRoadmap = {
        id: newId,
        title: customRoadmapTitle.trim(),
        subtitle: customRoadmapSubtitle.trim() || 'Independent Cloud & Engineering Track',
        category: customRoadmapCategory,
        description: customRoadmapSubtitle.trim() || 'Custom learning track inside Friend Workspace.',
        isPrimary: false,
        createdAt: new Date().toISOString(),
        phases: [
          {
            id: `${newId}-p1`,
            phaseNumber: 1,
            title: 'Foundations',
            subtitle: 'Core concepts and setup',
            goal: 'Build practical foundations in this track.',
            technologies: [],
            practicalAssignment: 'Complete first hands-on lab for this track.',
            milestoneTitle: 'Phase 1 Complete',
            completionCriteria: ['Complete all foundational topics'],
            topics: [],
          },
        ],
      };
      createFriendRoadmap(custom);
      notify(`Created "${custom.title}" roadmap.`);
    } else {
      const tpl = FRIEND_ROADMAP_TEMPLATES.find((t) => t.key === selectedTemplateKey);
      if (!tpl) return;
      const instantiated = instantiateTemplateRoadmap(tpl, newId);
      createFriendRoadmap(instantiated);
      notify(`Added "${instantiated.title}" to Friend Workspace.`);
    }
    setAddRoadmapOpen(false);
    setCustomRoadmapTitle('');
    setCustomRoadmapSubtitle('');
  };

  const handleCreateTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addTopicPhaseId || !newTopicTitle.trim()) return;
    const topic: RoadmapTopic = {
      id: uid('ftopic'),
      title: newTopicTitle.trim(),
      module: newTopicModule.trim() || 'Core',
      subtopics: [],
      status: 'Not Started',
      needsRevision: false,
      priority: newTopicPriority,
      estimatedHours: Math.max(1, Number(newTopicHours) || 2),
      prerequisites: [],
      notes: '',
      resources: [],
      practicalTask:
        newTopicTask.trim() || 'Complete practical implementation and verify results.',
    };
    addFriendTopic(activeRoadmap.id, addTopicPhaseId, topic);
    setExpandedPhases((prev) => ({ ...prev, [addTopicPhaseId]: true }));
    selectTopic(addTopicPhaseId, topic.id);
    setAddTopicPhaseId(null);
    setNewTopicTitle('');
    setNewTopicTask('');
    notify('Added topic to Friend roadmap.');
  };

  const handleCreatePhase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhaseTitle.trim()) return;
    const nextNum =
      activeRoadmap.phases.length > 0
        ? Math.max(...activeRoadmap.phases.map((p) => p.phaseNumber)) + 1
        : 1;
    const phase: RoadmapPhase = {
      id: uid('fphase'),
      phaseNumber: nextNum,
      title: newPhaseTitle.trim(),
      subtitle: newPhaseSubtitle.trim() || 'Custom learning phase',
      goal: newPhaseGoal.trim() || 'Define phase mastery goal',
      technologies: [],
      practicalAssignment:
        newPhaseAssignment.trim() || 'Complete practical project for this phase.',
      milestoneTitle: `Phase ${nextNum} Milestone`,
      completionCriteria: ['All essential topics completed', 'Practical lab verified'],
      topics: [],
    };
    addFriendPhase(activeRoadmap.id, phase);
    setExpandedPhases((prev) => ({ ...prev, [phase.id]: true }));
    setAddPhaseOpen(false);
    setNewPhaseTitle('');
    setNewPhaseSubtitle('');
    setNewPhaseGoal('');
    setNewPhaseAssignment('');
    notify('Added phase to Friend roadmap.');
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Top Track Switcher + Roadmap Summary & Filter Bar */}
      <div className="px-5 sm:px-7 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-main)] space-y-3.5">
        {/* Multi-Roadmap Selector Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex flex-wrap items-center gap-1.5">
            {friendState.roadmaps.map((rm) => {
              const st = getOverallRoadmapStats(rm.phases);
              const isSelected = rm.id === activeRoadmap.id;
              return (
                <button
                  key={rm.id}
                  type="button"
                  onClick={() => setActiveFriendRoadmap(rm.id)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#60b0d6]/15 border-[#60b0d6]/45 text-[var(--text-primary)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Cloud
                    className={`w-3.5 h-3.5 ${isSelected ? 'text-[#60b0d6]' : 'text-[var(--text-muted)]'}`}
                  />
                  <span className="truncate max-w-[230px]">{rm.title}</span>
                  <span className="font-mono text-[10px] text-[#60b0d6] tabular-nums">
                    {st.pct}%
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {!activeRoadmap.isPrimary && friendState.roadmaps.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  deleteFriendRoadmap(activeRoadmap.id);
                  notify('Removed custom roadmap.');
                }}
                className={`${btnDangerClass} text-xs py-1 px-2.5`}
              >
                <Trash2 className="w-3 h-3" />
                Delete Track
              </button>
            )}
            <button
              type="button"
              onClick={() => setAddRoadmapOpen(true)}
              className={btnPrimaryClass}
            >
              <Plus className="w-3.5 h-3.5" />
              New Cloud Roadmap
            </button>
          </div>
        </div>

        {/* Active Roadmap Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-medium text-[var(--text-primary)]">
                {activeRoadmap.title}
              </h1>
              <span className="text-[11px] font-mono text-[#60b0d6] px-2 py-0.5 rounded bg-[#60b0d6]/10 border border-[#60b0d6]/25 tabular-nums">
                {overall.completed}/{overall.total} · {overall.pct}%
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {activeRoadmap.subtitle} · {overall.completedHours}h / {overall.totalHours}h logged
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const allExpanded: Record<string, boolean> = {};
                activeRoadmap.phases.forEach((p) => {
                  allExpanded[p.id] = true;
                });
                setExpandedPhases(allExpanded);
              }}
              className={`${btnSecondaryClass} text-xs py-1`}
            >
              Expand All
            </button>
            <button
              type="button"
              onClick={() => setExpandedPhases({})}
              className={`${btnSecondaryClass} text-xs py-1`}
            >
              Collapse
            </button>
            <button
              type="button"
              onClick={() => setAddPhaseOpen(true)}
              className={`${btnSecondaryClass} text-xs py-1`}
            >
              <Plus className="w-3.5 h-3.5" />
              Add Phase
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter topics, Telusko, Kunal, Spring, AWS..."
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
              <option value="Revision">Needs Revision</option>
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

      {/* Split Workspace: Vertical Timeline (Left) + Topic Inspector (Right) */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-6">
          <div className="relative pl-6 sm:pl-8 space-y-6">
            <div className="absolute left-[11px] sm:left-[15px] top-3 bottom-3 w-px bg-[var(--border-subtle)]" />

            {activeRoadmap.phases.map((phase) => {
              const stats = getPhaseStats(phase);
              const isPinned = activeRoadmap.pinnedPhaseId === phase.id;
              const query = deferredSearch.trim().toLowerCase();

              const filteredTopics = phase.topics.filter((t) => {
                if (statusFilter === 'Revision') {
                  if (!t.needsRevision) return false;
                } else if (statusFilter !== 'All' && t.status !== statusFilter) {
                  return false;
                }
                if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
                if (query) {
                  const hay = `${t.title} ${t.module} ${t.subtopics.join(' ')} ${t.practicalTask} ${phase.subtitle}`.toLowerCase();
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

              const moduleGroups = Array.from(
                filteredTopics.reduce((acc, topic) => {
                  const list = acc.get(topic.module) ?? [];
                  list.push(topic);
                  acc.set(topic.module, list);
                  return acc;
                }, new Map<string, RoadmapTopic[]>()),
              );

              return (
                <section
                  key={phase.id}
                  className="relative pb-5 border-b border-[var(--border-subtle)] last:border-b-0"
                >
                  <div
                    className={`absolute -left-6 sm:-left-8 top-0.5 w-6 h-6 rounded-full border flex items-center justify-center text-[10px] font-mono z-10 ${
                      phaseDone
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-400'
                        : phaseActive
                        ? 'bg-[#60b0d6]/15 border-[#60b0d6] text-[#60b0d6]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-muted)]'
                    }`}
                  >
                    {phaseDone ? <Check className="w-3 h-3" /> : phase.phaseNumber}
                  </div>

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
                          {isPinned && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/25">
                              Pinned
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                          {phase.subtitle}
                        </p>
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
                          updateFriendRoadmapMeta(activeRoadmap.id, {
                            pinnedPhaseId: isPinned ? undefined : phase.id,
                          })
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

                  {isExpanded && (
                    <div className="mt-4 pl-6 space-y-4">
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

                      {filteredTopics.length === 0 ? (
                        <EmptyState
                          title="No topics in this phase"
                          description="Add a topic to track progress and study hours."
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
                                          ? 'bg-[#60b0d6]/12 border-l-2 border-l-[#60b0d6]'
                                          : 'hover:bg-[var(--bg-elevated)]/50'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                        <input
                                          type="checkbox"
                                          checked={topic.status === 'Completed'}
                                          onClick={(e) => e.stopPropagation()}
                                          onChange={(e) =>
                                            updateFriendTopic(activeRoadmap.id, phase.id, topic.id, {
                                              status: e.target.checked ? 'Completed' : 'Not Started',
                                            })
                                          }
                                          aria-label={`Mark ${topic.title} completed`}
                                          className="rounded border-[var(--border-strong)] bg-[var(--bg-main)] accent-[#60b0d6] cursor-pointer shrink-0"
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
                                        <button
                                          type="button"
                                          title={
                                            topic.needsRevision
                                              ? 'Unmark Revision'
                                              : 'Flag for Revision'
                                          }
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            updateFriendTopic(activeRoadmap.id, phase.id, topic.id, {
                                              needsRevision: !topic.needsRevision,
                                            });
                                          }}
                                          className={`p-1 rounded border text-[10px] font-mono cursor-pointer ${
                                            topic.needsRevision
                                              ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                                              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                          }`}
                                        >
                                          <RotateCcw className="w-3 h-3" />
                                        </button>
                                        <span className="hidden sm:inline-block text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                                          {topic.estimatedHours}h
                                        </span>
                                        <PriorityBadge priority={topic.priority} />
                                        <select
                                          value={topic.status}
                                          onClick={(e) => e.stopPropagation()}
                                          onChange={(e) =>
                                            updateFriendTopic(activeRoadmap.id, phase.id, topic.id, {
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

        {/* Dedicated Right Topic Inspector */}
        <aside className="hidden lg:flex lg:w-[400px] xl:w-[440px] shrink-0 border-l border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex-col sticky top-14 h-[calc(100vh-3.5rem)]">
          {selectedData ? (
            <>
              <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-[#60b0d6]">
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
                <FriendTopicInspector
                  topic={selectedData.topic}
                  topicMap={topicMap}
                  onUpdate={(patch) =>
                    updateFriendTopic(
                      activeRoadmap.id,
                      selectedData.phase.id,
                      selectedData.topic.id,
                      patch,
                    )
                  }
                  onJumpTopic={(phaseId, topicId) => {
                    setExpandedPhases((prev) => ({ ...prev, [phaseId]: true }));
                    selectTopic(phaseId, topicId);
                  }}
                  onDelete={() => {
                    deleteFriendTopic(
                      activeRoadmap.id,
                      selectedData.phase.id,
                      selectedData.topic.id,
                    );
                    setSelectedTopicRef(null);
                    notify('Topic removed from Friend roadmap.');
                  }}
                />
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <MapIcon className="w-6 h-6 text-[var(--text-muted)] mb-2" />
              <div className="text-sm font-medium text-[var(--text-primary)]">Topic Inspector</div>
              <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-xs">
                Select any Java or Cloud topic to view Telusko/Kunal/official links, subtopics, practical tasks, and notes.
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* Mobile Inspector Drawer */}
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
            <FriendTopicInspector
              topic={selectedData.topic}
              topicMap={topicMap}
              onUpdate={(patch) =>
                updateFriendTopic(
                  activeRoadmap.id,
                  selectedData.phase.id,
                  selectedData.topic.id,
                  patch,
                )
              }
              onJumpTopic={(phaseId, topicId) => {
                setExpandedPhases((prev) => ({ ...prev, [phaseId]: true }));
                selectTopic(phaseId, topicId);
              }}
              onDelete={() => {
                deleteFriendTopic(
                  activeRoadmap.id,
                  selectedData.phase.id,
                  selectedData.topic.id,
                );
                setSelectedTopicRef(null);
                setMobileInspectorOpen(false);
                notify('Topic removed.');
              }}
            />
          )}
        </Drawer>
      </div>

      {/* Add New Cloud Roadmap Modal (Extensibility) */}
      <Modal
        open={addRoadmapOpen}
        onClose={() => setAddRoadmapOpen(false)}
        title="Add Cloud or Engineering Roadmap"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCreateRoadmap} className="space-y-4">
          <p className="text-xs text-[var(--text-secondary)]">
            Choose a curated Cloud/DevOps starter track or start a blank custom roadmap. Each track keeps independent progress inside Friend Workspace.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
            {FRIEND_ROADMAP_TEMPLATES.map((tpl) => {
              const selected = selectedTemplateKey === tpl.key;
              return (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => setSelectedTemplateKey(tpl.key)}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#60b0d6]/12 border-[#60b0d6]/50'
                      : 'bg-[var(--bg-main)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="text-[10px] font-mono text-[#60b0d6]">{tpl.category}</div>
                  <div className="text-xs font-medium text-[var(--text-primary)] mt-0.5">
                    {tpl.title}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-1 line-clamp-2">
                    {tpl.subtitle}
                  </div>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setSelectedTemplateKey('custom')}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                selectedTemplateKey === 'custom'
                  ? 'bg-[#c8ff4d]/12 border-[#c8ff4d]/50'
                  : 'bg-[var(--bg-main)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="text-[10px] font-mono text-[#c8ff4d]">Custom</div>
              <div className="text-xs font-medium text-[var(--text-primary)] mt-0.5">
                Blank Custom Roadmap
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-1">
                Define your own title, phases, and topics from scratch.
              </div>
            </button>
          </div>

          {selectedTemplateKey === 'custom' && (
            <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Roadmap Title
                  </label>
                  <input
                    type="text"
                    required
                    value={customRoadmapTitle}
                    onChange={(e) => setCustomRoadmapTitle(e.target.value)}
                    placeholder="e.g. AWS Solutions Architect Prep"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Category
                  </label>
                  <select
                    value={customRoadmapCategory}
                    onChange={(e) =>
                      setCustomRoadmapCategory(e.target.value as FriendRoadmapCategory)
                    }
                    className={`${selectClass} w-full`}
                  >
                    {ROADMAP_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Subtitle</label>
                <input
                  type="text"
                  value={customRoadmapSubtitle}
                  onChange={(e) => setCustomRoadmapSubtitle(e.target.value)}
                  placeholder="Short focus summary..."
                  className={inputClass}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddRoadmapOpen(false)}
              className={btnSecondaryClass}
            >
              Cancel
            </button>
            <button type="submit" className={btnPrimaryClass}>
              Create Roadmap
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Topic Modal */}
      <Modal
        open={!!addTopicPhaseId}
        onClose={() => setAddTopicPhaseId(null)}
        title="Add Topic to Roadmap"
      >
        <form onSubmit={handleCreateTopic} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Topic Title</label>
            <input
              type="text"
              required
              value={newTopicTitle}
              onChange={(e) => setNewTopicTitle(e.target.value)}
              placeholder="e.g. Spring Boot Actuator & Prometheus"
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
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Practical Task
            </label>
            <textarea
              rows={2}
              value={newTopicTask}
              onChange={(e) => setNewTopicTask(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddTopicPhaseId(null)}
              className={btnSecondaryClass}
            >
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
          <FriendPhaseEditor
            phase={editingPhase}
            canDelete={activeRoadmap.phases.length > 1}
            onSave={(patch) => {
              updateFriendPhase(activeRoadmap.id, editingPhase.id, patch);
              setEditingPhase(null);
              notify('Phase updated.');
            }}
            onDelete={() => {
              deleteFriendPhase(activeRoadmap.id, editingPhase.id);
              setEditingPhase(null);
              notify('Phase removed.');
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
              placeholder="e.g. AWS ECS & EKS Deployment"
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
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Practical Assignment
            </label>
            <textarea
              rows={2}
              value={newPhaseAssignment}
              onChange={(e) => setNewPhaseAssignment(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddPhaseOpen(false)}
              className={btnSecondaryClass}
            >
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

const FriendTopicInspector: React.FC<{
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
        { id: uid('ftr'), title: resTitle.trim() || resUrl.trim(), url: resUrl.trim() },
      ],
    });
    setResTitle('');
    setResUrl('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={topic.status} />
          <PriorityBadge priority={topic.priority} />
          <button
            type="button"
            onClick={() => onUpdate({ needsRevision: !topic.needsRevision })}
            className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono rounded-full border cursor-pointer ${
              topic.needsRevision
                ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                : 'bg-white/[0.03] border-[var(--border-subtle)] text-[var(--text-muted)]'
            }`}
          >
            <RotateCcw className="w-3 h-3" />
            {topic.needsRevision ? 'Revision Flagged' : 'Mark Revision'}
          </button>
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
        <label className="block text-xs text-[var(--text-secondary)] mb-1.5">Prerequisites</label>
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
          placeholder="Key Java snippets, AWS CLI commands, mistakes to revise..."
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
                  className="inline-flex items-center gap-1.5 text-[#60b0d6] hover:underline truncate"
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
            placeholder="Resource title"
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

const FriendPhaseEditor: React.FC<{
  phase: RoadmapPhase;
  canDelete: boolean;
  onSave: (patch: Partial<RoadmapPhase>) => void;
  onDelete: () => void;
  onCancel: () => void;
}> = ({ phase, canDelete, onSave, onDelete, onCancel }) => {
  const [title, setTitle] = useState(phase.title);
  const [subtitle, setSubtitle] = useState(phase.subtitle);
  const [goal, setGoal] = useState(phase.goal);
  const [practicalAssignment, setPracticalAssignment] = useState(phase.practicalAssignment);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ title, subtitle, goal, practicalAssignment });
      }}
      className="space-y-3.5"
    >
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Phase Title</label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={inputClass}
        />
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
        <textarea
          rows={2}
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">
          Practical Assignment
        </label>
        <textarea
          rows={2}
          value={practicalAssignment}
          onChange={(e) => setPracticalAssignment(e.target.value)}
          className={inputClass}
        />
      </div>
      <div className="flex justify-between items-center pt-2">
        {canDelete ? (
          <button type="button" onClick={onDelete} className={btnDangerClass}>
            Delete Phase
          </button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <button type="button" onClick={onCancel} className={btnSecondaryClass}>
            Cancel
          </button>
          <button type="submit" className={btnPrimaryClass}>
            Save Phase
          </button>
        </div>
      </div>
    </form>
  );
};

