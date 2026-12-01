import { useCallback, useEffect, useRef, useState } from 'react';
import { toBcp47Locale } from '../constants/languages';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function mapRecognitionError(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission was denied. Please allow microphone access in your browser settings.';
    case 'audio-capture':
      return 'No microphone was detected. Please connect a microphone and try again.';
    case 'no-speech':
      return 'No speech was detected. Please speak clearly and try again.';
    case 'network':
      return 'Voice recognition encountered a network error. Please check your connection.';
    default:
      return 'Voice recognition stopped unexpectedly. Please try again.';
  }
}

interface UseSpeechRecognitionOptions {
  languageCode: string;
  currentText: string;
  onTranscriptChange: (text: string) => void;
  onError?: (message: string) => void;
}

export function useSpeechRecognition({
  languageCode,
  currentText,
  onTranscriptChange,
  onError,
}: UseSpeechRecognitionOptions) {
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const baseTextRef = useRef('');
  const finalBufferRef = useRef('');
  const manualStopRef = useRef(false);

  const isSupported = Boolean(getSpeechRecognitionCtor());

  const stopListening = useCallback(() => {
    manualStopRef.current = true;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore if already stopped
      }
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const startListening = useCallback(() => {
    const RecognitionCtor = getSpeechRecognitionCtor();
    if (!RecognitionCtor) {
      onError?.(
        'Voice recognition is not supported in this browser. Try Chrome, Edge, or Safari.'
      );
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore cleanup errors
      }
    }

    const recognition = new RecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = toBcp47Locale(languageCode);

    const trimmedExisting = currentText.trimEnd();
    baseTextRef.current = trimmedExisting ? `${trimmedExisting} ` : '';
    finalBufferRef.current = '';
    manualStopRef.current = false;

    recognition.onstart = () => {
      setIsListening(true);
      setInterimTranscript('');
    };

    recognition.onresult = (event) => {
      let interim = '';
      let finalSegment = '';

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result[0]?.transcript || '';
        if (result.isFinal) {
          finalSegment += transcript;
        } else {
          interim += transcript;
        }
      }

      if (finalSegment) {
        finalBufferRef.current += `${finalSegment.trim()} `;
      }

      setInterimTranscript(interim.trim());
      const combined = `${baseTextRef.current}${finalBufferRef.current}${interim}`.trim();
      onTranscriptChange(combined);
    };

    recognition.onerror = (event) => {
      if (event.error === 'aborted' && manualStopRef.current) {
        return;
      }
      setIsListening(false);
      setInterimTranscript('');
      onError?.(mapRecognitionError(event.error));
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch {
      setIsListening(false);
      onError?.('Could not start voice recognition. Please try again.');
    }
  }, [currentText, languageCode, onError, onTranscriptChange]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore unmount cleanup error
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    interimTranscript,
    startListening,
    stopListening,
    toggleListening,
  };
}
