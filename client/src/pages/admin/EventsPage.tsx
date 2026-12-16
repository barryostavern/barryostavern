import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useAdminApi } from '../../hooks/useAdminApi';
import { useToast } from '../../components/admin/shared/Toast';
import Toggle from '../../components/admin/shared/Toggle';
import {
  DAY_OF_WEEK_OPTIONS,
  formatDateRange,
  formatEventDateParts,
  formatMultiDayDateBlockParts,
  isEventPast,
  isMultiDayEventLive,
  isWeeklyEventLive,
  isWeeklyEventStarted,
  toInputDate,
} from '../../constants/eventSchedule';
import {
  EVENT_TYPE_LABELS,
  EVENT_TYPE_OPTIONS,
  getEventTypeCategory,
  type EventType,
  type EventTypeGroup,
} from '../../constants/eventTypes';
import type { Event, EventScheduleType } from '../../types';
import formStyles from '../../components/admin/shared/adminForm.module.css';
import styles from './EventsPage.module.css';

const EVENT_TYPE_GROUPS: EventTypeGroup[] = ['Watch parties', 'Game-day shuttles', 'Other'];

interface EventFormState {
  scheduleType: EventScheduleType;
  type: EventType;
  date: string;
  dayOfWeek: number;
  startDate: string;
  endDate: string;
  timeLabel: string;
  title: string;
  description: string;
  showButton: boolean;
  linkLabel: string;
  linkUrl: string;
}

const EMPTY_FORM: EventFormState = {
  scheduleType: 'dated',
  type: 'watch_party_football',
  date: '',
  dayOfWeek: 1,
  startDate: '',
  endDate: '',
  timeLabel: '',
  title: '',
  description: '',
  showButton: false,
  linkLabel: '',
  linkUrl: '',
};

function resolveFormScheduleType(event: Event): EventScheduleType {
  if (event.scheduleType === 'weekly') return 'weekly';
  if (event.scheduleType === 'multi_day') return 'multi_day';
  return 'dated';
}

function eventToForm(event: Event): EventFormState {
  const scheduleType = resolveFormScheduleType(event);

  return {
    scheduleType,
    type: event.type,
    date: toInputDate(event.date),
    dayOfWeek: event.dayOfWeek ?? 1,
    startDate: toInputDate(event.startDate ?? event.date),
    endDate: toInputDate(event.endDate),
    timeLabel: event.timeLabel ?? '',
    title: event.title,
    description: event.description ?? '',
    showButton: Boolean(event.linkLabel?.trim() && event.linkUrl?.trim()),
    linkLabel: event.linkLabel ?? '',
    linkUrl: event.linkUrl ?? '',
  };
}

function buildEventPayload(form: EventFormState) {
  return {
    type: form.type,
    scheduleType: form.scheduleType,
    date: form.scheduleType === 'dated' ? form.date : undefined,
    dayOfWeek: form.scheduleType === 'weekly' ? form.dayOfWeek : undefined,
    startDate:
      form.scheduleType === 'weekly' || form.scheduleType === 'multi_day'
        ? form.startDate
        : undefined,
    endDate:
      form.scheduleType === 'weekly' || form.scheduleType === 'multi_day'
        ? form.endDate
        : undefined,
    timeLabel: form.timeLabel.trim() || 'TBD',
    title: form.title.trim(),
    description: form.description.trim(),
    linkLabel: form.showButton ? form.linkLabel.trim() : '',
    linkUrl: form.showButton ? form.linkUrl.trim() : '',
  };
}

function scheduleHelpText(scheduleType: EventScheduleType): string {
  if (scheduleType === 'weekly') {
    return 'Shows on the public site once the start date arrives, through the end date. The day-of-week label appears on each weekly card.';
  }

  if (scheduleType === 'multi_day') {
    return 'Back-to-back days for one event — like a tournament running Thursday through Sunday. Shows until the last day passes.';
  }

  return 'A one-time event on a single date. The event date appears at the top of each card.';
}

