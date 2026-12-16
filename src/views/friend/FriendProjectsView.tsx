import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { FriendProjectMilestone, FriendProjectStatus } from '../../types';
import { getFriendProjectStats } from '../../utils/friendMetrics';
import { JAVA_CLOUD_ROADMAP_ID } from '../../data/friendCloudData';
import {
  EmptyState,
  Modal,
  Panel,
  ProgressBar,
  btnDangerClass,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  selectClass,
} from '../../components/ui';

const PROJECT_STATUSES: FriendProjectStatus[] = ['Not Started', 'In Progress', 'Completed'];

export const FriendProjectsView: React.FC = () => {
  const {
    friendState,
    updateFriendProject,
    toggleFriendProjectDeliverable,
    addFriendProject,
    deleteFriendProject,
    notify,
  } = useApp();

  const stats = getFriendProjectStats(friendState);
  const [statusFilter, setStatusFilter] = useState<'All' | FriendProjectStatus>('All');
  const [selectedId, setSelectedId] = useState<string>(friendState.projects[0]?.id ?? '');
  const [addOpen, setAddOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newTech, setNewTech] = useState('Java 21, Spring Boot, AWS');

  const filtered = friendState.projects.filter(
    (p) => statusFilter === 'All' || p.status === statusFilter,
  );
  const selectedProject: FriendProjectMilestone | null =
    friendState.projects.find((p) => p.id === selectedId) ?? filtered[0] ?? null;

  const handleAddProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addFriendProject({
      title: newTitle.trim(),
      description: newDesc.trim() || 'Custom portfolio engineering project.',
      roadmapId: friendState.activeRoadmapId || JAVA_CLOUD_ROADMAP_ID,
      techStack: newTech
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      status: 'Not Started',
      githubUrl: '',
      documentationUrl: '',
      notes: '',
      deliverables: [
        { id: `d-${Date.now()}-1`, text: 'Core implementation complete', completed: false },
        { id: `d-${Date.now()}-2`, text: 'Tests passing & README documented', completed: false },
      ],
    });
    setAddOpen(false);
    setNewTitle('');
    setNewDesc('');
    notify('Added project milestone to Friend Workspace.');
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Header */}
      <div className="px-5 sm:px-8 pt-6 pb-5 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]">
        <div className="max-w-[1440px] mx-auto flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-medium tracking-tight text-[var(--text-primary)]">
              Phase 8 — Project Milestones &amp; Portfolio
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              Eight progressive Java-to-AWS portfolio projects with GitHub links, documentation URLs, deliverables, and notes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono tabular-nums text-[var(--text-primary)]">
              {stats.completed}/{stats.total} completed · {stats.completedDeliverables}/
              {stats.totalDeliverables} deliverables
            </div>
            <button type="button" onClick={() => setAddOpen(true)} className={btnPrimaryClass}>
              <Plus className="w-3.5 h-3.5" />
              Add Project
            </button>
          </div>
        </div>

        <div className="max-w-[1440px] mx-auto mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(['All', ...PROJECT_STATUSES] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  statusFilter === s
                    ? 'bg-[#60b0d6] text-[#040504] border-[#60b0d6]'
                    : 'bg-white/[0.03] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="w-48">
            <ProgressBar value={stats.completed} max={stats.total} heightClass="h-1.5" />
          </div>
        </div>
      </div>

      {/* Split Workspace: Milestone List (Left) + Inspector/Editor (Right) */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-3">
          {filtered.length === 0 ? (
            <EmptyState
              title="No matching projects"
              description="Clear the status filter or add a new project milestone."
            />
          ) : (
            filtered.map((proj) => {
              const doneDeliv = proj.deliverables.filter((d) => d.completed).length;
              const isSelected = selectedProject?.id === proj.id;
              return (
                <div
                  key={proj.id}
                  onClick={() => setSelectedId(proj.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all space-y-2.5 ${
                    isSelected
                      ? 'bg-[#60b0d6]/8 border-[#60b0d6]/45'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-white/[0.06] border border-[var(--border-subtle)] flex items-center justify-center font-mono text-[11px] text-[#60b0d6] shrink-0">
                        {proj.order}
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {proj.title}
                        </h2>
                        <p className="text-xs text-[var(--text-secondary)] line-clamp-2 mt-0.5">
                          {proj.description}
                        </p>
                      </div>
                    </div>
                    <select
                      value={proj.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        updateFriendProject(proj.id, {
                          status: e.target.value as FriendProjectStatus,
                        })
                      }
                      aria-label={`Status for ${proj.title}`}
                      className={`${selectClass} text-[11px] py-0.5 px-2 shrink-0`}
                    >
                      {PROJECT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap gap-1.5">
                      {proj.techStack.map((tech) => (
                        <span
                          key={tech}
                          className="px-2 py-0.5 rounded bg-white/[0.04] border border-[var(--border-subtle)] text-[10px] font-mono text-[var(--text-secondary)]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                    <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                      {doneDeliv}/{proj.deliverables.length} deliverables
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Project Detail Editor */}
        <div className="lg:col-span-6">
          {selectedProject ? (
            <Panel className="p-5 space-y-5 sticky top-20">
              <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <div className="text-[11px] font-mono text-[#60b0d6]">
                    Milestone #{selectedProject.order}
                    {selectedProject.linkedPhaseNumber
                      ? ` · Phase ${selectedProject.linkedPhaseNumber}`
                      : ''}
                  </div>
                  <h2 className="text-base sm:text-lg font-medium text-[var(--text-primary)] mt-0.5">
                    {selectedProject.title}
                  </h2>
                </div>
                {selectedProject.status === 'Completed' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 text-xs font-mono">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Completed
                  </span>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase text-[var(--text-muted)] mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={selectedProject.description}
                    onChange={(e) =>
                      updateFriendProject(selectedProject.id, { description: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-[var(--text-muted)] mb-1">
                      GitHub Repository URL
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="url"
                        value={selectedProject.githubUrl}
                        onChange={(e) =>
                          updateFriendProject(selectedProject.id, { githubUrl: e.target.value })
                        }
                        placeholder="https://github.com/..."
                        className={inputClass}
                      />
                      {selectedProject.githubUrl && (
                        <a
                          href={selectedProject.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className={`${btnSecondaryClass} px-2.5 shrink-0`}
                          title="Open GitHub URL"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-[var(--text-muted)] mb-1">
                      Documentation / Live Demo URL
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="url"
                        value={selectedProject.documentationUrl}
                        onChange={(e) =>
                          updateFriendProject(selectedProject.id, {
                            documentationUrl: e.target.value,
                          })
                        }
                        placeholder="https://..."
                        className={inputClass}
                      />
                      {selectedProject.documentationUrl && (
                        <a
                          href={selectedProject.documentationUrl}
                          target="_blank"
                          rel="noreferrer"
                          className={`${btnSecondaryClass} px-2.5 shrink-0`}
                          title="Open Documentation URL"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Deliverables Checklist */}
              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase text-[var(--text-muted)]">
                  Deliverables Checklist
                </div>
                <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-xl overflow-hidden bg-[var(--bg-surface)]">
                  {selectedProject.deliverables.map((d) => (
                    <label
                      key={d.id}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs cursor-pointer hover:bg-white/[0.03]"
                    >
                      <input
                        type="checkbox"
                        checked={d.completed}
                        onChange={() => toggleFriendProjectDeliverable(selectedProject.id, d.id)}
                        className="rounded accent-[#c8ff4d] cursor-pointer"
                      />
                      <span
                        className={
                          d.completed
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }
                      >
                        {d.text}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-[11px] font-mono uppercase text-[var(--text-muted)] mb-1">
                  Architecture &amp; Deployment Notes
                </label>
                <textarea
                  rows={4}
                  value={selectedProject.notes}
                  onChange={(e) =>
                    updateFriendProject(selectedProject.id, { notes: e.target.value })
                  }
                  placeholder="Record architecture decisions, AWS setup steps, errors resolved, and interview talking points..."
                  className={inputClass}
                />
              </div>

              {selectedProject.order > 8 && (
                <div className="pt-2 border-t border-[var(--border-subtle)] flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      deleteFriendProject(selectedProject.id);
                      setSelectedId(friendState.projects[0]?.id ?? '');
                      notify('Deleted custom project.');
                    }}
                    className={btnDangerClass}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Custom Project
                  </button>
                </div>
              )}
            </Panel>
          ) : (
            <Panel className="p-8 text-center">
              <FolderGit2 className="w-6 h-6 text-[var(--text-muted)] mx-auto mb-2" />
              <div className="text-sm font-medium text-[var(--text-primary)]">
                Select a project milestone
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Click any milestone on the left to manage deliverables, GitHub links, and notes.
              </p>
            </Panel>
          )}
        </div>
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Project Milestone">
        <form onSubmit={handleAddProject} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Project Title</label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Terraform AWS VPC + ECS Deployment"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Description</label>
            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Scope and architecture goal..."
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Tech Stack (comma-separated)
            </label>
            <input
              type="text"
              value={newTech}
              onChange={(e) => setNewTech(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryClass}>
              Add Milestone
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

