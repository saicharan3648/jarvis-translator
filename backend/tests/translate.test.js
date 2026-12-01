import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { createTranslationService } from '../src/services/translateService.js';

function startTestServer(app) {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${address.port}`,
      });
    });
  });
}

test('GET /api/health reports unconfigured state when no credentials exist', async (t) => {
  const app = createApp({
    config: {
      port: 0,
      nodeEnv: 'test',
      corsOrigins: ['http://localhost:5173'],
      googleTranslateApiKey: '',
      googleApplicationCredentials: '',
      googleCloudProjectId: '',
      maxTextLength: 5000,
    },
  });

  const { server, baseUrl } = await startTestServer(app);
  t.after(() => server.close());

  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.configured, false);
});

test('POST /api/translate returns 503 when API credentials are missing', async (t) => {
  const app = createApp({
    config: {
      port: 0,
      nodeEnv: 'test',
      corsOrigins: ['http://localhost:5173'],
      googleTranslateApiKey: '',
      googleApplicationCredentials: '',
      googleCloudProjectId: '',
      maxTextLength: 5000,
    },
  });

  const { server, baseUrl } = await startTestServer(app);
  t.after(() => server.close());

  const res = await fetch(`${baseUrl}/api/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Hello', source: 'auto', target: 'es' }),
  });

  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.code, 'API_NOT_CONFIGURED');
});

test('POST /api/translate validates empty text and invalid target language', async (t) => {
  const mockClient = {
    async translate() {
      throw new Error('Should not be called');
    },
    async getLanguages() {
      return [[]];
    },
    async detect() {
      return [{}];
    },
  };

  const app = createApp({
    config: {
      port: 0,
      nodeEnv: 'test',
      corsOrigins: ['http://localhost:5173'],
      googleTranslateApiKey: 'test-key',
      googleApplicationCredentials: '',
      googleCloudProjectId: '',
      maxTextLength: 5000,
    },
    translationClient: mockClient,
  });

  const { server, baseUrl } = await startTestServer(app);
  t.after(() => server.close());

  const emptyRes = await fetch(`${baseUrl}/api/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: '   ', source: 'auto', target: 'es' }),
  });
  assert.equal(emptyRes.status, 400);

  const badTargetRes = await fetch(`${baseUrl}/api/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Hello', source: 'auto', target: 'auto' }),
  });
  assert.equal(badTargetRes.status, 400);
});

test('GET /api/languages and POST /api/translate forward provider responses accurately', async (t) => {
  let translateCalls = 0;
  const mockClient = {
    async getLanguages() {
      return [
        [
          { code: 'es', name: 'Spanish' },
          { code: 'en', name: 'English' },
          { code: 'fr', name: 'French' },
        ],
      ];
    },
    async detect() {
      return [{ language: 'en', confidence: 0.99 }];
    },
    async translate(text, options) {
      translateCalls += 1;
      assert.equal(text, 'Good morning');
      assert.equal(options.to, 'es');
      assert.equal(options.format, 'text');
      assert.equal(options.from, undefined);
      return [
        'Buenos días',
        {
          data: {
            translations: [
              {
                translatedText: 'Buenos días',
                detectedSourceLanguage: 'en',
              },
            ],
          },
        },
      ];
    },
  };

  const app = createApp({
    config: {
      port: 0,
      nodeEnv: 'test',
      corsOrigins: ['http://localhost:5173'],
      googleTranslateApiKey: 'test-key',
      googleApplicationCredentials: '',
      googleCloudProjectId: '',
      maxTextLength: 5000,
    },
    translationClient: mockClient,
  });

  const { server, baseUrl } = await startTestServer(app);
  t.after(() => server.close());

  const langRes = await fetch(`${baseUrl}/api/languages`);
  assert.equal(langRes.status, 200);
  const langBody = await langRes.json();
  assert.equal(langBody.count, 3);
  assert.deepEqual(
    langBody.languages.map((l) => l.code),
    ['en', 'fr', 'es']
  );

  const trRes = await fetch(`${baseUrl}/api/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Good morning', source: 'auto', target: 'es' }),
  });
  assert.equal(trRes.status, 200);
  const trBody = await trRes.json();
  assert.equal(translateCalls, 1);
  assert.equal(trBody.translatedText, 'Buenos días');
  assert.equal(trBody.detectedSourceLanguage, 'en');
  assert.equal(trBody.targetLanguage, 'es');
});

test('CORS allows loopback dev origin http://127.0.0.1:5173', async (t) => {
  const app = createApp({
    config: {
      port: 0,
      nodeEnv: 'development',
      corsOrigins: ['http://localhost:5173'],
      googleTranslateApiKey: '',
      googleApplicationCredentials: '',
      googleCloudProjectId: '',
      maxTextLength: 5000,
    },
  });

  const { server, baseUrl } = await startTestServer(app);
  t.after(() => server.close());

  const res = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: 'http://127.0.0.1:5173' },
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('access-control-allow-origin'), 'http://127.0.0.1:5173');
});

test('Gemini AQ key provider fails over across models and returns translation', async () => {
  let calls = 0;
  const mockFetch = async () => {
    calls += 1;
    if (calls === 1) {
      return new Response(
        JSON.stringify({ error: { message: 'High demand' } }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    translatedText: 'Bonjour',
                    detectedSourceLanguage: 'en',
                  }),
                },
              ],
            },
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  const service = createTranslationService({
    config: {
      googleTranslateApiKey: 'AQ.test-key',
      googleApplicationCredentials: '',
      googleCloudProjectId: '',
    },
    fetchImpl: mockFetch,
  });

  const languages = await service.getSupportedLanguages('en');
  assert.ok(languages.length > 100);

  const result = await service.translateText({
    text: 'Hello',
    sourceLanguage: 'auto',
    targetLanguage: 'fr',
  });
  assert.equal(calls, 2);
  assert.equal(result.translatedText, 'Bonjour');
  assert.equal(result.detectedSourceLanguage, 'en');
  assert.equal(result.targetLanguage, 'fr');
});

test('Gemini AQ key synthesizeSpeech wraps L16 PCM into valid WAV audio', async () => {
  const pcmSample = Buffer.from([0x00, 0x01, 0xff, 0x7f]).toString('base64');
  const service = createTranslationService({
    config: {
      googleTranslateApiKey: 'AQ.test-key',
      googleApplicationCredentials: '',
      googleCloudProjectId: '',
    },
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    inlineData: {
                      mimeType: 'audio/L16;codec=pcm;rate=24000',
                      data: pcmSample,
                    },
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      ),
  });

  const { audioBuffer, mimeType } = await service.synthesizeSpeech({
    text: 'Hola',
    voiceName: 'Kore',
  });
  assert.equal(mimeType, 'audio/wav');
  assert.equal(audioBuffer.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(audioBuffer.subarray(8, 12).toString('ascii'), 'WAVE');
  assert.equal(audioBuffer.length, 48);
});
