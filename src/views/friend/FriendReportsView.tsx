import React, { useMemo } from 'react';
import { Copy, Download } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import {
  getFriendActiveRoadmap,
  getFriendAllRoadmapsStats,
  getFriendCurrentPhase,
  getFriendCurrentStreak,
  getFriendProjectStats,
  getFriendResourceStats,
  getFriendWeeklyStudyHours,
  getOverallRoadmapStats,
  getPhaseStats,
} from '../../utils/friendMetrics';
import { getTodayStr } from '../../utils/date';
import { ProgressBar, btnPrimaryClass, btnSecondaryClass } from '../../components/ui';

export const FriendReportsView: React.FC = () => {
  const { friendState, notify } = useApp();
  const today = getTodayStr();

  const activeRoadmap = getFriendActiveRoadmap(friendState);
  const allStats = getFriendAllRoadmapsStats(friendState.roadmaps);
  const currentPhase = getFriendCurrentPhase(activeRoadmap);
  const weeklyHours = getFriendWeeklyStudyHours(friendState, today);
  const streak = getFriendCurrentStreak(friendState, today);
  const projectStats = getFriendProjectStats(friendState);
  const resourceStats = getFriendResourceStats(friendState);

  const markdownReport = useMemo(() => {
    const roadmapSections = friendState.roadmaps
      .map((rm) => {
        const rmStats = getOverallRoadmapStats(rm.phases);
        const phaseLines = rm.phases
          .map((p) => {
            const st = getPhaseStats(p);
            return `  - Phase ${p.phaseNumber} (${p.title}): ${st.completed}/${st.total} topics (${st.pct}%) · ${st.completedHours}h/${st.totalHours}h`;
          })
          .join('\n');
        return `### ${rm.title} (${rmStats.completed}/${rmStats.total} · ${rmStats.pct}%)\n${phaseLines}`;
      })
      .join('\n\n');

    const projectLines = friendState.projects
      .map((proj) => {
        const done = proj.deliverables.filter((d) => d.completed).length;
        return `- #${proj.order} ${proj.title}: **${proj.status}** (${done}/${proj.deliverables.length} deliverables)${
          proj.githubUrl ? ` · [GitHub](${proj.githubUrl})` : ''
        }`;
      })
      .join('\n');

    return `# Java & Cloud Career Progress Report (${today})

## Executive Summary (${friendState.profile.name})
- **Target Role:** ${friendState.profile.targetRole} (${friendState.profile.primaryLanguage} + ${friendState.profile.primaryCloud})
- **Overall Roadmaps Progress:** ${allStats.completed}/${allStats.total} topics (${allStats.pct}%) across ${allStats.roadmapCount} roadmap(s)
- **Active Phase (${activeRoadmap.title}):** ${currentPhase ? `Phase ${currentPhase.phaseNumber} — ${currentPhase.title}` : 'Complete'}
- **Weekly Study Time:** ${weeklyHours}h / ${friendState.profile.weeklyStudyGoalHours}h goal (${streak}d streak)
- **Project Milestones:** ${projectStats.completed}/${projectStats.total} completed (${projectStats.completedDeliverables}/${projectStats.totalDeliverables} deliverables)
- **Resources Completed:** ${resourceStats.completed}/${resourceStats.total}

## Roadmaps Breakdown
${roadmapSections}

## Project Milestones
${projectLines}
`;
  }, [
    friendState,
    today,
    allStats,
    activeRoadmap.title,
    currentPhase,
    weeklyHours,
    streak,
    projectStats,
    resourceStats,
  ]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdownReport);
      notify('Copied Friend Markdown report to clipboard.');
    } catch {
      notify('Could not copy to clipboard.', 'error');
    }
  };

  const handleDownload = () => {
    const blob = new Blob([markdownReport], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `friend-java-cloud-report-${today}.md`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Downloaded Friend Markdown report.');
  };

  return (
    <div className="flex-1 flex flex-col">
      <div className="px-5 sm:px-8 pt-6 pb-5 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]">
        <div className="max-w-[1360px] mx-auto flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-medium tracking-tight text-[var(--text-primary)]">
              Friend Progress Reports
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              Snapshot compiled strictly from Friend Workspace Java, Cloud, Project, and study logs.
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
          <h2 className="text-sm font-medium text-[var(--text-primary)]">
            Active Track Breakdown ({activeRoadmap.title})
          </h2>
          <div className="space-y-3.5">
            {activeRoadmap.phases.map((p) => {
              const st = getPhaseStats(p);
              return (
                <div key={p.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-primary)] truncate pr-2">
                      <span className="font-mono text-[#60b0d6] mr-1.5">P{p.phaseNumber}</span>
                      {p.title}
                    </span>
                    <span className="font-mono text-[var(--text-muted)] tabular-nums shrink-0">
                      {st.completed}/{st.total} ({st.pct}%)
                    </span>
                  </div>
                  <ProgressBar value={st.completed} max={st.total} heightClass="h-1" />
                </div>
              );
            })}
          </div>
        </div>

        <div className="px-5 sm:px-8 py-6 space-y-3">
          <h2 className="text-sm font-medium text-[var(--text-primary)]">Markdown Preview</h2>
          <pre className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-secondary)] whitespace-pre-wrap overflow-x-auto max-h-[600px]">
            {markdownReport}
          </pre>
        </div>
      </div>
    </div>
  );
};

