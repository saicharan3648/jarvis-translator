import { v2 } from '@google-cloud/translate';
import {
  GOOGLE_SUPPORTED_LANGUAGES,
  resolveLanguageName,
} from '../constants/supportedLanguages.js';

const LANGUAGES_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const GEMINI_FALLBACK_MODELS = [
  'gemini-3-flash-preview',
  'gemini-flash-lite-latest',
  'gemini-3.8-flash',
  'gemini-flash-latest',
  'gemini-3.1-flash-lite-preview',
];
const GEMINI_TTS_MODELS = [
  'gemini-2.5-flash-preview-tts',
  'gemini-2.5-pro-preview-tts',
];
const ALLOWED_TTS_VOICES = new Set([
  'Kore',
  'Aoede',
  'Zephyr',
  'Puck',
  'Charon',
  'Fenrir',
]);

function pcm16ToWavBuffer(pcmBuffer, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);

  return Buffer.concat([header, pcmBuffer]);
}

export class TranslationServiceError extends Error {
  constructor(message, statusCode = 500, code = 'TRANSLATION_ERROR') {
    super(message);
    this.name = 'TranslationServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

function isGeminiApiKey(apiKey) {
  return Boolean(apiKey && apiKey.startsWith('AQ.'));
}

function createDefaultClient(config) {
  if (config.googleTranslateApiKey && !isGeminiApiKey(config.googleTranslateApiKey)) {
    return new v2.Translate({ key: config.googleTranslateApiKey });
  }
  if (config.googleApplicationCredentials) {
    const options = { keyFilename: config.googleApplicationCredentials };
    if (config.googleCloudProjectId) {
      options.projectId = config.googleCloudProjectId;
    }
    return new v2.Translate(options);
  }
  return null;
}

export function createTranslationService({ config, client, fetchImpl = fetch } = {}) {
  const languageCache = new Map();
  const ttsCache = new Map();

  function usesGeminiProvider() {
    return !client && isGeminiApiKey(config?.googleTranslateApiKey);
  }

  function resolveClient() {
    if (client) {
      return client;
    }
    return createDefaultClient(config);
  }

  function isConfigured() {
    return Boolean(
      client || config?.googleTranslateApiKey || config?.googleApplicationCredentials
    );
  }

  function requireClient() {
    const activeClient = resolveClient();
    if (!activeClient) {
      throw new TranslationServiceError(
        'Google Cloud Translation API credentials are not configured. Set GOOGLE_TRANSLATE_API_KEY or GOOGLE_APPLICATION_CREDENTIALS in backend/.env.',
        503,
        'API_NOT_CONFIGURED'
      );
    }
    return activeClient;
  }

  function mapProviderError(error) {
    if (error instanceof TranslationServiceError) {
      return error;
    }

    const status = Number(error?.code || error?.status || 500);
    const message = error?.message || 'Google Translation request failed.';

    if (status === 400) {
      return new TranslationServiceError(message, 400, 'INVALID_TRANSLATION_REQUEST');
    }
    if (status === 401 || status === 403) {
      return new TranslationServiceError(
        'Google Translation authentication failed. Verify your API key or service account permissions.',
        status,
        'PROVIDER_AUTH_FAILED'
      );
    }
    if (status === 429) {
      return new TranslationServiceError(
        'Translation rate limit exceeded. Please try again shortly.',
        429,
        'RATE_LIMIT_EXCEEDED'
      );
    }
    return new TranslationServiceError(
      message,
      status >= 400 && status < 600 ? status : 502,
      'PROVIDER_ERROR'
    );
  }

  async function callGeminiJson({ systemPrompt, userPayload, responseSchema }) {
    const apiKey = config.googleTranslateApiKey;
    let lastError = null;

    for (const model of GEMINI_FALLBACK_MODELS) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

      let response;
      try {
        response = await fetchImpl(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemPrompt }],
            },
            contents: [
              {
                role: 'user',
                parts: [{ text: JSON.stringify(userPayload) }],
              },
            ],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: 'application/json',
              responseSchema,
            },
          }),
        });
      } catch (networkErr) {
        lastError = new TranslationServiceError(
          networkErr?.message || 'Failed to connect to Google AI translation endpoint.',
          502,
          'PROVIDER_NETWORK_ERROR'
        );
        continue;
      }

      if (!response.ok) {
        let errorPayload = null;
        try {
          errorPayload = await response.json();
        } catch {
          // Ignore non-JSON error body
        }
        const apiMessage =
          errorPayload?.error?.message || `Google AI request failed with HTTP ${response.status}.`;

        // Fail over across models when a specific model is retired (404) or temporarily overloaded (503)
        if (response.status === 404 || response.status === 503) {
          lastError = new TranslationServiceError(apiMessage, response.status, 'MODEL_UNAVAILABLE');
          continue;
        }

        if (response.status === 401 || response.status === 403) {
          throw new TranslationServiceError(
            'Google API key authentication failed. Please verify your key.',
            response.status,
            'PROVIDER_AUTH_FAILED'
          );
        }
        if (response.status === 429) {
          throw new TranslationServiceError(
            'Translation quota/rate limit exceeded. Please try again shortly.',
            429,
            'RATE_LIMIT_EXCEEDED'
          );
        }

        throw new TranslationServiceError(apiMessage, response.status, 'PROVIDER_ERROR');
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        lastError = new TranslationServiceError(
          'Translation model returned an empty response.',
          502,
          'EMPTY_PROVIDER_RESPONSE'
        );
        continue;
      }

      try {
        return JSON.parse(rawText);
      } catch {
        lastError = new TranslationServiceError(
          'Translation model returned malformed JSON output.',
          502,
          'MALFORMED_PROVIDER_RESPONSE'
        );
      }
    }

    throw (
      lastError ||
      new TranslationServiceError(
        'All translation models are currently unavailable. Please retry shortly.',
        503,
        'PROVIDER_UNAVAILABLE'
      )
    );
  }

  async function getSupportedLanguages(displayLanguage = 'en') {
    if (usesGeminiProvider()) {
      return [...GOOGLE_SUPPORTED_LANGUAGES].sort((a, b) => a.name.localeCompare(b.name));
    }

    const normalizedDisplay = (displayLanguage || 'en').trim();
    const cached = languageCache.get(normalizedDisplay);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.languages;
    }

    const activeClient = requireClient();

    try {
      const [languages] = await activeClient.getLanguages(normalizedDisplay);
      const formatted = (languages || [])
        .map((lang) => ({
          code: lang.code,
          name: lang.name || lang.code,
        }))
        .sort((a, b) => a.name.localeCompare(b.name));

      languageCache.set(normalizedDisplay, {
        languages: formatted,
        expiresAt: Date.now() + LANGUAGES_CACHE_TTL_MS,
      });

      return formatted;
    } catch (error) {
      throw mapProviderError(error);
    }
  }

  async function detectLanguage(text) {
    if (usesGeminiProvider()) {
      const result = await callGeminiJson({
        systemPrompt:
          'Detect the primary language of the input text. Return JSON with `language` (ISO 639-1 or BCP-47 code such as en, es, fr, hi, ja, zh-CN) and `confidence` (number between 0 and 1).',
        userPayload: { text },
        responseSchema: {
          type: 'OBJECT',
          properties: {
            language: { type: 'STRING' },
            confidence: { type: 'NUMBER' },
          },
          required: ['language', 'confidence'],
        },
      });
      return {
        language: result?.language || 'und',
        confidence: typeof result?.confidence === 'number' ? result.confidence : null,
      };
    }

    const activeClient = requireClient();

    try {
      const [detections] = await activeClient.detect(text);
      const first = Array.isArray(detections) ? detections[0] : detections;
      return {
        language: first?.language || 'und',
        confidence: typeof first?.confidence === 'number' ? first.confidence : null,
      };
    } catch (error) {
      throw mapProviderError(error);
    }
  }

  async function translateText({ text, sourceLanguage = 'auto', targetLanguage }) {
    if (usesGeminiProvider()) {
      const sourceName =
        sourceLanguage && sourceLanguage !== 'auto'
          ? `${resolveLanguageName(sourceLanguage)} (${sourceLanguage})`
          : 'Auto Detect';
      const targetName = `${resolveLanguageName(targetLanguage)} (${targetLanguage})`;

      const result = await callGeminiJson({
        systemPrompt:
          'You are a precise neural machine translation engine. Translate the user text faithfully into the target language, preserving line breaks, punctuation, and meaning without adding explanations or commentary. Return JSON with `translatedText` and `detectedSourceLanguage` (ISO 639-1 or BCP-47 code such as en, es, fr, hi, ja, zh-CN).',
        userPayload: {
          sourceLanguage: sourceName,
          targetLanguage: targetName,
          text,
        },
        responseSchema: {
          type: 'OBJECT',
          properties: {
            translatedText: { type: 'STRING' },
            detectedSourceLanguage: { type: 'STRING' },
          },
          required: ['translatedText', 'detectedSourceLanguage'],
        },
      });

      return {
        translatedText: result.translatedText,
        detectedSourceLanguage:
          sourceLanguage !== 'auto'
            ? sourceLanguage
            : result.detectedSourceLanguage || null,
        sourceLanguage: sourceLanguage || 'auto',
        targetLanguage,
      };
    }

    const activeClient = requireClient();
    const options = {
      to: targetLanguage,
      format: 'text',
    };

    if (sourceLanguage && sourceLanguage !== 'auto') {
      options.from = sourceLanguage;
    }

    try {
      const [translation, apiResponse] = await activeClient.translate(text, options);
      const responseItem = apiResponse?.data?.translations?.[0];
      const detectedSourceLanguage =
        responseItem?.detectedSourceLanguage ||
        (sourceLanguage !== 'auto' ? sourceLanguage : undefined);

      return {
        translatedText: Array.isArray(translation) ? translation[0] : translation,
        detectedSourceLanguage: detectedSourceLanguage || null,
        sourceLanguage: sourceLanguage || 'auto',
        targetLanguage,
      };
    } catch (error) {
      throw mapProviderError(error);
    }
  }

  async function synthesizeSpeech({ text, voiceName = 'Kore' }) {
    if (!usesGeminiProvider()) {
      throw new TranslationServiceError(
        'Server-side neural voice synthesis requires a Gemini API key.',
        501,
        'TTS_UNAVAILABLE'
      );
    }

    const safeVoice = ALLOWED_TTS_VOICES.has(voiceName) ? voiceName : 'Kore';
    const cacheKey = `${safeVoice}::${text}`;
    if (ttsCache.has(cacheKey)) {
      return {
        audioBuffer: ttsCache.get(cacheKey),
        mimeType: 'audio/wav',
      };
    }

    const apiKey = config.googleTranslateApiKey;
    let lastError = null;

    for (const model of GEMINI_TTS_MODELS) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

      let response;
      try {
        response = await fetchImpl(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: safeVoice },
                },
              },
            },
          }),
        });
      } catch (networkErr) {
        lastError = new TranslationServiceError(
          networkErr?.message || 'Failed to connect to Google TTS endpoint.',
          502,
          'TTS_NETWORK_ERROR'
        );
        continue;
      }

      if (!response.ok) {
        let errMsg = `Voice synthesis failed with HTTP ${response.status}.`;
        try {
          const errJson = await response.json();
          if (errJson?.error?.message) {
            errMsg = errJson.error.message;
          }
        } catch {
          // Ignore parse errors
        }

        if (response.status === 404 || response.status === 503) {
          lastError = new TranslationServiceError(errMsg, response.status, 'TTS_MODEL_UNAVAILABLE');
          continue;
        }
        throw new TranslationServiceError(errMsg, response.status, 'TTS_ERROR');
      }

      const data = await response.json();
      const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (!inline?.data) {
        lastError = new TranslationServiceError(
          'Voice synthesis returned empty audio data.',
          502,
          'TTS_EMPTY_RESPONSE'
        );
        continue;
      }

      const pcmBuffer = Buffer.from(inline.data, 'base64');
      const rateMatch = String(inline.mimeType || '').match(/rate=(\d+)/i);
      const sampleRate = rateMatch ? Number.parseInt(rateMatch[1], 10) : 24000;
      const wavBuffer = pcm16ToWavBuffer(pcmBuffer, sampleRate);

      if (ttsCache.size >= 30) {
        const oldestKey = ttsCache.keys().next().value;
        ttsCache.delete(oldestKey);
      }
      ttsCache.set(cacheKey, wavBuffer);

      return {
        audioBuffer: wavBuffer,
        mimeType: 'audio/wav',
      };
    }

    throw (
      lastError ||
      new TranslationServiceError(
        'Voice synthesis models are currently unavailable.',
        503,
        'TTS_UNAVAILABLE'
      )
    );
  }

  return {
    isConfigured,
    getSupportedLanguages,
    detectLanguage,
    translateText,
    synthesizeSpeech,
  };
}
