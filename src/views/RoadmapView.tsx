import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bot,
  Briefcase,
  CalendarDays,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Cpu,
  Edit3,
  ExternalLink,
  Link2,
  Map as MapIcon,
  Pin,
  Play,
  Plus,
  Search,
  SkipForward,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { TARGET_AI_ROLES } from '../data/roadmapData';
import {
  CurriculumTier,
  LearningCategory,
  RoadmapPhase,
  RoadmapTopic,
  TopicPriority,
  TopicStatus,
} from '../types';
import {
  getCurrentPhase,
  getNextRecommendedTopic,
  getOverallRoadmapStats,
  getPhaseStats,
  isTopicInProgress,
} from '../utils/metrics';
import { getTodayStr, uid } from '../utils/date';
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

const STATUS_OPTIONS: TopicStatus[] = ['Not Started', 'In Progress', 'Completed', 'Skipped'];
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
    moveTopic,
    updatePhase,
    addPhase,
    updateProfile,
    addPlannerTask,
    addCalendarEvent,
    togglePortfolioReadiness,
    navigate,
    notify,
  } = useApp();

  const currentPhase = getCurrentPhase(state);
  const [expandedPhases, setExpandedPhases] = useState<Record<string, boolean>>(() =>
    currentPhase ? { [currentPhase.id]: true } : { 'phase-0': true },
  );
  const [selectedTopicRef, setSelectedTopicRef] = useState<{
    phaseId: string;
    topicId: string;
  } | null>(() => {
    const rec = getNextRecommendedTopic(state.phases, state.profile.lastActiveTopicId);
    if (rec) return { phaseId: rec.phase.id, topicId: rec.topic.id };
    const p0 = state.phases[0];
    return p0 && p0.topics[0] ? { phaseId: p0.id, topicId: p0.topics[0].id } : null;
  });
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [tierFilter, setTierFilter] = useState<'All' | CurriculumTier>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);

  const [readinessOpen, setReadinessOpen] = useState(false);
  const [scheduleTopic, setScheduleTopic] = useState<{ phase: RoadmapPhase; topic: RoadmapTopic } | null>(null);
  const [scheduleDate, setScheduleDate] = useState(getTodayStr());
  const [scheduleTime, setScheduleTime] = useState('19:00');
  const [scheduleMins, setScheduleMins] = useState(45);

  // Add Topic / Phase modals
  const [addTopicPhaseId, setAddTopicPhaseId] = useState<string | null>(null);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicModule, setNewTopicModule] = useState('Core');
  const [newTopicPriority, setNewTopicPriority] = useState<TopicPriority>('Essential');
  const [newTopicTier, setNewTopicTier] = useState<CurriculumTier>('Core');
  const [newTopicHours, setNewTopicHours] = useState(4);
  const [newTopicTask, setNewTopicTask] = useState('');

  const [editingPhase, setEditingPhase] = useState<RoadmapPhase | null>(null);
  const [addPhaseOpen, setAddPhaseOpen] = useState(false);
  const [newPhaseTitle, setNewPhaseTitle] = useState('');
  const [newPhaseSubtitle, setNewPhaseSubtitle] = useState('');
  const [newPhaseDuration, setNewPhaseDuration] = useState('2 weeks');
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
  const nextRec = getNextRecommendedTopic(state.phases, state.profile.lastActiveTopicId);
  const selectedData = selectedTopicRef ? topicMap.get(selectedTopicRef.topicId) : null;

  const readinessItems = state.portfolioReadiness ?? [];
  const readinessDoneCount = readinessItems.filter((r) => r.completed).length;

  const togglePhase = (id: string) => {
    setExpandedPhases((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const selectTopic = (phaseId: string, topicId: string) => {
    setSelectedTopicRef({ phaseId, topicId });
    setMobileInspectorOpen(true);
  };

  const handleResumeLearning = () => {
    if (!nextRec) return;
    setExpandedPhases((prev) => ({ ...prev, [nextRec.phase.id]: true }));
    selectTopic(nextRec.phase.id, nextRec.topic.id);
    if (nextRec.topic.status === 'Not Started') {
      updateTopic(nextRec.phase.id, nextRec.topic.id, { status: 'In Progress' });
    }
    notify(`Resuming Phase ${nextRec.phase.phaseNumber}: ${nextRec.topic.title}`);
  };

  const handleAddTopicToPlanner = (phase: RoadmapPhase, topic: RoadmapTopic) => {
    const today = getTodayStr();
    const cat: LearningCategory = phase.phaseNumber >= 5 ? 'ML' : 'AI';
    addPlannerTask(today, {
      title: `P${phase.phaseNumber}: ${topic.title}`,
      category: cat,
      estimatedMinutes: Math.min(90, Math.max(25, Math.round(topic.estimatedHours * 15))),
      actualMinutes: 0,
      completed: false,
      linkedLabel: `Phase ${phase.phaseNumber}`,
      linkedTopicId: topic.id,
      notes: topic.practicalTask,
    });
    notify(`Added "${topic.title}" to today's Daily Planner.`);
  };

  const openScheduleModal = (phase: RoadmapPhase, topic: RoadmapTopic) => {
    setScheduleTopic({ phase, topic });
    setScheduleDate(getTodayStr());
    setScheduleTime('19:00');
    setScheduleMins(45);
  };

  const handleConfirmSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleTopic) return;
    const cat: LearningCategory = scheduleTopic.phase.phaseNumber >= 5 ? 'ML' : 'AI';
    addCalendarEvent({
      title: `P${scheduleTopic.phase.phaseNumber}: ${scheduleTopic.topic.title}`,
      date: scheduleDate,
      startTime: scheduleTime || undefined,
      durationMinutes: Math.max(15, Number(scheduleMins) || 45),
      category: cat,
      kind: 'Study Session',
      completed: false,
      linkedTopicId: scheduleTopic.topic.id,
      notes: scheduleTopic.topic.practicalTask,
    });
    notify(`Scheduled "${scheduleTopic.topic.title}" on Calendar (${scheduleDate}).`);
    setScheduleTopic(null);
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
      tier: newTopicTier,
      estimatedHours: Math.max(0.5, Number(newTopicHours) || 2),
      prerequisites: [],
      isCustom: true,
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
    notify('Added custom topic to roadmap.');
  };

  const handleCreatePhase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhaseTitle.trim()) return;
    const canonicalCount = state.phases.filter((p) => p.id !== 'phase-legacy').length;
    const nextNum = canonicalCount;
    const phase: RoadmapPhase = {
      id: uid('phase'),
      phaseNumber: nextNum,
      title: newPhaseTitle.trim(),
      subtitle: newPhaseSubtitle.trim() || 'Custom learning phase',
      estimatedDuration: newPhaseDuration.trim() || '2 weeks',
      goal: newPhaseGoal.trim() || 'Define phase mastery goal',
      technologies: [],
      practicalAssignment: newPhaseAssignment.trim() || 'Complete practical project for this phase.',
      milestoneTitle: `Phase ${nextNum} Milestone`,
      completionCriteria: ['All core topics completed', 'Practical assignment verified'],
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

  const hasActiveFilter =
    statusFilter !== 'All' ||
    tierFilter !== 'All' ||
    priorityFilter !== 'All' ||
    deferredSearch.trim().length > 0;

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Structured Top Header & Resume Action */}
      <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-main)] flex flex-col gap-3.5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg font-medium text-[var(--text-primary)]">
                AI/ML &amp; Applied Agents Curriculum
              </h1>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[var(--accent-muted)] text-[var(--accent)] border border-[var(--accent-border)] tabular-nums">
                {overall.completed}/{overall.total} completed · {overall.pct}%
              </span>
              {overall.skipped > 0 && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white/[0.04] text-[var(--text-secondary)] border border-[var(--border-subtle)] tabular-nums">
                  {overall.skipped} skipped (already known)
                </span>
              )}
              <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                Core {overall.coreCompleted}/{overall.coreTotal} ({overall.corePct}%) ·{' '}
                {overall.remainingHours}h remaining
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Python → Applied AI → RAG → SoPY Agents → Maths + Data → Classical ML → PyTorch → Transformers → Inference &amp; MLOps · DSA runs in parallel
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setReadinessOpen(true)}
              className={btnSecondaryClass}
            >
              <Briefcase className="w-3.5 h-3.5 text-[var(--accent)]" />
              Job Readiness ({readinessDoneCount}/{readinessItems.length})
            </button>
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
            {nextRec && (
              <button type="button" onClick={handleResumeLearning} className={btnPrimaryClass}>
                <Play className="w-3.5 h-3.5" />
                Resume Learning
              </button>
            )}
          </div>
        </div>

        {/* Active Phase & Next Recommended Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 rounded-xl bg-[var(--bg-surface)]/80 border border-[var(--border-subtle)] text-xs">
          <div className="lg:col-span-5 flex items-center justify-between gap-3 lg:border-r lg:border-[var(--border-subtle)] lg:pr-4">
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                Current Phase
              </div>
              <div className="text-[var(--text-primary)] font-medium truncate mt-0.5">
                {currentPhase
                  ? `Phase ${currentPhase.phaseNumber}: ${currentPhase.title}`
                  : 'All Core Phases Complete'}
              </div>
              {currentPhase?.estimatedDuration && (
                <div className="text-[11px] font-mono text-[var(--text-secondary)] mt-0.5">
                  Est. {currentPhase.estimatedDuration} · {currentPhase.jobRelevance ?? 'Core Track'}
                </div>
              )}
            </div>
            {currentPhase && (
              <button
                type="button"
                onClick={() =>
                  setExpandedPhases((prev) => ({ ...prev, [currentPhase.id]: true }))
                }
                className="text-[11px] font-mono text-[var(--accent)] hover:underline shrink-0 cursor-pointer"
              >
                Focus →
              </button>
            )}
          </div>

          <div className="lg:col-span-7 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase text-[var(--accent)]">
                Next Recommended Topic
              </div>
              {nextRec ? (
                <div className="text-[var(--text-primary)] truncate mt-0.5">
                  <span className="font-medium">{nextRec.topic.title}</span>
                  <span className="text-[var(--text-muted)] ml-2 font-mono text-[11px]">
                    (P{nextRec.phase.phaseNumber} · {nextRec.topic.estimatedHours}h ·{' '}
                    {nextRec.topic.tier ?? 'Core'})
                  </span>
                </div>
              ) : (
                <div className="text-emerald-400 mt-0.5">All canonical topics completed or skipped!</div>
              )}
            </div>
            {nextRec && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleAddTopicToPlanner(nextRec.phase, nextRec.topic)}
                  className={`${btnSecondaryClass} text-[11px] py-1 px-2.5`}
                >
                  + Planner
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExpandedPhases((prev) => ({ ...prev, [nextRec.phase.id]: true }));
                    selectTopic(nextRec.phase.id, nextRec.topic.id);
                  }}
                  className={`${btnSecondaryClass} text-[11px] py-1 px-2.5 text-[var(--accent)]`}
                >
                  Inspect Topic
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topics, AST, PyTorch, SoPY milestones..."
              className={`${inputClass} pl-8 py-1 text-xs`}
            />
          </div>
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
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value as 'All' | CurriculumTier)}
            className={`${selectClass} text-xs py-1`}
            aria-label="Filter Core or Optional"
          >
            <option value="All">Scope: Core + Optional</option>
            <option value="Core">Core Only</option>
            <option value="Optional">Optional Only</option>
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

      {/* Split Workspace: Vertical Phase Timeline (Left) + Topic Inspector (Right) */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-6">
          <div className="relative pl-6 sm:pl-8 space-y-6">
            <div className="absolute left-[11px] sm:left-[15px] top-3 bottom-3 w-px bg-[var(--border-subtle)]" />

            {state.phases.map((phase) => {
              const stats = getPhaseStats(phase);
              const isPinned = state.profile.pinnedPhaseId === phase.id;
              const isCurrent = currentPhase?.id === phase.id;
              const query = deferredSearch.trim().toLowerCase();

              const filteredTopics = phase.topics.filter((t) => {
                if (statusFilter !== 'All') {
                  if (statusFilter === 'In Progress') {
                    if (!isTopicInProgress(t)) return false;
                  } else if (t.status !== statusFilter) {
                    return false;
                  }
                }
                if (tierFilter !== 'All' && (t.tier ?? 'Core') !== tierFilter) return false;
                if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
                if (query) {
                  const hay = `${t.title} ${t.module} ${t.subtopics.join(' ')} ${t.practicalTask}`.toLowerCase();
                  if (!hay.includes(query) && !phase.title.toLowerCase().includes(query)) {
                    return false;
                  }
                }
                return true;
              });

              if (hasActiveFilter && filteredTopics.length === 0) return null;

              const isExpanded = hasActiveFilter ? true : !!expandedPhases[phase.id];
              const phaseDone = stats.total > 0 && stats.completed + stats.skipped === stats.total && stats.completed > 0;
              const phaseActive = isCurrent || isPinned || stats.inProgress > 0;

              const moduleGroups = Array.from(
                filteredTopics.reduce((acc, topic) => {
                  const list = acc.get(topic.module) ?? [];
                  list.push(topic);
                  acc.set(topic.module, list);
                  return acc;
                }, new Map<string, RoadmapTopic[]>()),
              );

              const linkedMilestones = (phase.linkedSopyMilestones ?? [])
                .map((id) => state.sopyMilestones.find((m) => m.id === id))
                .filter((m): m is NonNullable<typeof m> => Boolean(m));

              return (
                <section
                  key={phase.id}
                  className="relative pb-5 border-b border-[var(--border-subtle)] last:border-b-0"
                >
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
                    {phaseDone ? <Check className="w-3 h-3" /> : `P${phase.phaseNumber}`}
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
                            {phase.id === 'phase-legacy'
                              ? phase.title
                              : `Phase ${phase.phaseNumber} — ${phase.title}`}
                          </h2>
                          {isCurrent && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--accent-muted)] text-[var(--accent)] border border-[var(--accent-border)]">
                              Current
                            </span>
                          )}
                          {phase.estimatedDuration && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.04] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                              {phase.estimatedDuration}
                            </span>
                          )}
                          {phase.isOptionalForInitialJob && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                              {phase.id === 'phase-legacy' ? 'Legacy Archive' : 'Post-Intern ML / Scale'}
                            </span>
                          )}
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
                      <div className="w-32">
                        <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-secondary)] mb-1 tabular-nums">
                          <span>
                            {stats.completed}/{stats.total}
                            {stats.skipped > 0 ? ` (+${stats.skipped} skip)` : ''}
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
                        title="Edit phase duration & details"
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
                      {phase.phaseNumber === 3 && (
                        <div className="flex items-start justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[var(--accent)]/10 border border-[var(--accent)]/35 text-xs">
                          <div className="flex items-start gap-2">
                            <Briefcase className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                            <div>
                              <span className="font-medium text-[var(--text-primary)]">
                                Internship Checkpoint:
                              </span>{' '}
                              <span className="text-[var(--text-secondary)]">
                                Start Applied AI / LLM App / Agent internship applications as soon as your Phase 3 SoPY agent demo works—do not wait for Phases 4–8 to finish.
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setReadinessOpen(true)}
                            className="font-mono text-[11px] text-[var(--accent)] hover:underline shrink-0 cursor-pointer"
                          >
                            Checklist →
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3 text-xs border-l-2 border-[var(--border-subtle)] pl-3.5">
                        <div>
                          <div className="text-[10px] font-mono uppercase text-[var(--text-muted)]">
                            Objective &amp; Job Relevance
                          </div>
                          <p className="text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                            {phase.goal}
                          </p>
                          {phase.jobRelevance && (
                            <p className="text-[11px] font-mono text-[var(--accent)] mt-1">
                              Role fit: {phase.jobRelevance}
                            </p>
                          )}
                        </div>
                        <div>
                          <div className="text-[10px] font-mono uppercase text-[var(--text-muted)]">
                            Practical Exercise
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

                      {/* Technologies + Connected SoPY Milestones */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {linkedMilestones.map((ms) => (
                            <button
                              key={ms.id}
                              type="button"
                              onClick={() => navigate({ section: 'sopy', milestoneId: ms.id })}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--accent-muted)] border border-[var(--accent-border)] text-[var(--accent)] text-[11px] font-mono hover:underline cursor-pointer"
                            >
                              <Bot className="w-3 h-3" />
                              SoPY {ms.code}: {ms.title}
                            </button>
                          ))}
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

                      {/* Module-grouped Topics */}
                      {filteredTopics.length === 0 ? (
                        <EmptyState
                          title="No topics match current filters"
                          description="Adjust filters or add a topic to this phase."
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
                                  const unmetPrereqs = topic.prerequisites.filter((pid) => {
                                    const pt = topicMap.get(pid)?.topic.status;
                                    return pt !== 'Completed' && pt !== 'Skipped';
                                  });
                                  const isSkipped = topic.status === 'Skipped';
                                  const isCore = (topic.tier ?? 'Core') === 'Core';
                                  const sopyBadge = topic.linkedSopyMilestoneIds?.[0]?.toUpperCase();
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
                                              : isSkipped
                                              ? 'text-[var(--text-muted)] italic'
                                              : 'text-[var(--text-primary)]'
                                          }`}
                                        >
                                          {topic.title}
                                        </span>
                                        <span
                                          className={`hidden sm:inline-block px-1.5 py-0.5 rounded text-[9px] font-mono border shrink-0 ${
                                            isCore
                                              ? 'border-[var(--accent-border)] text-[var(--accent)] bg-[var(--accent)]/8'
                                              : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                                          }`}
                                        >
                                          {isCore ? 'Core' : 'Optional'}
                                        </span>
                                        {topic.linkedMathTopicIds && topic.linkedMathTopicIds.length > 0 && (
                                          <span
                                            title="Synced with Mathematics Tracker"
                                            className="hidden md:inline-block px-1.5 py-0.5 rounded text-[9px] font-mono border border-white/10 text-[var(--text-secondary)] shrink-0"
                                          >
                                            Math Sync
                                          </span>
                                        )}
                                      </div>

                                      <div className="flex items-center gap-1.5 shrink-0">
                                        {unmetPrereqs.length > 0 && (
                                          <span
                                            title={`${unmetPrereqs.length} prerequisite(s) pending`}
                                            className="text-amber-400"
                                          >
                                            <AlertTriangle className="w-3 h-3" />
                                          </span>
                                        )}
                                        {sopyBadge && (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              navigate({
                                                section: 'sopy',
                                                milestoneId: topic.linkedSopyMilestoneIds?.[0],
                                              });
                                            }}
                                            title={`Linked to SoPY ${sopyBadge}`}
                                            className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[10px] font-mono hover:underline cursor-pointer"
                                          >
                                            {sopyBadge}
                                          </button>
                                        )}
                                        {!hasActiveFilter && topic.isCustom && (
                                          <div
                                            className="hidden sm:flex items-center"
                                            onClick={(e) => e.stopPropagation()}
                                          >
                                            <button
                                              type="button"
                                              onClick={() => moveTopic(phase.id, topic.id, 'up')}
                                              title="Move up"
                                              className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                                            >
                                              <ArrowUp className="w-3 h-3" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => moveTopic(phase.id, topic.id, 'down')}
                                              title="Move down"
                                              className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                                            >
                                              <ArrowDown className="w-3 h-3" />
                                            </button>
                                          </div>
                                        )}
                                        <span className="hidden sm:inline-block text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                                          {topic.estimatedHours}h
                                        </span>
                                        <button
                                          type="button"
                                          title={isSkipped ? 'Unskip topic' : 'Skip (already known)'}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            updateTopic(phase.id, topic.id, {
                                              status: isSkipped ? 'Not Started' : 'Skipped',
                                            });
                                          }}
                                          className={`p-1 rounded border cursor-pointer ${
                                            isSkipped
                                              ? 'bg-white/[0.08] border-[var(--border-strong)] text-[var(--text-primary)]'
                                              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                          }`}
                                        >
                                          <SkipForward className="w-3 h-3" />
                                        </button>
                                        <select
                                          value={isTopicInProgress(topic) ? 'In Progress' : topic.status}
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

        {/* Dedicated Right Topic Inspector */}
        <aside className="hidden lg:flex lg:w-[410px] xl:w-[450px] shrink-0 border-l border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex-col sticky top-14 h-[calc(100vh-3.5rem)]">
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
                  sopyMilestones={state.sopyMilestones}
                  sopyTasks={state.sopyTasks}
                  onUpdate={(patch) =>
                    updateTopic(selectedData.phase.id, selectedData.topic.id, patch)
                  }
                  onJumpTopic={(phaseId, topicId) => {
                    setExpandedPhases((prev) => ({ ...prev, [phaseId]: true }));
                    selectTopic(phaseId, topicId);
                  }}
                  onOpenSopy={(milestoneId) => navigate({ section: 'sopy', milestoneId })}
                  onOpenMath={() => navigate('math')}
                  onAddPlanner={() =>
                    handleAddTopicToPlanner(selectedData.phase, selectedData.topic)
                  }
                  onSchedule={() => openScheduleModal(selectedData.phase, selectedData.topic)}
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
                Click any topic to view prerequisites, linked SoPY tasks, synced Math items, practical tasks, and Planner/Calendar scheduling.
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* Mobile Drawer Inspector */}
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
              sopyMilestones={state.sopyMilestones}
              sopyTasks={state.sopyTasks}
              onUpdate={(patch) =>
                updateTopic(selectedData.phase.id, selectedData.topic.id, patch)
              }
              onJumpTopic={(phaseId, topicId) => {
                setExpandedPhases((prev) => ({ ...prev, [phaseId]: true }));
                selectTopic(phaseId, topicId);
              }}
              onOpenSopy={(milestoneId) => navigate({ section: 'sopy', milestoneId })}
              onOpenMath={() => navigate('math')}
              onAddPlanner={() =>
                handleAddTopicToPlanner(selectedData.phase, selectedData.topic)
              }
              onSchedule={() => openScheduleModal(selectedData.phase, selectedData.topic)}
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

      {/* Evidence-Based Portfolio & Internship Readiness Modal */}
      <Modal
        open={readinessOpen}
        onClose={() => setReadinessOpen(false)}
        title="Internship & Portfolio Evidence Checklist"
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            No fake “job ready %”. Start applying during <strong>Phase 3</strong> once the core SoPY demo is reproducible and verifiable against the criteria below.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {TARGET_AI_ROLES.map((role) => (
              <span
                key={role}
                className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/[0.04] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
              >
                {role}
              </span>
            ))}
          </div>
          <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-xl overflow-hidden bg-[var(--bg-surface)] max-h-80 overflow-y-auto">
            {readinessItems.map((item) => (
              <label
                key={item.id}
                className="flex items-start gap-3 px-3.5 py-2.5 cursor-pointer hover:bg-white/[0.03]"
              >
                <input
                  type="checkbox"
                  checked={item.completed}
                  onChange={() => togglePortfolioReadiness(item.id)}
                  className="mt-0.5 rounded accent-[#c8ff4d] cursor-pointer"
                />
                <div className="min-w-0">
                  <div
                    className={`text-xs font-medium ${
                      item.completed
                        ? 'line-through text-[var(--text-muted)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {item.label}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    {item.description}
                  </div>
                </div>
              </label>
            ))}
          </div>
        </div>
      </Modal>

      {/* Schedule Topic on Calendar Modal */}
      <Modal
        open={!!scheduleTopic}
        onClose={() => setScheduleTopic(null)}
        title="Schedule Study Session on Calendar"
      >
        {scheduleTopic && (
          <form onSubmit={handleConfirmSchedule} className="space-y-3.5">
            <div className="text-xs text-[var(--text-secondary)]">
              Topic:{' '}
              <span className="text-[var(--text-primary)] font-medium">
                Phase {scheduleTopic.phase.phaseNumber} — {scheduleTopic.topic.title}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Start</label>
                <input
                  type="time"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Minutes</label>
                <input
                  type="number"
                  min={15}
                  step={15}
                  value={scheduleMins}
                  onChange={(e) => setScheduleMins(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setScheduleTopic(null)}
                className={btnSecondaryClass}
              >
                Cancel
              </button>
              <button type="submit" className={btnPrimaryClass}>
                Schedule Event
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add Topic Modal */}
      <Modal
        open={!!addTopicPhaseId}
        onClose={() => setAddTopicPhaseId(null)}
        title="Add Roadmap Topic"
      >
        <form onSubmit={handleCreateTopic} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Topic Title</label>
            <input
              type="text"
              required
              value={newTopicTitle}
              onChange={(e) => setNewTopicTitle(e.target.value)}
              placeholder="e.g. Tree-sitter Multi-Language AST Parsing"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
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
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Scope</label>
              <select
                value={newTopicTier}
                onChange={(e) => setNewTopicTier(e.target.value as CurriculumTier)}
                className={`${selectClass} w-full`}
              >
                <option value="Core">Core</option>
                <option value="Optional">Optional</option>
              </select>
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
                min={0.5}
                step={0.5}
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
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Phase Title</label>
              <input
                type="text"
                required
                value={newPhaseTitle}
                onChange={(e) => setNewPhaseTitle(e.target.value)}
                placeholder="e.g. Custom Agent Benchmarks"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Est. Duration</label>
              <input
                type="text"
                value={newPhaseDuration}
                onChange={(e) => setNewPhaseDuration(e.target.value)}
                className={inputClass}
              />
            </div>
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
  sopyMilestones: { id: string; code: string; title: string }[];
  sopyTasks: { id: string; milestoneId: string; title: string; column: string; linkedTopicIds?: string[] }[];
  onUpdate: (patch: Partial<RoadmapTopic>) => void;
  onJumpTopic: (phaseId: string, topicId: string) => void;
  onOpenSopy: (milestoneId?: string) => void;
  onOpenMath: () => void;
  onAddPlanner: () => void;
  onSchedule: () => void;
  onDelete: () => void;
}> = ({
  topic,
  topicMap,
  sopyMilestones,
  sopyTasks,
  onUpdate,
  onJumpTopic,
  onOpenSopy,
  onOpenMath,
  onAddPlanner,
  onSchedule,
  onDelete,
}) => {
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

  const relatedTasks = sopyTasks.filter(
    (t) =>
      topic.linkedSopyTaskIds?.includes(t.id) || t.linkedTopicIds?.includes(topic.id),
  );
  const relatedMilestones = sopyMilestones.filter((m) =>
    topic.linkedSopyMilestoneIds?.includes(m.id),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2">
          <StatusBadge status={topic.status} />
          <PriorityBadge priority={topic.priority} />
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)]">
            {topic.tier ?? 'Core'}
          </span>
        </div>
        <button type="button" onClick={onDelete} className={`${btnDangerClass} py-1 px-2 text-xs`}>
          <Trash2 className="w-3.5 h-3.5" />
          Delete
        </button>
      </div>

      {/* Connected Quick Actions: Planner & Calendar */}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onAddPlanner} className={`${btnSecondaryClass} justify-center text-xs`}>
          <CheckSquare className="w-3.5 h-3.5 text-[var(--accent)]" />
          Add to Daily Planner
        </button>
        <button type="button" onClick={onSchedule} className={`${btnSecondaryClass} justify-center text-xs`}>
          <CalendarDays className="w-3.5 h-3.5 text-[var(--accent)]" />
          Schedule Session
        </button>
      </div>

      {/* Linked Mathematics Note */}
      {topic.linkedMathTopicIds && topic.linkedMathTopicIds.length > 0 && (
        <div className="p-2.5 rounded-lg bg-white/[0.03] border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs">
          <span className="text-[var(--text-secondary)]">
            Completion syncs with Mathematics tracker ({topic.linkedMathTopicIds.length} topic
            {topic.linkedMathTopicIds.length > 1 ? 's' : ''}).
          </span>
          <button
            type="button"
            onClick={onOpenMath}
            className="font-mono text-[var(--accent)] hover:underline shrink-0 cursor-pointer"
          >
            Maths →
          </button>
        </div>
      )}

      {/* Linked SoPY Milestones & Tasks */}
      {(relatedMilestones.length > 0 || relatedTasks.length > 0) && (
        <div className="p-3 rounded-lg bg-amber-500/8 border border-amber-500/25 space-y-2">
          <div className="text-[10px] font-mono uppercase text-amber-300">
            Connected SoPY Engineering
          </div>
          {relatedMilestones.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {relatedMilestones.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onOpenSopy(m.id)}
                  className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[11px] font-mono text-amber-200 hover:underline cursor-pointer"
                >
                  {m.code}: {m.title}
                </button>
              ))}
            </div>
          )}
          {relatedTasks.length > 0 && (
            <div className="space-y-1">
              {relatedTasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onOpenSopy(t.milestoneId)}
                  className="w-full text-left flex items-center justify-between text-xs text-[var(--text-primary)] hover:text-amber-300 cursor-pointer"
                >
                  <span className="truncate">→ {t.title}</span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)] shrink-0 ml-2">
                    {t.column}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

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

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">Status</label>
          <select
            value={isTopicInProgress(topic) ? 'In Progress' : topic.status}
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
          <label className="block text-xs text-[var(--text-secondary)] mb-1">Scope</label>
          <select
            value={topic.tier ?? 'Core'}
            onChange={(e) => onUpdate({ tier: e.target.value as CurriculumTier })}
            className={`${selectClass} w-full text-xs`}
          >
            <option value="Core">Core</option>
            <option value="Optional">Optional</option>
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
          Prerequisites (non-blocking guide)
        </label>
        {topic.prerequisites.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No prerequisites.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {topic.prerequisites.map((pid) => {
              const target = topicMap.get(pid);
              if (!target) return null;
              const done =
                target.topic.status === 'Completed' || target.topic.status === 'Skipped';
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
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Practical Exercise</label>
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
  const [estimatedDuration, setEstimatedDuration] = useState(phase.estimatedDuration ?? '');
  const [goal, setGoal] = useState(phase.goal);
  const [practicalAssignment, setPracticalAssignment] = useState(phase.practicalAssignment);
  const [hardwareNote, setHardwareNote] = useState(phase.hardwareNote ?? '');
  const [techStr, setTechStr] = useState(phase.technologies.join(', '));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      title: title.trim() || phase.title,
      subtitle: subtitle.trim(),
      estimatedDuration: estimatedDuration.trim() || undefined,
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
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <label className="block text-xs text-[var(--text-secondary)] mb-1">Phase Title</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">Est. Duration</label>
          <input
            type="text"
            value={estimatedDuration}
            onChange={(e) => setEstimatedDuration(e.target.value)}
            placeholder="e.g. 2–3 weeks"
            className={inputClass}
          />
        </div>
      </div>
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Subtitle</label>
        <input type="text" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Objective</label>
        <textarea rows={2} value={goal} onChange={(e) => setGoal(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label className="block text-xs text-[var(--text-secondary)] mb-1">Practical Exercise</label>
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
