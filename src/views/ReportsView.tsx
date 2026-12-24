import React, { useMemo } from 'react';
import { Copy, Download } from 'lucide-react';
import { useApp } from '../store/AppContext';
import {
  getCurrentPhase,
  getCurrentStreak,
  getDsaStats,
  getOverallRoadmapStats,
  getPhaseStats,
  getSopyStats,
  getWeeklyStudyHours,
} from '../utils/metrics';
import { getTodayStr } from '../utils/date';
import { ProgressBar, btnPrimaryClass, btnSecondaryClass } from '../components/ui';

export const ReportsView: React.FC = () => {
  const { state, notify } = useApp();
  const today = getTodayStr();

  const overall = getOverallRoadmapStats(state.phases);
  const currentPhase = getCurrentPhase(state);
  const weeklyHours = getWeeklyStudyHours(state, today);
  const streak = getCurrentStreak(state, today);
  const dsa = getDsaStats(state, today);
  const sopy = getSopyStats(state);
  const mathDone = state.mathTopics.filter(
    (m) => m.status === 'Completed' || m.status === 'Already Known',
  ).length;
  const readiness = state.portfolioReadiness ?? [];
  const readinessDone = readiness.filter((r) => r.completed).length;

  const markdownReport = useMemo(() => {
    const phaseLines = state.phases
      .map((p) => {
        const st = getPhaseStats(p);
        return `- Phase ${p.phaseNumber} (${p.title}): ${st.completed}/${st.total} completed${
          st.skipped > 0 ? `, ${st.skipped} skipped` : ''
        } (${st.pct}%) · ${st.completedHours}h/${st.totalHours}h`;
      })
      .join('\n');

    const milestoneLines = state.sopyMilestones
      .map((m) => {
        const done = m.checklist.filter((c) => c.completed).length;
        const mTasks = state.sopyTasks.filter((t) => t.milestoneId === m.id);
        const doneTasks = mTasks.filter((t) => t.column === 'Completed').length;
        return `- ${m.code}: ${m.title} (${done}/${m.checklist.length} checks · ${doneTasks}/${mTasks.length} issues)${
          m.isOptionalForRelease ? ' [v2 Optional]' : ''
        }`;
      })
      .join('\n');

    const readinessLines = readiness
      .map((r) => `- [${r.completed ? 'x' : ' '}] ${r.label}`)
      .join('\n');

    return `# AI/ML Engineering & SoPY Progress Report (${today})

## Executive Summary
- **Background:** ${state.profile.degree}
- **Target Role:** ${state.profile.targetRole}
- **Overall Roadmap (Phases 0–8):** ${overall.completed}/${overall.total} completed (${overall.pct}%)${
      overall.skipped > 0 ? ` · ${overall.skipped} skipped` : ''
    } — ${overall.completedHours}h / ${overall.totalHours}h
- **Active Phase:** ${currentPhase ? `Phase ${currentPhase.phaseNumber} — ${currentPhase.title}` : 'Complete'}
- **Weekly Study Time:** ${weeklyHours}h / ${state.profile.weeklyStudyGoalHours}h goal (${streak}d streak)
- **Mathematics Track (Synced):** ${mathDone}/${state.mathTopics.length} covered
- **DSA (Striver A2Z Python):** ${dsa.solvedCount}/${dsa.target} solved (${dsa.solvedThisWeek}/${dsa.weeklyTarget} this week · E:${dsa.byDifficulty.Easy.solved} M:${dsa.byDifficulty.Medium.solved} H:${dsa.byDifficulty.Hard.solved})
- **SoPY Project (v1 Release Core S0–S11):** ${sopy.coreCompletedMilestones}/${sopy.coreMilestonesTotal} core milestones · ${sopy.completedTasks}/${sopy.totalTasks} Kanban issues done
- **Portfolio Evidence Readiness:** ${readinessDone}/${readiness.length} criteria verified

## Roadmap Phases
${phaseLines}

## SoPY Milestones
${milestoneLines}

## Portfolio & Application Readiness Evidence
${readinessLines}
`;
  }, [state, today, overall, currentPhase, weeklyHours, streak, mathDone, dsa, sopy, readiness, readinessDone]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdownReport);
      notify('Copied Markdown report to clipboard.');
    } catch {
      notify('Could not copy to clipboard.', 'error');
    }
  };

  const handleDownload = () => {
    const blob = new Blob([markdownReport], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aiml-progress-report-${today}.md`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Downloaded Markdown progress report.');
  };

  return (
    <div className="flex-1 flex flex-col">
      <div className="px-5 sm:px-8 pt-6 pb-5 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]">
        <div className="max-w-[1360px] mx-auto flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-medium tracking-tight text-[var(--text-primary)]">
              Progress Reports
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              Structured engineering snapshot compiled directly from your saved workspace state.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={handleCopy} className={btnSecondaryClass}>
              <Copy className="w-3.5 h-3.5" />
              Copy Markdown
            </button>
            <button type="button" onClick={handleDownload} className={btnPrimaryClass}>
              <Download className="w-3.5 h-3.5" />
              Export .md
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-[1360px] w-full mx-auto grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
        <div className="px-5 sm:px-8 py-6 space-y-4">
          <h2 className="text-sm font-medium text-[var(--text-primary)]">Phase Breakdown</h2>
          <div className="space-y-3.5">
            {state.phases.map((p) => {
              const st = getPhaseStats(p);
              return (
                <div key={p.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-primary)] truncate pr-2">
                      <span className="font-mono text-[var(--accent)] mr-1.5">P{p.phaseNumber}</span>
                      {p.title}
                    </span>
                    <span className="font-mono text-[var(--text-secondary)] shrink-0 tabular-nums">
                      {st.completed}/{st.total} ({st.pct}%)
                    </span>
                  </div>
                  <ProgressBar
                    value={st.completed}
                    max={st.total}
                    tone={st.pct === 100 ? 'success' : 'accent'}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="px-5 sm:px-8 py-6 space-y-4 bg-[var(--bg-sidebar)]/35">
          <h2 className="text-sm font-medium text-[var(--text-primary)]">Markdown Preview</h2>
          <pre className="p-4 rounded-lg bg-[var(--bg-main)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-secondary)] whitespace-pre-wrap max-h-[540px] overflow-y-auto leading-relaxed">
            {markdownReport}
          </pre>
        </div>
      </div>
    </div>
  );
};
