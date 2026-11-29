import { FiCheck } from 'react-icons/fi';

export default function Logo({ light = false, className = '' }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
          light ? 'bg-white text-primary' : 'bg-primary text-on-primary'
        }`}
      >
        <FiCheck size={20} strokeWidth={3} />
      </span>
      <span
        className={`text-lg font-extrabold tracking-tight ${light ? 'text-white' : 'text-ink'}`}
      >
        AI Productivity Hub
      </span>
    </div>
  );
}
