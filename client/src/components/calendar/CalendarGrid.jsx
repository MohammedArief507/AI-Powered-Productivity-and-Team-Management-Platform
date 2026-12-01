import { WEEKDAYS, longDate, chipClass, dotClass } from '../../utils/calendar.js';

const MAX_CHIPS = 2;
const MAX_DOTS = 4;

// The month. Each day is a button; pressing it selects the day.
export default function CalendarGrid({ cells, eventsByDate, selectedDate, today, onSelect }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line">
      <div className="grid grid-cols-7 gap-px bg-line">
        {WEEKDAYS.map((name) => (
          <div key={name} className="bg-card py-2 text-center text-xs font-bold text-muted">
            {name}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-px bg-line">
        {cells.map(({ date, day, inMonth }) => {
          const events = eventsByDate.get(date) || [];
          const isToday = date === today;
          const isSelected = date === selectedDate;
          const extraChips = events.length - MAX_CHIPS;
          const extraDots = events.length - MAX_DOTS;

          return (
            <button
              key={date}
              onClick={() => onSelect(date, inMonth)}
              aria-label={`${longDate(date)}${events.length ? `, ${events.length} due` : ''}`}
              aria-pressed={isSelected}
              aria-current={isToday ? 'date' : undefined}
              className={`min-h-[4.25rem] p-1.5 text-left align-top transition-colors hover:bg-page sm:min-h-[6.5rem] ${
                inMonth ? 'bg-card' : 'bg-page'
              } ${isSelected ? 'relative z-10 ring-2 ring-inset ring-primary' : ''}`}
            >
              <span
                className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
                  isToday ? 'bg-primary text-on-primary' : inMonth ? 'text-ink' : 'text-muted/60'
                }`}
              >
                {day}
              </span>

              {/* Labels on larger screens */}
              <span className="mt-1 hidden space-y-1 sm:block">
                {events.slice(0, MAX_CHIPS).map((event) => (
                  <span
                    key={`${event.type}-${event.id}`}
                    className={`block truncate rounded-md px-1.5 py-0.5 text-xs font-semibold ${chipClass(event, today)}`}
                  >
                    {event.title}
                  </span>
                ))}
                {extraChips > 0 && <span className="block px-1 text-xs font-semibold text-muted">+{extraChips} more</span>}
              </span>

              {/* Dots on phones */}
              <span className="mt-1 flex flex-wrap items-center gap-1 sm:hidden">
                {events.slice(0, MAX_DOTS).map((event) => (
                  <span key={`${event.type}-${event.id}`} className={`h-1.5 w-1.5 rounded-full ${dotClass(event, today)}`} />
                ))}
                {extraDots > 0 && <span className="text-[10px] font-semibold text-muted">+{extraDots}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
