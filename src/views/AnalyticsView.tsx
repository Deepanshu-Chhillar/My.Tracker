import React, { useMemo } from 'react';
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
import { EmptyState, Panel, ProgressBar, SectionHeader } from '../components/ui';

export const AnalyticsView: React.FC = () => {
  const { state } = useApp();
  const today = getTodayStr();

  const overall = getOverallRoadmapStats(state.phases);
  const dsaStats = getDsaStats(state);
  const sopyStats = getSopyStats(state);
  const activeDates = getActiveDatesSet(state);
  const streak = getCurrentStreak(state, today);
  const minutesByDate = useMemo(() => getMinutesByDate(state), [state]);

  const totalStudyHours = useMemo(() => {
    let mins = 0;
    for (const m of minutesByDate.values()) mins += m;
    return Number((mins / 60).toFixed(1));
  }, [minutesByDate]);

  // Phase-wise completion data
  const phaseData = useMemo(
    () =>
      state.phases.map((p) => {
        const st = getPhaseStats(p);
        return {
          name: `P${p.phaseNumber}`,
          title: p.title,
          pct: st.pct,
          completed: st.completed,
          total: st.total,
        };
      }),
    [state.phases],
  );

  // Weekly learning hours (last 8 weeks)
  const weeklyHoursData = useMemo(() => {
    const thisWeekStart = getStartOfWeek(today);
    const rows: { week: string; hours: number }[] = [];
    for (let w = 7; w >= 0; w--) {
      const start = addDays(thisWeekStart, -w * 7);
      const end = addDays(start, 6);
      let mins = 0;
      for (const [d, m] of minutesByDate.entries()) {
        if (d >= start && d <= end) mins += m;
      }
      rows.push({
        week: start.slice(5),
        hours: Number((mins / 60).toFixed(1)),
      });
    }
    return rows;
  }, [minutesByDate, today]);

  // Monthly learning hours (last 6 months)
  const monthlyHoursData = useMemo(() => {
    const [ty, tm] = today.split('-').map(Number);
    const rows: { month: string; hours: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(ty, tm - 1 - i, 1);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const label = dt.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      let mins = 0;
      for (const [d, m] of minutesByDate.entries()) {
        if (d.startsWith(key)) mins += m;
      }
      rows.push({ month: label, hours: Number((mins / 60).toFixed(1)) });
    }
    return rows;
  }, [minutesByDate, today]);

  // Completed topics over time (cumulative by date)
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
      return { date: d.slice(5), cumulative: running, daily: counts.get(d) ?? 0 };
    });
  }, [state.phases]);

  // Last 28 days consistency grid
  const consistencyDays = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => {
      const d = addDays(today, -(27 - i));
      const mins = minutesByDate.get(d) ?? 0;
      const isActive = activeDates.has(d);
      return { date: d, mins, isActive };
    });
  }, [today, minutesByDate, activeDates]);

  // DSA topic summary (top topics or all 17)
  const dsaTopicData = useMemo(() => {
    const map = new Map<string, { solved: number; total: number }>();
    for (const prob of state.dsaProblems) {
      const cur = map.get(prob.topic) ?? { solved: 0, total: 0 };
      cur.total += 1;
      if (prob.status === 'Solved') cur.solved += 1;
      map.set(prob.topic, cur);
    }
    return Array.from(map.entries()).map(([topic, v]) => ({
      topic: topic.length > 14 ? `${topic.slice(0, 13)}…` : topic,
      solved: v.solved,
      remaining: v.total - v.solved,
    }));
  }, [state.dsaProblems]);

  const tooltipStyle = {
    backgroundColor: '#12151b',
    borderColor: '#2f3646',
    color: '#e6edf3',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Progress Analytics"
        subtitle="Real-time metrics derived exclusively from your saved topics, DSA solves, SoPY tasks, and logged sessions."
      />

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Panel className="p-4">
          <div className="text-xs text-[#9aa4b2]">Overall Roadmap</div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">
            {overall.pct}%
          </div>
          <div className="text-[11px] text-[#687385] mt-1 tabular-nums">
            {overall.completed} / {overall.total} topics
          </div>
        </Panel>
        <Panel className="p-4">
          <div className="text-xs text-[#9aa4b2]">Total Study Logged</div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">
            {totalStudyHours}h
          </div>
          <div className="text-[11px] text-[#687385] mt-1 tabular-nums">
            {activeDates.size} active day(s) · {streak}d streak
          </div>
        </Panel>
        <Panel className="p-4">
          <div className="text-xs text-[#9aa4b2]">DSA Solved</div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">
            {dsaStats.solvedCount}
            <span className="text-sm font-normal text-[#687385]"> / {dsaStats.target}</span>
          </div>
          <div className="text-[11px] text-[#687385] mt-1 tabular-nums">
            {dsaStats.attemptedCount} attempted · {dsaStats.revisionCount} revision due
          </div>
        </Panel>
        <Panel className="p-4">
          <div className="text-xs text-[#9aa4b2]">SoPY Progress</div>
          <div className="text-2xl font-semibold text-[#e6edf3] mt-1 tabular-nums">
            {sopyStats.completedMilestones} / {sopyStats.totalMilestones}
          </div>
          <div className="text-[11px] text-[#687385] mt-1 tabular-nums">
            {sopyStats.completedTasks} / {sopyStats.totalTasks} Kanban tasks done
          </div>
        </Panel>
      </div>

      {/* Phase-wise Progress & Consistency */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Panel className="p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-[#e6edf3] mb-4">Phase-wise Completion (%)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={phaseData}>
                <CartesianGrid stroke="#232834" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" stroke="#687385" fontSize={11} />
                <YAxis stroke="#687385" fontSize={11} domain={[0, 100]} unit="%" />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="pct" name="Completion %" fill="#38bdf8" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel className="p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#e6edf3] mb-1">Learning Consistency (28 Days)</h2>
            <p className="text-xs text-[#9aa4b2] mb-4">
              Tracks days with logged study hours, completed tasks, completed topics, or solved DSA problems.
            </p>
            <div className="grid grid-cols-7 gap-2">
              {consistencyDays.map((d) => (
                <div
                  key={d.date}
                  title={`${d.date}: ${(d.mins / 60).toFixed(1)}h logged`}
                  className={`h-8 rounded border flex items-center justify-center text-[10px] font-mono ${
                    d.mins >= 90
                      ? 'bg-sky-400/35 border-sky-400/60 text-[#e6edf3]'
                      : d.isActive
                      ? 'bg-sky-500/15 border-sky-500/35 text-sky-300'
                      : 'bg-[#0e1116] border-[#232834] text-[#687385]'
                  }`}
                >
                  {d.date.slice(8)}
                </div>
              ))}
            </div>
          </div>
          <div className="pt-4 mt-4 border-t border-[#232834] flex items-center justify-between text-xs text-[#9aa4b2]">
            <span>Active days (28d)</span>
            <span className="font-mono text-[#e6edf3] tabular-nums">
              {consistencyDays.filter((d) => d.isActive).length} / 28
            </span>
          </div>
        </Panel>
      </div>

      {/* Weekly & Monthly Study Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel className="p-5">
          <h2 className="text-sm font-semibold text-[#e6edf3] mb-4">Weekly Learning Hours (Last 8 Weeks)</h2>
          {totalStudyHours === 0 ? (
            <EmptyState
              title="No study hours logged yet"
              description="Log study sessions in Daily Planner or mark Calendar study blocks complete to populate this chart."
            />
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyHoursData}>
                  <CartesianGrid stroke="#232834" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="week" stroke="#687385" fontSize={11} />
                  <YAxis stroke="#687385" fontSize={11} unit="h" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="hours" name="Hours" fill="#38bdf8" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel className="p-5">
          <h2 className="text-sm font-semibold text-[#e6edf3] mb-4">Monthly Learning Hours (Last 6 Months)</h2>
          {totalStudyHours === 0 ? (
            <EmptyState
              title="No monthly history yet"
              description="Monthly totals automatically aggregate from your planner tasks, study logs, and completed calendar sessions."
            />
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyHoursData}>
                  <CartesianGrid stroke="#232834" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" stroke="#687385" fontSize={11} />
                  <YAxis stroke="#687385" fontSize={11} unit="h" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="hours"
                    name="Hours"
                    stroke="#38bdf8"
                    fill="#38bdf8"
                    fillOpacity={0.18}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
      </div>

      {/* Completed Topics Over Time & DSA Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel className="p-5">
          <h2 className="text-sm font-semibold text-[#e6edf3] mb-4">Completed Topics Over Time</h2>
          {completedTimelineData.length === 0 ? (
            <EmptyState
              title="No completed roadmap topics yet"
              description="As you complete topics in the Roadmap Explorer, cumulative progress over time will be charted here."
            />
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={completedTimelineData}>
                  <CartesianGrid stroke="#232834" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" stroke="#687385" fontSize={11} />
                  <YAxis stroke="#687385" fontSize={11} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="cumulative"
                    name="Total Completed"
                    stroke="#34d399"
                    fill="#34d399"
                    fillOpacity={0.15}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel className="p-5">
          <h2 className="text-sm font-semibold text-[#e6edf3] mb-4">DSA Completion by Topic</h2>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {dsaTopicData.map((row) => (
              <div key={row.topic} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-[#e6edf3]">{row.topic}</span>
                  <span className="font-mono text-[#9aa4b2] tabular-nums">
                    {row.solved} / {row.solved + row.remaining}
                  </span>
                </div>
                <ProgressBar
                  value={row.solved}
                  max={row.solved + row.remaining}
                  heightClass="h-1.5"
                  accentClass="bg-emerald-400"
                />
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
};

