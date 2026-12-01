import { ArrowRight, Clock, Copy } from 'lucide-react';
import type { TranslationHistoryItem } from '../types/translator';

interface RecentTranslationsProps {
  items: TranslationHistoryItem[];
  onSelect: (item: TranslationHistoryItem) => void;
  onCopy: (text: string) => void;
  onViewAll: () => void;
}

export function RecentTranslations({
  items,
  onSelect,
  onCopy,
  onViewAll,
}: RecentTranslationsProps) {
  if (items.length === 0) {
    return null;
  }

  const recent = items.slice(0, 4);

  return (
    <section className="mt-10">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-violet-600 dark:text-violet-400" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Recent Translations
          </h2>
        </div>

        <button
          type="button"
          onClick={onViewAll}
          className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 transition-colors hover:text-violet-900 dark:text-violet-300 dark:hover:text-violet-200"
        >
          <span>View all ({items.length})</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {recent.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelect(item)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(item);
              }
            }}
            className="group cursor-pointer rounded-2xl border border-purple-100/90 bg-white/90 p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-glass-light dark:border-violet-900/40 dark:bg-slate-900/80 dark:hover:border-violet-700"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="truncate rounded-full bg-lavender-50 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
                {item.sourceLanguageName} → {item.targetLanguageName}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCopy(item.translatedText);
                }}
                aria-label="Copy translation"
                title="Copy translation"
                className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-950"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="line-clamp-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              {item.sourceText}
            </p>
            <p className="mt-1.5 line-clamp-2 text-sm font-semibold text-slate-900 dark:text-white">
              {item.translatedText}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
