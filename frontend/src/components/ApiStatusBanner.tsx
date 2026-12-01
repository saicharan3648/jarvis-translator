import { KeyRound, RefreshCw, WifiOff } from 'lucide-react';
import type { ApiHealthState } from '../types/translator';

interface ApiStatusBannerProps {
  apiHealth: ApiHealthState;
  onRetry: () => void;
  isRetrying: boolean;
}

export function ApiStatusBanner({ apiHealth, onRetry, isRetrying }: ApiStatusBannerProps) {
  if (!apiHealth.checked || (apiHealth.reachable && apiHealth.configured)) {
    return null;
  }

  const isOffline = !apiHealth.reachable;

  return (
    <div className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-violet-200/80 bg-gradient-to-r from-lavender-50 via-white to-lavender-50 p-4 shadow-sm dark:border-violet-800/50 dark:from-violet-950/40 dark:via-slate-900 dark:to-violet-950/30 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-900/60 dark:text-violet-300">
          {isOffline ? <WifiOff className="h-4 w-4" /> : <KeyRound className="h-4 w-4" />}
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {isOffline
              ? 'Backend Translation Server Unavailable'
              : 'Google Cloud Translation API Key Needed'}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {isOffline
              ? 'Start the Express backend server (`npm run dev:backend`) to load live Google Cloud languages and perform translations.'
              : 'Add GOOGLE_TRANSLATE_API_KEY (or GOOGLE_APPLICATION_CREDENTIALS) in backend/.env to enable real-time translations.'}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-xs font-semibold text-violet-700 shadow-sm transition-colors hover:bg-violet-50 disabled:opacity-60 dark:border-violet-800 dark:bg-slate-900 dark:text-violet-300 dark:hover:bg-violet-950"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${isRetrying ? 'animate-spin' : ''}`} />
        {isRetrying ? 'Checking...' : 'Retry Connection'}
      </button>
    </div>
  );
}
