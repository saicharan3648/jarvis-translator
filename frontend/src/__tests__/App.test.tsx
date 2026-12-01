import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

describe('JARVIS Translator App', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);

        if (url.endsWith('/health')) {
          return new Response(
            JSON.stringify({ status: 'ok', configured: true }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }

        if (url.includes('/languages')) {
          return new Response(
            JSON.stringify({
              languages: [
                { code: 'en', name: 'English' },
                { code: 'fr', name: 'French' },
                { code: 'es', name: 'Spanish' },
              ],
              count: 3,
              source: 'google-cloud-translation',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }

        if (url.endsWith('/translate') && init?.method === 'POST') {
          return new Response(
            JSON.stringify({
              translatedText: 'Hola mundo',
              detectedSourceLanguage: 'en',
              sourceLanguage: 'auto',
              targetLanguage: 'es',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }

        if (url.endsWith('/tts') && init?.method === 'POST') {
          return new Response(new Uint8Array([0x52, 0x49, 0x46, 0x46]), {
            status: 200,
            headers: { 'Content-Type': 'audio/wav' },
          });
        }

        return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('defaults to Pure Light theme and renders header branding', async () => {
    render(<App />);

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(screen.getByText('JARVIS Translator')).toBeInTheDocument();
    expect(screen.getByText('Break Language Barriers with AI')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/3 Languages Supported/i)).toBeInTheDocument();
    });
  });

  it('translates input text, displays detected language, swaps languages, and saves to history', async () => {
    render(<App />);

    const textarea = screen.getByLabelText('Source text to translate');
    fireEvent.change(textarea, { target: { value: 'Hello world' } });
    expect(screen.getByText('11 / 5,000')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Translate' }));

    await waitFor(() => {
      expect(screen.getAllByText('Hola mundo').length).toBeGreaterThan(0);
    });
    expect(screen.getByText('Detected: English')).toBeInTheDocument();

    // Swap source (detected English) and target (Spanish)
    fireEvent.click(screen.getByRole('button', { name: 'Swap source and target languages' }));
    expect(screen.getByLabelText('Source text to translate')).toHaveValue('Hola mundo');
    expect(screen.getAllByText('Hello world').length).toBeGreaterThan(0);

    // Navigate to History tab and verify entry was persisted
    fireEvent.click(screen.getByRole('button', { name: /History/i }));
    expect(screen.getByText('Translation History')).toBeInTheDocument();
    expect(screen.getByText('Hola mundo')).toBeInTheDocument();
  });

  it('toggles Light/Dark theme and clears text cleanly', () => {
    render(<App />);

    const themeBtn = screen.getByRole('button', { name: /Switch to dark mode/i });
    fireEvent.click(themeBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    const textarea = screen.getByLabelText('Source text to translate');
    fireEvent.change(textarea, { target: { value: 'Temporary' } });
    expect(textarea).toHaveValue('Temporary');

    fireEvent.click(screen.getByRole('button', { name: 'Clear source text' }));
    expect(textarea).toHaveValue('');
  });

  it('filters languages in the searchable language dropdown and opens About tab', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/3 Languages Supported/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Target Language' }));
    const searchInput = screen.getByLabelText('Search languages');
    fireEvent.change(searchInput, { target: { value: 'French' } });

    expect(screen.getAllByText('French').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /About/i }));
    expect(
      screen.getByText('Built to Break Language Barriers Effortlessly')
    ).toBeInTheDocument();
  });

  it('supports Voice Input recognition and Voice Output speech synthesis', async () => {
    const speakMock = vi.fn();
    const cancelMock = vi.fn();
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        speaking: false,
        pending: false,
        getVoices: () => [
          { name: 'Google US English', lang: 'en-US', voiceURI: 'en-US-1', default: true },
          { name: 'Google Spanish', lang: 'es-ES', voiceURI: 'es-ES-1', default: false },
        ],
        speak: speakMock,
        cancel: cancelMock,
        resume: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
      configurable: true,
    });

    class MockSpeechSynthesisUtterance {
      text: string;
      lang = '';
      rate = 1;
      voice: SpeechSynthesisVoice | null = null;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: ((e: { error: string }) => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }
    vi.stubGlobal('SpeechSynthesisUtterance', MockSpeechSynthesisUtterance);

    class MockSpeechRecognition {
      continuous = false;
      interimResults = false;
      lang = '';
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: ((e: { error: string }) => void) | null = null;
      onresult: ((e: unknown) => void) | null = null;
      start() {
        this.onstart?.();
        this.onresult?.({
          resultIndex: 0,
          results: {
            length: 1,
            0: { isFinal: true, length: 1, 0: { transcript: 'Good morning' } },
          },
        });
      }
      stop() {
        this.onend?.();
      }
      abort() {
        this.onend?.();
      }
    }
    vi.stubGlobal('SpeechRecognition', MockSpeechRecognition);

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Start voice recognition' }));
    expect(screen.getByLabelText('Source text to translate')).toHaveValue('Good morning');

    fireEvent.click(screen.getByRole('button', { name: 'Listen to source text' }));
    expect(speakMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Translate' }));
    await waitFor(() => {
      expect(screen.getAllByText('Hola mundo').length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Listen to translation' }));
    expect(speakMock).toHaveBeenCalledTimes(2);
  });

  it('falls back to /api/tts neural voice when browser has no matching target voice', async () => {
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        speaking: false,
        pending: false,
        getVoices: () => [
          { name: 'Microsoft David', lang: 'en-US', voiceURI: 'en-US-1', default: true },
        ],
        speak: vi.fn(),
        cancel: vi.fn(),
        resume: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
      configurable: true,
    });

    const playMock = vi.fn(async () => {});
    const pauseMock = vi.fn();
    class MockAudio {
      src = '';
      playbackRate = 1;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      play = playMock;
      pause = pauseMock;
      constructor(src?: string) {
        if (src) this.src = src;
      }
    }
    vi.stubGlobal('Audio', MockAudio);
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => 'blob:mock-wav');
    URL.revokeObjectURL = vi.fn();

    try {
      render(<App />);

      fireEvent.change(screen.getByLabelText('Source text to translate'), {
        target: { value: 'Hello' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Translate' }));
      await waitFor(() => {
        expect(screen.getAllByText('Hola mundo').length).toBeGreaterThan(0);
      });

      fireEvent.click(screen.getByRole('button', { name: 'Listen to translation' }));
      await waitFor(() => {
        expect(playMock).toHaveBeenCalledTimes(1);
      });
    } finally {
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
    }
  });
});
