import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

type Theme = 'light' | 'dark';

function getInitialTheme(): Theme {
  if (typeof document === 'undefined') return 'light';
  const stored = localStorage.getItem('opfico-theme');
  if (stored === 'light' || stored === 'dark') return stored;
  return 'light';
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('opfico-theme', theme);
  }, [theme]);

  return (
    <div className="opfico-theme-toggle" role="group" aria-label="Theme">
      <button
        type="button"
        className={['opfico-theme-toggle__btn', theme === 'dark' ? 'is-active' : ''].join(' ')}
        onClick={() => setTheme('dark')}
        aria-pressed={theme === 'dark'}
        aria-label="Dark mode"
      >
        <Moon size={14} />
      </button>
      <button
        type="button"
        className={['opfico-theme-toggle__btn', theme === 'light' ? 'is-active' : ''].join(' ')}
        onClick={() => setTheme('light')}
        aria-pressed={theme === 'light'}
        aria-label="Light mode"
      >
        <Sun size={14} />
      </button>
    </div>
  );
}
