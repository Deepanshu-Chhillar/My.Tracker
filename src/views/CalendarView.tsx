import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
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
  Panel,
  SectionHeader,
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
  const { state, addCalendarEvent, updateCalendarEvent, deleteCalendarEvent } = useApp();
  const today = getTodayStr();

  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');
  const [cursorDate, setCursorDate] = useState(today);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [dragEventId, setDragEventId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState('18:00');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [category, setCategory] = useState<LearningCategory>('AI');
  const [kind, setKind] = useState<CalendarEventKind>('Study Session');
  const [notes, setNotes] = useState('');

  const openCreate = (defaultDate = cursorDate) => {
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
    }
    setModalOpen(false);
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

  const [cy, cm] = cursorDate.split('-').map(Number);
  const monthGrid = getMonthGridDays(cy, cm - 1);
  const weekStart = getStartOfWeek(cursorDate);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const stepCursor = (dir: -1 | 1) => {
    if (viewMode === 'day') {
      setCursorDate(addDays(cursorDate, dir));
    } else if (viewMode === 'week') {
      setCursorDate(addDays(cursorDate, dir * 7));
    } else {
      const dt = new Date(cy, cm - 1 + dir, 1);
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      setCursorDate(`${y}-${m}-01`);
    }
  };

  const headerLabel = useMemo(() => {
    if (viewMode === 'day') return formatShortDate(cursorDate);
    if (viewMode === 'week') return `${formatMonthDay(weekDays[0])} – ${formatMonthDay(weekDays[6])}`;
    const dt = new Date(cy, cm - 1, 1);
    return dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [viewMode, cursorDate, cy, cm, weekDays]);

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Study Calendar & Deadlines"
        subtitle="Schedule study blocks, DSA sessions, SoPY sprints, task deadlines, and B.Tech exams."
        actions={
          <button type="button" onClick={() => openCreate(cursorDate)} className={btnPrimaryClass}>
            <Plus className="w-3.5 h-3.5" />
            Add Event
          </button>
        }
      />

      {/* Controls Bar */}
      <Panel className="p-3.5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md bg-[#0b0d10] border border-[#232834] p-0.5">
            {(['month', 'week', 'day'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1 rounded text-xs font-medium capitalize cursor-pointer ${
                  viewMode === mode
                    ? 'bg-[#1d222c] text-[#e6edf3]'
                    : 'text-[#9aa4b2] hover:text-[#e6edf3]'
                }`}
              >
                {mode === 'day' ? 'Daily Agenda' : mode}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 ml-1">
            <button
              type="button"
              onClick={() => stepCursor(-1)}
              className="p-1.5 rounded bg-[#171b23] border border-[#232834] text-[#9aa4b2] hover:text-[#e6edf3] cursor-pointer"
              aria-label="Previous"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursorDate(today)}
              className={`${btnSecondaryClass} text-xs py-1 px-2.5`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => stepCursor(1)}
              className="p-1.5 rounded bg-[#171b23] border border-[#232834] text-[#9aa4b2] hover:text-[#e6edf3] cursor-pointer"
              aria-label="Next"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <span className="text-sm font-semibold text-[#e6edf3] ml-2">{headerLabel}</span>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('All')}
            className={`px-2.5 py-1 rounded text-xs border cursor-pointer ${
              categoryFilter === 'All'
                ? 'bg-[#1d222c] border-[#2f3646] text-[#e6edf3]'
                : 'bg-[#0b0d10] border-[#232834] text-[#9aa4b2]'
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
                  : 'bg-[#0b0d10] border-[#232834] text-[#9aa4b2] hover:text-[#e6edf3]'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${CATEGORY_COLORS[cat].dot}`} />
              {cat}
            </button>
          ))}
        </div>
      </Panel>

      {/* MONTHLY VIEW */}
      {viewMode === 'month' && (
        <Panel className="overflow-hidden">
          <div className="grid grid-cols-7 border-b border-[#232834] bg-[#0e1116] text-[11px] font-mono uppercase text-[#687385]">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="py-2 px-2.5 border-r last:border-r-0 border-[#232834]">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthGrid.map(({ dateStr, inMonth }) => {
              const dayEvents = eventsByDate.get(dateStr) ?? [];
              const isToday = dateStr === today;
              return (
                <div
                  key={dateStr}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragEventId) {
                      updateCalendarEvent(dragEventId, { date: dateStr });
                      setDragEventId(null);
                    }
                  }}
                  className={`min-h-[108px] p-1.5 border-r border-b border-[#232834] flex flex-col gap-1 ${
                    inMonth ? 'bg-[#12151b]' : 'bg-[#0b0d10]/70'
                  }`}
                >
                  <div className="flex items-center justify-between px-1">
                    <button
                      type="button"
                      onClick={() => {
                        setCursorDate(dateStr);
                        setViewMode('day');
                      }}
                      className={`text-xs font-mono w-6 h-6 rounded flex items-center justify-center cursor-pointer ${
                        isToday
                          ? 'bg-sky-500 text-[#0b0d10] font-semibold'
                          : inMonth
                          ? 'text-[#e6edf3] hover:bg-[#1d222c]'
                          : 'text-[#687385]'
                      }`}
                    >
                      {Number(dateStr.slice(8, 10))}
                    </button>
                    <button
                      type="button"
                      onClick={() => openCreate(dateStr)}
                      className="text-[#687385] hover:text-sky-400 text-xs px-1 cursor-pointer"
                      title={`Add event on ${dateStr}`}
                    >
                      +
                    </button>
                  </div>

                  <div className="space-y-1 overflow-y-auto max-h-20">
                    {dayEvents.map((ev) => (
                      <div
                        key={ev.id}
                        draggable
                        onDragStart={() => setDragEventId(ev.id)}
                        onClick={() => openEdit(ev)}
                        className={`px-1.5 py-0.5 rounded text-[11px] border border-l-2 truncate cursor-pointer ${
                          CATEGORY_COLORS[ev.category].border
                        } bg-[#171b23] border-[#232834] ${
                          ev.completed ? 'line-through text-[#687385]' : 'text-[#e6edf3]'
                        }`}
                        title={`${ev.title} (${ev.kind})`}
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
        </Panel>
      )}

      {/* WEEKLY VIEW */}
      {viewMode === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map((dayStr) => {
            const dayEvents = eventsByDate.get(dayStr) ?? [];
            const isToday = dayStr === today;
            const dayLabel = new Date(
              Number(dayStr.slice(0, 4)),
              Number(dayStr.slice(5, 7)) - 1,
              Number(dayStr.slice(8, 10)),
            ).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });

            return (
              <Panel
                key={dayStr}
                className={`p-3 min-h-[260px] flex flex-col gap-2 ${
                  isToday ? 'border-sky-400/50' : ''
                }`}
              >
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragEventId) {
                      updateCalendarEvent(dragEventId, { date: dayStr });
                      setDragEventId(null);
                    }
                  }}
                  className="flex-1 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-[#232834]">
                    <span className={`text-xs font-semibold ${isToday ? 'text-sky-400' : 'text-[#e6edf3]'}`}>
                      {dayLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => openCreate(dayStr)}
                      className="text-xs text-[#687385] hover:text-sky-400 cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  {dayEvents.length === 0 ? (
                    <div className="text-[11px] text-[#687385] py-6 text-center">No events</div>
                  ) : (
                    dayEvents.map((ev) => (
                      <div
                        key={ev.id}
                        draggable
                        onDragStart={() => setDragEventId(ev.id)}
                        className={`p-2 rounded bg-[#0e1116] border border-[#232834] border-l-2 ${CATEGORY_COLORS[ev.category].border} space-y-1`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(ev)}
                            className={`text-xs font-medium text-left hover:text-sky-400 cursor-pointer ${
                              ev.completed ? 'line-through text-[#687385]' : 'text-[#e6edf3]'
                            }`}
                          >
                            {ev.title}
                          </button>
                          <button
                            type="button"
                            onClick={() => updateCalendarEvent(ev.id, { completed: !ev.completed })}
                            className={`shrink-0 cursor-pointer ${
                              ev.completed ? 'text-emerald-400' : 'text-[#687385] hover:text-[#e6edf3]'
                            }`}
                            title="Toggle complete"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="text-[10px] font-mono text-[#687385]">
                          {ev.startTime ?? 'All day'} · {ev.durationMinutes}m · {ev.category}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      {/* DAILY AGENDA VIEW */}
      {viewMode === 'day' && (
        <Panel className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#e6edf3]">
              Agenda for {formatShortDate(cursorDate)}
            </h2>
            <button type="button" onClick={() => openCreate(cursorDate)} className={btnSecondaryClass}>
              <Plus className="w-3.5 h-3.5" />
              Add to {formatMonthDay(cursorDate)}
            </button>
          </div>
          {(eventsByDate.get(cursorDate) ?? []).length === 0 ? (
            <EmptyState
              title="No events scheduled for this day"
              description="Add a study session, DSA practice block, SoPY sprint, or exam deadline."
            />
          ) : (
            <div className="space-y-2.5">
              {(eventsByDate.get(cursorDate) ?? []).map((ev) => (
                <div
                  key={ev.id}
                  className={`p-3.5 rounded-md bg-[#0e1116] border border-[#232834] border-l-2 ${CATEGORY_COLORS[ev.category].border} flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={ev.completed}
                      onChange={() => updateCalendarEvent(ev.id, { completed: !ev.completed })}
                      className="mt-1 rounded border-[#2f3646] bg-[#0b0d10] cursor-pointer"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-medium ${
                            ev.completed ? 'line-through text-[#687385]' : 'text-[#e6edf3]'
                          }`}
                        >
                          {ev.title}
                        </span>
                        <span className={`text-[11px] px-2 py-0.5 rounded border ${CATEGORY_COLORS[ev.category].badge}`}>
                          {ev.category}
                        </span>
                        <span className="text-[11px] text-[#9aa4b2]">{ev.kind}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-[#687385] font-mono mt-1">
                        <span>{ev.startTime ? `Start: ${ev.startTime}` : 'Flexible time'}</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {ev.durationMinutes}m
                        </span>
                      </div>
                      {ev.notes && <p className="text-xs text-[#9aa4b2] mt-1.5">{ev.notes}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(ev)}
                      className={`${btnSecondaryClass} text-xs py-1 px-2.5`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCalendarEvent(ev.id)}
                      className="p-1.5 rounded bg-[#171b23] border border-[#232834] text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      aria-label="Delete event"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      )}

      {/* Event Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEvent ? 'Edit Calendar Event' : 'New Calendar Event'}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-xs text-[#9aa4b2] mb-1">Title</label>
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
              <label className="block text-xs text-[#9aa4b2] mb-1">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs text-[#9aa4b2] mb-1">Start Time</label>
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
              <label className="block text-xs text-[#9aa4b2] mb-1">Category</label>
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
              <label className="block text-xs text-[#9aa4b2] mb-1">Event Kind</label>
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
              <label className="block text-xs text-[#9aa4b2] mb-1">Duration (min)</label>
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
            <label className="block text-xs text-[#9aa4b2] mb-1">Notes</label>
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
                }}
                className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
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

