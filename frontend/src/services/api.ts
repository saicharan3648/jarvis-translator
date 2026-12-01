import type { Language, TranslationResponse } from '../types/translator';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export class ApiClientError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
      ...init,
    });
  } catch {
    throw new ApiClientError(
      'Unable to reach the JARVIS translation server. Make sure the backend is running.',
      0,
      'NETWORK_ERROR'
    );
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // Ignore JSON parse errors on empty responses
  }

  if (!response.ok) {
    const errObj = (data && typeof data === 'object' ? data : {}) as {
      error?: string;
      code?: string;
    };
    throw new ApiClientError(
      errObj.error || `Request failed with status ${response.status}`,
      response.status,
      errObj.code || 'API_ERROR'
    );
  }

  return data as T;
}

export async function checkApiHealth(): Promise<{
  status: string;
  configured: boolean;
}> {
  return requestJson('/health');
}

export async function fetchSupportedLanguages(
  displayLanguage = 'en'
): Promise<{ languages: Language[]; count: number; source: string }> {
  const query = encodeURIComponent(displayLanguage);
  return requestJson(`/languages?target=${query}`);
}

export async function translateTextApi(payload: {
  text: string;
  source: string;
  target: string;
}): Promise<TranslationResponse> {
  return requestJson('/translate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function synthesizeSpeechApi(payload: {
  text: string;
  voiceName?: string;
  signal?: AbortSignal;
}): Promise<Blob> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: payload.text,
        voiceName: payload.voiceName || 'Kore',
      }),
      signal: payload.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiClientError(
      'Unable to reach the JARVIS voice synthesis server.',
      0,
      'NETWORK_ERROR'
    );
  }

  if (!response.ok) {
    let message = `Voice synthesis failed with status ${response.status}`;
    let code = 'TTS_ERROR';
    try {
      const errData = (await response.json()) as { error?: string; code?: string };
      if (errData?.error) {
        message = errData.error;
      }
      if (errData?.code) {
        code = errData.code;
      }
    } catch {
      // Ignore JSON parse errors
    }
    throw new ApiClientError(message, response.status, code);
  }

  return response.blob();
}
