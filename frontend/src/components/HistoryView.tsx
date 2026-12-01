import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Clock,
  Copy,
  Download,
  History,
  Search,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { TranslationHistoryItem } from '../types/translator';

interface HistoryViewProps {
  items: TranslationHistoryItem[];
  onRestore: (item: TranslationHistoryItem) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onCopy: (text: string) => void;
  onSpeak: (text: string, targetLanguage: string) => void;
  onDownload: (item: TranslationHistoryItem) => void;
  onGoHome: () => void;
}

export function HistoryView({
  items,
  onRestore,
  onDelete,
  onClearAll,
  onCopy,
  onSpeak,
  onDownload,
  onGoHome,
}: HistoryViewProps) {
  const [search, setSearch] = useState('');

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      return items;
    }
    return items.filter(
      (item) =>
        item.sourceText.toLowerCase().includes(q) ||
        item.translatedText.toLowerCase().includes(q) ||
        item.sourceLanguageName.toLowerCase().includes(q) ||
        item.targetLanguageName.toLowerCase().includes(q)
    );
  }, [items, search]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="space-y-6"
    >
      {/* Header Bar */}
      <div className="jarvis-card flex flex-col justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lavender-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Translation History
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Saved locally in your browser ({items.length}{' '}
                {items.length === 1 ? 'entry' : 'entries'})
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search history..."
              aria-label="Search translation history"
              className="w-full rounded-xl border border-purple-100 bg-slate-50/90 py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:outline-none dark:border-violet-900/50 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 shadow-sm transition-colors hover:bg-rose-50 dark:border-rose-900/50 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/30"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All</span>
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {items.length === 0 ? (
        <div className="jarvis-card flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-lavender-100 text-violet-600 dark:bg-violet-950 dark:text-violet-300">
            <Clock className="h-7 w-7" />
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            No translations saved yet
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
            Every translation you run is saved privately in your browser&apos;s Local Storage for
            instant recall and export.
          </p>
          <button
            type="button"
            onClick={onGoHome}
            className="mt-6 rounded-2xl bg-gradient-to-r from-violet-600 to-purple-600 px-6 py-2.5 text-sm font-semibold text-white shadow-purple-btn transition-transform hover:-translate-y-0.5"
          >
            Start Translating
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="jarvis-card rounded-3xl px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
          No history entries matched &ldquo;{search}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="jarvis-card rounded-2xl p-5 transition-shadow hover:shadow-glass-hover"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-lavender-100 px-3 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
                    {item.sourceLanguageName} → {item.targetLanguageName}
                  </span>
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    {new Date(item.timestamp).toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onRestore(item)}
                    className="inline-flex items-center gap-1 rounded-xl border border-purple-100 bg-white px-2.5 py-1.5 text-xs font-semibold text-violet-700 transition-colors hover:bg-violet-50 dark:border-violet-800 dark:bg-slate-900 dark:text-violet-300"
                  >
                    <span>Open</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSpeak(item.translatedText, item.targetLanguage)}
                    aria-label="Speak translation"
                    title="Listen"
                    className="rounded-xl border border-purple-100 bg-white p-1.5 text-slate-600 transition-colors hover:bg-violet-50 hover:text-violet-700 dark:border-violet-800 dark:bg-slate-900 dark:text-slate-300"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onCopy(item.translatedText)}
                    aria-label="Copy translation"
                    title="Copy"
                    className="rounded-xl border border-purple-100 bg-white p-1.5 text-slate-600 transition-colors hover:bg-violet-50 hover:text-violet-700 dark:border-violet-800 dark:bg-slate-900 dark:text-slate-300"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownload(item)}
                    aria-label="Download translation"
                    title="Download"
                    className="rounded-xl border border-purple-100 bg-white p-1.5 text-slate-600 transition-colors hover:bg-violet-50 hover:text-violet-700 dark:border-violet-800 dark:bg-slate-900 dark:text-slate-300"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    aria-label="Delete history entry"
                    title="Delete"
                    className="rounded-xl border border-purple-100 bg-white p-1.5 text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-violet-800 dark:bg-slate-900"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl bg-slate-50/80 p-3.5 dark:bg-slate-900/60">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Original
                  </p>
                  <p className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">
                    {item.sourceText}
                  </p>
                </div>
                <div className="rounded-xl bg-lavender-50/70 p-3.5 dark:bg-violet-950/30">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                    Translated
                  </p>
                  <p className="whitespace-pre-wrap text-sm font-medium text-slate-900 dark:text-white">
                    {item.translatedText}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
