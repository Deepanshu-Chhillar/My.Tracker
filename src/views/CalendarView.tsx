import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { CalendarEvent, CalendarEventKind, LearningCategory } from '../types';
import { CATEGORY_COLORS } from '../utils/metrics';
import {
  addDays,
  formatMonthDay,
  formatShortDate,
  getMonthGridDays,
  getStartOfWeek,
  getTodayStr,
} from '../utils/date';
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
} from '../components/ui';

const CATEGORIES: LearningCategory[] = ['AI', 'ML', 'DSA', 'Mathematics', 'SoPY'];
const EVENT_KINDS: CalendarEventKind[] = [
  'Study Session',
  'Task Deadline',
  'Exam Date',
  'DSA Practice',
  'SoPY Session',
];

export const CalendarView: React.FC = () => {
  const { state, addCalendarEvent, updateCalendarEvent, deleteCalendarEvent, navigate, notify } =
    useApp();
  const today = getTodayStr();

  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [cursorDate, setCursorDate] = useState(today);
  const [selectedDate, setSelectedDate] = useState(today);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [dragEventId, setDragEventId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  // Quick inline scheduler in right panel
  const [quickTitle, setQuickTitle] = useState('');
  const [quickCat, setQuickCat] = useState<LearningCategory>('AI');
  const [quickKind, setQuickKind] = useState<CalendarEventKind>('Study Session');
  const [quickTime, setQuickTime] = useState('18:00');
  const [quickMins, setQuickMins] = useState(60);

  // Modal fields
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState('18:00');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [category, setCategory] = useState<LearningCategory>('AI');
  const [kind, setKind] = useState<CalendarEventKind>('Study Session');
  const [notes, setNotes] = useState('');

  const openCreate = (defaultDate = selectedDate) => {
    setEditingEvent(null);
    setTitle('');
    setDate(defaultDate);
    setStartTime('18:00');
    setDurationMinutes(60);
    setCategory('AI');
    setKind('Study Session');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (ev: CalendarEvent) => {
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
      updateCalendarEvent(editingEvent.id, {
        title: title.trim(),
        date,
        startTime: startTime || undefined,
        durationMinutes: Math.max(0, Number(durationMinutes) || 0),
        category,
        kind,
        notes,
      });
      notify('Updated calendar event.');
    } else {
      addCalendarEvent({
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
      notify('Scheduled calendar event.');
    }
    setModalOpen(false);
  };

  const handleQuickSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    addCalendarEvent({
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
      state.calendarEvents.filter(
        (ev) => categoryFilter === 'All' || ev.category === categoryFilter,
      ),
    [state.calendarEvents, categoryFilter],
  );

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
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
      {/* Top Bar */}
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
              aria-label="Previous"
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
              aria-label="Next"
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
                  ? CATEGORY_COLORS[cat].badge
                  : 'bg-[var(--bg-main)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${CATEGORY_COLORS[cat].dot}`} />
              {cat}
            </button>
          ))}
          <button
            type="button"
            onClick={() => openCreate(selectedDate)}
            className={`${btnPrimaryClass} ml-1`}
          >
            <Plus className="w-3.5 h-3.5" />
            Event
          </button>
        </div>
      </div>

      {/* Two-Pane Calendar + Selected-Day Schedule Inspector */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Calendar Grid Pane */}
        <div className="flex-1 overflow-auto">
          {viewMode === 'month' ? (
            <div className="min-w-[640px] h-full flex flex-col">
              <div className="grid grid-cols-7 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] text-[11px] font-mono uppercase text-[var(--text-muted)]">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <div
                    key={d}
                    className="py-2 px-3 border-r last:border-r-0 border-[var(--border-subtle)]"
                  >
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 flex-1">
                {monthGrid.map(({ dateStr, inMonth }) => {
                  const dayEvents = eventsByDate.get(dateStr) ?? [];
                  const isToday = dateStr === today;
                  const isSelected = dateStr === selectedDate;
                  return (
                    <div
                      key={dateStr}
                      onClick={() => setSelectedDate(dateStr)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragEventId) {
                          updateCalendarEvent(dragEventId, { date: dateStr });
                          setDragEventId(null);
                          setSelectedDate(dateStr);
                          notify('Rescheduled event.');
                        }
                      }}
                      className={`min-h-[108px] p-2 border-r border-b border-[var(--border-subtle)] flex flex-col gap-1 cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[var(--accent-muted)]/60 ring-1 ring-inset ring-[var(--accent)]'
                          : inMonth
                          ? 'bg-[var(--bg-main)] hover:bg-[var(--bg-surface)]'
                          : 'bg-[var(--bg-sidebar)]/50 hover:bg-[var(--bg-surface)]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-xs font-mono w-6 h-6 rounded-md flex items-center justify-center ${
                            isToday
                              ? 'bg-[var(--accent)] text-white font-semibold'
                              : inMonth
                              ? 'text-[var(--text-primary)]'
                              : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {Number(dateStr.slice(8, 10))}
                        </span>
                        {dayEvents.length > 0 && (
                          <span className="text-[10px] font-mono text-[var(--text-muted)]">
                            {dayEvents.length}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1 overflow-y-auto max-h-20">
                        {dayEvents.map((ev) => (
                          <div
                            key={ev.id}
                            draggable
                            onDragStart={() => setDragEventId(ev.id)}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDate(dateStr);
                              openEdit(ev);
                            }}
                            className={`px-1.5 py-0.5 rounded text-[11px] border border-l-2 truncate ${
                              CATEGORY_COLORS[ev.category].border
                            } bg-[var(--bg-surface)] border-[var(--border-subtle)] ${
                              ev.completed
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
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
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-7 h-full divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]">
              {weekDays.map((dayStr) => {
                const dayEvents = eventsByDate.get(dayStr) ?? [];
                const isToday = dayStr === today;
                const isSelected = dayStr === selectedDate;
                const dayLabel = new Date(
                  Number(dayStr.slice(0, 4)),
                  Number(dayStr.slice(5, 7)) - 1,
                  Number(dayStr.slice(8, 10)),
                ).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });

                return (
                  <div
                    key={dayStr}
                    onClick={() => setSelectedDate(dayStr)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragEventId) {
                        updateCalendarEvent(dragEventId, { date: dayStr });
                        setDragEventId(null);
                        setSelectedDate(dayStr);
                        notify('Rescheduled event.');
                      }
                    }}
                    className={`p-3 min-h-[300px] flex flex-col gap-2 cursor-pointer transition-colors ${
                      isSelected ? 'bg-[var(--accent-muted)]/40' : 'bg-[var(--bg-main)]'
                    }`}
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
                      <span
                        className={`text-xs font-medium ${
                          isToday ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {dayLabel}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openCreate(dayStr);
                        }}
                        className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {dayEvents.map((ev) => (
                        <div
                          key={ev.id}
                          draggable
                          onDragStart={() => setDragEventId(ev.id)}
                          onClick={(e) => {
                            e.stopPropagation();
                            openEdit(ev);
                          }}
                          className={`p-2 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] border-l-2 ${CATEGORY_COLORS[ev.category].border} space-y-0.5`}
                        >
                          <div
                            className={`text-xs font-medium truncate ${
                              ev.completed
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {ev.title}
                          </div>
                          <div className="text-[10px] font-mono text-[var(--text-muted)]">
                            {ev.startTime ?? 'All day'} · {ev.durationMinutes}m
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Selected-Day Schedule Inspector */}
        <aside className="lg:w-96 shrink-0 border-t lg:border-t-0 lg:border-l border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex flex-col">
          <div className="p-5 border-b border-[var(--border-subtle)] space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--accent)]">
                  Selected Day Schedule
                </div>
                <h2 className="text-sm font-medium text-[var(--text-primary)] mt-0.5">
                  {formatShortDate(selectedDate)}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('planner')}
                className="text-xs text-[var(--accent)] hover:underline cursor-pointer"
              >
                Daily Planner →
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-mono text-[var(--text-secondary)] tabular-nums">
                <span>Completed vs Planned</span>
                <span>
                  {(completedDayMins / 60).toFixed(1)}h / {(plannedDayMins / 60).toFixed(1)}h
                </span>
              </div>
              <ProgressBar
                value={completedDayMins}
                max={Math.max(1, plannedDayMins)}
                heightClass="h-1"
                tone="success"
              />
            </div>
          </div>

          {/* Selected Day Timeline List */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {selectedDayEvents.length === 0 ? (
              <EmptyState
                icon={<Clock className="w-4 h-4" />}
                title="No events on this day"
                description="Use the quick scheduler below to add a study session, DSA block, or deadline."
              />
            ) : (
              <div className="space-y-2">
                {selectedDayEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className={`p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] border-l-2 ${CATEGORY_COLORS[ev.category].border} space-y-1.5`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex items-start gap-2.5 min-w-0 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={ev.completed}
                          onChange={() =>
                            updateCalendarEvent(ev.id, { completed: !ev.completed })
                          }
                          className="mt-0.5 rounded border-[var(--border-strong)] bg-[var(--bg-main)] accent-[var(--accent)] cursor-pointer"
                        />
                        <span
                          className={`text-xs font-medium leading-snug ${
                            ev.completed
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {ev.title}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => openEdit(ev)}
                        className="text-[11px] text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer shrink-0"
                      >
                        Edit
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] pl-6">
                      <span>
                        {ev.startTime ?? 'Flexible'} · {ev.durationMinutes}m · {ev.kind}
                      </span>
                      <span className={`px-1.5 py-0.2 rounded border text-[10px] ${CATEGORY_COLORS[ev.category].badge}`}>
                        {ev.category}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Schedule Form */}
          <form
            onSubmit={handleQuickSchedule}
            className="p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-main)]/60 space-y-2.5"
          >
            <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
              Quick Schedule ({formatMonthDay(selectedDate)})
            </div>
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Session or deadline title..."
              className={`${inputClass} text-xs`}
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={quickCat}
                onChange={(e) => setQuickCat(e.target.value as LearningCategory)}
                className={`${selectClass} text-xs w-full`}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={quickKind}
                onChange={(e) => setQuickKind(e.target.value as CalendarEventKind)}
                className={`${selectClass} text-xs w-full`}
              >
                {EVENT_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="time"
                value={quickTime}
                onChange={(e) => setQuickTime(e.target.value)}
                className={`${inputClass} text-xs`}
              />
              <input
                type="number"
                min={0}
                step={15}
                value={quickMins}
                onChange={(e) => setQuickMins(Number(e.target.value))}
                className={`${inputClass} text-xs`}
                title="Duration in minutes"
              />
              <button type="submit" className={btnPrimaryClass}>
                Schedule
              </button>
            </div>
          </form>
        </aside>
      </div>

      {/* Edit / Create Event Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEvent ? 'Edit Calendar Event' : 'New Calendar Event'}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. FastAPI + SQLAlchemy Study Block"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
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
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as LearningCategory)}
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
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Event Kind</label>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as CalendarEventKind)}
                className={`${selectClass} w-full`}
              >
                {EVENT_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Duration (min)</label>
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
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex items-center justify-between pt-2">
            {editingEvent ? (
              <button
                type="button"
                onClick={() => {
                  deleteCalendarEvent(editingEvent.id);
                  setModalOpen(false);
                  notify('Event deleted.');
                }}
                className={`${btnDangerClass} text-xs py-1 px-2.5`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            ) : (
              <div />
            )}
            <div className="flex gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>
                Cancel
              </button>
              <button type="submit" className={btnPrimaryClass}>
                {editingEvent ? 'Save Changes' : 'Create Event'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
