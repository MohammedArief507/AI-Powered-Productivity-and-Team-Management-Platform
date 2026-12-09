// The things the assistant can do. Pressing one sends it as a message.
export const SUGGESTIONS = [
  'Show my pending tasks',
  'Show my overdue tasks',
  'What should I do today?',
  'Generate a daily work plan',
  'Create a task for tomorrow',
  'Suggest task priorities',
  'Summarize my productivity',
  'Show my project progress',
  'Generate my weekly productivity summary',
];

export default function SuggestionChips({ onPick, disabled, compact }) {
  return (
    <div className={compact ? 'flex gap-2 overflow-x-auto px-3 pb-2' : 'flex flex-wrap justify-center gap-2'}>
      {SUGGESTIONS.map((text) => (
        <button
          key={text}
          onClick={() => onPick(text)}
          disabled={disabled}
          className="shrink-0 rounded-full border border-ai/40 bg-card px-3.5 py-1.5 text-sm font-semibold text-ink transition-colors hover:bg-ai/10 disabled:opacity-50"
        >
          {text}
        </button>
      ))}
    </div>
  );
}
