import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { LearningCategory } from '../types';
import { CATEGORY_COLORS, getDsaStats, getWeeklyReview } from '../utils/metrics';
import { addDays, formatShortDate, getTodayStr } from '../utils/date';
import {
  EmptyState,
  ProgressBar,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  selectClass,
} from '../components/ui';

const CATEGORIES: LearningCategory[] = ['AI', 'ML', 'DSA', 'Mathematics', 'SoPY'];

export const PlannerView: React.FC = () => {
  const {
    state,
    ensureDailyPlan,
    updateDailyPlanMeta,
    addPlannerTask,
    updatePlannerTask,
    postponePlannerTask,
    deletePlannerTask,
    applyDailyPlanPreset,
    addStudyLog,
    deleteStudyLog,
    updateProfile,
    navigate,
    notify,
  } = useApp();

  const today = getTodayStr();
  const [selectedDate, setSelectedDate] = useState(today);
  const [weeklyOpen, setWeeklyOpen] = useState(false);
  const plan = ensureDailyPlan(selectedDate);
  const weeklyReview = useMemo(() => getWeeklyReview(state, selectedDate), [state, selectedDate]);
  const dsaStats = useMemo(() => getDsaStats(state, selectedDate), [state, selectedDate]);
  const topicPhaseLookup = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of state.phases) {
      for (const t of p.topics) map.set(t.id, p.id);
    }
    return map;
  }, [state.phases]);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskCat, setTaskCat] = useState<LearningCategory>('AI');
  const [taskMins, setTaskMins] = useState(45);

  const [logTitle, setLogTitle] = useState('');
  const [logCat, setLogCat] = useState<LearningCategory>('AI');
  const [logMins, setLogMins] = useState(60);

  const completedCount = plan.tasks.filter((t) => t.completed).length;
  const totalCount = plan.tasks.length;
  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const taskMinutesLogged = plan.tasks.reduce(
    (sum, t) =>
      sum + (t.actualMinutes > 0 ? t.actualMinutes : t.completed ? t.estimatedMinutes : 0),
    0,
  );
  const dayStudyLogs = state.studyLogs.filter((l) => l.date === selectedDate);
  const logMinutes = dayStudyLogs.reduce((sum, l) => sum + l.durationMinutes, 0);
  const totalLoggedMinutes = taskMinutesLogged + logMinutes;

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    addPlannerTask(selectedDate, {
      title: taskTitle.trim(),
      category: taskCat,
      estimatedMinutes: Math.max(5, Number(taskMins) || 30),
      actualMinutes: 0,
      completed: false,
      notes: '',
    });
    setTaskTitle('');
    notify('Added task to daily plan.');
  };

  const handleAddStudyLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logTitle.trim()) return;
    addStudyLog({
      date: selectedDate,
      category: logCat,
      durationMinutes: Math.max(5, Number(logMins) || 30),
      title: logTitle.trim(),
    });
    setLogTitle('');
    notify('Logged study session.');
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Header + Inline Date Navigation */}
      <div className="px-5 sm:px-8 pt-6 pb-5 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]">
        <div className="max-w-[1360px] mx-auto flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-medium tracking-tight text-[var(--text-primary)]">
              Daily Study Planner · {formatShortDate(selectedDate)}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5 tabular-nums">
              {completedCount}/{totalCount} tasks ({completionPct}%) · {(totalLoggedMinutes / 60).toFixed(1)}h / {(plan.targetMinutes / 60).toFixed(1)}h planned
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                applyDailyPlanPreset(selectedDate, 'balanced');
                notify('Added 2.5h balanced block (40m Learn · 65m SoPY · 25m DSA · 20m Revision).');
              }}
              className={btnSecondaryClass}
              title="40m Learning · 65m SoPY · 25m DSA · 20m Revision (editable)"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
              2.5h Balanced Block
            </button>
            <button
              type="button"
              onClick={() => {
                const nextExam = !state.profile.examMode;
                if (nextExam) {
                  applyDailyPlanPreset(selectedDate, 'exam');
                  notify('Exam Mode enabled: lighter 75m preservation schedule added.');
                } else {
                  updateProfile({ examMode: false });
                  notify('Exam Mode turned off.');
                }
              }}
              className={`px-3 py-1.5 rounded-full text-xs border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                state.profile.examMode
                  ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              title="Toggle light college-exam workload without losing roadmap sequence"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              {state.profile.examMode ? 'Exam Mode: On' : 'Exam Mode'}
            </button>
            <button
              type="button"
              onClick={() => setWeeklyOpen((v) => !v)}
              className={`px-3 py-1.5 rounded-full text-xs border cursor-pointer inline-flex items-center gap-1.5 ${
                weeklyOpen
                  ? 'bg-[var(--accent-muted)] border-[var(--accent-border)] text-[var(--accent)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Weekly Review
            </button>
            <button type="button" onClick={() => navigate('calendar')} className={btnSecondaryClass}>
              Calendar
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(addDays(selectedDate, -1))}
              className="p-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value || today)}
              className={`${inputClass} w-auto`}
            />
            <button
              type="button"
              onClick={() => setSelectedDate(addDays(selectedDate, 1))}
              className="p-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label="Next day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => setSelectedDate(today)} className={btnSecondaryClass}>
              Today
            </button>
          </div>
        </div>
      </div>

      {/* Weekly Review Summary (Collapsible, Derived Strictly from Saved State) */}
      {weeklyOpen && (
        <div className="px-5 sm:px-8 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/60">
          <div className="max-w-[1360px] mx-auto space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-mono text-[var(--accent)] uppercase tracking-wider">
                Weekly Review ({weeklyReview.weekStart} → {weeklyReview.weekEnd}) · Actual Saved Work
              </div>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                Zero fabricated hours or artificial completion
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="text-[var(--text-muted)]">Topics Completed</div>
                <div className="text-lg font-mono text-[var(--text-primary)] mt-0.5 tabular-nums">
                  {weeklyReview.topicsCompletedThisWeek.length}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="text-[var(--text-muted)]">SoPY Issues Done</div>
                <div className="text-lg font-mono text-amber-300 mt-0.5 tabular-nums">
                  {weeklyReview.issuesCompletedThisWeek.length}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="text-[var(--text-muted)]">DSA Solved</div>
                <div className="text-lg font-mono text-emerald-400 mt-0.5 tabular-nums">
                  {weeklyReview.dsaSolvedThisWeek.length}/{dsaStats.weeklyTarget}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="text-[var(--text-muted)]">Time Tracked</div>
                <div className="text-lg font-mono text-[var(--accent)] mt-0.5 tabular-nums">
                  {weeklyReview.trackedHours}h
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="text-[var(--text-muted)]">Current Blockers</div>
                <div className="text-lg font-mono text-rose-300 mt-0.5 tabular-nums">
                  {weeklyReview.blockedIssues.length}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
                <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                  Suggested Next Week Priorities
                </div>
                {weeklyReview.nextRec && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate({
                        section: 'roadmap',
                        phaseId: weeklyReview.nextRec!.phase.id,
                        topicId: weeklyReview.nextRec!.topic.id,
                      })
                    }
                    className="block text-left text-[var(--text-primary)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    • Learn P{weeklyReview.nextRec.phase.phaseNumber}: {weeklyReview.nextRec.topic.title}
                  </button>
                )}
                {weeklyReview.nextSopy && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate({
                        section: 'sopy',
                        milestoneId: weeklyReview.nextSopy!.milestone?.id,
                      })
                    }
                    className="block text-left text-[var(--text-primary)] hover:text-amber-300 cursor-pointer"
                  >
                    • Build {weeklyReview.nextSopy.milestone?.code}: {weeklyReview.nextSopy.task.title}
                  </button>
                )}
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
                <div className="font-mono text-[10px] uppercase text-[var(--text-muted)] flex items-center gap-1.5">
                  <AlertTriangle className="w-3 h-3 text-amber-400" />
                  <span>Active SoPY Blockers</span>
                </div>
                {weeklyReview.blockedIssues.length === 0 ? (
                  <p className="text-[var(--text-secondary)]">No dependency-blocked issues right now.</p>
                ) : (
                  weeklyReview.blockedIssues.slice(0, 3).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => navigate({ section: 'sopy', milestoneId: b.milestoneId })}
                      className="block text-left text-[var(--text-secondary)] hover:text-[var(--text-primary)] truncate cursor-pointer"
                    >
                      • Blocked: {b.title}
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Two-Pane Split Body */}
      <div className="flex-1 max-w-[1360px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Targets & Task List */}
        <div className="lg:col-span-8 px-5 sm:px-8 py-6 space-y-5 lg:border-r lg:border-[var(--border-subtle)]">
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-[var(--text-secondary)]">
              <span>Daily Study Progress</span>
              <span className="font-mono tabular-nums">
                {totalLoggedMinutes}m / {plan.targetMinutes}m
              </span>
            </div>
            <ProgressBar value={totalLoggedMinutes} max={Math.max(1, plan.targetMinutes)} />
          </div>

          <form onSubmit={handleAddTask} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Add today’s learning target..."
              className={`${inputClass} sm:col-span-6`}
            />
            <select
              value={taskCat}
              onChange={(e) => setTaskCat(e.target.value as LearningCategory)}
              className={`${selectClass} sm:col-span-2`}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={5}
              step={5}
              value={taskMins}
              onChange={(e) => setTaskMins(Number(e.target.value))}
              className={`${inputClass} sm:col-span-2`}
              title="Estimated minutes"
            />
            <button type="submit" className={`${btnPrimaryClass} sm:col-span-2`}>
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </form>

          {plan.tasks.length === 0 ? (
            <EmptyState
              title="No targets planned for this date"
              description="Add focus targets above. Unfinished items can be postponed to tomorrow anytime."
            />
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
              {plan.tasks.map((task) => (
                <div
                  key={task.id}
                  className="py-3 px-1 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between hover:bg-[var(--bg-surface)]/60 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => {
                        const next = !task.completed;
                        updatePlannerTask(selectedDate, task.id, {
                          completed: next,
                          actualMinutes:
                            next && task.actualMinutes === 0
                              ? task.estimatedMinutes
                              : task.actualMinutes,
                        });
                      }}
                      className="mt-1 rounded border-[var(--border-strong)] bg-[var(--bg-main)] accent-[var(--accent)] cursor-pointer"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-medium ${
                            task.completed
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {task.title}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded border ${CATEGORY_COLORS[task.category].badge}`}
                        >
                          {task.category}
                        </span>
                        {task.linkedTopicId && (
                          <button
                            type="button"
                            onClick={() =>
                              navigate({
                                section: 'roadmap',
                                phaseId: topicPhaseLookup.get(task.linkedTopicId!),
                                topicId: task.linkedTopicId,
                              })
                            }
                            className="text-[10px] font-mono text-[var(--accent)] hover:underline cursor-pointer"
                          >
                            Roadmap →
                          </button>
                        )}
                        {task.linkedSopyTaskId && (
                          <button
                            type="button"
                            onClick={() => navigate('sopy')}
                            className="text-[10px] font-mono text-amber-300 hover:underline cursor-pointer"
                          >
                            SoPY →
                          </button>
                        )}
                        {task.postponedFrom && (
                          <span className="text-[10px] font-mono text-amber-400">
                            Postponed from {task.postponedFrom}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 pl-7 sm:pl-0">
                    <label className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                      <span>Actual:</span>
                      <input
                        type="number"
                        min={0}
                        step={5}
                        value={task.actualMinutes}
                        onChange={(e) =>
                          updatePlannerTask(selectedDate, task.id, {
                            actualMinutes: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-16 bg-[var(--bg-main)] border border-[var(--border-subtle)] rounded px-1.5 py-0.5 text-xs text-[var(--text-primary)] font-mono"
                      />
                      <span className="text-[11px] text-[var(--text-muted)]">
                        /{task.estimatedMinutes}m
                      </span>
                    </label>

                    {!task.completed && (
                      <button
                        type="button"
                        onClick={() => {
                          postponePlannerTask(selectedDate, task.id, addDays(selectedDate, 1));
                          notify('Postponed task to tomorrow.');
                        }}
                        title="Postpone to next day"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:text-amber-400 cursor-pointer"
                      >
                        <ArrowRightCircle className="w-3.5 h-3.5" />
                        Tomorrow
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => deletePlannerTask(selectedDate, task.id)}
                      className="p-1 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                      aria-label="Delete task"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Target Setting, Notes & Session Logger */}
        <div className="lg:col-span-4 px-5 sm:px-7 py-6 space-y-6 bg-[var(--bg-sidebar)]/40">
          <div>
            <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
              Daily Study Target (minutes)
            </label>
            <input
              type="number"
              min={15}
              step={15}
              value={plan.targetMinutes}
              onChange={(e) =>
                updateDailyPlanMeta(selectedDate, {
                  targetMinutes: Math.max(15, Number(e.target.value) || 60),
                })
              }
              className={inputClass}
            />
          </div>

          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2">
            <h2 className="text-xs font-medium text-[var(--text-primary)]">
              Daily Notes &amp; Reflection
            </h2>
            <textarea
              rows={6}
              value={plan.notes}
              onChange={(e) => updateDailyPlanMeta(selectedDate, { notes: e.target.value })}
              placeholder="What clicked today? What blocked you? Next session focus..."
              className={inputClass}
            />
          </div>

          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
            <h2 className="text-xs font-medium text-[var(--text-primary)]">
              Quick Study Session Log
            </h2>
            <form onSubmit={handleAddStudyLog} className="space-y-2">
              <input
                type="text"
                value={logTitle}
                onChange={(e) => setLogTitle(e.target.value)}
                placeholder="Session focus (e.g. Solved 2 Binary Search)"
                className={inputClass}
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={logCat}
                  onChange={(e) => setLogCat(e.target.value as LearningCategory)}
                  className={`${selectClass} w-full`}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={5}
                  step={5}
                  value={logMins}
                  onChange={(e) => setLogMins(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
              <button type="submit" className={`${btnSecondaryClass} w-full`}>
                <Plus className="w-3.5 h-3.5" />
                Log Session
              </button>
            </form>

            {dayStudyLogs.length > 0 && (
              <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] pt-1">
                {dayStudyLogs.map((l) => (
                  <div
                    key={l.id}
                    className="py-2 flex items-center justify-between text-xs gap-2"
                  >
                    <span className="truncate text-[var(--text-primary)]">
                      <span className="font-mono text-[var(--accent)] mr-1.5">
                        {l.durationMinutes}m
                      </span>
                      {l.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteStudyLog(l.id)}
                      className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer shrink-0"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
