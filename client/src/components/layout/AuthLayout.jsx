import { FiCheckSquare, FiUsers, FiCpu } from 'react-icons/fi';
import Logo from '../common/Logo.jsx';

const points = [
  { icon: FiCheckSquare, text: 'Personal to-dos and project tasks, side by side' },
  { icon: FiUsers, text: 'Teams where each person has a role in every project' },
  { icon: FiCpu, text: 'An assistant that answers from your real task data' },
];

// Shared design for the Login and Register pages
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen bg-page lg:grid-cols-[5fr_6fr]">
      <aside className="hidden flex-col justify-between bg-sidebar p-12 text-white lg:flex">
        <Logo light />
        <div>
          <h2 className="max-w-md text-4xl font-extrabold leading-tight tracking-tight">
            Everything your team is working on, in one place.
          </h2>
          <ul className="mt-8 space-y-4">
            {points.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-[15px] font-medium text-white/90">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <Icon size={18} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-white/75">Final-year project · MERN stack with Gemini AI</p>
      </aside>

      <main className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Logo className="mb-8 lg:hidden" />
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">{title}</h1>
          <p className="mt-2 text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-sm text-muted">{footer}</p>
        </div>
      </main>
    </div>
  );
}
