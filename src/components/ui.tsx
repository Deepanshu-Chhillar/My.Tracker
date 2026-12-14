import React from 'react';
import { TopicPriority, TopicStatus } from '../types';

export const Panel: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`bg-[#12151b] border border-[#232834] rounded-lg ${className}`}
  >
    {children}
  </div>
);

export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
    <div>
      <h1 className="text-xl font-semibold tracking-tight text-[#e6edf3]">{title}</h1>
      {subtitle && <p className="text-sm text-[#9aa4b2] mt-0.5">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const ProgressBar: React.FC<{
  value: number;
  max?: number;
  heightClass?: string;
  accentClass?: string;
}> = ({ value, max = 100, heightClass = 'h-1.5', accentClass = 'bg-sky-400' }) => {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div className={`w-full bg-[#1d222c] rounded-full overflow-hidden ${heightClass}`}>
      <div
        className={`${heightClass} ${accentClass} transition-all duration-300`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};

export const StatusBadge: React.FC<{ status: TopicStatus }> = ({ status }) => {
  const styles: Record<TopicStatus, string> = {
    'Not Started': 'bg-[#1a1f29] text-[#9aa4b2] border-[#2a3140]',
    Learning: 'bg-sky-500/10 text-sky-300 border-sky-500/25',
    Practising: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
    Completed: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border ${styles[status]}`}>
      {status}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: TopicPriority }> = ({ priority }) => {
  const styles: Record<TopicPriority, string> = {
    Essential: 'bg-zinc-800/80 text-zinc-200 border-zinc-700',
    Important: 'bg-[#171b23] text-[#9aa4b2] border-[#2a3140]',
    Advanced: 'bg-[#14171f] text-[#687385] border-[#232834]',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded border ${styles[priority]}`}>
      {priority}
    </span>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ open, onClose, title, children, maxWidth = 'max-w-lg' }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} bg-[#12151b] border border-[#2f3646] rounded-lg shadow-2xl max-h-[90vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#232834]">
          <h3 className="text-sm font-semibold text-[#e6edf3]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-[#9aa4b2] hover:text-[#e6edf3] px-2 py-1 rounded hover:bg-[#1d222c]"
          >
            Esc
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-8 px-4 border border-dashed border-[#232834] rounded-lg bg-[#0e1116]">
    {icon && <div className="text-[#687385] mb-2">{icon}</div>}
    <p className="text-sm font-medium text-[#e6edf3]">{title}</p>
    <p className="text-xs text-[#9aa4b2] mt-1 max-w-sm">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const inputClass =
  'w-full bg-[#0b0d10] border border-[#232834] rounded-md px-3 py-1.5 text-sm text-[#e6edf3] placeholder:text-[#687385] focus:outline-none focus:border-sky-400/70 transition-colors';

export const selectClass =
  'bg-[#0b0d10] border border-[#232834] rounded-md px-2.5 py-1.5 text-sm text-[#e6edf3] focus:outline-none focus:border-sky-400/70 transition-colors';

export const btnPrimaryClass =
  'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium bg-sky-500 text-[#0b0d10] hover:bg-sky-400 transition-colors cursor-pointer disabled:opacity-50';

export const btnSecondaryClass =
  'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium bg-[#171b23] text-[#e6edf3] border border-[#232834] hover:bg-[#1d222c] hover:border-[#2f3646] transition-colors cursor-pointer';

