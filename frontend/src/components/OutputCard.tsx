import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Download, Languages, Loader2, Square, Volume2 } from 'lucide-react';
import type { Language } from '../types/translator';
import { LanguageSelector } from './LanguageSelector';
import { VoiceOutputControls } from './VoiceOutputControls';

interface OutputCardProps {
  targetLanguage: string;
  onTargetLanguageChange: (code: string) => void;
  translatedText: string;
  isTranslating: boolean;
  languages: Language[];
  favorites: string[];
  onToggleFavorite: (code: string) => void;
  onCopy: () => Promise<void> | void;
  onDownload: () => void;
  speech: {
    isSupported: boolean;
    voices: SpeechSynthesisVoice[];
    matchingVoices: SpeechSynthesisVoice[];
    selectedVoiceURI: string;
    setSelectedVoiceURI: (uri: string) => void;
    speechRate: number;
    setSpeechRate: (rate: number) => void;
    isSpeaking: boolean;
    isLoadingAudio: boolean;
    onToggleSpeak: () => void;
  };
}

export function OutputCard({
  targetLanguage,
  onTargetLanguageChange,
  translatedText,
  isTranslating,
  languages,
  favorites,
  onToggleFavorite,
  onCopy,
  onDownload,
  speech,
}: OutputCardProps) {
  const [copied, setCopied] = useState(false);

  const targetLanguageName =
    languages.find((lang) => lang.code === targetLanguage)?.name || targetLanguage.toUpperCase();

  const quickFavoriteLanguages = languages
    .filter((lang) => favorites.includes(lang.code))
    .slice(0, 4);

  const handleCopyClick = async () => {
    await onCopy();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: 0.05 }}
      className="jarvis-card flex flex-col justify-between rounded-3xl p-5 transition-shadow duration-300 hover:shadow-glass-hover sm:p-6"
    >
      <div>
        {/* Card Header: Target Language Selector */}
        <div className="mb-3 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Translation Output
            </span>
            {translatedText && !isTranslating && (
              <span className="rounded-full bg-lavender-100 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
                {targetLanguageName}
              </span>
            )}
          </div>

          <LanguageSelector
            label="Target Language"
            value={targetLanguage}
            onChange={onTargetLanguageChange}
            languages={languages}
            favorites={favorites}
            onToggleFavorite={onToggleFavorite}
            allowAutoDetect={false}
          />

          {/* Quick Favorite Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {quickFavoriteLanguages.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => onTargetLanguageChange(lang.code)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                  targetLanguage === lang.code
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-violet-50 hover:text-violet-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-violet-950/60'
                }`}
              >
                {lang.name}
              </button>
            ))}
          </div>
        </div>

        {/* Translation Output Display */}
        <div
          aria-live="polite"
          className="mt-2 min-h-[210px] rounded-2xl border border-purple-100/90 bg-gradient-to-br from-lavender-50/70 via-white to-slate-50/70 p-4 dark:border-violet-900/40 dark:from-slate-900/70 dark:via-slate-900/50 dark:to-violet-950/20"
        >
          {isTranslating ? (
            <div className="space-y-3 py-1" aria-label="Translating text">
              <div className="flex items-center gap-2 text-xs font-semibold text-violet-600 dark:text-violet-400">
                <span className="h-2 w-2 animate-pulse rounded-full bg-violet-600" />
                Translating with Google Cloud AI...
              </div>
              <div className="h-4 w-11/12 animate-pulse rounded-full bg-purple-100/80 dark:bg-violet-900/40" />
              <div className="h-4 w-4/5 animate-pulse rounded-full bg-purple-100/70 dark:bg-violet-900/30" />
              <div className="h-4 w-3/5 animate-pulse rounded-full bg-purple-100/60 dark:bg-violet-900/20" />
            </div>
          ) : translatedText ? (
            <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-slate-900 dark:text-slate-100">
              {translatedText}
            </p>
          ) : (
            <div className="flex h-[175px] flex-col items-center justify-center text-center text-slate-400 dark:text-slate-500">
              <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-lavender-100/80 text-violet-500 dark:bg-violet-950/60 dark:text-violet-400">
                <Languages className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Your translation will appear here
              </p>
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                Press Translate to convert your text in real time
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Footer Toolbar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-purple-100/80 pt-3.5 dark:border-violet-900/40">
        <div className="flex flex-wrap items-center gap-2">
          {/* Speak / Stop Button */}
          <button
            type="button"
            onClick={speech.onToggleSpeak}
            disabled={!translatedText || isTranslating}
            aria-label={
              speech.isSpeaking || speech.isLoadingAudio
                ? 'Stop speaking translation'
                : 'Listen to translation'
            }
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
              speech.isSpeaking || speech.isLoadingAudio
                ? 'border-violet-500 bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-purple-btn'
                : 'border-purple-100 bg-white text-slate-700 shadow-sm hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 dark:border-violet-900/50 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-violet-700'
            }`}
          >
            {speech.isLoadingAudio ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Preparing...</span>
              </>
            ) : speech.isSpeaking ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Stop Voice</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                <span>Voice Output</span>
              </>
            )}
          </button>

          {/* Voice & Speed Selector */}
          <VoiceOutputControls
            isSupported={speech.isSupported}
            voices={speech.voices}
            matchingVoices={speech.matchingVoices}
            selectedVoiceURI={speech.selectedVoiceURI}
            onVoiceChange={speech.setSelectedVoiceURI}
            speechRate={speech.speechRate}
            onSpeechRateChange={speech.setSpeechRate}
            targetLanguageName={targetLanguageName}
          />
        </div>

        <div className="flex items-center gap-2">
          {/* Copy Button */}
          <button
            type="button"
            onClick={handleCopyClick}
            disabled={!translatedText || isTranslating}
            aria-label="Copy translation"
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-100 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-45 dark:border-violet-900/50 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-violet-700"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-700 dark:text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                <span>Copy</span>
              </>
            )}
          </button>

          {/* Download Button */}
          <button
            type="button"
            onClick={onDownload}
            disabled={!translatedText || isTranslating}
            aria-label="Download translation as text file"
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-100 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-45 dark:border-violet-900/50 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-violet-700"
          >
            <Download className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            <span>Download</span>
          </button>
        </div>
      </div>
    </motion.section>
  );
}
