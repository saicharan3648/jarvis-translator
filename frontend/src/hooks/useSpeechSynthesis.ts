import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toBcp47Locale } from '../constants/languages';
import { synthesizeSpeechApi } from '../services/api';

export interface AiNeuralVoiceOption {
  id: string;
  label: string;
  voiceName: string;
}

export const AI_NEURAL_VOICES: AiNeuralVoiceOption[] = [
  { id: 'ai:Kore', label: 'JARVIS AI — Kore (Multilingual)', voiceName: 'Kore' },
  { id: 'ai:Aoede', label: 'JARVIS AI — Aoede (Multilingual)', voiceName: 'Aoede' },
  { id: 'ai:Zephyr', label: 'JARVIS AI — Zephyr (Multilingual)', voiceName: 'Zephyr' },
  { id: 'ai:Puck', label: 'JARVIS AI — Puck (Multilingual)', voiceName: 'Puck' },
  { id: 'ai:Charon', label: 'JARVIS AI — Charon (Multilingual)', voiceName: 'Charon' },
];

function getAudioContextCtor(): (new () => AudioContext) | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as {
    AudioContext?: new () => AudioContext;
    webkitAudioContext?: new () => AudioContext;
  };
  return win.AudioContext || win.webkitAudioContext || null;
}

function createBufferSourceFromWav(
  ctx: AudioContext,
  arrayBuffer: ArrayBuffer,
  playbackRate: number
): AudioBufferSourceNode {
  const view = new DataView(arrayBuffer);
  const isRiff =
    arrayBuffer.byteLength > 44 &&
    view.getUint32(0, false) === 0x52494646 &&
    view.getUint32(8, false) === 0x57415645;

  const sampleRate = isRiff ? view.getUint32(24, true) : 24000;
  const channels = isRiff ? Math.max(1, view.getUint16(22, true)) : 1;
  const dataOffset = isRiff ? 44 : 0;
  const byteLength = Math.max(0, arrayBuffer.byteLength - dataOffset);
  const totalSamples = Math.floor(byteLength / (2 * channels));

  const audioBuffer = ctx.createBuffer(channels, Math.max(1, totalSamples), sampleRate);
  for (let ch = 0; ch < channels; ch += 1) {
    const channelData = audioBuffer.getChannelData(ch);
    for (let i = 0; i < totalSamples; i += 1) {
      const sampleIndex = dataOffset + (i * channels + ch) * 2;
      channelData[i] = view.getInt16(sampleIndex, true) / 32768;
    }
  }

  const source = ctx.createBufferSource();
  source.buffer = audioBuffer;
  source.playbackRate.value = playbackRate;
  source.connect(ctx.destination);
  return source;
}

function findMatchingVoices(
  voices: SpeechSynthesisVoice[],
  targetLanguage: string
): SpeechSynthesisVoice[] {
  const baseLang = targetLanguage.split('-')[0].toLowerCase();
  return voices.filter((voice) => {
    const voiceLang = voice.lang.toLowerCase();
    return voiceLang === baseLang || voiceLang.startsWith(`${baseLang}-`);
  });
}

function findBestMatchingVoice(
  voices: SpeechSynthesisVoice[],
  targetLanguage: string
): SpeechSynthesisVoice | null {
  const matching = findMatchingVoices(voices, targetLanguage);
  if (matching.length === 0) {
    return null;
  }

  const locale = toBcp47Locale(targetLanguage).toLowerCase();
  return (
    matching.find((v) => v.lang.toLowerCase() === locale) ||
    matching.find((v) => v.default) ||
    matching[0]
  );
}

