import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { History, Home, Info, Menu, Moon, Sparkles, Sun, X } from 'lucide-react';
import type { NavTab, ThemeMode } from '../types/translator';

interface HeaderProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  historyCount: number;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'history', label: 'History', icon: History },
  { id: 'about', label: 'About', icon: Info },
];

export function Header({
  activeTab,
  onTabChange,
  theme,
  onToggleTheme,
  historyCount,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (tab: NavTab) => {
    onTabChange(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-purple-100/80 jarvis-glass dark:border-violet-900/40">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand Logo & Title */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="group flex items-center gap-3.5 text-left focus:outline-none"
        >
          <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-600 text-white shadow-purple-btn transition-transform duration-200 group-hover:scale-105">
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="8.5" className="opacity-45" />
              <path d="M12 3.5a13 13 0 0 1 0 17" />
              <path d="M12 3.5a13 13 0 0 0 0 17" />
              <path d="M4.5 9.5h15" />
              <path d="M4.5 14.5h15" />
            </svg>
            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-white text-violet-600 shadow-sm dark:bg-slate-900 dark:text-violet-300">
              <Sparkles className="h-2.5 w-2.5" />
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                JARVIS Translator
              </span>
              <span className="hidden rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-violet-700 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300 sm:inline-flex">
                AI Studio
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Break Language Barriers with AI
            </p>
          </div>
        </button>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1.5 rounded-2xl border border-purple-100 bg-slate-50/80 p-1.5 dark:border-violet-900/40 dark:bg-slate-900/70 md:flex">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavClick(id)}
                className={`relative flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-violet-800 dark:text-white'
                    : 'text-slate-600 hover:text-violet-700 dark:text-slate-300 dark:hover:text-violet-300'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="jarvis-active-nav"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-white shadow-sm ring-1 ring-purple-100 dark:bg-violet-600/30 dark:ring-violet-500/40"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" />
                <span className="relative z-10">{label}</span>
                {id === 'history' && historyCount > 0 && (
                  <span className="relative z-10 rounded-full bg-violet-100 px-1.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-900/70 dark:text-violet-200">
                    {historyCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to Pure Light mode'}
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Pure Light Mode'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-100 bg-white text-slate-600 shadow-sm transition-all hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 dark:border-violet-900/50 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-violet-700 dark:hover:text-violet-300"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-100 bg-white text-slate-700 shadow-sm transition-colors hover:bg-violet-50 hover:text-violet-700 dark:border-violet-900/50 dark:bg-slate-900 dark:text-slate-200 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-purple-100 bg-white/95 px-4 py-3 dark:border-violet-900/40 dark:bg-slate-900/95 md:hidden"
          >
            <div className="flex flex-col gap-1.5">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleNavClick(id)}
                    className={`flex items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-gradient-to-r from-violet-50 to-purple-50 text-violet-800 ring-1 ring-violet-200 dark:from-violet-900/40 dark:to-purple-900/30 dark:text-white dark:ring-violet-700/50'
                        : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {label}
                    </span>
                    {id === 'history' && historyCount > 0 && (
                      <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700 dark:bg-violet-900 dark:text-violet-200">
                        {historyCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
