import { NavLink } from 'react-router-dom';

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: '▦' },
  { to: '/meetings', label: 'Meetings', icon: '◷' },
  { to: '/todos', label: 'To-Dos', icon: '◻' },
];

export default function Sidebar() {
  return (
    <>
      {/* Mobile Top Header */}
      <div className="md:hidden flex items-center justify-between px-6 py-4 bg-white border-b border-gray-200 shrink-0 sticky top-0 z-40">
        <span className="text-xl font-bold text-brand-500">Briefly</span>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-56 bg-white border-r border-gray-200 flex-col shrink-0">
        <div className="px-6 py-5 border-b border-gray-100">
          <span className="text-xl font-bold text-brand-500">Briefly</span>
          <p className="text-xs text-gray-400 mt-0.5">Meeting Intelligence</p>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {links.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-600'
                    : 'text-gray-600 hover:bg-gray-100'
                }`
              }
            >
              <span className="text-base">{link.icon}</span>
              {link.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-gray-200 flex justify-around items-center px-2 py-2 pb-safe z-50 shadow-[0_-4px_20px_-2px_rgba(0,0,0,0.05)]">
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 p-2 rounded-lg text-[10px] font-medium transition-all ${
                isActive
                  ? 'text-brand-600 scale-105'
                  : 'text-gray-500 hover:text-gray-900'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className={`text-xl transition-colors ${isActive ? 'text-brand-500' : ''}`}>{link.icon}</span>
                {link.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
