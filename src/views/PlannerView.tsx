import React, { useState } from 'react';
import {
  ArrowRightCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { LearningCategory } from '../types';
import { CATEGORY_COLORS } from '../utils/metrics';
import { addDays, formatShortDate, getTodayStr } from '../utils/date';
import {
  EmptyState,
  Panel,
  ProgressBar,
  SectionHeader,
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
    addStudyLog,
    deleteStudyLog,
  } = useApp();

  const today = getTodayStr();
  const [selectedDate, setSelectedDate] = useState(today);
  const plan = ensureDailyPlan(selectedDate);

  // New Task form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCat, setTaskCat] = useState<LearningCategory>('AI');
  const [taskMins, setTaskMins] = useState(45);

  // Quick Study Log form
  const [logTitle, setLogTitle] = useState('');
  const [logCat, setLogCat] = useState<LearningCategory>('AI');
  const [logMins, setLogMins] = useState(60);

  const completedCount = plan.tasks.filter((t) => t.completed).length;
  const totalCount = plan.tasks.length;
  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const taskMinutesLogged = plan.tasks.reduce(
    (sum, t) => sum + (t.actualMinutes > 0 ? t.actualMinutes : t.completed ? t.estimatedMinutes : 0),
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
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Daily Study Planner"
        subtitle="Plan daily targets, track actual study duration, postpone unfinished tasks, and record notes."
        actions={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDate(addDays(selectedDate, -1))}
              className="p-1.5 rounded bg-[#171b23] border border-[#232834] text-[#9aa4b2] hover:text-[#e6edf3] cursor-pointer"
              aria-label="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value || today)}
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => setSelectedDate(addDays(selectedDate, 1))}
              className="p-1.5 rounded bg-[#171b23] border border-[#232834] text-[#9aa4b2] hover:text-[#e6edf3] cursor-pointer"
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
        }
      />

      {/* Daily Completion Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Panel className="p-4">
          <div className="text-xs text-[#9aa4b2]">Completion Summary ({formatShortDate(selectedDate)})</div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">
            {completedCount} <span className="text-sm font-normal text-[#687385]">/ {totalCount} tasks ({completionPct}%)</span>
          </div>
          <div className="mt-2.5">
            <ProgressBar value={completedCount} max={Math.max(1, totalCount)} accentClass="bg-emerald-400" />
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="flex items-center justify-between text-xs text-[#9aa4b2]">
            <span>Study Duration Logged</span>
            <Clock className="w-3.5 h-3.5 text-[#687385]" />
          </div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">
            {(totalLoggedMinutes / 60).toFixed(1)}h
            <span className="text-sm font-normal text-[#687385]">
              {' '}
              / {(plan.targetMinutes / 60).toFixed(1)}h target
            </span>
          </div>
          <div className="mt-2.5">
            <ProgressBar value={totalLoggedMinutes} max={Math.max(1, plan.targetMinutes)} />
          </div>
        </Panel>

        <Panel className="p-4">
          <label className="block text-xs text-[#9aa4b2] mb-1">Daily Study Target (minutes)</label>
          <input
            type="number"
            min={15}
            step={15}
            value={plan.targetMinutes}
            onChange={(e) =>
              updateDailyPlanMeta(selectedDate, { targetMinutes: Math.max(15, Number(e.target.value) || 60) })
            }
            className={inputClass}
          />
          <p className="text-[11px] text-[#687385] mt-1.5">
            Target adjusts daily goal bars without forcing fixed quotas.
          </p>
        </Panel>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Daily Learning Targets */}
        <Panel className="p-5 lg:col-span-2 space-y-4">
          <h2 className="text-sm font-semibold text-[#e6edf3]">Learning Targets</h2>

          <form onSubmit={handleAddTask} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Add today's learning target (e.g. Phase 1: Asyncio httpx exercise)..."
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
              description="Add your focus tasks above. Unfinished tasks can be postponed to tomorrow anytime."
            />
          ) : (
            <div className="space-y-2">
              {plan.tasks.map((task) => (
                <div
                  key={task.id}
                  className="p-3 rounded-md bg-[#0e1116] border border-[#232834] flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between"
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
                            next && task.actualMinutes === 0 ? task.estimatedMinutes : task.actualMinutes,
                        });
                      }}
                      className="mt-1 rounded border-[#2f3646] bg-[#0b0d10] cursor-pointer"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-medium ${
                            task.completed ? 'line-through text-[#687385]' : 'text-[#e6edf3]'
                          }`}
                        >
                          {task.title}
                        </span>
                        <span className={`text-[11px] px-2 py-0.5 rounded border ${CATEGORY_COLORS[task.category].badge}`}>
                          {task.category}
                        </span>
                        {task.postponedFrom && (
                          <span className="text-[10px] font-mono text-amber-300/90">
                            Postponed from {task.postponedFrom}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 pl-7 sm:pl-0">
                    <label className="inline-flex items-center gap-1 text-xs text-[#9aa4b2]">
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
                        className="w-16 bg-[#0b0d10] border border-[#232834] rounded px-1.5 py-0.5 text-xs text-[#e6edf3] font-mono"
                      />
                      <span className="text-[11px] text-[#687385]">/{task.estimatedMinutes}m</span>
                    </label>

                    {!task.completed && (
                      <button
                        type="button"
                        onClick={() => postponePlannerTask(selectedDate, task.id, addDays(selectedDate, 1))}
                        title="Postpone to next day"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#171b23] border border-[#232834] text-xs text-[#9aa4b2] hover:text-amber-300 cursor-pointer"
                      >
                        <ArrowRightCircle className="w-3.5 h-3.5" />
                        Tomorrow
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => deletePlannerTask(selectedDate, task.id)}
                      className="p-1 text-[#687385] hover:text-rose-400 cursor-pointer"
                      aria-label="Delete task"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        {/* Daily Notes & Standalone Session Logger */}
        <div className="space-y-5">
          <Panel className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#e6edf3]">Daily Notes &amp; Reflection</h2>
            <textarea
              rows={6}
              value={plan.notes}
              onChange={(e) => updateDailyPlanMeta(selectedDate, { notes: e.target.value })}
              placeholder="What clicked today? What blocked you? Next session focus..."
              className={inputClass}
            />
          </Panel>

          <Panel className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#e6edf3]">Quick Study Session Log</h2>
            <form onSubmit={handleAddStudyLog} className="space-y-2.5">
              <input
                type="text"
                value={logTitle}
                onChange={(e) => setLogTitle(e.target.value)}
                placeholder="Session focus (e.g. Solved 2 Binary Search problems)"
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
              <div className="space-y-1.5 pt-2 border-t border-[#232834]">
                {dayStudyLogs.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded bg-[#0e1116] border border-[#232834]"
                  >
                    <span className="truncate text-[#e6edf3]">
                      <span className="font-mono text-sky-400 mr-1.5">{l.durationMinutes}m</span>
                      {l.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteStudyLog(l.id)}
                      className="text-[#687385] hover:text-rose-400 ml-2 cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
};

