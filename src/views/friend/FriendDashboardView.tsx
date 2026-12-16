import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Cloud,
  Flame,
  FolderGit2,
  Map as MapIcon,
  Plus,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import {
  FRIEND_CATEGORY_COLORS,
  getFriendActiveRoadmap,
  getFriendAllRoadmapsStats,
  getFriendCurrentPhase,
  getFriendCurrentStreak,
  getFriendNextRecommendedTopic,
  getFriendProjectStats,
  getFriendResourceStats,
  getFriendWeeklyStudyHours,
  getOverallRoadmapStats,
  getPhaseStats,
} from '../../utils/friendMetrics';
import { formatShortDate, getTodayStr } from '../../utils/date';
import {
  EmptyState,
  Panel,
  ProgressBar,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
} from '../../components/ui';

export const FriendDashboardView: React.FC = () => {
  const {
    friendState,
    setActiveFriendRoadmap,
    ensureFriendDailyPlan,
    addFriendPlannerTask,
    updateFriendPlannerTask,
    addFriendStudyLog,
    navigate,
    notify,
  } = useApp();

  const today = getTodayStr();
  const activeRoadmap = getFriendActiveRoadmap(friendState);
  const allStats = getFriendAllRoadmapsStats(friendState.roadmaps);
  const activeRoadmapStats = getOverallRoadmapStats(activeRoadmap.phases);
  const currentPhase = getFriendCurrentPhase(activeRoadmap);
  const nextRec = getFriendNextRecommendedTopic(friendState.roadmaps, friendState.activeRoadmapId);
  const weeklyHours = getFriendWeeklyStudyHours(friendState, today);
  const streak = getFriendCurrentStreak(friendState, today);
  const projectStats = getFriendProjectStats(friendState);
  const resourceStats = getFriendResourceStats(friendState);

  const todayPlan = ensureFriendDailyPlan(today);
  const [quickTaskTitle, setQuickTaskTitle] = useState('');

  const upcomingEvents = useMemo(
    () =>
      friendState.calendarEvents
        .filter((e) => !e.completed && e.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 5),
    [friendState.calendarEvents, today],
  );

  const recentCompletedTopics = useMemo(() => {
    const items: { roadmapTitle: string; phaseNum: number; title: string; completedAt: string }[] = [];
    for (const r of friendState.roadmaps) {
      for (const p of r.phases) {
        for (const t of p.topics) {
          if (t.status === 'Completed' && t.completedAt) {
            items.push({
              roadmapTitle: r.title,
              phaseNum: p.phaseNumber,
              title: t.title,
              completedAt: t.completedAt,
            });
          }
        }
      }
    }
    return items.sort((a, b) => b.completedAt.localeCompare(a.completedAt)).slice(0, 5);
  }, [friendState.roadmaps]);

  const handleQuickTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTaskTitle.trim()) return;
    addFriendPlannerTask(today, {
      title: quickTaskTitle.trim(),
      category: 'Java',
      estimatedMinutes: 45,
      actualMinutes: 0,
      completed: false,
      notes: '',
    });
    setQuickTaskTitle('');
    notify('Added study target to Friend daily plan.');
  };

  const handleQuickLogHour = () => {
    addFriendStudyLog({
      date: today,
      category: 'Java',
      durationMinutes: 60,
      title: currentPhase ? `${currentPhase.title} study block` : 'Java & Cloud study session',
    });
    notify('Logged +1h to Friend Workspace.');
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Header Banner */}
      <div className="px-5 sm:px-8 pt-6 pb-5 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]">
        <div className="max-w-[1440px] mx-auto flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#60b0d6]/12 border border-[#60b0d6]/30 text-[#60b0d6] font-mono text-[11px] mb-2">
              <Cloud className="w-3 h-3" />
              <span>Friend Workspace · Isolated Java &amp; Cloud Progress</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-[var(--text-primary)]">
              {friendState.profile.name} — {friendState.profile.targetRole}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
              Tracking {friendState.roadmaps.length} independent roadmap
              {friendState.roadmaps.length === 1 ? '' : 's'} ·{' '}
              {friendState.profile.primaryLanguage} core → Spring Boot → {friendState.profile.primaryCloud} &amp; DevOps.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleQuickLogHour} className={btnSecondaryClass}>
              <Clock className="w-3.5 h-3.5" />
              +1h Study Log
            </button>
            {nextRec ? (
              <button
                type="button"
                onClick={() => {
                  setActiveFriendRoadmap(nextRec.roadmap.id);
                  navigate({
                    section: 'friend-roadmap',
                    phaseId: nextRec.phase.id,
                    topicId: nextRec.topic.id,
                  });
                }}
                className={btnPrimaryClass}
              >
                Continue Learning
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('friend-roadmap')}
                className={btnPrimaryClass}
              >
                Open Roadmaps
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 px-5 sm:px-8 py-6 max-w-[1440px] w-full mx-auto space-y-6">
        {/* Compact Telemetry Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Panel className="p-4 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase text-[var(--text-muted)]">
              <span>All Roadmaps</span>
              <MapIcon className="w-3.5 h-3.5 text-[#60b0d6]" />
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-medium text-[var(--text-primary)] tabular-nums">
                {allStats.pct}%
              </span>
              <span className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
                {allStats.completed}/{allStats.total} topics
              </span>
            </div>
            <ProgressBar value={allStats.completed} max={allStats.total} heightClass="h-1" />
          </Panel>

          <Panel className="p-4 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase text-[var(--text-muted)]">
              <span>Weekly Study</span>
              <Clock className="w-3.5 h-3.5 text-[#c8ff4d]" />
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-medium text-[var(--text-primary)] tabular-nums">
                {weeklyHours}h
              </span>
              <span className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
                goal {friendState.profile.weeklyStudyGoalHours}h
              </span>
            </div>
            <ProgressBar
              value={weeklyHours}
              max={friendState.profile.weeklyStudyGoalHours}
              heightClass="h-1"
            />
          </Panel>

          <Panel className="p-4 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase text-[var(--text-muted)]">
              <span>Study Streak</span>
              <Flame className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-medium text-[var(--text-primary)] tabular-nums">
                {streak}d
              </span>
              <span className="text-xs font-mono text-[var(--text-secondary)]">
                {resourceStats.completed}/{resourceStats.total} resources done
              </span>
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">
              Tracked strictly from Friend study activity
            </div>
          </Panel>

          <Panel className="p-4 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase text-[var(--text-muted)]">
              <span>Project Milestones</span>
              <FolderGit2 className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-medium text-[var(--text-primary)] tabular-nums">
                {projectStats.completed}/{projectStats.total}
              </span>
              <span className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
                {projectStats.completedDeliverables}/{projectStats.totalDeliverables} deliverables
              </span>
            </div>
            <ProgressBar
              value={projectStats.completed}
              max={projectStats.total}
              heightClass="h-1"
              tone={projectStats.completed === projectStats.total && projectStats.total > 0 ? 'success' : 'accent'}
            />
          </Panel>
        </div>

        {/* Asymmetric Split: Continue + Today's Tasks (Left 7 cols) | Active Track + Upcoming (Right 5 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            {/* Next Recommended Topic */}
            <Panel className="p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#60b0d6]">
                  Next Recommended Topic
                </span>
                {nextRec && (
                  <span className="text-[11px] font-mono text-[var(--text-muted)]">
                    Phase {nextRec.phase.phaseNumber} · {nextRec.topic.estimatedHours}h est.
                  </span>
                )}
              </div>
              {nextRec ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-medium text-[var(--text-primary)]">
                      {nextRec.topic.title}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                      {nextRec.roadmap.title} → Phase {nextRec.phase.phaseNumber}:{' '}
                      {nextRec.phase.title}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-2 line-clamp-2">
                      Practical task: {nextRec.topic.practicalTask}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFriendRoadmap(nextRec.roadmap.id);
                      navigate({
                        section: 'friend-roadmap',
                        phaseId: nextRec.phase.id,
                        topicId: nextRec.topic.id,
                      });
                    }}
                    className={`${btnPrimaryClass} shrink-0`}
                  >
                    Open Topic
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="text-sm text-emerald-400 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  All topics across current Friend roadmaps are marked Completed! Add a Cloud specialization track next.
                </div>
              )}
            </Panel>

            {/* Today's Priorities */}
            <Panel className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-medium text-[var(--text-primary)]">
                    Today’s Study Targets ({formatShortDate(today)})
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {todayPlan.tasks.filter((t) => t.completed).length}/{todayPlan.tasks.length}{' '}
                    completed · target {Math.round(todayPlan.targetMinutes / 60 * 10) / 10}h
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('friend-planner')}
                  className="text-xs font-mono text-[var(--accent)] hover:underline cursor-pointer"
                >
                  Open Planner →
                </button>
              </div>

              <form onSubmit={handleQuickTask} className="flex gap-2">
                <input
                  type="text"
                  value={quickTaskTitle}
                  onChange={(e) => setQuickTaskTitle(e.target.value)}
                  placeholder="Add today's Java or AWS study task..."
                  className={inputClass}
                />
                <button type="submit" className={btnSecondaryClass}>
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </form>

              {todayPlan.tasks.length === 0 ? (
                <EmptyState
                  title="No targets queued for today"
                  description="Add a quick Java, Spring Boot, or AWS task above or open the Daily Planner."
                />
              ) : (
                <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
                  {todayPlan.tasks.map((task) => {
                    const cat = FRIEND_CATEGORY_COLORS[task.category];
                    return (
                      <div
                        key={task.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-[var(--bg-surface)]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={task.completed}
                            onChange={(e) =>
                              updateFriendPlannerTask(today, task.id, {
                                completed: e.target.checked,
                                actualMinutes:
                                  e.target.checked && task.actualMinutes === 0
                                    ? task.estimatedMinutes
                                    : task.actualMinutes,
                              })
                            }
                            className="rounded accent-[#c8ff4d] cursor-pointer"
                          />
                          <span
                            className={`text-xs sm:text-sm truncate ${
                              task.completed
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {task.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-mono rounded-full border ${cat.badge}`}
                          >
                            {task.category}
                          </span>
                          <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                            {task.estimatedMinutes}m
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Panel>

            {/* All Friend Roadmaps (Supports future Cloud Tracks) */}
            <Panel className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-medium text-[var(--text-primary)]">
                    Active &amp; Future Cloud Roadmaps
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Each track maintains independent phases, topics, and analytics.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('friend-roadmap')}
                  className={btnSecondaryClass}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Cloud Track
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {friendState.roadmaps.map((rm) => {
                  const st = getOverallRoadmapStats(rm.phases);
                  const isActive = rm.id === activeRoadmap.id;
                  return (
                    <button
                      key={rm.id}
                      type="button"
                      onClick={() => {
                        setActiveFriendRoadmap(rm.id);
                        navigate('friend-roadmap');
                      }}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer space-y-2.5 ${
                        isActive
                          ? 'bg-[#60b0d6]/8 border-[#60b0d6]/35'
                          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-white/[0.05] text-[var(--text-secondary)]">
                          {rm.category}
                        </span>
                        <span className="text-xs font-mono text-[#60b0d6] tabular-nums">
                          {st.pct}%
                        </span>
                      </div>
                      <div className="text-xs sm:text-sm font-medium text-[var(--text-primary)] line-clamp-1">
                        {rm.title}
                      </div>
                      <ProgressBar value={st.completed} max={st.total} heightClass="h-1" />
                      <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
                        <span>{rm.phases.length} phases</span>
                        <span>
                          {st.completed}/{st.total} topics
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Panel>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-5 space-y-6">
            {/* Active Roadmap Phase Breakdown */}
            <Panel className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-medium text-[var(--text-primary)]">
                    {activeRoadmap.title}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {activeRoadmapStats.completed}/{activeRoadmapStats.total} topics ·{' '}
                    {activeRoadmapStats.completedHours}h/{activeRoadmapStats.totalHours}h
                  </p>
                </div>
                <span className="font-mono text-xs text-[#60b0d6] tabular-nums">
                  {activeRoadmapStats.pct}%
                </span>
              </div>

              <div className="space-y-2.5">
                {activeRoadmap.phases.map((p) => {
                  const st = getPhaseStats(p);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setActiveFriendRoadmap(activeRoadmap.id);
                        navigate({ section: 'friend-roadmap', phaseId: p.id });
                      }}
                      className="w-full text-left space-y-1 hover:bg-white/[0.03] p-1.5 rounded-lg transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[var(--text-primary)] truncate pr-2">
                          <span className="font-mono text-[#60b0d6] mr-1.5">P{p.phaseNumber}</span>
                          {p.title}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
                          {st.completed}/{st.total}
                        </span>
                      </div>
                      <ProgressBar
                        value={st.completed}
                        max={st.total}
                        heightClass="h-1"
                        tone={st.pct === 100 ? 'success' : 'accent'}
                      />
                    </button>
                  );
                })}
              </div>
            </Panel>

            {/* Upcoming Events */}
            <Panel className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium text-[var(--text-primary)] flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-[#60b0d6]" />
                  Upcoming Schedule
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('friend-calendar')}
                  className="text-xs font-mono text-[var(--accent)] hover:underline cursor-pointer"
                >
                  Calendar →
                </button>
              </div>
              {upcomingEvents.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-2">
                  No upcoming Java/Cloud study sessions or deadlines scheduled.
                </p>
              ) : (
                <div className="space-y-2">
                  {upcomingEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {ev.title}
                        </div>
                        <div className="text-[11px] font-mono text-[var(--text-muted)]">
                          {formatShortDate(ev.date)} · {ev.kind}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono rounded-full border shrink-0 ${
                          FRIEND_CATEGORY_COLORS[ev.category].badge
                        }`}
                      >
                        {ev.category}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Panel>

            {/* Recent Completed & Quick Resources */}
            <Panel className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium text-[var(--text-primary)] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#c8ff4d]" />
                  Recently Completed
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('friend-analytics')}
                  className="text-xs font-mono text-[var(--accent)] hover:underline cursor-pointer"
                >
                  Analytics →
                </button>
              </div>
              {recentCompletedTopics.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-2">
                  No topics completed yet. Start with Phase 1: Introduction to Java (Telusko).
                </p>
              ) : (
                <div className="space-y-2">
                  {recentCompletedTopics.map((item, idx) => (
                    <div
                      key={`${item.title}-${idx}`}
                      className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[var(--border-subtle)] last:border-b-0"
                    >
                      <span className="text-[var(--text-primary)] truncate">
                        <span className="font-mono text-emerald-400 mr-1.5">P{item.phaseNum}</span>
                        {item.title}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--text-muted)] shrink-0">
                        {formatShortDate(item.completedAt.slice(0, 10))}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
};

