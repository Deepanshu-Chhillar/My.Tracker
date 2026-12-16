import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../store/AppContext';
import {
  FRIEND_CATEGORY_COLORS,
  getFriendActiveDatesSet,
  getFriendActiveRoadmap,
  getFriendAllRoadmapsStats,
  getFriendMinutesByDate,
  getFriendProjectStats,
  getFriendCurrentStreak,
  getOverallRoadmapStats,
  getPhaseStats,
} from '../../utils/friendMetrics';
import { addDays, getStartOfWeek, getTodayStr } from '../../utils/date';
import { EmptyState, ProgressBar, SegmentedTabs, btnSecondaryClass } from '../../components/ui';

export const FriendAnalyticsView: React.FC = () => {
  const { friendState, setActiveFriendRoadmap, navigate } = useApp();
  const today = getTodayStr();
  const [hoursRange, setHoursRange] = useState<'weekly' | 'monthly'>('weekly');

  const activeRoadmap = getFriendActiveRoadmap(friendState);
  const allStats = getFriendAllRoadmapsStats(friendState.roadmaps);
  const projectStats = getFriendProjectStats(friendState);
  const activeDates = useMemo(() => getFriendActiveDatesSet(friendState), [friendState]);
  const streak = getFriendCurrentStreak(friendState, today);
  const minutesByDate = useMemo(() => getFriendMinutesByDate(friendState), [friendState]);

  const totalStudyHours = useMemo(() => {
    let mins = 0;
    for (const m of minutesByDate.values()) mins += m;
    return Number((mins / 60).toFixed(1));
  }, [minutesByDate]);

  const phaseData = useMemo(
    () =>
      activeRoadmap.phases.map((p) => {
        const st = getPhaseStats(p);
        return {
          name: `P${p.phaseNumber}`,
          title: p.title,
          pct: st.pct,
          completedHours: st.completedHours,
          remainingHours: Math.max(0, st.totalHours - st.completedHours),
        };
      }),
    [activeRoadmap.phases],
  );

  const weeklyHoursData = useMemo(() => {
    const thisWeekStart = getStartOfWeek(today);
    const rows: { label: string; hours: number }[] = [];
    for (let w = 7; w >= 0; w--) {
      const start = addDays(thisWeekStart, -w * 7);
      const end = addDays(start, 6);
      let mins = 0;
      for (const [d, m] of minutesByDate.entries()) {
        if (d >= start && d <= end) mins += m;
      }
      rows.push({ label: start.slice(5), hours: Number((mins / 60).toFixed(1)) });
    }
    return rows;
  }, [minutesByDate, today]);

  const monthlyHoursData = useMemo(() => {
    const [ty, tm] = today.split('-').map(Number);
    const rows: { label: string; hours: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(ty, tm - 1 - i, 1);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const label = dt.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      let mins = 0;
      for (const [d, m] of minutesByDate.entries()) {
        if (d.startsWith(key)) mins += m;
      }
      rows.push({ label, hours: Number((mins / 60).toFixed(1)) });
    }
    return rows;
  }, [minutesByDate, today]);

  const completedTimelineData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of friendState.roadmaps) {
      for (const p of r.phases) {
        for (const t of p.topics) {
          if (t.status === 'Completed' && t.completedAt) {
            const day = t.completedAt.slice(0, 10);
            counts.set(day, (counts.get(day) ?? 0) + 1);
          }
        }
      }
    }
    const dates = Array.from(counts.keys()).sort();
    let running = 0;
    return dates.map((d) => {
      running += counts.get(d) ?? 0;
      return { date: d.slice(5), cumulative: running };
    });
  }, [friendState.roadmaps]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const log of friendState.studyLogs) {
      map.set(log.category, (map.get(log.category) ?? 0) + log.durationMinutes);
    }
    for (const ev of friendState.calendarEvents) {
      if (ev.completed) {
        map.set(ev.category, (map.get(ev.category) ?? 0) + ev.durationMinutes);
      }
    }
    for (const plan of Object.values(friendState.dailyPlans)) {
      for (const task of plan.tasks) {
        const mins =
          task.actualMinutes > 0
            ? task.actualMinutes
            : task.completed
            ? task.estimatedMinutes
            : 0;
        if (mins > 0) map.set(task.category, (map.get(task.category) ?? 0) + mins);
      }
    }
    return Array.from(map.entries()).map(([category, mins]) => ({
      category,
      hours: Number((mins / 60).toFixed(1)),
      hex:
        FRIEND_CATEGORY_COLORS[category as keyof typeof FRIEND_CATEGORY_COLORS]?.hex ?? '#60b0d6',
    }));
  }, [friendState.studyLogs, friendState.calendarEvents, friendState.dailyPlans]);

  const consistencyDays = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => {
      const d = addDays(today, -(27 - i));
      const mins = minutesByDate.get(d) ?? 0;
      const isActive = activeDates.has(d);
      return { date: d, mins, isActive };
    });
  }, [today, minutesByDate, activeDates]);

  return (
    <div className="flex-1 flex flex-col">
      <div className="px-5 sm:px-8 pt-6 pb-5 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]">
        <div className="max-w-[1440px] mx-auto flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-[11px] font-mono text-[#60b0d6] uppercase tracking-wider mb-1">
              Isolated Friend Analytics · Zero AI/ML Mix
            </div>
            <h1 className="text-xl font-medium tracking-tight text-[var(--text-primary)]">
              Java &amp; Cloud Progress Analytics
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              Derived strictly from Friend Workspace roadmaps, study logs, planner tasks, and project milestones.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('friend-reports')}
            className={btnSecondaryClass}
          >
            Export Progress Report →
          </button>
        </div>
      </div>

      <div className="flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-8 py-6 space-y-8">
        {/* Top Metric Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-surface)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
          <div className="p-4">
            <div className="text-[11px] font-mono uppercase text-[var(--text-muted)]">
              Total Friend Completion
            </div>
            <div className="text-2xl font-medium text-[var(--text-primary)] mt-1 tabular-nums">
              {allStats.pct}%
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
              {allStats.completed}/{allStats.total} topics across {allStats.roadmapCount} roadmap
              {allStats.roadmapCount === 1 ? '' : 's'}
            </div>
          </div>
          <div className="p-4">
            <div className="text-[11px] font-mono uppercase text-[var(--text-muted)]">
              Total Logged Study
            </div>
            <div className="text-2xl font-medium text-[var(--text-primary)] mt-1 tabular-nums">
              {totalStudyHours}h
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
              {allStats.completedHours}h syllabus completed
            </div>
          </div>
          <div className="p-4">
            <div className="text-[11px] font-mono uppercase text-[var(--text-muted)]">
              Project Milestones
            </div>
            <div className="text-2xl font-medium text-[var(--text-primary)] mt-1 tabular-nums">
              {projectStats.completed}/{projectStats.total}
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
              {projectStats.completedDeliverables}/{projectStats.totalDeliverables} deliverables done
            </div>
          </div>
          <div className="p-4">
            <div className="text-[11px] font-mono uppercase text-[var(--text-muted)]">
              Learning Streak
            </div>
            <div className="text-2xl font-medium text-[var(--text-primary)] mt-1 tabular-nums">
              {streak}d
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
              {activeDates.size} active day(s) total
            </div>
          </div>
        </div>

        {/* Roadmaps Breakdown (Scales automatically as Cloud roadmaps are added) */}
        <section className="glass rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-[var(--text-primary)]">
              Roadmap-by-Roadmap Progress
            </h2>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              Click any track to inspect phases
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {friendState.roadmaps.map((rm) => {
              const st = getOverallRoadmapStats(rm.phases);
              const isSelected = rm.id === activeRoadmap.id;
              return (
                <button
                  key={rm.id}
                  type="button"
                  onClick={() => setActiveFriendRoadmap(rm.id)}
                  className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-[#60b0d6]/10 border-[#60b0d6]/45'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-[#60b0d6]">{rm.category}</span>
                    <span className="text-[var(--text-primary)] tabular-nums">{st.pct}%</span>
                  </div>
                  <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                    {rm.title}
                  </div>
                  <ProgressBar value={st.completed} max={st.total} heightClass="h-1" />
                  <div className="text-[11px] font-mono text-[var(--text-muted)]">
                    {st.completed}/{st.total} topics · {st.completedHours}h/{st.totalHours}h
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="glass rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-medium text-[var(--text-primary)]">
                  Phase Completion ({activeRoadmap.title})
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Percentage completed per phase in selected roadmap
                </p>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={phaseData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="name" stroke="#9297A5" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#9297A5" fontSize={11} unit="%" />
                  <Tooltip
                    contentStyle={{
                      background: '#14161B',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="pct" fill="#60b0d6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="glass rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-medium text-[var(--text-primary)]">
                  Friend Study Hours
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Hours logged in Friend Planner, Calendar, and Study Logs
                </p>
              </div>
              <SegmentedTabs
                value={hoursRange}
                onChange={(v) => setHoursRange(v as 'weekly' | 'monthly')}
                items={[
                  { id: 'weekly', label: '8 Weeks' },
                  { id: 'monthly', label: '6 Months' },
                ]}
              />
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={hoursRange === 'weekly' ? weeklyHoursData : monthlyHoursData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="label" stroke="#9297A5" fontSize={11} />
                  <YAxis stroke="#9297A5" fontSize={11} unit="h" />
                  <Tooltip
                    contentStyle={{
                      background: '#14161B',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="hours"
                    stroke="#c8ff4d"
                    fill="#c8ff4d"
                    fillOpacity={0.18}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="glass rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-medium text-[var(--text-primary)]">
              Cumulative Topics Completed Over Time
            </h2>
            {completedTimelineData.length === 0 ? (
              <EmptyState
                title="No topic completions recorded yet"
                description="Mark Java or Cloud topics complete to chart your cumulative learning curve."
              />
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={completedTimelineData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="date" stroke="#9297A5" fontSize={11} />
                    <YAxis stroke="#9297A5" fontSize={11} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        background: '#14161B',
                        border: '1px solid rgba(255,255,255,0.12)',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="cumulative"
                      stroke="#60b0d6"
                      fill="#60b0d6"
                      fillOpacity={0.2}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <section className="glass rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-[var(--text-primary)]">
                28-Day Consistency &amp; Category Breakdown
              </h2>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Last 4 weeks
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {consistencyDays.map((d) => (
                <div
                  key={d.date}
                  title={`${d.date}: ${(d.mins / 60).toFixed(1)}h`}
                  className={`h-8 rounded-md border flex items-center justify-center text-[10px] font-mono ${
                    d.mins >= 90
                      ? 'bg-[#60b0d6]/35 border-[#60b0d6]/60 text-[var(--text-primary)]'
                      : d.isActive
                      ? 'bg-[#60b0d6]/15 border-[#60b0d6]/35 text-[var(--text-secondary)]'
                      : 'bg-white/[0.02] border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  {d.date.slice(8)}
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
              <div className="text-[11px] font-mono uppercase text-[var(--text-muted)]">
                Study Hours by Category
              </div>
              {categoryBreakdown.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  No category study logs yet.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {categoryBreakdown.map((item) => (
                    <div key={item.category} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ background: item.hex }}
                        />
                        {item.category}
                      </span>
                      <span className="font-mono text-[var(--text-primary)] tabular-nums">
                        {item.hours}h
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