function EventsPage() {
  const { adminFetch } = useAdminApi();
  const { toast } = useToast();
  const formRef = useRef<HTMLElement>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [form, setForm] = useState<EventFormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadEvents = useCallback(async () => {
    const data = await adminFetch<Event[]>('/admin/events');
    setEvents(data);
  }, [adminFetch]);

  useEffect(() => {
    loadEvents()
      .catch(() => toast('Could not load events', 'error'))
      .finally(() => setLoading(false));
  }, [loadEvents, toast]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleEdit = (item: Event) => {
    setEditingId(item._id);
    setForm(eventToForm(item));
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!form.title.trim()) {
      toast('Title is required', 'error');
      return;
    }

    if (form.scheduleType === 'dated' && !form.date) {
      toast('Date is required for a specific event', 'error');
      return;
    }

    if (form.scheduleType === 'weekly' && (!form.startDate || !form.endDate)) {
      toast('Start and end dates are required for weekly events', 'error');
      return;
    }

    if (form.scheduleType === 'multi_day' && (!form.startDate || !form.endDate)) {
      toast('Start and end dates are required for multi-day events', 'error');
      return;
    }

    if (
      form.scheduleType === 'multi_day' &&
      form.startDate &&
      form.endDate &&
      form.endDate < form.startDate
    ) {
      toast('End date must be on or after the start date', 'error');
      return;
    }

    if (form.showButton && (!form.linkLabel.trim() || !form.linkUrl.trim())) {
      toast('Add both a button name and a link, or turn the button off', 'error');
      return;
    }

    setSubmitting(true);

    try {
      const payload = buildEventPayload(form);

      if (editingId) {
        await adminFetch<Event>(`/admin/events/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        toast('Event updated', 'success');
      } else {
        await adminFetch<Event>('/admin/events', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast('Event added', 'success');
      }

      resetForm();
      await loadEvents();
    } catch (error) {
      toast(
        error instanceof Error
          ? error.message
          : editingId
            ? 'Could not update event'
            : 'Could not add event',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (eventId: string, title: string) => {
    if (!window.confirm(`Delete "${title}"?`)) return;

    try {
      await adminFetch(`/admin/events/${eventId}`, { method: 'DELETE' });
      if (editingId === eventId) {
        resetForm();
      }
      await loadEvents();
      toast('Event deleted', 'success');
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not delete event', 'error');
    }
  };

  return (
    <div>
      <h1 className={formStyles.pageTitle}>Events</h1>

      <section
        ref={formRef}
        className={`${formStyles.panel} ${styles.section} ${editingId ? styles.editingPanel : ''}`}
      >
        <h2 className={formStyles.sectionTitle}>
          {editingId ? 'Edit event' : 'Add event'}
        </h2>
        <form className={styles.formGrid} onSubmit={handleSubmit}>
          <div className={styles.fullWidth}>
            <span className={formStyles.fieldLabel}>Schedule</span>
            <div className={styles.scheduleOptions}>
              <label className={styles.scheduleOption}>
                <input
                  type="radio"
                  name="schedule-type"
                  value="dated"
                  checked={form.scheduleType === 'dated'}
                  onChange={() => setForm({ ...form, scheduleType: 'dated' })}
                />
                <span>Specific date</span>
              </label>
              <label className={styles.scheduleOption}>
                <input
                  type="radio"
                  name="schedule-type"
                  value="multi_day"
                  checked={form.scheduleType === 'multi_day'}
                  onChange={() => setForm({ ...form, scheduleType: 'multi_day' })}
                />
                <span>Multiple days</span>
              </label>
              <label className={styles.scheduleOption}>
                <input
                  type="radio"
                  name="schedule-type"
                  value="weekly"
                  checked={form.scheduleType === 'weekly'}
                  onChange={() => setForm({ ...form, scheduleType: 'weekly' })}
                />
                <span>Weekly</span>
              </label>
            </div>
            <p className={styles.help}>{scheduleHelpText(form.scheduleType)}</p>
          </div>

          <div>
            <label className={formStyles.fieldLabel} htmlFor="event-type">
              Type
            </label>
            <select
              id="event-type"
              className={formStyles.select}
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as EventType })}
            >
              {EVENT_TYPE_GROUPS.map((group) => (
                <optgroup key={group} label={group}>
                  {EVENT_TYPE_OPTIONS.filter((option) => option.group === group).map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          {form.scheduleType === 'dated' ? (
            <div>
              <label className={formStyles.fieldLabel} htmlFor="event-date">
                Date
              </label>
              <input
                id="event-date"
                type="date"
                className={formStyles.input}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </div>
          ) : form.scheduleType === 'multi_day' ? (
            <>
              <div>
                <label className={formStyles.fieldLabel} htmlFor="event-start-date">
                  First day
                </label>
                <input
                  id="event-start-date"
                  type="date"
                  className={formStyles.input}
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className={formStyles.fieldLabel} htmlFor="event-end-date">
                  Last day
                </label>
                <input
                  id="event-end-date"
                  type="date"
                  className={formStyles.input}
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  required
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className={formStyles.fieldLabel} htmlFor="event-day">
                  Day of week
                </label>
                <select
                  id="event-day"
                  className={formStyles.select}
                  value={form.dayOfWeek}
                  onChange={(e) =>
                    setForm({ ...form, dayOfWeek: Number(e.target.value) })
                  }
                >
                  {DAY_OF_WEEK_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={formStyles.fieldLabel} htmlFor="event-start-date">
                  Start date
                </label>
                <input
                  id="event-start-date"
                  type="date"
                  className={formStyles.input}
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className={formStyles.fieldLabel} htmlFor="event-end-date">
                  End date
                </label>
                <input
                  id="event-end-date"
                  type="date"
                  className={formStyles.input}
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  required
                />
              </div>
            </>
          )}

          <div>
            <label className={formStyles.fieldLabel} htmlFor="event-time">
              Time
            </label>
            <input
              id="event-time"
              type="text"
              className={formStyles.input}
              placeholder="e.g. 6:30 PM"
              value={form.timeLabel}
              onChange={(e) => setForm({ ...form, timeLabel: e.target.value })}
            />
          </div>

          <div className={styles.fullWidth}>
            <label className={formStyles.fieldLabel} htmlFor="event-title">
              Title
            </label>
            <input
              id="event-title"
              type="text"
              className={formStyles.input}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>

          <div className={styles.fullWidth}>
            <label className={formStyles.fieldLabel} htmlFor="event-description">
              Description
            </label>
            <textarea
              id="event-description"
              className={formStyles.textarea}
              maxLength={400}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <p className={formStyles.charCount}>{form.description.length}/400</p>
            <p className={styles.fieldHint}>
              A web address in the description becomes a link on the calendar.
            </p>
          </div>

          <div className={styles.fullWidth}>
            <Toggle
              checked={form.showButton}
              label="Button"
              onLabel="On"
              offLabel="Off"
              onChange={(showButton) => setForm({ ...form, showButton })}
            />
            {form.showButton ? (
              <div className={styles.buttonFields}>
                <div>
                  <label className={formStyles.fieldLabel} htmlFor="event-link-label">
                    Button text
                  </label>
                  <input
                    id="event-link-label"
                    type="text"
                    className={formStyles.input}
                    maxLength={40}
                    placeholder="Get tickets"
                    value={form.linkLabel}
                    onChange={(e) => setForm({ ...form, linkLabel: e.target.value })}
                  />
                </div>
                <div>
                  <label className={formStyles.fieldLabel} htmlFor="event-link-url">
                    Button link
                  </label>
                  <input
                    id="event-link-url"
                    type="text"
                    className={formStyles.input}
                    maxLength={300}
                    placeholder="/christmas-party"
                    value={form.linkUrl}
                    onChange={(e) => setForm({ ...form, linkUrl: e.target.value })}
                  />
                </div>
                <p className={styles.fieldHint}>
                  Use a page on this site, like /christmas-party, or a full web address.
                </p>
              </div>
            ) : (
              <p className={styles.fieldHint}>Turn this on to add a button under the event.</p>
            )}
          </div>

          <div className={`${styles.fullWidth} ${styles.formActions}`}>
            <button type="submit" className="btn btn-green" disabled={submitting}>
              {submitting
                ? editingId
                  ? 'Saving…'
                  : 'Adding…'
                : editingId
                  ? 'Save changes'
                  : 'Add event'}
            </button>
            {editingId ? (
              <button type="button" className="btn btn-outline" onClick={resetForm}>
                Cancel edit
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <section className={`${formStyles.panel} ${styles.section}`}>
        <h2 className={formStyles.sectionTitle}>All events</h2>
        {loading ? (
          <ul className={styles.eventList} aria-busy="true">
            {[0, 1, 2].map((key) => (
              <li key={key} className={styles.eventRow} aria-hidden="true">
                <div className={`${styles.dateBlock} ${styles.skeletonBlock} skeletonPulse`} />
                <div className={`${styles.eventBody} ${styles.skeletonBody} skeletonPulse`} />
              </li>
            ))}
          </ul>
        ) : events.length === 0 ? (
          <p className={styles.empty}>No events yet.</p>
        ) : (
          <ul className={styles.eventList}>
            {events.map((item) => {
              const isWeekly = item.scheduleType === 'weekly';
              const isMultiDay = item.scheduleType === 'multi_day';
              const past = isEventPast({
                scheduleType: item.scheduleType ?? 'dated',
                date: item.date ?? item.startDate ?? '',
                endDate: item.endDate,
              });
              const { month, day } = isWeekly
                ? {
                    month: 'WK',
                    day:
                      DAY_OF_WEEK_OPTIONS.find((d) => d.value === item.dayOfWeek)
                        ?.label.slice(0, 3)
                        .toUpperCase() ?? '—',
                  }
                : isMultiDay
                  ? formatMultiDayDateBlockParts(item.startDate, item.endDate)
                  : formatEventDateParts(item.date);
              const scheduleRange = isWeekly
                ? formatDateRange(item.startDate, item.endDate)
                : isMultiDay
                  ? formatDateRange(item.startDate, item.endDate)
                  : null;
              const weeklyLive = isWeekly && isWeeklyEventLive(item);
              const weeklyStarted = isWeekly && isWeeklyEventStarted(item);
              const multiDayLive = isMultiDay && isMultiDayEventLive(item);
              const isEditing = editingId === item._id;

              return (
                <li
                  key={item._id}
                  className={`${styles.eventRow} ${past ? styles.past : ''} ${isEditing ? styles.editingRow : ''}`}
                >
                  <div
                    className={`${styles.dateBlock} ${isWeekly ? styles.weeklyBlock : ''} ${isMultiDay ? styles.multiDayBlock : ''}`}
                  >
                    <span className={styles.month}>{month}</span>
                    <span className={styles.day}>{day}</span>
                  </div>
                  <div className={styles.eventBody}>
                    <div className={styles.eventHeader}>
                      <h3 className={styles.eventTitle}>{item.title}</h3>
                      <span className={`pill ${styles[`type_${getEventTypeCategory(item.type)}`]}`}>
                        {EVENT_TYPE_LABELS[item.type]}
                      </span>
                      {isWeekly ? <span className={`pill ${styles.schedulePill}`}>Weekly</span> : null}
                      {isMultiDay ? (
                        <span className={`pill ${styles.schedulePill}`}>Multiple days</span>
                      ) : null}
                      {isWeekly && !weeklyStarted && !past ? (
                        <span className={`pill ${styles.upcomingPill}`}>Starts later</span>
                      ) : null}
                      {isMultiDay && !multiDayLive && !past ? (
                        <span className={`pill ${styles.upcomingPill}`}>Starts later</span>
                      ) : null}
                      {weeklyLive && weeklyStarted ? (
                        <span className={`pill ${styles.livePill}`}>Live on site</span>
                      ) : null}
                      {multiDayLive ? (
                        <span className={`pill ${styles.livePill}`}>Live on site</span>
                      ) : null}
                      {past ? <span className={`pill past ${styles.pastPill}`}>Past · hidden</span> : null}
                    </div>
                    <p className={styles.eventTime}>{item.timeLabel}</p>
                    {scheduleRange ? <p className={styles.eventSchedule}>{scheduleRange}</p> : null}
                    {item.description ? <p className={styles.eventDesc}>{item.description}</p> : null}
                    {item.linkLabel && item.linkUrl ? (
                      <p className={styles.eventDesc}>Button: {item.linkLabel}</p>
                    ) : null}
                  </div>
                  <div className={styles.rowActions}>
                    <button
                      type="button"
                      className={styles.editBtn}
                      aria-label={`Edit event: ${item.title}`}
                      onClick={() => handleEdit(item)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className={formStyles.btnDanger}
                      aria-label={`Delete event: ${item.title}`}
                      onClick={() => handleDelete(item._id, item.title)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

export default EventsPage;
