import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, Sparkles } from 'lucide-react';
import {
  DEFAULT_FAVORITE_LANGUAGES,
  FALLBACK_LANGUAGES,
  MAX_TRANSLATION_CHARS,
} from './constants/languages';
import {
  ApiClientError,
  checkApiHealth,
  fetchSupportedLanguages,
  translateTextApi,
} from './services/api';
import type {
  ApiHealthState,
  Language,
  NavTab,
  ThemeMode,
  TranslationHistoryItem,
} from './types/translator';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useToast } from './hooks/useToast';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { Header } from './components/Header';
import { InputCard } from './components/InputCard';
import { OutputCard } from './components/OutputCard';
import { SwapButton } from './components/SwapButton';
import { RecentTranslations } from './components/RecentTranslations';
import { HistoryView } from './components/HistoryView';
import { AboutView } from './components/AboutView';
import { ApiStatusBanner } from './components/ApiStatusBanner';
import { ToastContainer } from './components/ToastContainer';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  // Pure Light is always the default theme
  const [theme, setTheme] = useLocalStorage<ThemeMode>('jarvis-theme', 'light');
  const [favorites, setFavorites] = useLocalStorage<string[]>(
    'jarvis-favorite-languages',
    DEFAULT_FAVORITE_LANGUAGES
  );
  const [history, setHistory] = useLocalStorage<TranslationHistoryItem[]>(
    'jarvis-translation-history',
    []
  );

  const [languages, setLanguages] = useState<Language[]>(FALLBACK_LANGUAGES);
  const [sourceLanguage, setSourceLanguage] = useState<string>('auto');
  const [targetLanguage, setTargetLanguage] = useState<string>('es');
  const [sourceText, setSourceText] = useState<string>('');
  const [translatedText, setTranslatedText] = useState<string>('');
  const [detectedSourceCode, setDetectedSourceCode] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [swapCount, setSwapCount] = useState<number>(0);

  const [apiHealth, setApiHealth] = useState<ApiHealthState>({
    checked: false,
    reachable: true,
    configured: true,
  });
  const [isRetryingApi, setIsRetryingApi] = useState<boolean>(false);

  const { toasts, showToast, dismissToast } = useToast();

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const loadApiMetadata = useCallback(async () => {
    setIsRetryingApi(true);
    try {
      const health = await checkApiHealth();
      setApiHealth({
        checked: true,
        reachable: true,
        configured: health.configured,
      });

      if (health.configured) {
        const res = await fetchSupportedLanguages('en');
        if (res.languages?.length > 0) {
          setLanguages(res.languages);
        }
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to reach translation server.';
      setApiHealth({
        checked: true,
        reachable: false,
        configured: false,
        errorMessage: message,
      });
    } finally {
      setIsRetryingApi(false);
    }
  }, []);

  useEffect(() => {
    loadApiMetadata();
  }, [loadApiMetadata]);

  const getLanguageName = useCallback(
    (code: string | null) => {
      if (!code || code === 'auto') {
        return 'Auto Detect';
      }
      return languages.find((lang) => lang.code === code)?.name || code.toUpperCase();
    },
    [languages]
  );

  const detectedLanguageName = useMemo(() => {
    if (!detectedSourceCode) {
      return null;
    }
    return getLanguageName(detectedSourceCode);
  }, [detectedSourceCode, getLanguageName]);

  const speechRecognition = useSpeechRecognition({
    languageCode: sourceLanguage,
    currentText: sourceText,
    onTranscriptChange: (nextText) => {
      setSourceText(nextText.slice(0, MAX_TRANSLATION_CHARS));
    },
    onError: (msg) => {
      showToast('Voice Input Notice', { type: 'warning', description: msg });
    },
  });

  const speechSynthesis = useSpeechSynthesis(targetLanguage);
  const sourceSpeechLanguage =
    sourceLanguage === 'auto' ? detectedSourceCode || 'en' : sourceLanguage;
  const sourceSpeechSynthesis = useSpeechSynthesis(sourceSpeechLanguage);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleToggleFavorite = (code: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(code);
      const next = exists ? prev.filter((item) => item !== code) : [code, ...prev];
      showToast(
        exists ? 'Removed from favorites' : 'Pinned to favorite languages',
        { type: 'info', description: getLanguageName(code) }
      );
      return next;
    });
  };

  const handleTranslate = useCallback(async () => {
    const trimmed = sourceText.trim();
    if (!trimmed) {
      showToast('Enter text to translate', {
        type: 'warning',
        description: 'Type, paste, or use voice input before translating.',
      });
      return;
    }

    if (sourceText.length > MAX_TRANSLATION_CHARS) {
      showToast('Character limit exceeded', {
        type: 'error',
        description: `Please keep your text under ${MAX_TRANSLATION_CHARS.toLocaleString()} characters.`,
      });
      return;
    }

    if (speechRecognition.isListening) {
      speechRecognition.stopListening();
    }
    speechSynthesis.stop();
    sourceSpeechSynthesis.stop();

    setIsTranslating(true);
    try {
      const result = await translateTextApi({
        text: sourceText,
        source: sourceLanguage,
        target: targetLanguage,
      });

      setTranslatedText(result.translatedText);
      const detectedCode = result.detectedSourceLanguage || null;
      setDetectedSourceCode(detectedCode);

      const resolvedSourceCode =
        sourceLanguage === 'auto' ? detectedCode || 'auto' : sourceLanguage;

      const entry: TranslationHistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sourceText,
        translatedText: result.translatedText,
        sourceLanguage: resolvedSourceCode,
        sourceLanguageName: getLanguageName(resolvedSourceCode),
        detectedSourceLanguage: detectedCode,
        targetLanguage,
        targetLanguageName: getLanguageName(targetLanguage),
        timestamp: new Date().toISOString(),
      };

      setHistory((prev) => {
        const latest = prev[0];
        if (
          latest &&
          latest.sourceText === entry.sourceText &&
          latest.targetLanguage === entry.targetLanguage &&
          latest.translatedText === entry.translatedText
        ) {
          return prev;
        }
        return [entry, ...prev].slice(0, 100);
      });
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : 'Translation failed. Please verify the backend and try again.';
      showToast('Translation Error', {
        type: 'error',
        description: message,
      });
    } finally {
      setIsTranslating(false);
    }
  }, [
    getLanguageName,
    setHistory,
    showToast,
    sourceLanguage,
    sourceText,
    speechRecognition,
    speechSynthesis,
    targetLanguage,
  ]);

  const handleSwapLanguages = () => {
    const effectiveSource =
      sourceLanguage === 'auto' ? detectedSourceCode : sourceLanguage;

    if (!effectiveSource) {
      showToast('Cannot swap Auto Detect yet', {
        type: 'info',
        description: 'Select a specific source language or translate text first.',
      });
      return;
    }

    if (effectiveSource === targetLanguage) {
      return;
    }

    speechSynthesis.stop();
    sourceSpeechSynthesis.stop();
    setSwapCount((c) => c + 1);
    setSourceLanguage(targetLanguage);
    setTargetLanguage(effectiveSource);
    setDetectedSourceCode(null);

    if (translatedText) {
      setSourceText(translatedText);
      setTranslatedText(sourceText);
    }
  };

  const handleClear = () => {
    speechSynthesis.stop();
    sourceSpeechSynthesis.stop();
    setSourceText('');
    setTranslatedText('');
    setDetectedSourceCode(null);
  };

  const handleCopyText = async (textToCopy: string) => {
    if (!textToCopy) {
      return;
    }
    try {
      await navigator.clipboard.writeText(textToCopy);
      showToast('Copied to clipboard', { type: 'success' });
    } catch {
      showToast('Clipboard access blocked', {
        type: 'error',
        description: 'Please copy the text manually.',
      });
    }
  };

  const handleDownloadText = (payload: {
    sourceText: string;
    translatedText: string;
    sourceLabel: string;
    targetCode: string;
    targetLabel: string;
  }) => {
    if (!payload.translatedText) {
      return;
    }

    const content = [
      'JARVIS Translator Export',
      `Pair: ${payload.sourceLabel} -> ${payload.targetLabel}`,
      `Date: ${new Date().toLocaleString()}`,
      '',
      '--- Source Text ---',
      payload.sourceText,
      '',
      '--- Translation ---',
      payload.translatedText,
      '',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `jarvis-translation-${payload.targetCode}-${dateStamp}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    showToast('Translation downloaded', {
      type: 'success',
      description: `Saved as jarvis-translation-${payload.targetCode}-${dateStamp}.txt`,
    });
  };

  const handleToggleSpeak = () => {
    sourceSpeechSynthesis.stop();
    if (speechSynthesis.isSpeaking || speechSynthesis.isLoadingAudio) {
      speechSynthesis.stop();
      return;
    }
    speechSynthesis.speak(translatedText, (err) => {
      showToast('Speech Output Notice', { type: 'warning', description: err });
    });
  };

  const handleToggleSourceSpeak = () => {
    speechSynthesis.stop();
    if (sourceSpeechSynthesis.isSpeaking || sourceSpeechSynthesis.isLoadingAudio) {
      sourceSpeechSynthesis.stop();
      return;
    }
    sourceSpeechSynthesis.speak(sourceText, (err) => {
      showToast('Speech Output Notice', { type: 'warning', description: err });
    });
  };

  const handleRestoreHistoryItem = (item: TranslationHistoryItem) => {
    speechSynthesis.stop();
    setSourceLanguage(item.sourceLanguage || 'auto');
    setTargetLanguage(item.targetLanguage);
    setSourceText(item.sourceText);
    setTranslatedText(item.translatedText);
    setDetectedSourceCode(item.detectedSourceLanguage);
    setActiveTab('home');
    showToast('Loaded from history', { type: 'info' });
  };

  const handleDeleteHistoryItem = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    showToast('Entry deleted', { type: 'info' });
  };

  const handleClearAllHistory = () => {
    setHistory([]);
    showToast('Translation history cleared', { type: 'info' });
  };

  const canSwap = sourceLanguage !== 'auto' || Boolean(detectedSourceCode);

  return (
    <div className="bg-pure-light-canvas flex min-h-screen flex-col text-slate-900 transition-colors dark:text-slate-100">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        historyCount={history.length}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <ApiStatusBanner
          apiHealth={apiHealth}
          onRetry={loadApiMetadata}
          isRetrying={isRetryingApi}
        />

        {activeTab === 'home' && (
          <div>
            {/* Subtle Hero Intro */}
            <div className="mb-7 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200/80 bg-white/90 px-3.5 py-1 text-xs font-semibold text-violet-700 shadow-sm dark:border-violet-800/60 dark:bg-slate-900/80 dark:text-violet-300">
                <Sparkles className="h-3.5 w-3.5" />
                Instant AI Translation • {languages.length} Languages Supported
              </span>
            </div>

            {/* Dual Translation Workspace */}
            <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[1fr_auto_1fr] lg:gap-5">
              <InputCard
                sourceLanguage={sourceLanguage}
                onSourceLanguageChange={(code) => {
                  setSourceLanguage(code);
                  setDetectedSourceCode(null);
                }}
                detectedLanguageName={detectedLanguageName}
                text={sourceText}
                onTextChange={setSourceText}
                onClear={handleClear}
                onTranslateShortcut={handleTranslate}
                languages={languages}
                favorites={favorites}
                onToggleFavorite={handleToggleFavorite}
                isListening={speechRecognition.isListening}
                isVoiceSupported={speechRecognition.isSupported}
                interimTranscript={speechRecognition.interimTranscript}
                onToggleVoice={speechRecognition.toggleListening}
                isSourceSpeaking={sourceSpeechSynthesis.isSpeaking}
                isSourceLoadingAudio={sourceSpeechSynthesis.isLoadingAudio}
                onToggleSourceSpeak={handleToggleSourceSpeak}
              />

              <SwapButton
                onClick={handleSwapLanguages}
                disabled={!canSwap}
                rotationCount={swapCount}
              />

              <OutputCard
                targetLanguage={targetLanguage}
                onTargetLanguageChange={(code) => {
                  speechSynthesis.stop();
                  setTargetLanguage(code);
                }}
                translatedText={translatedText}
                isTranslating={isTranslating}
                languages={languages}
                favorites={favorites}
                onToggleFavorite={handleToggleFavorite}
                onCopy={() => handleCopyText(translatedText)}
                onDownload={() =>
                  handleDownloadText({
                    sourceText,
                    translatedText,
                    sourceLabel:
                      sourceLanguage === 'auto'
                        ? detectedLanguageName || 'Auto Detect'
                        : getLanguageName(sourceLanguage),
                    targetCode: targetLanguage,
                    targetLabel: getLanguageName(targetLanguage),
                  })
                }
                speech={{
                  isSupported: speechSynthesis.isSupported,
                  voices: speechSynthesis.voices,
                  matchingVoices: speechSynthesis.matchingVoices,
                  selectedVoiceURI: speechSynthesis.selectedVoiceURI,
                  setSelectedVoiceURI: speechSynthesis.setSelectedVoiceURI,
                  speechRate: speechSynthesis.speechRate,
                  setSpeechRate: speechSynthesis.setSpeechRate,
                  isSpeaking: speechSynthesis.isSpeaking,
                  isLoadingAudio: speechSynthesis.isLoadingAudio,
                  onToggleSpeak: handleToggleSpeak,
                }}
              />
            </div>

            {/* Primary Translate CTA */}
            <div className="mt-7 flex justify-center">
              <motion.button
                type="button"
                onClick={handleTranslate}
                disabled={isTranslating}
                whileHover={isTranslating ? undefined : { y: -2, scale: 1.01 }}
                whileTap={isTranslating ? undefined : { scale: 0.98 }}
                className="inline-flex min-w-[220px] items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 px-8 py-3.5 text-base font-semibold text-white shadow-purple-btn transition-all hover:from-violet-700 hover:via-purple-700 hover:to-indigo-700 focus:outline-none focus:ring-4 focus:ring-violet-200 disabled:cursor-not-allowed disabled:opacity-75 dark:focus:ring-violet-900"
              >
                {isTranslating ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Translating...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-5 w-5" />
                    <span>Translate</span>
                  </>
                )}
              </motion.button>
            </div>

            {/* Recent Translations Strip */}
            <RecentTranslations
              items={history}
              onSelect={handleRestoreHistoryItem}
              onCopy={handleCopyText}
              onViewAll={() => setActiveTab('history')}
            />
          </div>
        )}

        {activeTab === 'history' && (
          <HistoryView
            items={history}
            onRestore={handleRestoreHistoryItem}
            onDelete={handleDeleteHistoryItem}
            onClearAll={handleClearAllHistory}
            onCopy={handleCopyText}
            onSpeak={(text, lang) => {
              setTargetLanguage(lang);
              speechSynthesis.speak(
                text,
                (err) => {
                  showToast('Speech Output Notice', { type: 'warning', description: err });
                },
                lang
              );
            }}
            onDownload={(item) =>
              handleDownloadText({
                sourceText: item.sourceText,
                translatedText: item.translatedText,
                sourceLabel: item.sourceLanguageName,
                targetCode: item.targetLanguage,
                targetLabel: item.targetLanguageName,
              })
            }
            onGoHome={() => setActiveTab('home')}
          />
        )}

        {activeTab === 'about' && (
          <AboutView
            languageCount={languages.length}
            onStartTranslating={() => setActiveTab('home')}
          />
        )}
      </main>

      <footer className="border-t border-purple-100/80 bg-white/70 py-5 text-center text-xs text-slate-500 backdrop-blur-md dark:border-violet-900/30 dark:bg-slate-950/60 dark:text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6 lg:px-8">
          <p className="font-medium">
            JARVIS Translator &bull; Break Language Barriers with AI
          </p>
          <p>Powered by Google Cloud Translation API &amp; Web Speech APIs</p>
        </div>
      </footer>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
