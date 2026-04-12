// src/components/layout/BottomNav.jsx
import { NavLink } from 'react-router-dom';
import { Home, Dumbbell, Utensils, BookOpen, LineChart, Flame } from 'lucide-react';
import clsx from 'clsx';

const BottomNav = () => {
  const navItems = [
    { name: 'Home',    path: '/',       icon: Home       },
    { name: 'Workout', path: '/workout',icon: Dumbbell   },
    { name: 'Food',    path: '/food',   icon: Utensils   },
    { name: 'Cardio',  path: '/cardio', icon: Flame      },
    { name: 'Journal', path: '/journal',icon: BookOpen   },
    { name: 'Stats',   path: '/stats',  icon: LineChart  },  // was /progress → now /stats hub
  ];

  return (
    <nav className="absolute bottom-0 left-0 right-0 w-full h-20 bg-white border-t border-slate-200 z-60 px-1 pb-6">
      <ul className="flex items-center justify-between h-full max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.name} className="flex-1">
              <NavLink
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  clsx(
                    'flex flex-col items-center justify-center w-full h-full space-y-0.5 transition-colors duration-200',
                    isActive
                      ? 'text-brand-primary'
                      : 'text-slate-400 hover:text-slate-600'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={clsx('w-5 h-5 transition-transform duration-200', isActive && 'scale-110')}
                      strokeWidth={isActive ? 2.5 : 2}
                    />
                    <span className={clsx('text-[9px] font-medium', isActive && 'font-bold')}>
                      {item.name}
                    </span>
                  </>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default BottomNav;
