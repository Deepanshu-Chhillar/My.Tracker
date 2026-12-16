import React, { useRef, useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { MultiWorkspaceBackup } from '../../types';
import { getTodayStr } from '../../utils/date';
import {
  Modal,
  SegmentedTabs,
  btnDangerClass,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
} from '../../components/ui';

export const FriendSettingsView: React.FC<{ initialTab?: 'preferences' | 'data' }> = ({
  initialTab = 'preferences',
}) => {
  const {
    state,
    friendState,
    theme,
    toggleTheme,
    updateFriendProfile,
    importFriendBackup,
    resetFriendData,
    notify,
  } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<'preferences' | 'data'>(initialTab);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');

  React.useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const handleExportFriendOnly = () => {
    const blob = new Blob([JSON.stringify(friendState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `friend-cloud-workspace-${getTodayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg({ type: 'ok', text: 'Exported Friend Workspace JSON backup.' });
    notify('Exported Friend Workspace JSON.');
  };

  const handleExportFullBundle = () => {
    const bundle: MultiWorkspaceBackup = {
      workspaceBundle: true,
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      myWorkspace: state,
      friendWorkspace: friendState,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `all-workspaces-backup-${getTodayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg({ type: 'ok', text: 'Exported combined My Workspace + Friend Workspace bundle.' });
    notify('Exported dual-workspace bundle.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = importFriendBackup(parsed);
      if (result.ok) {
        setStatusMsg({ type: 'ok', text: `Restored Friend Workspace from "${file.name}".` });
        notify('Friend Workspace backup restored.');
      } else {
        setStatusMsg({ type: 'err', text: result.error ?? 'Failed to import JSON.' });
        notify('Invalid Friend backup JSON.', 'error');
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'Could not parse JSON file.' });
      notify('Could not parse JSON file.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (resetConfirmText.trim() !== 'RESET') return;
    resetFriendData();
    setResetModalOpen(false);
    setResetConfirmText('');
    setStatusMsg({
      type: 'ok',
      text: 'Friend Workspace reset to clean Java & Cloud initial roadmap (My Workspace untouched).',
    });
    notify('Friend Workspace reset.');
  };

  return (
    <div className="flex-1 flex flex-col">
      <div className="px-5 sm:px-8 pt-6 pb-5 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]">
        <div className="max-w-4xl space-y-4">
          <div>
            <h1 className="text-xl font-medium tracking-tight text-[var(--text-primary)]">
              {tab === 'preferences'
                ? 'Friend Workspace Preferences'
                : 'Friend Data Management & Backups'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              Isolated profile, study goal, and JSON backup controls for Friend Workspace. Personal AI/ML data is never altered here.
            </p>
          </div>

          <SegmentedTabs
            value={tab}
            onChange={(v) => setTab(v as typeof tab)}
            items={[
              { id: 'preferences', label: 'Preferences' },
              { id: 'data', label: 'Data Management' },
            ]}
          />
        </div>
      </div>

      <div className="px-5 sm:px-8 py-6 max-w-4xl space-y-8">
        {statusMsg && (
          <div
            className={`p-3 rounded-lg border text-xs ${
              statusMsg.type === 'ok'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {tab === 'preferences' && (
          <div className="divide-y divide-[var(--border-subtle)]">
            <section className="pb-6 space-y-4">
              <h2 className="text-sm font-medium text-[var(--text-primary)]">
                Friend Profile &amp; Career Track
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Workspace Label / Name
                  </label>
                  <input
                    type="text"
                    value={friendState.profile.name}
                    onChange={(e) => updateFriendProfile({ name: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Target Career Role
                  </label>
                  <input
                    type="text"
                    value={friendState.profile.targetRole}
                    onChange={(e) => updateFriendProfile({ targetRole: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Primary Language
                  </label>
                  <input
                    type="text"
                    value={friendState.profile.primaryLanguage}
                    onChange={(e) => updateFriendProfile({ primaryLanguage: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Primary Cloud Platform
                  </label>
                  <input
                    type="text"
                    value={friendState.profile.primaryCloud}
                    onChange={(e) => updateFriendProfile({ primaryCloud: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Weekly Study Goal (hours)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={80}
                    value={friendState.profile.weeklyStudyGoalHours}
                    onChange={(e) =>
                      updateFriendProfile({
                        weeklyStudyGoalHours: Math.max(1, Number(e.target.value) || 12),
                      })
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            <section className="py-6 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-medium text-[var(--text-primary)]">Interface Theme</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Switch between dark developer workspace and light mode.
                </p>
              </div>
              <button type="button" onClick={toggleTheme} className={btnSecondaryClass}>
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-4 h-4" />
                    Switch to Light
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4" />
                    Switch to Dark
                  </>
                )}
              </button>
            </section>
          </div>
        )}

        {tab === 'data' && (
          <div className="space-y-6">
            <div className="glass rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-medium text-[var(--text-primary)]">
                Export &amp; Restore Backups
              </h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Friend Workspace data is stored independently under{' '}
                <code className="font-mono text-[#60b0d6]">friend_cloud_workspace_state_v1</code>, separate from your personal{' '}
                <code className="font-mono text-[#c8ff4d]">aiml_command_center_state_v1</code> store.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button type="button" onClick={handleExportFriendOnly} className={btnPrimaryClass}>
                  <Download className="w-4 h-4" />
                  Export Friend JSON
                </button>
                <button
                  type="button"
                  onClick={handleExportFullBundle}
                  className={btnSecondaryClass}
                >
                  <Download className="w-4 h-4" />
                  Export Both Workspaces Bundle
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={btnSecondaryClass}
                >
                  <Upload className="w-4 h-4" />
                  Import Friend Backup
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </div>
            </div>

            <div className="glass rounded-xl p-5 border border-rose-500/25 space-y-3">
              <h2 className="text-sm font-medium text-rose-400">
                Danger Zone — Reset Friend Workspace Only
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Resets all Java &amp; Cloud roadmaps, projects, study logs, and planner data inside Friend Workspace. Your AI/ML, DSA, and SoPY records remain untouched.
              </p>
              <button
                type="button"
                onClick={() => setResetModalOpen(true)}
                className={btnDangerClass}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Friend Workspace
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="Confirm Friend Workspace Reset"
      >
        <form onSubmit={handleConfirmReset} className="space-y-4">
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Type <span className="font-mono text-rose-400">RESET</span> to confirm resetting Friend Workspace back to initial Java &amp; Cloud state. My Workspace data will NOT be affected.
          </p>
          <input
            type="text"
            value={resetConfirmText}
            onChange={(e) => setResetConfirmText(e.target.value)}
            placeholder="Type RESET"
            className={inputClass}
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetModalOpen(false)}
              className={btnSecondaryClass}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={resetConfirmText.trim() !== 'RESET'}
              className={`${btnDangerClass} disabled:opacity-40`}
            >
              Confirm Reset
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

