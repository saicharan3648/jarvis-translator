import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SlidersHorizontal, Volume2 } from 'lucide-react';
import { AI_NEURAL_VOICES } from '../hooks/useSpeechSynthesis';

interface VoiceOutputControlsProps {
  isSupported: boolean;
  voices: SpeechSynthesisVoice[];
  matchingVoices: SpeechSynthesisVoice[];
  selectedVoiceURI: string;
  onVoiceChange: (voiceURI: string) => void;
  speechRate: number;
  onSpeechRateChange: (rate: number) => void;
  targetLanguageName: string;
}

const SPEED_PRESETS = [0.75, 1, 1.25, 1.5];

export function VoiceOutputControls({
  isSupported,
  voices,
  matchingVoices,
  selectedVoiceURI,
  onVoiceChange,
  speechRate,
  onSpeechRateChange,
  targetLanguageName,
}: VoiceOutputControlsProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (!isSupported) {
    return null;
  }

  const matchingURIs = new Set(matchingVoices.map((voice) => voice.voiceURI));
  const otherVoices = voices.filter((voice) => !matchingURIs.has(voice.voiceURI));

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Voice output settings"
        aria-expanded={open}
        title="Adjust speech speed and voice"
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
          open
            ? 'border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
            : 'border-purple-100 bg-white text-slate-600 shadow-sm hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 dark:border-violet-900/50 dark:bg-slate-900 dark:text-slate-300'
        }`}
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
        <span>{speechRate.toFixed(2).replace(/\.00$/, '')}x</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="absolute bottom-12 right-0 z-30 w-72 rounded-2xl border border-purple-100 bg-white/95 p-4 shadow-glass-hover backdrop-blur-xl dark:border-violet-800/60 dark:bg-slate-900/95"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                <Volume2 className="h-3.5 w-3.5" />
                Voice Settings
              </span>
              <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                {speechRate.toFixed(2).replace(/\.00$/, '')}x
              </span>
            </div>

            {/* Speech Speed */}
            <div className="mb-4">
              <label
                htmlFor="jarvis-speech-rate"
                className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Speech Speed
              </label>
              <input
                id="jarvis-speech-rate"
                type="range"
                min={0.5}
                max={2}
                step={0.05}
                value={speechRate}
                onChange={(e) => onSpeechRateChange(Number.parseFloat(e.target.value))}
                className="w-full accent-violet-600"
              />
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {SPEED_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onSpeechRateChange(preset)}
                    className={`rounded-lg py-1 text-xs font-semibold transition-colors ${
                      Math.abs(speechRate - preset) < 0.03
                        ? 'bg-violet-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-violet-50 hover:text-violet-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {preset}x
                  </button>
                ))}
              </div>
            </div>

            {/* Voice Selection */}
            <div>
              <label
                htmlFor="jarvis-voice-select"
                className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Voice ({matchingVoices.length > 0 ? `${matchingVoices.length} matching browser` : 'AI Multilingual ready'})
              </label>
              <select
                id="jarvis-voice-select"
                value={selectedVoiceURI}
                onChange={(e) => onVoiceChange(e.target.value)}
                className="w-full rounded-xl border border-purple-100 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-violet-400 focus:bg-white focus:outline-none dark:border-violet-800 dark:bg-slate-800 dark:text-slate-100"
              >
                <optgroup label="JARVIS AI Neural Voices (All Languages)">
                  {AI_NEURAL_VOICES.map((voice) => (
                    <option key={voice.id} value={voice.id}>
                      {voice.label}
                    </option>
                  ))}
                </optgroup>
                {matchingVoices.length > 0 && (
                  <optgroup label={`Browser Voices for ${targetLanguageName}`}>
                    {matchingVoices.map((voice) => (
                      <option key={voice.voiceURI} value={voice.voiceURI}>
                        {voice.name} ({voice.lang})
                      </option>
                    ))}
                  </optgroup>
                )}
                {otherVoices.length > 0 && (
                  <optgroup label="Other System Voices">
                    {otherVoices.map((voice) => (
                      <option key={voice.voiceURI} value={voice.voiceURI}>
                        {voice.name} ({voice.lang})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
