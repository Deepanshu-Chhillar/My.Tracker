import React, { useEffect } from 'react';
import { TopicPriority, TopicStatus } from '../types';

export const Panel: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div className={`glass rounded-2xl transition-colors ${className}`}>{children}</div>
);

export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
}> = ({ title, subtitle, actions, badge }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
    <div className="min-w-0">
      <div className="flex items-center gap-2.5 flex-wrap">
        <h1 className="text-lg sm:text-xl font-medium tracking-[-0.025em] text-[var(--text-primary)]">
          {title}
        </h1>
        {badge}
      </div>
      {subtitle && (
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
  </div>
);

export const ProgressBar: React.FC<{
  value: number;
  max?: number;
  heightClass?: string;
  tone?: 'accent' | 'success' | 'warning';
}> = ({ value, max = 100, heightClass = 'h-1.5', tone = 'accent' }) => {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const barColor =
    tone === 'success'
      ? 'bg-gradient-to-r from-[#8fc22f] to-[#c8ff4d]'
      : tone === 'warning'
      ? 'bg-amber-400'
      : 'bg-gradient-to-r from-[#8fc22f] to-[#c8ff4d]';

  return (
    <div
      className={`w-full bg-white/[0.07] border border-white/[0.05] rounded-full overflow-hidden ${heightClass}`}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full ${barColor} transition-all duration-300 ease-out rounded-full`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};

export const StatusBadge: React.FC<{ status: TopicStatus }> = ({ status }) => {
  const styles: Record<TopicStatus, { wrap: string; dot: string }> = {
    'Not Started': {
      wrap: 'bg-white/[0.04] text-[var(--text-secondary)] border-[var(--border-subtle)]',
      dot: 'bg-[var(--text-muted)]',
    },
    'In Progress': {
      wrap: 'bg-[#60b0d6]/12 text-[#60b0d6] border-[#60b0d6]/30',
      dot: 'bg-[#60b0d6]',
    },
    Learning: {
      wrap: 'bg-[#60b0d6]/12 text-[#60b0d6] border-[#60b0d6]/30',
      dot: 'bg-[#60b0d6]',
    },
    Practising: {
      wrap: 'bg-amber-500/12 text-amber-300 border-amber-500/30',
      dot: 'bg-amber-400',
    },
    Completed: {
      wrap: 'bg-[#c8ff4d]/12 text-[#c8ff4d] border-[#c8ff4d]/35',
      dot: 'bg-[#c8ff4d]',
    },
    Skipped: {
      wrap: 'bg-white/[0.03] text-[var(--text-muted)] border-dashed border-[var(--border-strong)]',
      dot: 'bg-[var(--text-muted)]',
    },
  };
  const s = styles[status] ?? styles['Not Started'];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-mono rounded-full border ${s.wrap}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: TopicPriority }> = ({ priority }) => {
  const styles: Record<TopicPriority, string> = {
    Essential: 'bg-[#c8ff4d]/12 text-[#c8ff4d] border-[#c8ff4d]/30',
    Important: 'bg-white/[0.05] text-[var(--text-secondary)] border-[var(--border-subtle)]',
    Advanced: 'bg-transparent text-[var(--text-muted)] border-[var(--border-subtle)]',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[10px] font-mono rounded-full border ${styles[priority]}`}
    >
      {priority}
    </span>
  );
};

export const SegmentedTabs: React.FC<{
  items: { id: string; label: string; icon?: React.ReactNode; count?: number | string }[];
  value: string;
  onChange: (id: string) => void;
}> = ({ items, value, onChange }) => (
  <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-white/[0.03] border border-[var(--border-subtle)] p-1 backdrop-blur-md">
    {items.map((item) => {
      const active = item.id === value;
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
            active
              ? 'bg-[#c8ff4d] text-[#0a0c07]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {item.icon && <span>{item.icon}</span>}
          <span>{item.label}</span>
          {item.count !== undefined && (
            <span
              className={`font-mono text-[10px] tabular-nums ml-0.5 ${
                active ? 'text-[#0a0c07]/70' : 'text-[var(--text-muted)]'
              }`}
            >
              {item.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ open, onClose, title, children, maxWidth = 'max-w-lg' }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`animate-modal-in glass w-full ${maxWidth} rounded-2xl max-h-[90vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-subtle)]">
          <h3 className="text-sm font-medium text-[var(--text-primary)] truncate pr-4">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-[11px] font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-2 py-0.5 rounded-full bg-white/[0.05] border border-[var(--border-subtle)] cursor-pointer"
          >
            ESC
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const Drawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-[#0a0c09]/95 border-l border-[var(--border-strong)] h-full flex flex-col shadow-2xl animate-view-in backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--border-subtle)]">
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-[var(--text-primary)] truncate">{title}</h3>
            {subtitle && (
              <p className="text-xs font-mono text-[var(--accent)] mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[11px] font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-2 py-0.5 rounded-full bg-white/[0.05] border border-[var(--border-subtle)] cursor-pointer shrink-0"
          >
            ESC
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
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
  <div className="flex flex-col items-center justify-center text-center py-9 px-4 border border-dashed border-[var(--border-subtle)] rounded-2xl bg-white/[0.02]">
    {icon && (
      <div className="w-9 h-9 rounded-full bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent)] mb-3">
        {icon}
      </div>
    )}
    <p className="text-sm font-medium text-[var(--text-primary)]">{title}</p>
    <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-sm leading-relaxed">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const Tooltip: React.FC<{
  label: string;
  children: React.ReactNode;
  side?: 'right' | 'top' | 'bottom';
}> = ({ label, children, side = 'right' }) => {
  const pos =
    side === 'right'
      ? 'left-full ml-2 top-1/2 -translate-y-1/2'
      : side === 'top'
      ? 'bottom-full mb-2 left-1/2 -translate-x-1/2'
      : 'top-full mt-2 left-1/2 -translate-x-1/2';
  return (
    <div className="relative group/tip inline-flex">
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none opacity-0 group-hover/tip:opacity-100 transition-opacity duration-150 absolute ${pos} z-50 whitespace-nowrap px-2.5 py-1 rounded-full text-[11px] font-mono bg-[#121411] text-[#eef1ea] border border-[var(--border-strong)] shadow-lg`}
      >
        {label}
      </span>
    </div>
  );
};

export const inputClass =
  'w-full bg-[#090b08]/85 border border-[var(--border-subtle)] rounded-lg px-3 py-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/30 transition-all';

export const selectClass =
  'bg-[#090b08]/90 border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/30 transition-all cursor-pointer';

export const btnPrimaryClass =
  'inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-45 disabled:pointer-events-none';

export const btnSecondaryClass =
  'inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium bg-white/[0.05] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:bg-white/[0.1] hover:border-[var(--border-strong)] active:scale-[0.99] transition-all cursor-pointer';

export const btnDangerClass =
  'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium bg-rose-500/10 text-rose-400 border border-rose-500/25 hover:bg-rose-500/20 transition-colors cursor-pointer';
