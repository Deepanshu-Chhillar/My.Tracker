import React from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  Flame,
  Bot,
  Play,
  Plus,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import {
  CATEGORY_COLORS,
  getCurrentPhase,
  getCurrentStreak,
  getDsaStats,
  getNextRecommendedTopic,
  getOverallRoadmapStats,
  getPhaseStats,
  getSopyStats,
  getWeeklyStudyHours,
} from '../utils/metrics';
import { formatMonthDay, getTodayStr } from '../utils/date';
import {
  EmptyState,
  Panel,
  ProgressBar,
  SectionHeader,
  StatusBadge,
  btnPrimaryClass,
  btnSecondaryClass,
} from '../components/ui';

export const DashboardView: React.FC = () => {
  const { state, navigate, updatePlannerTask } = useApp();
  const today = getTodayStr();

  const overall = getOverallRoadmapStats(state.phases);
  const currentPhase = getCurrentPhase(state);
  const currentPhaseStats = currentPhase ? getPhaseStats(currentPhase) : null;
  const nextRec = getNextRecommendedTopic(state.phases);
  const weeklyHours = getWeeklyStudyHours(state, today);
  const dsaStats = getDsaStats(state);
  const sopyStats = getSopyStats(state);
  const streak = getCurrentStreak(state, today);

  const todayPlan = state.dailyPlans[today];
  const todayTasks = todayPlan?.tasks ?? [];

  const upcomingDeadlines = state.calendarEvents
    .filter((ev) => !ev.completed && ev.date >= today && (ev.kind === 'Task Deadline' || ev.kind === 'Exam Date'))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  const recentlyCompleted = state.phases
    .flatMap((p) => p.topics.map((t) => ({ phase: p, topic: t })))
    .filter((item) => item.topic.status === 'Completed' && item.topic.completedAt)
    .sort((a, b) => (b.topic.completedAt ?? '').localeCompare(a.topic.completedAt ?? ''))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Command Center"
        subtitle={`${state.profile.degree} · Target: ${state.profile.targetRole}`}
        actions={
          <>
            <button type="button" onClick={() => navigate('planner')} className={btnSecondaryClass}>
              <Plus className="w-3.5 h-3.5" />
              Plan Today
            </button>
            {nextRec && (
              <button
                type="button"
                onClick={() =>
                  navigate({
                    section: 'roadmap',
                    phaseId: nextRec.phase.id,
                    topicId: nextRec.topic.id,
                  })
                }
                className={btnPrimaryClass}
              >
                <Play className="w-3.5 h-3.5" />
                Continue Learning
              </button>
            )}
          </>
        }
      />

      {/* Continue Learning Banner */}
      {nextRec && (
        <Panel className="p-4 sm:p-5 border-l-2 border-l-sky-400">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-sky-400 font-mono uppercase tracking-wider">
                <span>Continue Learning · Next Recommended Topic</span>
              </div>
              <h2 className="text-base sm:text-lg font-semibold text-[#e6edf3]">
                Phase {nextRec.phase.phaseNumber}: {nextRec.topic.title}
              </h2>
              <p className="text-xs text-[#9aa4b2]">
                {nextRec.phase.title} · {nextRec.topic.module} · Est. {nextRec.topic.estimatedHours}h ·{' '}
                <span className="text-[#e6edf3]">{nextRec.topic.practicalTask}</span>
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <StatusBadge status={nextRec.topic.status} />
              <button
                type="button"
                onClick={() =>
                  navigate({
                    section: 'roadmap',
                    phaseId: nextRec.phase.id,
                    topicId: nextRec.topic.id,
                  })
                }
                className={btnPrimaryClass}
              >
                Open Topic
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </Panel>
      )}

      {/* Key Metrics Grid — 100% derived from saved state */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3.5">
        <Panel className="p-4">
          <div className="text-xs text-[#9aa4b2] flex items-center justify-between">
            <span>Roadmap Progress</span>
            <span className="font-mono text-sky-400 tabular-nums">{overall.pct}%</span>
          </div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">
            {overall.completed}
            <span className="text-sm font-normal text-[#687385]"> / {overall.total}</span>
          </div>
          <div className="mt-2.5">
            <ProgressBar value={overall.completed} max={overall.total} />
          </div>
          <div className="text-[11px] text-[#687385] mt-2 tabular-nums">
            {overall.completedHours}h / {overall.totalHours}h completed
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-[#9aa4b2] flex items-center justify-between">
            <span>Current Phase</span>
            <span className="font-mono text-[#e6edf3] tabular-nums">
              {currentPhase ? `P${currentPhase.phaseNumber}` : '—'}
            </span>
          </div>
          <div className="text-sm font-semibold text-[#e6edf3] mt-1.5 line-clamp-1">
            {currentPhase ? currentPhase.title : 'All phases complete'}
          </div>
          {currentPhaseStats && (
            <>
              <div className="mt-2.5">
                <ProgressBar value={currentPhaseStats.completed} max={currentPhaseStats.total} />
              </div>
              <div className="text-[11px] text-[#687385] mt-2 tabular-nums">
                {currentPhaseStats.completed} / {currentPhaseStats.total} topics ({currentPhaseStats.pct}%)
              </div>
            </>
          )}
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-[#9aa4b2] flex items-center justify-between">
            <span>Weekly Study</span>
            <Clock className="w-3.5 h-3.5 text-[#687385]" />
          </div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">
            {weeklyHours}h
            <span className="text-sm font-normal text-[#687385]"> / {state.profile.weeklyStudyGoalHours}h</span>
          </div>
          <div className="mt-2.5">
            <ProgressBar value={weeklyHours} max={state.profile.weeklyStudyGoalHours} />
          </div>
          <div className="text-[11px] text-[#687385] mt-2 flex items-center gap-1 tabular-nums">
            <Flame className="w-3 h-3 text-amber-400" />
            <span>{streak} day streak</span>
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-[#9aa4b2] flex items-center justify-between">
            <span>DSA (Striver A2Z)</span>
            <Code2 className="w-3.5 h-3.5 text-[#687385]" />
          </div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">
            {dsaStats.solvedCount}
            <span className="text-sm font-normal text-[#687385]"> / {dsaStats.target}</span>
          </div>
          <div className="mt-2.5">
            <ProgressBar value={dsaStats.solvedCount} max={dsaStats.target} accentClass="bg-emerald-400" />
          </div>
          <div className="text-[11px] text-[#687385] mt-2 tabular-nums">
            E:{dsaStats.byDifficulty.Easy.solved} · M:{dsaStats.byDifficulty.Medium.solved} · H:{dsaStats.byDifficulty.Hard.solved}
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-[#9aa4b2] flex items-center justify-between">
            <span>SoPY Milestones</span>
            <Bot className="w-3.5 h-3.5 text-[#687385]" />
          </div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">
            {sopyStats.completedMilestones}
            <span className="text-sm font-normal text-[#687385]"> / {sopyStats.totalMilestones}</span>
          </div>
          <div className="mt-2.5">
            <ProgressBar value={sopyStats.completedMilestones} max={sopyStats.totalMilestones} />
          </div>
          <div className="text-[11px] text-[#687385] mt-2 truncate">
            Active: {sopyStats.activeMilestone?.code} — {sopyStats.activeMilestone?.title}
          </div>
        </Panel>
      </div>

      {/* Main Split Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Today's Tasks */}
        <Panel className="p-5 lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[#e6edf3]">Today&apos;s Tasks ({formatMonthDay(today)})</h2>
              <p className="text-xs text-[#9aa4b2]">
                {todayTasks.filter((t) => t.completed).length} of {todayTasks.length} completed
              </p>
            </div>
            <button type="button" onClick={() => navigate('planner')} className={btnSecondaryClass}>
              Open Planner
            </button>
          </div>

          {todayTasks.length === 0 ? (
            <EmptyState
              title="No tasks scheduled for today"
              description="Add study targets in the Daily Planner to track your daily execution and study hours."
              action={
                <button type="button" onClick={() => navigate('planner')} className={btnPrimaryClass}>
                  Add Today&apos;s Plan
                </button>
              }
            />
          ) : (
            <div className="space-y-2">
              {todayTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-md bg-[#0e1116] border border-[#232834]"
                >
                  <label className="flex items-center gap-3 min-w-0 cursor-pointer flex-1">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() =>
                        updatePlannerTask(today, task.id, {
                          completed: !task.completed,
                          actualMinutes: !task.completed && task.actualMinutes === 0 ? task.estimatedMinutes : task.actualMinutes,
                        })
                      }
                      className="rounded border-[#2f3646] bg-[#0b0d10] text-sky-400 focus:ring-0"
                    />
                    <span
                      className={`text-sm truncate ${
                        task.completed ? 'line-through text-[#687385]' : 'text-[#e6edf3]'
                      }`}
                    >
                      {task.title}
                    </span>
                  </label>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[11px] px-2 py-0.5 rounded border ${CATEGORY_COLORS[task.category].badge}`}>
                      {task.category}
                    </span>
                    <span className="text-xs font-mono text-[#687385] tabular-nums">{task.estimatedMinutes}m</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        {/* Upcoming Deadlines & Hardware Context */}
        <div className="space-y-5">
          <Panel className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-[#e6edf3]">Upcoming Deadlines</h2>
              <button
                type="button"
                onClick={() => navigate('calendar')}
                className="text-xs text-sky-400 hover:underline cursor-pointer"
              >
                Calendar
              </button>
            </div>

            {upcomingDeadlines.length === 0 ? (
              <EmptyState
                icon={<Calendar className="w-5 h-5" />}
                title="No upcoming deadlines"
                description="Add exam dates or task deadlines on the Calendar to track them here."
              />
            ) : (
              <div className="space-y-2">
                {upcomingDeadlines.map((ev) => (
                  <div
                    key={ev.id}
                    className={`p-2.5 rounded-md bg-[#0e1116] border border-[#232834] border-l-2 ${CATEGORY_COLORS[ev.category].border}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[#e6edf3] truncate">{ev.title}</span>
                      <span className="text-xs font-mono text-[#9aa4b2] shrink-0">
                        {formatMonthDay(ev.date)}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#687385] mt-0.5">
                      {ev.kind} · {ev.category}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel className="p-5">
            <div className="flex items-center gap-2 mb-2.5">
              <Cpu className="w-4 h-4 text-sky-400" />
              <h2 className="text-sm font-semibold text-[#e6edf3]">Hardware Constraint Profile</h2>
            </div>
            <div className="text-xs text-[#9aa4b2] space-y-1 font-mono">
              <div>CPU: {state.profile.hardware.cpu}</div>
              <div>GPU: {state.profile.hardware.gpu}</div>
              <div>RAM: {state.profile.hardware.ram}</div>
            </div>
            <p className="text-xs text-[#687385] mt-2.5 leading-relaxed">
              Local inference targets 1.5B–4B Q4_K_M models via Ollama/llama.cpp. Use cloud GPUs (Colab, Kaggle, RunPod) for QLoRA fine-tuning and vLLM experiments.
            </p>
          </Panel>
        </div>
      </div>

      {/* Recently Completed Topics */}
      <Panel className="p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-[#e6edf3]">Recently Completed Topics</h2>
          <button
            type="button"
            onClick={() => navigate('roadmap')}
            className="text-xs text-sky-400 hover:underline cursor-pointer"
          >
            Explore Roadmap
          </button>
        </div>
        {recentlyCompleted.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="w-5 h-5" />}
            title="No completed topics yet"
            description="Mark topics complete in the Roadmap Explorer as you progress through Phase 1 onward."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {recentlyCompleted.map(({ phase, topic }) => (
              <button
                key={topic.id}
                type="button"
                onClick={() => navigate({ section: 'roadmap', phaseId: phase.id, topicId: topic.id })}
                className="text-left p-3 rounded-md bg-[#0e1116] border border-[#232834] hover:border-[#2f3646] transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-emerald-400">Phase {phase.phaseNumber}</span>
                  <span className="text-[11px] font-mono text-[#687385]">
                    {topic.completedAt ? formatMonthDay(topic.completedAt.slice(0, 10)) : ''}
                  </span>
                </div>
                <div className="text-sm font-medium text-[#e6edf3] mt-1 truncate">{topic.title}</div>
                <div className="text-xs text-[#9aa4b2] mt-0.5 truncate">{topic.module}</div>
              </button>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
};

