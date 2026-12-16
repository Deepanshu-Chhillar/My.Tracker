import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import {
  FriendCalendarEvent,
  FriendCalendarEventKind,
  FriendLearningCategory,
} from '../../types';
import { FRIEND_CATEGORY_COLORS } from '../../utils/friendMetrics';
import {
  addDays,
  formatMonthDay,
  formatShortDate,
  getMonthGridDays,
  getStartOfWeek,
  getTodayStr,
} from '../../utils/date';
import {
  EmptyState,
  Modal,
  ProgressBar,
  SegmentedTabs,
  btnDangerClass,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  selectClass,
} from '../../components/ui';

const CATEGORIES: FriendLearningCategory[] = [
  'Java',
  'Spring Boot',
  'AWS & Cloud',
  'DevOps',
  'Linux & Networking',
  'Project',
];

const EVENT_KINDS: FriendCalendarEventKind[] = [
  'Study Session',
  'Task Deadline',
  'Exam Date',
  'Project Session',
];

export const FriendCalendarView: React.FC = () => {
  const {
    friendState,
    addFriendCalendarEvent,
    updateFriendCalendarEvent,
    deleteFriendCalendarEvent,
    notify,
  } = useApp();
  const today = getTodayStr();

  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [cursorDate, setCursorDate] = useState(today);
  const [selectedDate, setSelectedDate] = useState(today);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [dragEventId, setDragEventId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<FriendCalendarEvent | null>(null);

  const [quickTitle, setQuickTitle] = useState('');
  const [quickCat, setQuickCat] = useState<FriendLearningCategory>('Java');
  const [quickKind, setQuickKind] = useState<FriendCalendarEventKind>('Study Session');
  const [quickTime, setQuickTime] = useState('18:00');
  const [quickMins, setQuickMins] = useState(60);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState('18:00');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [category, setCategory] = useState<FriendLearningCategory>('Java');
  const [kind, setKind] = useState<FriendCalendarEventKind>('Study Session');
  const [notes, setNotes] = useState('');

  const openCreate = (defaultDate = selectedDate) => {
    setEditingEvent(null);
    setTitle('');
    setDate(defaultDate);
    setStartTime('18:00');
    setDurationMinutes(60);
    setCategory('Java');
    setKind('Study Session');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (ev: FriendCalendarEvent) => {
    setEditingEvent(ev);
    setTitle(ev.title);
    setDate(ev.date);
    setStartTime(ev.startTime ?? '');
    setDurationMinutes(ev.durationMinutes);
    setCategory(ev.category);
    setKind(ev.kind);
    setNotes(ev.notes);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editingEvent) {
      updateFriendCalendarEvent(editingEvent.id, {
        title: title.trim(),
        date,
        startTime: startTime || undefined,
        durationMinutes: Math.max(0, Number(durationMinutes) || 0),
        category,
        kind,
        notes,
      });
      notify('Updated Friend calendar event.');
    } else {
      addFriendCalendarEvent({
        title: title.trim(),
        date,
        startTime: startTime || undefined,
        durationMinutes: Math.max(0, Number(durationMinutes) || 0),
        category,
        kind,
        completed: false,
        notes,
      });
      setSelectedDate(date);
      notify('Scheduled Friend calendar event.');
    }
    setModalOpen(false);
  };

  const handleQuickSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    addFriendCalendarEvent({
      title: quickTitle.trim(),
      date: selectedDate,
      startTime: quickTime || undefined,
      durationMinutes: Math.max(0, Number(quickMins) || 0),
      category: quickCat,
      kind: quickKind,
      completed: false,
      notes: '',
    });
    setQuickTitle('');
    notify(`Scheduled on ${formatMonthDay(selectedDate)}.`);
  };

  const filteredEvents = useMemo(
    () =>
      friendState.calendarEvents.filter(
        (ev) => categoryFilter === 'All' || ev.category === categoryFilter,
      ),
    [friendState.calendarEvents, categoryFilter],
  );

  const eventsByDate = useMemo(() => {
    const map = new Map<string, FriendCalendarEvent[]>();
    for (const ev of filteredEvents) {
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''));
    }
    return map;
  }, [filteredEvents]);

  const selectedDayEvents = eventsByDate.get(selectedDate) ?? [];
  const plannedDayMins = selectedDayEvents.reduce((acc, ev) => acc + ev.durationMinutes, 0);
  const completedDayMins = selectedDayEvents
    .filter((ev) => ev.completed)
    .reduce((acc, ev) => acc + ev.durationMinutes, 0);

  const [cy, cm] = cursorDate.split('-').map(Number);
  const monthGrid = getMonthGridDays(cy, cm - 1);
  const weekStart = getStartOfWeek(cursorDate);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const stepCursor = (dir: -1 | 1) => {
    if (viewMode === 'week') {
      setCursorDate(addDays(cursorDate, dir * 7));
    } else {
      const dt = new Date(cy, cm - 1 + dir, 1);
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      setCursorDate(`${y}-${m}-01`);
    }
  };

  const headerLabel = useMemo(() => {
    if (viewMode === 'week') return `${formatMonthDay(weekDays[0])} – ${formatMonthDay(weekDays[6])}`;
    const dt = new Date(cy, cm - 1, 1);
    return dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [viewMode, cy, cm, weekDays]);

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-5 sm:px-6 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-main)] flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedTabs
            value={viewMode}
            onChange={(v) => setViewMode(v as typeof viewMode)}
            items={[
              { id: 'month', label: 'Month' },
              { id: 'week', label: 'Week' },
            ]}
          />
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => stepCursor(-1)}
              className="p-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setCursorDate(today);
                setSelectedDate(today);
              }}
              className={`${btnSecondaryClass} text-xs py-1 px-2.5`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => stepCursor(1)}
              className="p-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <h1 className="text-base font-medium text-[var(--text-primary)]">{headerLabel}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('All')}
            className={`px-2.5 py-1 rounded text-xs border cursor-pointer ${
              categoryFilter === 'All'
                ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)]'
                : 'bg-[var(--bg-main)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            All
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(categoryFilter === cat ? 'All' : cat)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs border cursor-pointer ${
                categoryFilter === cat
                  ? FRIEND_CATEGORY_COLORS[cat].badge
                  : 'bg-[var(--bg-main)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${FRIEND_CATEGORY_COLORS[cat].dot}`} />
              {cat}
            </button>
          ))}
          <button type="button" onClick={() => openCreate(selectedDate)} className={btnPrimaryClass}>
            <Plus className="w-3.5 h-3.5" />
            New Event
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Calendar Grid */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto">
          <div className="grid grid-cols-7 gap-1 mb-2 text-[11px] font-mono text-[var(--text-muted)] text-center">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {(viewMode === 'month'
              ? monthGrid
              : weekDays.map((d) => ({ dateStr: d, inMonth: true }))
            ).map(({ dateStr: dayStr, inMonth }) => {
              const evs = eventsByDate.get(dayStr) ?? [];
              const isToday = dayStr === today;
              const isSelected = dayStr === selectedDate;
              return (
                <div
                  key={dayStr}
                  onClick={() => setSelectedDate(dayStr)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragEventId) {
                      updateFriendCalendarEvent(dragEventId, { date: dayStr });
                      setDragEventId(null);
                      notify(`Moved event to ${formatShortDate(dayStr)}.`);
                    }
                  }}
                  className={`${
                    viewMode === 'month' ? 'min-h-[92px]' : 'min-h-[240px]'
                  } p-2 rounded-xl border transition-colors cursor-pointer flex flex-col gap-1 ${
                    isSelected
                      ? 'bg-[#60b0d6]/10 border-[#60b0d6]/55'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  } ${!inMonth ? 'opacity-45' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        isToday
                          ? 'px-1.5 py-0.5 rounded-full bg-[#60b0d6] text-[#040504] font-semibold'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {Number(dayStr.slice(8))}
                    </span>
                    {evs.length > 0 && (
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">
                        {evs.length}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1 overflow-hidden">
                    {evs.slice(0, viewMode === 'month' ? 3 : 8).map((ev) => (
                      <div
                        key={ev.id}
                        draggable
                        onDragStart={() => setDragEventId(ev.id)}
                        onClick={(e) => {
                          e.stopPropagation();
                          openEdit(ev);
                        }}
                        className={`px-1.5 py-0.5 rounded text-[10px] truncate border-l-2 bg-white/[0.04] ${
                          FRIEND_CATEGORY_COLORS[ev.category].border
                        } ${ev.completed ? 'line-through opacity-55' : 'text-[var(--text-primary)]'}`}
                      >
                        {ev.startTime ? `${ev.startTime} ` : ''}
                        {ev.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Day Agenda */}
        <aside className="lg:w-[360px] shrink-0 border-t lg:border-t-0 lg:border-l border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-5 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-mono text-[#60b0d6]">Selected Day</div>
                <h2 className="text-base font-medium text-[var(--text-primary)]">
                  {formatShortDate(selectedDate)}
                </h2>
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                {completedDayMins}/{plannedDayMins}m
              </span>
            </div>
            <ProgressBar value={completedDayMins} max={Math.max(1, plannedDayMins)} heightClass="h-1" />
          </div>

          <form onSubmit={handleQuickSchedule} className="space-y-2.5 p-3 rounded-xl bg-white/[0.03] border border-[var(--border-subtle)]">
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Quick schedule Java/AWS session..."
              className={inputClass}
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={quickCat}
                onChange={(e) => setQuickCat(e.target.value as FriendLearningCategory)}
                className={`${selectClass} text-xs`}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={quickKind}
                onChange={(e) => setQuickKind(e.target.value as FriendCalendarEventKind)}
                className={`${selectClass} text-xs`}
              >
                {EVENT_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="time"
                value={quickTime}
                onChange={(e) => setQuickTime(e.target.value)}
                className={`${inputClass} text-xs`}
              />
              <input
                type="number"
                min={15}
                step={15}
                value={quickMins}
                onChange={(e) => setQuickMins(Number(e.target.value))}
                className={`${inputClass} w-20 text-xs`}
              />
              <button type="submit" className={btnPrimaryClass}>
                Add
              </button>
            </div>
          </form>

          {selectedDayEvents.length === 0 ? (
            <EmptyState
              title="No sessions on this date"
              description="Schedule a Java, Spring Boot, or Cloud session above."
            />
          ) : (
            <div className="space-y-2">
              {selectedDayEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <label className="flex items-start gap-2 cursor-pointer min-w-0">
                      <input
                        type="checkbox"
                        checked={ev.completed}
                        onChange={(e) =>
                          updateFriendCalendarEvent(ev.id, { completed: e.target.checked })
                        }
                        className="mt-0.5 rounded accent-[#c8ff4d]"
                      />
                      <span
                        className={`text-xs font-medium ${
                          ev.completed
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {ev.title}
                      </span>
                    </label>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(ev)}
                        className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteFriendCalendarEvent(ev.id)}
                        className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {ev.startTime ?? 'Anytime'} · {ev.durationMinutes}m
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] rounded-full border ${
                        FRIEND_CATEGORY_COLORS[ev.category].badge
                      }`}
                    >
                      {ev.category}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEvent ? 'Edit Event' : 'Schedule Friend Event'}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Start Time</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Minutes</label>
              <input
                type="number"
                min={0}
                step={15}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FriendLearningCategory)}
                className={`${selectClass} w-full`}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Kind</label>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as FriendCalendarEventKind)}
                className={`${selectClass} w-full`}
              >
                {EVENT_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex justify-between pt-2">
            {editingEvent ? (
              <button
                type="button"
                onClick={() => {
                  deleteFriendCalendarEvent(editingEvent.id);
                  setModalOpen(false);
                }}
                className={btnDangerClass}
              >
                Delete
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className={btnSecondaryClass}
              >
                Cancel
              </button>
              <button type="submit" className={btnPrimaryClass}>
                Save
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
