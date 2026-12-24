import React, { useRef, useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { getTodayStr } from '../utils/date';
import {
  Modal,
  SegmentedTabs,
  btnDangerClass,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
} from '../components/ui';

export const SettingsView: React.FC<{ initialTab?: 'preferences' | 'data' }> = ({
  initialTab = 'preferences',
}) => {
  const { state, theme, toggleTheme, updateProfile, importBackup, resetAllData, notify } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<'preferences' | 'data'>(initialTab);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');

  React.useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aiml-command-center-backup-${getTodayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg({ type: 'ok', text: 'Exported full workspace backup as JSON.' });
    notify('Exported full JSON backup.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = importBackup(parsed);
      if (result.ok) {
        setStatusMsg({ type: 'ok', text: `Restored workspace from "${file.name}".` });
        notify('Workspace backup restored.');
      } else {
        setStatusMsg({ type: 'err', text: result.error ?? 'Failed to import JSON.' });
        notify('Invalid backup JSON.', 'error');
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
    resetAllData();
    setResetModalOpen(false);
    setResetConfirmText('');
    setStatusMsg({ type: 'ok', text: 'Workspace reset to clean initial roadmap state.' });
    notify('Workspace reset to initial state.');
  };

  return (
    <div className="flex-1 flex flex-col">
      <div className="px-5 sm:px-8 pt-6 pb-5 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]">
        <div className="max-w-4xl space-y-4">
          <div>
            <h1 className="text-xl font-medium tracking-tight text-[var(--text-primary)]">
              {tab === 'preferences' ? 'Workspace Preferences' : 'Data Management & Backups'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              Configure your profile, local hardware profile, study targets, theme, and JSON backups.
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
              <h2 className="text-sm font-medium text-[var(--text-primary)]">Profile &amp; Goals</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Workspace Name
                  </label>
                  <input
                    type="text"
                    value={state.profile.name}
                    onChange={(e) => updateProfile({ name: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Degree / Background
                  </label>
                  <input
                    type="text"
                    value={state.profile.degree}
                    onChange={(e) => updateProfile({ degree: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Primary Career Target
                  </label>
                  <input
                    type="text"
                    value={state.profile.targetRole}
                    onChange={(e) => updateProfile({ targetRole: e.target.value })}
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
                    value={state.profile.weeklyStudyGoalHours}
                    onChange={(e) =>
                      updateProfile({
                        weeklyStudyGoalHours: Math.max(1, Number(e.target.value) || 10),
                      })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    DSA Problem Target (Striver A2Z)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={500}
                    value={state.profile.dsaTargetCount}
                    onChange={(e) =>
                      updateProfile({ dsaTargetCount: Math.max(10, Number(e.target.value) || 135) })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    DSA Weekly Pace Target (problems/wk)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={25}
                    value={state.profile.dsaWeeklyTarget ?? 4}
                    onChange={(e) =>
                      updateProfile({ dsaWeeklyTarget: Math.max(1, Number(e.target.value) || 4) })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Study Workload Mode
                  </label>
                  <button
                    type="button"
                    onClick={() => updateProfile({ examMode: !state.profile.examMode })}
                    className={`${btnSecondaryClass} w-full`}
                  >
                    <span>
                      {state.profile.examMode
                        ? 'Exam Mode: Active (Light Schedule)'
                        : 'Normal Mode (Click for Exam Mode)'}
                    </span>
                  </button>
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Appearance
                  </label>
                  <button type="button" onClick={toggleTheme} className={`${btnSecondaryClass} w-full`}>
                    {theme === 'dark' ? (
                      <Sun className="w-3.5 h-3.5" />
                    ) : (
                      <Moon className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {theme === 'dark'
                        ? 'Dark Mode Active (Switch to Light)'
                        : 'Light Mode Active (Switch to Dark)'}
                    </span>
                  </button>
                </div>
              </div>
            </section>

            <section className="pt-6 space-y-4">
              <h2 className="text-sm font-medium text-[var(--text-primary)]">
                Local Hardware Specs
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">CPU</label>
                  <input
                    type="text"
                    value={state.profile.hardware.cpu}
                    onChange={(e) =>
                      updateProfile({ hardware: { ...state.profile.hardware, cpu: e.target.value } })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">GPU</label>
                  <input
                    type="text"
                    value={state.profile.hardware.gpu}
                    onChange={(e) =>
                      updateProfile({ hardware: { ...state.profile.hardware, gpu: e.target.value } })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">RAM</label>
                  <input
                    type="text"
                    value={state.profile.hardware.ram}
                    onChange={(e) =>
                      updateProfile({ hardware: { ...state.profile.hardware, ram: e.target.value } })
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            </section>
          </div>
        )}

        {tab === 'data' && (
          <section className="space-y-5">
            <div>
              <h2 className="text-sm font-medium text-[var(--text-primary)]">
                Local-First Storage &amp; JSON Backups
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                All roadmap progress, DSA entries, SoPY milestones, calendar events, study logs, and notes persist locally in your browser (<span className="font-mono">localStorage</span>, schema v{state.schemaVersion}).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={handleExport} className={btnPrimaryClass}>
                <Download className="w-3.5 h-3.5" />
                Export JSON Backup
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={btnSecondaryClass}
              >
                <Upload className="w-3.5 h-3.5" />
                Import JSON Backup
              </button>

              <button
                type="button"
                onClick={() => setResetModalOpen(true)}
                className={btnDangerClass}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset All Data
              </button>
            </div>

            <div className="text-[11px] font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              Last saved: {new Date(state.lastUpdated).toLocaleString()}
            </div>
          </section>
        )}
      </div>

      <Modal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="Confirm Full Workspace Reset"
      >
        <form onSubmit={handleConfirmReset} className="space-y-4">
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            This will erase all your progress, notes, DSA solves, calendar events, study logs, and custom roadmap edits, restoring the initial clean state. Export a JSON backup first if you want to keep your data.
          </p>
          <div>
            <label className="block text-xs text-[var(--text-primary)] mb-1">
              Type <span className="font-mono text-rose-400">RESET</span> to confirm:
            </label>
            <input
              type="text"
              value={resetConfirmText}
              onChange={(e) => setResetConfirmText(e.target.value)}
              placeholder="RESET"
              className={inputClass}
            />
          </div>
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
              className="inline-flex items-center justify-center px-3 py-1.5 rounded-md text-sm font-medium bg-rose-500 text-white hover:bg-rose-400 disabled:opacity-40 cursor-pointer"
            >
              Confirm Reset
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
