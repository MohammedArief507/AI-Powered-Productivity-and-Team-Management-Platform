import hubIcon from '../../../ai-productivity-hub-icon.png';

export default function Logo({ light = false, className = '' }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <img
        src={hubIcon}
        alt=""
        className="h-9 w-9 rounded-xl object-contain"
      />
      <span
        className={`text-lg font-extrabold tracking-tight ${light ? 'text-white' : 'text-ink'}`}
      >
        AI Productivity Hub
      </span>
    </div>
  );
}
