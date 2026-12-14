import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  Edit3,
  ExternalLink,
  Link2,
  Pin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { RoadmapPhase, RoadmapTopic, TopicPriority, TopicStatus } from '../types';
import { getOverallRoadmapStats, getPhaseStats } from '../utils/metrics';
import { uid } from '../utils/date';
import {
  EmptyState,
  Modal,
  Panel,
  PriorityBadge,
  ProgressBar,
  SectionHeader,
  StatusBadge,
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
  } = useApp();

  const [expandedPhases, setExpandedPhases] = useState<Record<string, boolean>>({ 'phase-1': true });
  const [selectedTopicRef, setSelectedTopicRef] = useState<{ phaseId: string; topicId: string } | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [search, setSearch] = useState('');

  // Add/Edit Modals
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

  // Handle cross-view deep linking (e.g., Continue Learning or Math link)
  useEffect(() => {
    if (focusedPhaseId) {
      setExpandedPhases((prev) => ({ ...prev, [focusedPhaseId]: true }));
      if (focusedTopicId) {
        setSelectedTopicRef({ phaseId: focusedPhaseId, topicId: focusedTopicId });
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
    setAddTopicPhaseId(null);
    setNewTopicTitle('');
    setNewTopicTask('');
  };

  const handleCreatePhase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhaseTitle.trim()) return;
    const nextNum = state.phases.length > 0 ? Math.max(...state.phases.map((p) => p.phaseNumber)) + 1 : 1;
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
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="AI/ML Engineering Roadmap"
        subtitle={`${overall.completed}/${overall.total} topics completed · ${overall.completedHours}h / ${overall.totalHours}h logged across ${state.phases.length} phases`}
        actions={
          <button type="button" onClick={() => setAddPhaseOpen(true)} className={btnSecondaryClass}>
            <Plus className="w-3.5 h-3.5" />
            Add Phase
          </button>
        }
      />

      {/* Filter Toolbar */}
      <Panel className="p-3.5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#687385] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search topics, subtopics, technologies..."
            className={`${inputClass} pl-9`}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={selectClass}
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
            className={selectClass}
            aria-label="Filter by priority"
          >
            <option value="All">Priority: All</option>
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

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
        </div>
      </Panel>

      {/* Timeline of Phases */}
      <div className="space-y-4">
        {state.phases.map((phase) => {
          const stats = getPhaseStats(phase);
          const isPinned = state.profile.pinnedPhaseId === phase.id;
          const query = search.trim().toLowerCase();

          const filteredTopics = phase.topics.filter((t) => {
            if (statusFilter !== 'All' && t.status !== statusFilter) return false;
            if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
            if (query) {
              const hay = `${t.title} ${t.module} ${t.subtopics.join(' ')} ${t.practicalTask}`.toLowerCase();
              if (!hay.includes(query) && !phase.title.toLowerCase().includes(query)) return false;
            }
            return true;
          });

          const hasActiveFilter = statusFilter !== 'All' || priorityFilter !== 'All' || query.length > 0;
          if (hasActiveFilter && filteredTopics.length === 0) return null;

          const isExpanded = hasActiveFilter ? true : !!expandedPhases[phase.id];

          return (
            <Panel key={phase.id} className="overflow-hidden">
              {/* Phase Header */}
              <div className="p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-[#12151b]">
                <button
                  type="button"
                  onClick={() => togglePhase(phase.id)}
                  className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                >
                  <div className="mt-0.5 text-[#9aa4b2]">
                    {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/25">
                        Phase {phase.phaseNumber}
                      </span>
                      {phase.isOptionalForInitialJob && (
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#171b23] text-[#9aa4b2] border border-[#2a3140]">
                          Long-Term Specialization
                        </span>
                      )}
                      {isPinned && (
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/25">
                          Pinned Active
                        </span>
                      )}
                      <h2 className="text-base font-semibold text-[#e6edf3]">{phase.title}</h2>
                    </div>
                    <p className="text-xs text-[#9aa4b2] mt-1">{phase.subtitle}</p>
                  </div>
                </button>

                <div className="flex items-center gap-3 sm:gap-4 shrink-0 pl-7 sm:pl-0">
                  <div className="w-32">
                    <div className="flex items-center justify-between text-xs mb-1 tabular-nums">
                      <span className="text-[#9aa4b2]">
                        {stats.completed}/{stats.total}
                      </span>
                      <span className="font-mono text-[#e6edf3]">{stats.pct}%</span>
                    </div>
                    <ProgressBar value={stats.completed} max={stats.total} />
                  </div>

                  <button
                    type="button"
                    title={isPinned ? 'Unpin active phase' : 'Pin as current focus phase'}
                    onClick={() =>
                      updateProfile({ pinnedPhaseId: isPinned ? undefined : phase.id })
                    }
                    className={`p-1.5 rounded border transition-colors cursor-pointer ${
                      isPinned
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                        : 'bg-[#171b23] border-[#232834] text-[#687385] hover:text-[#e6edf3]'
                    }`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    title="Edit phase details"
                    onClick={() => setEditingPhase(phase)}
                    className="p-1.5 rounded bg-[#171b23] border border-[#232834] text-[#9aa4b2] hover:text-[#e6edf3] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Phase Expanded Content */}
              {isExpanded && (
                <div className="border-t border-[#232834] bg-[#0e1116] p-4 sm:p-5 space-y-4">
                  {/* Phase Overview Strip */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-md bg-[#12151b] border border-[#232834]">
                      <div className="text-[#687385] font-mono uppercase text-[10px] mb-1">Phase Goal</div>
                      <p className="text-[#e6edf3] leading-relaxed">{phase.goal}</p>
                      {phase.technologies.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2.5">
                          {phase.technologies.map((tech) => (
                            <span
                              key={tech}
                              className="px-1.5 py-0.5 rounded bg-[#171b23] border border-[#232834] text-[#9aa4b2] text-[11px]"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="p-3 rounded-md bg-[#12151b] border border-[#232834]">
                      <div className="text-[#687385] font-mono uppercase text-[10px] mb-1">
                        Practical Assignment · {phase.milestoneTitle}
                      </div>
                      <p className="text-[#e6edf3] leading-relaxed">{phase.practicalAssignment}</p>
                    </div>

                    <div className="p-3 rounded-md bg-[#12151b] border border-[#232834]">
                      <div className="text-[#687385] font-mono uppercase text-[10px] mb-1">Completion Criteria</div>
                      <ul className="space-y-1 text-[#9aa4b2] list-disc list-inside">
                        {phase.completionCriteria.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {phase.hardwareNote && (
                    <div className="flex items-start gap-2.5 p-3 rounded-md bg-amber-500/5 border border-amber-500/20 text-xs text-amber-200/90">
                      <Cpu className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <span>{phase.hardwareNote}</span>
                    </div>
                  )}

                  {/* Topics Table / List */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-medium text-[#9aa4b2]">
                      Topics ({filteredTopics.length}) · {stats.completedHours}h / {stats.totalHours}h
                    </span>
                    <button
                      type="button"
                      onClick={() => setAddTopicPhaseId(phase.id)}
                      className={btnSecondaryClass}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Topic
                    </button>
                  </div>

                  {filteredTopics.length === 0 ? (
                    <EmptyState
                      title="No topics in this phase"
                      description="Add a topic to start tracking milestones and hours."
                    />
                  ) : (
                    <div className="divide-y divide-[#232834] border border-[#232834] rounded-md bg-[#12151b]">
                      {filteredTopics.map((topic) => {
                        const unmetPrereqs = topic.prerequisites.filter(
                          (pid) => topicMap.get(pid)?.topic.status !== 'Completed',
                        );
                        const isSelected = selectedTopicRef?.topicId === topic.id;

                        return (
                          <div
                            key={topic.id}
                            className={`p-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between transition-colors ${
                              isSelected ? 'bg-sky-500/5' : 'hover:bg-[#171b23]/60'
                            }`}
                          >
                            <div className="flex items-start gap-3 min-w-0 flex-1">
                              <input
                                type="checkbox"
                                checked={topic.status === 'Completed'}
                                onChange={(e) =>
                                  updateTopic(phase.id, topic.id, {
                                    status: e.target.checked ? 'Completed' : 'Not Started',
                                  })
                                }
                                aria-label={`Mark ${topic.title} completed`}
                                className="mt-1 rounded border-[#2f3646] bg-[#0b0d10] text-sky-400 focus:ring-0 cursor-pointer"
                              />

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedTopicRef({ phaseId: phase.id, topicId: topic.id })}
                                    className={`text-sm font-medium text-left hover:text-sky-400 transition-colors cursor-pointer ${
                                      topic.status === 'Completed'
                                        ? 'line-through text-[#687385]'
                                        : 'text-[#e6edf3]'
                                    }`}
                                  >
                                    {topic.title}
                                  </button>
                                  <PriorityBadge priority={topic.priority} />
                                  <span className="text-[11px] text-[#687385] font-mono">{topic.module}</span>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-[#9aa4b2]">
                                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                    <Clock className="w-3 h-3 text-[#687385]" />
                                    {topic.estimatedHours}h
                                  </span>
                                  {topic.prerequisites.length > 0 && (
                                    <span
                                      className={`inline-flex items-center gap-1 ${
                                        unmetPrereqs.length > 0 ? 'text-amber-300/90' : 'text-emerald-400/90'
                                      }`}
                                    >
                                      {unmetPrereqs.length > 0 && <AlertTriangle className="w-3 h-3" />}
                                      {topic.prerequisites.length} prereq
                                      {unmetPrereqs.length > 0 ? ` (${unmetPrereqs.length} pending)` : ' (met)'}
                                    </span>
                                  )}
                                  {topic.notes && <span className="text-sky-400/80">Has notes</span>}
                                  {topic.resources.length > 0 && (
                                    <span className="text-[#9aa4b2]">{topic.resources.length} link(s)</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0">
                              <select
                                value={topic.status}
                                onChange={(e) =>
                                  updateTopic(phase.id, topic.id, {
                                    status: e.target.value as TopicStatus,
                                  })
                                }
                                aria-label={`Status for ${topic.title}`}
                                className={`${selectClass} text-xs py-1`}
                              >
                                {STATUS_OPTIONS.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>

                              <button
                                type="button"
                                onClick={() => setSelectedTopicRef({ phaseId: phase.id, topicId: topic.id })}
                                className={`${btnSecondaryClass} text-xs py-1 px-2.5`}
                              >
                                Details
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </Panel>
          );
        })}
      </div>

      {/* Topic Detail & Editor Modal */}
      <Modal
        open={!!selectedData}
        onClose={() => setSelectedTopicRef(null)}
        title={selectedData ? `Phase ${selectedData.phase.phaseNumber} · ${selectedData.topic.title}` : ''}
        maxWidth="max-w-2xl"
      >
        {selectedData && (
          <TopicDetailEditor
            phase={selectedData.phase}
            topic={selectedData.topic}
            topicMap={topicMap}
            onUpdate={(patch) => updateTopic(selectedData.phase.id, selectedData.topic.id, patch)}
            onJumpTopic={(phaseId, topicId) => {
              setExpandedPhases((prev) => ({ ...prev, [phaseId]: true }));
              setSelectedTopicRef({ phaseId, topicId });
            }}
            onDelete={() => {
              deleteTopic(selectedData.phase.id, selectedData.topic.id);
              setSelectedTopicRef(null);
            }}
          />
        )}
      </Modal>

      {/* Add Topic Modal */}
      <Modal open={!!addTopicPhaseId} onClose={() => setAddTopicPhaseId(null)} title="Add Roadmap Topic">
        <form onSubmit={handleCreateTopic} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">Topic Title</label>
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
              <label className="block text-xs text-[#9aa4b2] mb-1">Module</label>
              <input
                type="text"
                value={newTopicModule}
                onChange={(e) => setNewTopicModule(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs text-[#9aa4b2] mb-1">Priority</label>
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
              <label className="block text-xs text-[#9aa4b2] mb-1">Est. Hours</label>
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
            <label className="block text-xs text-[#9aa4b2] mb-1">Practical Task</label>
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
            }}
            onCancel={() => setEditingPhase(null)}
          />
        )}
      </Modal>

      {/* Add Phase Modal */}
      <Modal open={addPhaseOpen} onClose={() => setAddPhaseOpen(false)} title="Add Learning Phase">
        <form onSubmit={handleCreatePhase} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">Phase Title</label>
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
            <label className="block text-xs text-[#9aa4b2] mb-1">Subtitle</label>
            <input
              type="text"
              value={newPhaseSubtitle}
              onChange={(e) => setNewPhaseSubtitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">Goal</label>
            <textarea
              rows={2}
              value={newPhaseGoal}
              onChange={(e) => setNewPhaseGoal(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">Practical Assignment</label>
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
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#232834]">
        <div className="flex items-center gap-2">
          <StatusBadge status={topic.status} />
          <PriorityBadge priority={topic.priority} />
        </div>
        <button
          type="button"
          onClick={onDelete}
          className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete Topic
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-[#9aa4b2] mb-1">Title</label>
          <input
            type="text"
            value={topic.title}
            onChange={(e) => onUpdate({ title: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-xs text-[#9aa4b2] mb-1">Module</label>
          <input
            type="text"
            value={topic.module}
            onChange={(e) => onUpdate({ module: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-xs text-[#9aa4b2] mb-1">Status</label>
          <select
            value={topic.status}
            onChange={(e) => onUpdate({ status: e.target.value as TopicStatus })}
            className={`${selectClass} w-full`}
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-[#9aa4b2] mb-1">Priority</label>
          <select
            value={topic.priority}
            onChange={(e) => onUpdate({ priority: e.target.value as TopicPriority })}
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
          <label className="block text-xs text-[#9aa4b2] mb-1">Est. Hours</label>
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

      {/* Prerequisites (never auto-completed) */}
      <div>
        <label className="block text-xs text-[#9aa4b2] mb-1.5">
          Prerequisites (status checked independently — never auto-marked complete)
        </label>
        {topic.prerequisites.length === 0 ? (
          <p className="text-xs text-[#687385]">No prerequisites.</p>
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
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs border cursor-pointer ${
                    done
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                      : 'bg-amber-500/10 border-amber-500/25 text-amber-200'
                  }`}
                >
                  <span>P{target.phase.phaseNumber}: {target.topic.title}</span>
                  <span className="font-mono text-[10px] opacity-80">({target.topic.status})</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Subtopics */}
      <div>
        <label className="block text-xs text-[#9aa4b2] mb-1.5">Subtopics</label>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {topic.subtopics.map((st, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#171b23] border border-[#232834] text-xs text-[#e6edf3]"
            >
              {st}
              <button
                type="button"
                onClick={() =>
                  onUpdate({ subtopics: topic.subtopics.filter((_, i) => i !== idx) })
                }
                className="text-[#687385] hover:text-rose-400 cursor-pointer"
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

      {/* Practical Task */}
      <div>
        <label className="block text-xs text-[#9aa4b2] mb-1">Practical Task</label>
        <textarea
          rows={2}
          value={topic.practicalTask}
          onChange={(e) => onUpdate({ practicalTask: e.target.value })}
          className={inputClass}
        />
      </div>

      {/* Notes */}
      <div>
        <label className="block text-xs text-[#9aa4b2] mb-1">Notes</label>
        <textarea
          rows={4}
          value={topic.notes}
          onChange={(e) => onUpdate({ notes: e.target.value })}
          placeholder="Key takeaways, commands, pitfalls, observations..."
          className={inputClass}
        />
      </div>

      {/* Resource Links */}
      <div>
        <label className="block text-xs text-[#9aa4b2] mb-1.5">Resource Links</label>
        {topic.resources.length > 0 && (
          <div className="space-y-1.5 mb-2.5">
            {topic.resources.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#0b0d10] border border-[#232834] text-xs"
              >
                <a
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sky-400 hover:underline truncate"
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
                  className="text-[#687385] hover:text-rose-400 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
        <form onSubmit={addLink} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          <input
            type="text"
            value={resTitle}
            onChange={(e) => setResTitle(e.target.value)}
            placeholder="Title (optional)"
            className={`${inputClass} sm:col-span-2`}
          />
          <input
            type="url"
            value={resUrl}
            onChange={(e) => setResUrl(e.target.value)}
            placeholder="https://..."
            className={`${inputClass} sm:col-span-2`}
          />
          <button type="submit" className={btnSecondaryClass}>
            Add Link
          </button>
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
        <label className="block text-xs text-[#9aa4b2] mb-1">Phase Title</label>
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label className="block text-xs text-[#9aa4b2] mb-1">Subtitle</label>
        <input type="text" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label className="block text-xs text-[#9aa4b2] mb-1">Goal</label>
        <textarea rows={2} value={goal} onChange={(e) => setGoal(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label className="block text-xs text-[#9aa4b2] mb-1">Practical Assignment</label>
        <textarea
          rows={2}
          value={practicalAssignment}
          onChange={(e) => setPracticalAssignment(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label className="block text-xs text-[#9aa4b2] mb-1">Hardware / Cloud GPU Note</label>
        <textarea
          rows={2}
          value={hardwareNote}
          onChange={(e) => setHardwareNote(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label className="block text-xs text-[#9aa4b2] mb-1">Technologies (comma-separated)</label>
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

