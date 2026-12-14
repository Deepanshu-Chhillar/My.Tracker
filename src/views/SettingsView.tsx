import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { getTodayStr } from '../utils/date';
import { Modal, Panel, SectionHeader, btnPrimaryClass, btnSecondaryClass, inputClass } from '../components/ui';

export const SettingsView: React.FC = () => {
  const { state, updateProfile, importBackup, resetAllData } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aiml-command-center-backup-${getTodayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg({ type: 'ok', text: 'Exported full workspace backup as JSON.' });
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
      } else {
        setStatusMsg({ type: 'err', text: result.error ?? 'Failed to import JSON.' });
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'Could not parse JSON file.' });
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
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <SectionHeader
        title="Settings & Local-First Data"
        subtitle="Manage your profile, local hardware constraints, study goals, and JSON backups."
      />

      {statusMsg && (
        <div
          className={`p-3 rounded-md border text-xs ${
            statusMsg.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Profile & Study Targets */}
      <Panel className="p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#e6edf3]">Profile &amp; Goals</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">Degree / Background</label>
            <input
              type="text"
              value={state.profile.degree}
              onChange={(e) => updateProfile({ degree: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">Primary Career Target</label>
            <input
              type="text"
              value={state.profile.targetRole}
              onChange={(e) => updateProfile({ targetRole: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">Weekly Study Goal (hours)</label>
            <input
              type="number"
              min={1}
              max={80}
              value={state.profile.weeklyStudyGoalHours}
              onChange={(e) =>
                updateProfile({ weeklyStudyGoalHours: Math.max(1, Number(e.target.value) || 10) })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">DSA Problem Target (Striver A2Z)</label>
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
        </div>
      </Panel>

      {/* Hardware Profile */}
      <Panel className="p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#e6edf3]">Local Hardware Specs</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">CPU</label>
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
            <label className="block text-xs text-[#9aa4b2] mb-1">GPU</label>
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
            <label className="block text-xs text-[#9aa4b2] mb-1">RAM</label>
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
      </Panel>

      {/* Backup, Restore & Reset */}
      <Panel className="p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[#e6edf3]">Persistence &amp; JSON Backups</h2>
          <p className="text-xs text-[#9aa4b2] mt-1">
            All roadmap progress, DSA entries, SoPY milestones, calendar events, study logs, and notes are persisted locally in your browser (<span className="font-mono">localStorage</span>, schema v{state.schemaVersion}). No backend or account required.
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium bg-rose-500/10 text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset All Data
          </button>
        </div>

        <div className="text-[11px] font-mono text-[#687385] pt-2 border-t border-[#232834]">
          Last saved: {new Date(state.lastUpdated).toLocaleString()}
        </div>
      </Panel>

      <Modal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="Confirm Full Workspace Reset"
      >
        <form onSubmit={handleConfirmReset} className="space-y-4">
          <p className="text-xs text-[#9aa4b2] leading-relaxed">
            This will erase all your progress, notes, DSA solves, calendar events, study logs, and custom roadmap edits, restoring the initial clean state. Export a JSON backup first if you want to keep your data.
          </p>
          <div>
            <label className="block text-xs text-[#e6edf3] mb-1">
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

