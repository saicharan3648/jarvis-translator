import { motion } from 'framer-motion';
import { Loader2, Mic, MicOff, Sparkles, Square, Trash2, Volume2 } from 'lucide-react';
import { MAX_TRANSLATION_CHARS } from '../constants/languages';
import type { Language } from '../types/translator';
import { LanguageSelector } from './LanguageSelector';

interface InputCardProps {
  sourceLanguage: string;
  onSourceLanguageChange: (code: string) => void;
  detectedLanguageName: string | null;
  text: string;
  onTextChange: (value: string) => void;
  onClear: () => void;
  onTranslateShortcut: () => void;
  languages: Language[];
  favorites: string[];
  onToggleFavorite: (code: string) => void;
  isListening: boolean;
  isVoiceSupported: boolean;
  interimTranscript: string;
  onToggleVoice: () => void;
  isSourceSpeaking: boolean;
  isSourceLoadingAudio?: boolean;
  onToggleSourceSpeak: () => void;
}

export function InputCard({
  sourceLanguage,
  onSourceLanguageChange,
  detectedLanguageName,
  text,
  onTextChange,
  onClear,
  onTranslateShortcut,
  languages,
  favorites,
  onToggleFavorite,
  isListening,
  isVoiceSupported,
  interimTranscript,
  onToggleVoice,
  isSourceSpeaking,
  isSourceLoadingAudio = false,
  onToggleSourceSpeak,
}: InputCardProps) {
  const charCount = text.length;
  const isNearLimit = charCount > MAX_TRANSLATION_CHARS * 0.85;
  const isOverLimit = charCount > MAX_TRANSLATION_CHARS;

  const quickFavoriteLanguages = languages
    .filter((lang) => favorites.includes(lang.code))
    .slice(0, 3);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      onTranslateShortcut();
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="jarvis-card flex flex-col justify-between rounded-3xl p-5 transition-shadow duration-300 hover:shadow-glass-hover sm:p-6"
    >
      <div>
        {/* Card Header: Language Selector */}
        <div className="mb-3 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Source Text
            </span>

            {sourceLanguage === 'auto' && detectedLanguageName && (
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
                <Sparkles className="h-3 w-3" />
                Detected: {detectedLanguageName}
              </span>
            )}
          </div>

          <LanguageSelector
            label="Source Language"
            value={sourceLanguage}
            onChange={onSourceLanguageChange}
            languages={languages}
            favorites={favorites}
            onToggleFavorite={onToggleFavorite}
            allowAutoDetect
            detectedLanguageName={detectedLanguageName}
          />

          {/* Quick Favorite Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => onSourceLanguageChange('auto')}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                sourceLanguage === 'auto'
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-violet-50 hover:text-violet-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-violet-950/60'
              }`}
            >
              Auto
            </button>
            {quickFavoriteLanguages.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => onSourceLanguageChange(lang.code)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                  sourceLanguage === lang.code
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-violet-50 hover:text-violet-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-violet-950/60'
                }`}
              >
                {lang.name}
              </button>
            ))}
          </div>
        </div>

        {/* Textarea Area */}
        <div className="relative mt-2">
          <textarea
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter text to translate, or click Voice Input to speak..."
            aria-label="Source text to translate"
            rows={7}
            className="min-h-[210px] w-full resize-none rounded-2xl border border-purple-100/90 bg-slate-50/55 p-4 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-4 focus:ring-violet-100/80 dark:border-violet-900/40 dark:bg-slate-900/50 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-violet-700 dark:focus:bg-slate-900/80 dark:focus:ring-violet-900/40"
          />

          {isListening && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-violet-200 bg-lavender-50 px-3 py-2 text-xs font-medium text-violet-800 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-200">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-500 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-violet-600" />
                </span>
                <span>
                  Listening{interimTranscript ? `: “${interimTranscript}”` : '... speak clearly'}
                </span>
              </div>
              <span className="text-[11px] font-semibold text-violet-600 dark:text-violet-300">
                Live Mic
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer Toolbar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-purple-100/80 pt-3.5 dark:border-violet-900/40">
        <div className="flex flex-wrap items-center gap-2">
          {/* Voice Recognition Microphone Button */}
          <div className="relative">
            {isListening && (
              <motion.span
                aria-hidden="true"
                initial={{ scale: 0.9, opacity: 0.6 }}
                animate={{ scale: 1.45, opacity: 0 }}
                transition={{ duration: 1.3, repeat: Infinity, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-0 rounded-xl bg-violet-400/50"
              />
            )}
            <button
              type="button"
              onClick={onToggleVoice}
              aria-label={isListening ? 'Stop voice recording' : 'Start voice recognition'}
              title={
                !isVoiceSupported
                  ? 'Voice recognition unavailable in this browser'
                  : isListening
                    ? 'Stop voice recording'
                    : 'Speak to translate'
              }
              className={`relative inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                isListening
                  ? 'border-violet-500 bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-purple-btn'
                  : 'border-purple-100 bg-white text-slate-700 shadow-sm hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 dark:border-violet-900/50 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-violet-700'
              }`}
            >
              {isListening ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>Stop Mic</span>
                </>
              ) : isVoiceSupported ? (
                <>
                  <Mic className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                  <span>Voice Input</span>
                </>
              ) : (
                <>
                  <MicOff className="h-4 w-4 text-slate-400" />
                  <span>Voice Input</span>
                </>
              )}
            </button>
          </div>

          {/* Voice Output (Listen to Source Text) */}
          <button
            type="button"
            onClick={onToggleSourceSpeak}
            disabled={!text.trim()}
            aria-label={
              isSourceSpeaking || isSourceLoadingAudio
                ? 'Stop speaking source text'
                : 'Listen to source text'
            }
            title="Read source text aloud"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
              isSourceSpeaking || isSourceLoadingAudio
                ? 'border-violet-500 bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-purple-btn'
                : 'border-purple-100 bg-white text-slate-700 shadow-sm hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 dark:border-violet-900/50 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-violet-700'
            }`}
          >
            {isSourceLoadingAudio ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Preparing...</span>
              </>
            ) : isSourceSpeaking ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                <span>Listen</span>
              </>
            )}
          </button>

          {/* Clear Text Button */}
          <button
            type="button"
            onClick={onClear}
            disabled={!text}
            aria-label="Clear source text"
            title="Clear text"
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-100 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-all hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-45 dark:border-violet-900/50 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-rose-900 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden text-[11px] font-medium text-slate-400 dark:text-slate-500 sm:inline">
            Ctrl + Enter to translate
          </span>
          <span
            className={`text-xs font-semibold tabular-nums ${
              isOverLimit
                ? 'text-rose-600 dark:text-rose-400'
                : isNearLimit
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {charCount.toLocaleString()} / {MAX_TRANSLATION_CHARS.toLocaleString()}
          </span>
        </div>
      </div>
    </motion.section>
  );
}
