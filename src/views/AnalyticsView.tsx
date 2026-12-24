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
import { useApp } from '../store/AppContext';
import {
  getActiveDatesSet,
  getCurrentStreak,
  getDsaStats,
  getMinutesByDate,
  getOverallRoadmapStats,
  getPhaseStats,
  getSopyStats,
} from '../utils/metrics';
import { addDays, getStartOfWeek, getTodayStr } from '../utils/date';
import { EmptyState, ProgressBar, SegmentedTabs, btnSecondaryClass } from '../components/ui';

export const AnalyticsView: React.FC = () => {
  const { state, navigate } = useApp();
  const today = getTodayStr();
  const [hoursRange, setHoursRange] = useState<'weekly' | 'monthly'>('weekly');

  const overall = getOverallRoadmapStats(state.phases);
  const dsaStats = getDsaStats(state, today);
  const sopyStats = getSopyStats(state);
  const activeDates = getActiveDatesSet(state);
  const streak = getCurrentStreak(state, today);
  const minutesByDate = useMemo(() => getMinutesByDate(state), [state]);
  const mathDone = state.mathTopics.filter(
    (m) => m.status === 'Completed' || m.status === 'Already Known',
  ).length;
  const readinessDone = (state.portfolioReadiness ?? []).filter((r) => r.completed).length;
  const readinessTotal = (state.portfolioReadiness ?? []).length;
  const blockedIssuesCount = state.sopyTasks.filter((t) => {
    if (t.column === 'Completed') return false;
    return (t.dependencies ?? []).some(
      (did) => state.sopyTasks.find((x) => x.id === did)?.column !== 'Completed',
    );
  }).length;

  const totalStudyHours = useMemo(() => {
    let mins = 0;
    for (const m of minutesByDate.values()) mins += m;
    return Number((mins / 60).toFixed(1));
  }, [minutesByDate]);

  const phaseData = useMemo(
    () =>
      state.phases.map((p) => {
        const st = getPhaseStats(p);
        return {
          name: `P${p.phaseNumber}`,
          title: p.title,
          pct: st.pct,
          completedHours: st.completedHours,
          remainingHours: Math.max(0, st.totalHours - st.completedHours),
        };
      }),
    [state.phases],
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
    for (const p of state.phases) {
      for (const t of p.topics) {
        if (t.status === 'Completed' && t.completedAt) {
          const day = t.completedAt.slice(0, 10);
          counts.set(day, (counts.get(day) ?? 0) + 1);
        }
      }
    }
    const dates = Array.from(counts.keys()).sort();
    let running = 0;
    return dates.map((d) => {
      running += counts.get(d) ?? 0;
      return { date: d.slice(5), cumulative: running };
    });
  }, [state.phases]);

  const consistencyDays = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => {
      const d = addDays(today, -(27 - i));
      const mins = minutesByDate.get(d) ?? 0;
      const isActive = activeDates.has(d);
      return { date: d, mins, isActive };
    });
  }, [today, minutesByDate, activeDates]);

  const dsaTopicData = useMemo(() => {
    const map = new Map<string, { solved: number; total: number }>();
    for (const prob of state.dsaProblems) {
      const cur = map.get(prob.topic) ?? { solved: 0, total: 0 };
      cur.total += 1;
      if (prob.status === 'Solved') cur.solved += 1;
      map.set(prob.topic, cur);
    }
    return Array.from(map.entries()).map(([topic, v]) => ({
      topic: topic.length > 18 ? `${topic.slice(0, 17)}…` : topic,
      solved: v.solved,
      total: v.total,
    }));
  }, [state.dsaProblems]);

  const tooltipStyle = {
    backgroundColor: 'var(--bg-surface)',
    borderColor: 'var(--border-strong)',
    color: 'var(--text-primary)',
    fontSize: '12px',
    borderRadius: '8px',
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Telemetry Header + Inline Metrics */}
      <div className="px-5 sm:px-8 pt-6 pb-5 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]">
        <div className="max-w-[1360px] mx-auto flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-medium tracking-tight text-[var(--text-primary)]">
              Learning &amp; Engineering Telemetry
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              Live data visualizations derived from saved topics, DSA problems, SoPY tasks, and study sessions.
            </p>
          </div>
          <button type="button" onClick={() => navigate('reports')} className={btnSecondaryClass}>
            Export Markdown Report
          </button>
        </div>

        {/* Inline Tabular Telemetry Bar (strictly My Workspace — zero Friend data, zero double counting) */}
        <div className="max-w-[1360px] mx-auto mt-5 pt-4 border-t border-[var(--border-subtle)]/70 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
          <div>
            <div className="text-[var(--text-muted)]">AI/ML Curriculum</div>
            <div className="text-lg font-mono font-medium text-[var(--text-primary)] mt-0.5 tabular-nums">
              {overall.pct}%{' '}
              <span className="text-[11px] text-[var(--text-muted)]">
                ({overall.completed}/{overall.total}
                {overall.skipped > 0 ? `, +${overall.skipped} skip` : ''})
              </span>
            </div>
          </div>
          <div>
            <div className="text-[var(--text-muted)]">SoPY Engineering (v1)</div>
            <div className="text-lg font-mono font-medium text-amber-300 mt-0.5 tabular-nums">
              {sopyStats.coreCompletedMilestones}/{sopyStats.coreMilestonesTotal}{' '}
              <span className="text-[11px] text-[var(--text-muted)]">
                ({sopyStats.completedTasks}/{sopyStats.totalTasks} issues)
              </span>
            </div>
          </div>
          <div>
            <div className="text-[var(--text-muted)]">DSA Pace (Python)</div>
            <div className="text-lg font-mono font-medium text-emerald-400 mt-0.5 tabular-nums">
              {dsaStats.solvedCount}{' '}
              <span className="text-[11px] text-[var(--text-muted)]">
                ({dsaStats.solvedThisWeek}/{dsaStats.weeklyTarget} wk)
              </span>
            </div>
          </div>
          <div>
            <div className="text-[var(--text-muted)]">Maths (Synced)</div>
            <div className="text-lg font-mono font-medium text-[var(--text-primary)] mt-0.5 tabular-nums">
              {mathDone}/{state.mathTopics.length}
            </div>
          </div>
          <div>
            <div className="text-[var(--text-muted)]">Study Logged</div>
            <div className="text-lg font-mono font-medium text-[var(--accent)] mt-0.5 tabular-nums">
              {totalStudyHours}h{' '}
              <span className="text-[11px] text-[var(--text-muted)]">({streak}d streak)</span>
            </div>
          </div>
          <div>
            <div className="text-[var(--text-muted)]">Portfolio Evidence</div>
            <div className="text-lg font-mono font-medium text-[var(--text-primary)] mt-0.5 tabular-nums">
              {readinessDone}/{readinessTotal}{' '}
              <span className="text-[11px] text-[var(--text-muted)]">
                ({blockedIssuesCount} blocked)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Visualization Canvas */}
      <div className="max-w-[1360px] w-full mx-auto divide-y divide-[var(--border-subtle)]">
        {/* Hero Chart: Full-Width Phase Completion & Effort Comparison */}
        <section className="px-5 sm:px-8 py-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-sm font-medium text-[var(--text-primary)]">
                AI/ML Phase Progress &amp; Workload Distribution
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Completion percentage across Phases 0–8 (separate from linked SoPY issues—never double counted)
              </p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={phaseData}>
                <CartesianGrid stroke="#2b2e38" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" stroke="#9297a5" fontSize={11} />
                <YAxis stroke="#9297a5" fontSize={11} domain={[0, 100]} unit="%" />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="pct" name="Completion %" fill="#c8ff4d" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 2-Col Split: Study Hours & Topic Completions Over Time */}
        <section className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
          <div className="px-5 sm:px-8 py-7 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-medium text-[var(--text-primary)]">Study Time Trend</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Aggregated from planner logs &amp; completed calendar blocks
                </p>
              </div>
              <SegmentedTabs
                value={hoursRange}
                onChange={(v) => setHoursRange(v as typeof hoursRange)}
                items={[
                  { id: 'weekly', label: '8W' },
                  { id: 'monthly', label: '6M' },
                ]}
              />
            </div>

            {totalStudyHours === 0 ? (
              <EmptyState
                title="No study sessions logged yet"
                description="Log study time in Daily Planner or complete Calendar study sessions to populate this trend."
              />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  {hoursRange === 'weekly' ? (
                    <BarChart data={weeklyHoursData}>
                      <CartesianGrid stroke="#2b2e38" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" stroke="#9297a5" fontSize={11} />
                      <YAxis stroke="#9297a5" fontSize={11} unit="h" />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="hours" name="Hours" fill="#c8ff4d" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  ) : (
                    <AreaChart data={monthlyHoursData}>
                      <CartesianGrid stroke="#2b2e38" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" stroke="#9297a5" fontSize={11} />
                      <YAxis stroke="#9297a5" fontSize={11} unit="h" />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Area
                        type="monotone"
                        dataKey="hours"
                        name="Hours"
                        stroke="#c8ff4d"
                        fill="#c8ff4d"
                        fillOpacity={0.18}
                      />
                    </AreaChart>
                  )}
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="px-5 sm:px-8 py-7 space-y-4">
            <div>
              <h2 className="text-sm font-medium text-[var(--text-primary)]">
                Cumulative Topic Completions
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Growth of completed roadmap topics over time
              </p>
            </div>
            {completedTimelineData.length === 0 ? (
              <EmptyState
                title="No topic completions yet"
                description="Mark topics complete in the AI/ML Roadmap to track velocity over time."
              />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={completedTimelineData}>
                    <CartesianGrid stroke="#2b2e38" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" stroke="#9297a5" fontSize={11} />
                    <YAxis stroke="#9297a5" fontSize={11} allowDecimals={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Area
                      type="monotone"
                      dataKey="cumulative"
                      name="Completed Topics"
                      stroke="#60b0d6"
                      fill="#60b0d6"
                      fillOpacity={0.18}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </section>

        {/* 2-Col Split: 28-Day Activity Matrix & DSA Topic Mastery */}
        <section className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
          <div className="lg:col-span-5 px-5 sm:px-8 py-7 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-medium text-[var(--text-primary)]">
                  28-Day Consistency Matrix
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {consistencyDays.filter((d) => d.isActive).length} active day(s) in the last 4 weeks
                </p>
              </div>
              <span className="text-xs font-mono text-amber-400 tabular-nums">{streak}d streak</span>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {consistencyDays.map((d) => (
                <div
                  key={d.date}
                  title={`${d.date}: ${(d.mins / 60).toFixed(1)}h logged`}
                  className={`h-9 rounded-md border flex items-center justify-center text-[10px] font-mono ${
                    d.mins >= 90
                      ? 'bg-[#c8ff4d]/35 border-[#c8ff4d]/60 text-[var(--text-primary)]'
                      : d.isActive
                      ? 'bg-[#c8ff4d]/15 border-[#c8ff4d]/35 text-[#c8ff4d]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  {d.date.slice(8)}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 px-5 sm:px-8 py-7 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-medium text-[var(--text-primary)]">
                  DSA Topic Completion (Striver A2Z)
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Solved vs total problems across all 17 topics
                </p>
              </div>
              <span className="text-xs font-mono text-emerald-400 tabular-nums">
                {dsaStats.solvedCount}/{dsaStats.target} target
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
              {dsaTopicData.map((row) => (
                <div key={row.topic} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--text-primary)] truncate pr-2">{row.topic}</span>
                    <span className="font-mono text-[var(--text-secondary)] tabular-nums shrink-0">
                      {row.solved}/{row.total}
                    </span>
                  </div>
                  <ProgressBar
                    value={row.solved}
                    max={row.total}
                    heightClass="h-1"
                    tone="success"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