export function useSpeechSynthesis(targetLanguage: string) {
  const isBrowserTtsSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  // Hybrid Voice Output works even when browser voices are unavailable or lack target-language support
  const isSupported = true;

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() =>
    isBrowserTtsSupported ? window.speechSynthesis.getVoices() : []
  );
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [speechRate, setSpeechRate] = useState<number>(1);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState<boolean>(false);

  const pendingTimerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const bufferSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const audioCacheRef = useRef<Map<string, Blob>>(new Map());

  const cleanupAudio = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (bufferSourceRef.current) {
      try {
        bufferSourceRef.current.onended = null;
        bufferSourceRef.current.stop();
        bufferSourceRef.current.disconnect();
      } catch {
        // Ignore if already stopped
      }
      bufferSourceRef.current = null;
    }
    if (audioRef.current) {
      try {
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current.src = '';
      } catch {
        // Ignore cleanup errors
      }
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      if (typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(audioUrlRef.current);
      }
      audioUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isBrowserTtsSupported) {
      return () => cleanupAudio();
    }

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      if (available.length > 0) {
        setVoices(available);
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);

    return () => {
      if (pendingTimerRef.current !== null) {
        window.clearTimeout(pendingTimerRef.current);
      }
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
      cleanupAudio();
    };
  }, [cleanupAudio, isBrowserTtsSupported]);

  // Apply live playbackRate changes when AI audio is playing
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speechRate;
    }
    if (bufferSourceRef.current) {
      bufferSourceRef.current.playbackRate.value = speechRate;
    }
  }, [speechRate]);

  const matchingVoices = useMemo(
    () => findMatchingVoices(voices, targetLanguage),
    [voices, targetLanguage]
  );

  const recommendedBrowserVoice = useMemo(
    () => findBestMatchingVoice(voices, targetLanguage),
    [voices, targetLanguage]
  );

  const defaultVoiceSelection = useMemo(() => {
    // Prefer matching native browser voice when available; otherwise default to AI Multilingual Voice
    if (recommendedBrowserVoice) {
      return recommendedBrowserVoice.voiceURI;
    }
    return AI_NEURAL_VOICES[0].id;
  }, [recommendedBrowserVoice]);

  useEffect(() => {
    setSelectedVoiceURI(defaultVoiceSelection);
  }, [defaultVoiceSelection, targetLanguage]);

  const effectiveVoiceURI = selectedVoiceURI || defaultVoiceSelection;

  const stop = useCallback(() => {
    if (pendingTimerRef.current !== null) {
      window.clearTimeout(pendingTimerRef.current);
      pendingTimerRef.current = null;
    }
    if (isBrowserTtsSupported) {
      window.speechSynthesis.cancel();
    }
    cleanupAudio();
    setIsLoadingAudio(false);
    setIsSpeaking(false);
  }, [cleanupAudio, isBrowserTtsSupported]);

  const playAiSpeech = useCallback(
    async (text: string, voiceId: string, onError?: (message: string) => void) => {
      const aiOption =
        AI_NEURAL_VOICES.find((v) => v.id === voiceId) || AI_NEURAL_VOICES[0];
      const cacheKey = `${aiOption.voiceName}::${text}`;

      try {
        setIsLoadingAudio(true);
        let blob = audioCacheRef.current.get(cacheKey);
        if (!blob) {
          const controller = new AbortController();
          abortRef.current = controller;
          blob = await synthesizeSpeechApi({
            text,
            voiceName: aiOption.voiceName,
            signal: controller.signal,
          });
          abortRef.current = null;
          if (audioCacheRef.current.size >= 20) {
            const oldest = audioCacheRef.current.keys().next().value;
            if (oldest) {
              audioCacheRef.current.delete(oldest);
            }
          }
          audioCacheRef.current.set(cacheKey, blob);
        }

        // Primary path: Web Audio API direct PCM playback (immune to <audio> codec/blob quirks in embedded webviews)
        const AudioCtxCtor = getAudioContextCtor();
        if (AudioCtxCtor) {
          try {
            if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
              audioCtxRef.current = new AudioCtxCtor();
            }
            const ctx = audioCtxRef.current;
            if (ctx.state === 'suspended') {
              await ctx.resume();
            }
            const arrayBuffer = await blob.arrayBuffer();
            const source = createBufferSourceFromWav(ctx, arrayBuffer, speechRate);
            bufferSourceRef.current = source;

            source.onended = () => {
              bufferSourceRef.current = null;
              setIsSpeaking(false);
            };

            setIsLoadingAudio(false);
            setIsSpeaking(true);
            source.start(0);
            return;
          } catch {
            // Fall through to HTMLAudioElement if Web Audio API fails
          }
        }

        const objectUrl = URL.createObjectURL(blob);
        audioUrlRef.current = objectUrl;

        const audio = new Audio(objectUrl);
        audio.playbackRate = speechRate;
        audioRef.current = audio;

        audio.onended = () => {
          cleanupAudio();
          setIsSpeaking(false);
        };
        audio.onerror = () => {
          cleanupAudio();
          setIsSpeaking(false);
          onError?.('Unable to play synthesized voice audio in this browser.');
        };

        setIsLoadingAudio(false);
        setIsSpeaking(true);
        await audio.play();
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        cleanupAudio();
        setIsLoadingAudio(false);
        setIsSpeaking(false);
        onError?.(
          err instanceof Error
            ? err.message
            : 'Unable to generate voice output for this text.'
        );
      }
    },
    [cleanupAudio, speechRate]
  );

  const speak = useCallback(
    (
      text: string,
      onError?: (message: string) => void,
      overrideLanguage?: string
    ) => {
      const trimmed = text.trim();
      if (!trimmed) {
        return;
      }

      stop();

      const langForPlayback = overrideLanguage || targetLanguage;
      const overrideMatchingVoice = overrideLanguage
        ? findBestMatchingVoice(voices, overrideLanguage)
        : null;

      const selectedIsAi = effectiveVoiceURI.startsWith('ai:');
      const chosenBrowserVoice = overrideLanguage
        ? overrideMatchingVoice
        : voices.find((v) => v.voiceURI === effectiveVoiceURI) || null;

      if (
        selectedIsAi ||
        !isBrowserTtsSupported ||
        (overrideLanguage && !overrideMatchingVoice)
      ) {
        const aiId = selectedIsAi ? effectiveVoiceURI : AI_NEURAL_VOICES[0].id;
        void playAiSpeech(trimmed, aiId, onError);
        return;
      }

      const wasActive =
        window.speechSynthesis.speaking || window.speechSynthesis.pending;
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume?.();

      const startBrowserSpeak = () => {
        const utterance = new SpeechSynthesisUtterance(trimmed);
        utterance.lang = chosenBrowserVoice?.lang || toBcp47Locale(langForPlayback);
        utterance.rate = speechRate;
        if (chosenBrowserVoice) {
          utterance.voice = chosenBrowserVoice;
        }

        const startedAt = Date.now();
        let started = false;
        let fellBack = false;

        utterance.onstart = () => {
          started = true;
          setIsSpeaking(true);
        };
        utterance.onend = () => {
          const elapsed = Date.now() - startedAt;
          if (!fellBack && !started && elapsed < 150 && trimmed.length > 3) {
            fellBack = true;
            setIsSpeaking(false);
            void playAiSpeech(trimmed, AI_NEURAL_VOICES[0].id, onError);
            return;
          }
          setIsSpeaking(false);
        };
        utterance.onerror = (event) => {
          if (event.error === 'interrupted' || event.error === 'canceled') {
            setIsSpeaking(false);
            return;
          }
          if (!fellBack) {
            fellBack = true;
            setIsSpeaking(false);
            void playAiSpeech(trimmed, AI_NEURAL_VOICES[0].id, onError);
          }
        };

        setIsSpeaking(true);
        window.speechSynthesis.speak(utterance);
      };

      if (wasActive) {
        pendingTimerRef.current = window.setTimeout(() => {
          pendingTimerRef.current = null;
          startBrowserSpeak();
        }, 45);
      } else {
        startBrowserSpeak();
      }
    },
    [
      effectiveVoiceURI,
      isBrowserTtsSupported,
      playAiSpeech,
      speechRate,
      stop,
      targetLanguage,
      voices,
    ]
  );

  return {
    isSupported,
    voices,
    matchingVoices,
    aiVoices: AI_NEURAL_VOICES,
    selectedVoiceURI: effectiveVoiceURI,
    setSelectedVoiceURI,
    speechRate,
    setSpeechRate,
    isSpeaking,
    isLoadingAudio,
    speak,
    stop,
  };
}
