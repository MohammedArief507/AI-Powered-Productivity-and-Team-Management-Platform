import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import Button from '../components/common/Button.jsx';
import Spinner from '../components/common/Spinner.jsx';
import CalendarGrid from '../components/calendar/CalendarGrid.jsx';
import DayDetails from '../components/calendar/DayDetails.jsx';
import UpcomingSchedule from '../components/calendar/UpcomingSchedule.jsx';
import { getCalendar } from '../services/calendarApi.js';
import { buildMonthGrid, firstOfMonth, monthLabel, monthOf, shiftMonth } from '../utils/calendar.js';
import { todayString } from '../utils/dates.js';
import { getErrorMessage } from '../utils/errors.js';

const legend = [
  { color: 'bg-info', label: 'To-do' },
  { color: 'bg-primary', label: 'Project task' },
  { color: 'bg-warning', label: 'Project deadline' },
  { color: 'bg-danger', label: 'Overdue' },
  { color: 'bg-muted', label: 'Completed' },
];

export default function Calendar() {
  const today = todayString();

  const [cursor, setCursor] = useState(() => monthOf(today)); // the month on screen
  const [selectedDate, setSelectedDate] = useState(today);
  const [events, setEvents] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const cells = useMemo(() => buildMonthGrid(cursor.year, cursor.month), [cursor]);
  const from = cells[0].date;
  const to = cells[cells.length - 1].date;

  // If the user changes month quickly, ignore answers that arrive late
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setLoading(true);
    try {
      const { data } = await getCalendar(from, to);
      if (requestId !== latestRequest.current) return;
      setEvents(data.events);
      setUpcoming(data.upcoming);
      setError('');
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(getErrorMessage(err));
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  // Group the items by day so each cell can find its own
  const eventsByDate = useMemo(() => {
    const map = new Map();
    events.forEach((event) => {
      if (!map.has(event.date)) map.set(event.date, []);
      map.get(event.date).push(event);
    });
    return map;
  }, [events]);

  // ----- Navigation -----
  const goToMonth = (next) => {
    setCursor(next);
    // Select today when going to the current month, otherwise the 1st
    setSelectedDate(monthOf(today).year === next.year && monthOf(today).month === next.month ? today : firstOfMonth(next));
  };

  const goToDate = (date) => {
    setCursor(monthOf(date));
    setSelectedDate(date);
  };

  const handleSelect = (date, inMonth) => {
    setSelectedDate(date);
    if (!inMonth) setCursor(monthOf(date)); // pressing a grey day opens its month
  };

  const monthHasEvents = events.some((e) => monthOf(e.date).month === cursor.month && monthOf(e.date).year === cursor.year);

  return (
    <div className="space-y-5">
      {/* Month heading and navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-extrabold text-ink" aria-live="polite">
            {monthLabel(cursor)}
          </h2>
          {loading && (
            <span className="text-primary">
              <Spinner size={18} />
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => goToDate(today)}>
            Today
          </Button>
          <Button variant="secondary" onClick={() => goToMonth(shiftMonth(cursor, -1))} aria-label="Previous month" className="!px-3">
            <FiChevronLeft size={18} />
          </Button>
          <Button variant="secondary" onClick={() => goToMonth(shiftMonth(cursor, 1))} aria-label="Next month" className="!px-3">
            <FiChevronRight size={18} />
          </Button>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
          <span>Could not load the calendar. {error}</span>
          <Button variant="secondary" onClick={load}>
            Try again
          </Button>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-3">
          <CalendarGrid
            cells={cells}
            eventsByDate={eventsByDate}
            selectedDate={selectedDate}
            today={today}
            onSelect={handleSelect}
          />

          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Colour key">
            {legend.map(({ color, label }) => (
              <li key={label} className="flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${color}`} />
                {label}
              </li>
            ))}
          </ul>

          {!loading && !error && !monthHasEvents && (
            <p className="text-sm text-muted">Nothing is due in {monthLabel(cursor)}.</p>
          )}
        </div>

        <div className="space-y-5">
          <DayDetails date={selectedDate} events={eventsByDate.get(selectedDate) || []} today={today} />
          <UpcomingSchedule items={upcoming} today={today} onPick={goToDate} />
        </div>
      </div>
    </div>
  );
}
