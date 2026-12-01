import { motion } from 'framer-motion';
import { Globe2, Keyboard, Mic, ShieldCheck, Sparkles, Volume2 } from 'lucide-react';

interface AboutViewProps {
  languageCount: number;
  onStartTranslating: () => void;
}

const FEATURES = [
  {
    icon: Globe2,
    title: 'Google Cloud Translation Engine',
    description:
      'Powered by Google Cloud Translation API via a secure Express backend proxy, supporting automatic language detection and all provider languages.',
  },
  {
    icon: Mic,
    title: 'Live Voice Recognition',
    description:
      'Speak naturally using the Web Speech API with real-time transcription, animated listening feedback, and graceful permission handling.',
  },
  {
    icon: Volume2,
    title: 'Adaptive Speech Synthesis',
    description:
      'Hear translations aloud with target-language voice matching, adjustable playback speed (0.5x–2.0x), and instant play/stop controls.',
  },
  {
    icon: ShieldCheck,
    title: 'Private & Secure by Design',
    description:
      'API credentials stay strictly in backend environment variables. Your favorites and translation history stay locally in your browser.',
  },
];

export function AboutView({ languageCount, onStartTranslating }: AboutViewProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="space-y-8"
    >
      {/* Hero Banner */}
      <section className="jarvis-card relative overflow-hidden rounded-3xl p-8 sm:p-10">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-lavender-50 px-3 py-1 text-xs font-semibold text-violet-700 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
            <Sparkles className="h-3.5 w-3.5" />
            Pure Light AI Translation Workspace
          </span>
          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Built to Break Language Barriers Effortlessly
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            JARVIS Translator pairs a calm, pure-light SaaS interface with Google Cloud
            Translation API, live browser voice recognition, and multilingual speech synthesis across{' '}
            <span className="font-semibold text-violet-700 dark:text-violet-300">
              {languageCount}+ languages
            </span>
            .
          </p>

          <button
            type="button"
            onClick={onStartTranslating}
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-purple-btn transition-all hover:-translate-y-0.5"
          >
            Open Translator
          </button>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {FEATURES.map(({ icon: Icon, title, description }) => (
          <div
            key={title}
            className="jarvis-card rounded-3xl p-6 transition-shadow hover:shadow-glass-hover"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-lavender-100 to-purple-100 text-violet-700 dark:from-violet-950 dark:to-purple-950 dark:text-violet-300">
              <Icon className="h-5 w-5" />
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {description}
            </p>
          </div>
        ))}
      </section>

      {/* Keyboard Shortcuts & Tips */}
      <section className="jarvis-card rounded-3xl p-6 sm:p-7">
        <div className="mb-4 flex items-center gap-2.5">
          <Keyboard className="h-5 w-5 text-violet-600 dark:text-violet-400" />
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Productivity Tips
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 text-sm text-slate-600 dark:text-slate-300 sm:grid-cols-3">
          <div className="rounded-2xl border border-purple-100 bg-slate-50/75 p-4 dark:border-violet-900/40 dark:bg-slate-900/60">
            <p className="font-semibold text-slate-900 dark:text-white">Quick Translate</p>
            <p className="mt-1 text-xs">
              Press <kbd className="rounded bg-white px-1.5 py-0.5 font-mono shadow-sm dark:bg-slate-800">Ctrl</kbd> +{' '}
              <kbd className="rounded bg-white px-1.5 py-0.5 font-mono shadow-sm dark:bg-slate-800">Enter</kbd> inside the input box.
            </p>
          </div>
          <div className="rounded-2xl border border-purple-100 bg-slate-50/75 p-4 dark:border-violet-900/40 dark:bg-slate-900/60">
            <p className="font-semibold text-slate-900 dark:text-white">Pin Favorites</p>
            <p className="mt-1 text-xs">
              Click the star icon next to any language in the searchable dropdown for one-click access.
            </p>
          </div>
          <div className="rounded-2xl border border-purple-100 bg-slate-50/75 p-4 dark:border-violet-900/40 dark:bg-slate-900/60">
            <p className="font-semibold text-slate-900 dark:text-white">Export Results</p>
            <p className="mt-1 text-xs">
              Use Download to save clean formatted text files with source and target translations.
            </p>
          </div>
        </div>
      </section>
    </motion.div>
  );
}
