import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Search, Sparkles, Star, X } from 'lucide-react';
import type { Language } from '../types/translator';

interface LanguageSelectorProps {
  label: string;
  value: string;
  onChange: (code: string) => void;
  languages: Language[];
  favorites: string[];
  onToggleFavorite: (code: string) => void;
  allowAutoDetect?: boolean;
  detectedLanguageName?: string | null;
}

export function LanguageSelector({
  label,
  value,
  onChange,
  languages,
  favorites,
  onToggleFavorite,
  allowAutoDetect = false,
  detectedLanguageName = null,
}: LanguageSelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [open]);

  const selectedLabel = useMemo(() => {
    if (value === 'auto') {
      return detectedLanguageName
        ? `Auto Detect (${detectedLanguageName})`
        : 'Auto Detect Language';
    }
    return languages.find((lang) => lang.code === value)?.name || value.toUpperCase();
  }, [detectedLanguageName, languages, value]);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredLanguages = useMemo(() => {
    if (!normalizedQuery) {
      return languages;
    }
    return languages.filter(
      (lang) =>
        lang.name.toLowerCase().includes(normalizedQuery) ||
        lang.code.toLowerCase().includes(normalizedQuery)
    );
  }, [languages, normalizedQuery]);

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  const favoriteLanguages = useMemo(
    () => filteredLanguages.filter((lang) => favoriteSet.has(lang.code)),
    [favoriteSet, filteredLanguages]
  );

  const otherLanguages = useMemo(
    () => filteredLanguages.filter((lang) => !favoriteSet.has(lang.code)),
    [favoriteSet, filteredLanguages]
  );

  const handleSelect = (code: string) => {
    onChange(code);
    setOpen(false);
  };

  const renderLanguageRow = (lang: Language) => {
    const isSelected = value === lang.code;
    const isFav = favoriteSet.has(lang.code);

    return (
      <div
        key={lang.code}
        className={`group flex items-center justify-between rounded-xl px-2.5 py-2 text-sm transition-colors ${
          isSelected
            ? 'bg-violet-50 font-semibold text-violet-800 dark:bg-violet-900/40 dark:text-violet-200'
            : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/70'
        }`}
      >
        <button
          type="button"
          onClick={() => handleSelect(lang.code)}
          className="flex flex-1 items-center gap-2.5 text-left"
        >
          <span className="inline-flex h-5 w-8 shrink-0 items-center justify-center rounded-md bg-purple-50 text-[10px] font-semibold uppercase tracking-wide text-violet-700 dark:bg-violet-950 dark:text-violet-300">
            {lang.code}
          </span>
          <span className="truncate">{lang.name}</span>
          {isSelected && <Check className="ml-auto h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(lang.code);
          }}
          aria-label={isFav ? `Remove ${lang.name} from favorites` : `Add ${lang.name} to favorites`}
          title={isFav ? 'Remove from favorites' : 'Pin to favorites'}
          className={`ml-2 rounded-lg p-1 transition-colors ${
            isFav
              ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40'
              : 'text-slate-300 opacity-0 hover:bg-purple-50 hover:text-violet-600 group-hover:opacity-100 dark:text-slate-600 dark:hover:bg-slate-800'
          }`}
        >
          <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-amber-400 text-amber-500' : ''}`} />
        </button>
      </div>
    );
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-purple-100 bg-slate-50/85 px-3.5 py-2.5 text-left text-sm font-semibold text-slate-800 shadow-sm transition-all hover:border-violet-300 hover:bg-white focus:border-violet-400 focus:outline-none focus:ring-4 focus:ring-violet-100 dark:border-violet-900/50 dark:bg-slate-900/80 dark:text-slate-100 dark:hover:border-violet-700 dark:focus:ring-violet-900/40"
      >
        <span className="flex items-center gap-2 truncate">
          {value === 'auto' && <Sparkles className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />}
          <span className="truncate">{selectedLabel}</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180 text-violet-600' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-2xl border border-purple-100 bg-white/95 shadow-glass-hover backdrop-blur-xl dark:border-violet-800/60 dark:bg-slate-900/95 sm:min-w-[300px]"
          >
            {/* Search Input */}
            <div className="border-b border-purple-100/80 p-2.5 dark:border-violet-900/50">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search languages..."
                  aria-label="Search languages"
                  className="w-full rounded-xl border border-purple-100 bg-slate-50/90 py-2 pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:outline-none dark:border-violet-900/50 dark:bg-slate-800/80 dark:text-slate-100"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear language search"
                    className="absolute right-2.5 rounded-md p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Options List */}
            <div className="max-h-72 overflow-y-auto p-2">
              {allowAutoDetect &&
                (!normalizedQuery ||
                  'auto detect language'.includes(normalizedQuery)) && (
                  <button
                    type="button"
                    onClick={() => handleSelect('auto')}
                    className={`mb-1.5 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                      value === 'auto'
                        ? 'bg-gradient-to-r from-violet-50 to-purple-50 font-semibold text-violet-800 ring-1 ring-violet-200 dark:from-violet-900/50 dark:to-purple-900/40 dark:text-violet-200 dark:ring-violet-700'
                        : 'text-slate-700 hover:bg-violet-50/60 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                      <span>Auto Detect Language</span>
                    </span>
                    {value === 'auto' && <Check className="h-4 w-4 text-violet-600 dark:text-violet-400" />}
                  </button>
                )}

              {favoriteLanguages.length > 0 && (
                <div className="mb-2">
                  <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                    Favorites
                  </div>
                  <div className="space-y-0.5">{favoriteLanguages.map(renderLanguageRow)}</div>
                </div>
              )}

              {otherLanguages.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    All Languages
                  </div>
                  <div className="space-y-0.5">{otherLanguages.map(renderLanguageRow)}</div>
                </div>
              )}

              {filteredLanguages.length === 0 && (
                <div className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  No languages found matching &ldquo;{query}&rdquo;
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
