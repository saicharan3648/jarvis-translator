export interface Language {
  code: string;
  name: string;
}

export interface TranslationResponse {
  translatedText: string;
  detectedSourceLanguage: string | null;
  sourceLanguage: string;
  targetLanguage: string;
}

export interface TranslationHistoryItem {
  id: string;
  sourceText: string;
  translatedText: string;
  sourceLanguage: string;
  sourceLanguageName: string;
  detectedSourceLanguage: string | null;
  targetLanguage: string;
  targetLanguageName: string;
  timestamp: string;
}

export type NavTab = 'home' | 'history' | 'about';

export type ThemeMode = 'light' | 'dark';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
}

export interface ApiHealthState {
  checked: boolean;
  reachable: boolean;
  configured: boolean;
  errorMessage?: string;
}
