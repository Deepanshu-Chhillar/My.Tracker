import React, { useState } from 'react';
import {
  ArrowRightCircle,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { FriendLearningCategory } from '../../types';
import { FRIEND_CATEGORY_COLORS } from '../../utils/friendMetrics';
import { addDays, formatShortDate, getTodayStr } from '../../utils/date';
import {
  EmptyState,
  ProgressBar,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  selectClass,
} from '../../components/ui';

const CATEGORIES: FriendLearningCategory[] = [
  'Java',
  'Spring Boot',
  'AWS & Cloud',
  'DevOps',
  'Linux & Networking',
  'Project',
];

export const FriendPlannerView: React.FC = () => {
  const {
    friendState,
    ensureFriendDailyPlan,
    updateFriendDailyPlanMeta,
    addFriendPlannerTask,
    updateFriendPlannerTask,
    postponeFriendPlannerTask,
    deleteFriendPlannerTask,
    addFriendStudyLog,
    deleteFriendStudyLog,
    navigate,
    notify,
  } = useApp();

  const today = getTodayStr();
  const [selectedDate, setSelectedDate] = useState(today);
  const plan = ensureFriendDailyPlan(selectedDate);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskCat, setTaskCat] = useState<FriendLearningCategory>('Java');
  const [taskMins, setTaskMins] = useState(45);

  const [logTitle, setLogTitle] = useState('');
  const [logCat, setLogCat] = useState<FriendLearningCategory>('Java');
  const [logMins, setLogMins] = useState(60);

  const completedCount = plan.tasks.filter((t) => t.completed).length;
  const totalCount = plan.tasks.length;
  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const taskMinutesLogged = plan.tasks.reduce(
    (sum, t) =>
      sum + (t.actualMinutes > 0 ? t.actualMinutes : t.completed ? t.estimatedMinutes : 0),
    0,
  );
  const dayStudyLogs = friendState.studyLogs.filter((l) => l.date === selectedDate);
  const logMinutes = dayStudyLogs.reduce((sum, l) => sum + l.durationMinutes, 0);
  const totalLoggedMinutes = taskMinutesLogged + logMinutes;

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    addFriendPlannerTask(selectedDate, {
      title: taskTitle.trim(),
      category: taskCat,
      estimatedMinutes: Math.max(5, Number(taskMins) || 30),
      actualMinutes: 0,
      completed: false,
      notes: '',
    });
    setTaskTitle('');
    notify('Added task to Friend daily plan.');
  };

  const handleAddStudyLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logTitle.trim()) return;
    addFriendStudyLog({
      date: selectedDate,
      category: logCat,
      durationMinutes: Math.max(5, Number(logMins) || 30),
      title: logTitle.trim(),
    });
    setLogTitle('');
    notify('Logged Friend study session.');
  };

  return (
    <div className="flex-1 flex flex-col">
      <div className="px-5 sm:px-8 pt-6 pb-5 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]">
        <div className="max-w-[1440px] mx-auto flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-medium tracking-tight text-[var(--text-primary)]">
              Friend Daily Study Planner
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              Plan daily Java/Cloud tasks and log dedicated study hours without affecting personal analytics.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDate(addDays(selectedDate, -1))}
              className={btnSecondaryClass}
              aria-label="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className={`${inputClass} w-auto text-xs py-1.5`}
            />
            <button
              type="button"
              onClick={() => setSelectedDate(addDays(selectedDate, 1))}
              className={btnSecondaryClass}
              aria-label="Next day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(today)}
              className={btnSecondaryClass}
            >
              Today
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Targets & Task Queue */}
        <div className="lg:col-span-7 space-y-5">
          <div className="glass rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-[#60b0d6]">
                  {formatShortDate(selectedDate)}
                </div>
                <h2 className="text-sm font-medium text-[var(--text-primary)]">
                  Target Queue ({completedCount}/{totalCount} · {completionPct}%)
                </h2>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[var(--text-secondary)]">Daily Goal (mins):</span>
                <input
                  type="number"
                  min={15}
                  step={15}
                  value={plan.targetMinutes}
                  onChange={(e) =>
                    updateFriendDailyPlanMeta(selectedDate, {
                      targetMinutes: Math.max(15, Number(e.target.value) || 60),
                    })
                  }
                  className={`${inputClass} w-20 py-1 text-xs`}
                />
              </div>
            </div>

            <ProgressBar value={totalLoggedMinutes} max={plan.targetMinutes} heightClass="h-1.5" />
            <div className="flex justify-between text-[11px] font-mono text-[var(--text-muted)]">
              <span>{totalLoggedMinutes}m completed/logged</span>
              <span>{plan.targetMinutes}m target</span>
            </div>

            <form onSubmit={handleAddTask} className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2">
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Add Java OOP, Spring Boot, or AWS task..."
                className={`${inputClass} sm:col-span-6`}
              />
              <select
                value={taskCat}
                onChange={(e) => setTaskCat(e.target.value as FriendLearningCategory)}
                className={`${selectClass} sm:col-span-3`}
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
                className={`${inputClass} sm:col-span-1 text-center`}
                title="Estimated minutes"
              />
              <button type="submit" className={`${btnPrimaryClass} sm:col-span-2 justify-center`}>
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>

            {plan.tasks.length === 0 ? (
              <EmptyState
                title="No tasks planned for this date"
                description="Queue a Java or Cloud study target above."
              />
            ) : (
              <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-xl overflow-hidden bg-[var(--bg-surface)]">
                {plan.tasks.map((task) => {
                  const cat = FRIEND_CATEGORY_COLORS[task.category];
                  return (
                    <div
                      key={task.id}
                      className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          checked={task.completed}
                          onChange={(e) =>
                            updateFriendPlannerTask(selectedDate, task.id, {
                              completed: e.target.checked,
                              actualMinutes:
                                e.target.checked && task.actualMinutes === 0
                                  ? task.estimatedMinutes
                                  : task.actualMinutes,
                            })
                          }
                          className="rounded accent-[#c8ff4d] cursor-pointer"
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-xs sm:text-sm truncate ${
                              task.completed
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {task.title}
                          </div>
                          {task.postponedFrom && (
                            <div className="text-[10px] font-mono text-amber-400">
                              Moved from {task.postponedFrom}
                            </div>
                          )}
                        </div>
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
                        <button
                          type="button"
                          title="Postpone to tomorrow"
                          onClick={() => {
                            postponeFriendPlannerTask(
                              selectedDate,
                              task.id,
                              addDays(selectedDate, 1),
                            );
                            notify('Postponed task to tomorrow.');
                          }}
                          className="text-[var(--text-muted)] hover:text-amber-400 cursor-pointer"
                        >
                          <ArrowRightCircle className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Delete task"
                          onClick={() => deleteFriendPlannerTask(selectedDate, task.id)}
                          className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Study Session Logger & Daily Reflection */}
        <div className="lg:col-span-5 space-y-5">
          <div className="glass rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-[var(--text-primary)]">
                Log Study Session
              </h2>
              <button
                type="button"
                onClick={() => navigate('friend-analytics')}
                className="text-xs font-mono text-[#60b0d6] hover:underline cursor-pointer"
              >
                View Analytics →
              </button>
            </div>

            <form onSubmit={handleAddStudyLog} className="space-y-3">
              <input
                type="text"
                value={logTitle}
                onChange={(e) => setLogTitle(e.target.value)}
                placeholder="What was studied? (e.g. Telusko loops + arrays)"
                className={inputClass}
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={logCat}
                  onChange={(e) => setLogCat(e.target.value as FriendLearningCategory)}
                  className={selectClass}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={5}
                    step={5}
                    value={logMins}
                    onChange={(e) => setLogMins(Number(e.target.value))}
                    className={inputClass}
                    placeholder="Minutes"
                  />
                  <button type="submit" className={btnPrimaryClass}>
                    Log
                  </button>
                </div>
              </div>
            </form>

            {dayStudyLogs.length > 0 && (
              <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-surface)]">
                {dayStudyLogs.map((log) => (
                  <div
                    key={log.id}
                    className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="text-[var(--text-primary)] truncate">{log.title}</div>
                      <div className="text-[10px] font-mono text-[var(--text-muted)]">
                        {log.category} · {log.durationMinutes}m
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteFriendStudyLog(log.id)}
                      className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass rounded-xl p-5 space-y-2.5">
            <h2 className="text-sm font-medium text-[var(--text-primary)]">Daily Study Notes</h2>
            <textarea
              rows={5}
              value={plan.notes}
              onChange={(e) => updateFriendDailyPlanMeta(selectedDate, { notes: e.target.value })}
              placeholder="Reflections, blockers, Java OOP questions, AWS commands..."
              className={inputClass}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

