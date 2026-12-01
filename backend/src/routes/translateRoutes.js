import { Router } from 'express';

export function createTranslateRouter({ translationService, maxTextLength = 5000 }) {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'JARVIS Translator API',
      configured: translationService.isConfigured(),
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/languages', async (req, res, next) => {
    try {
      const target = typeof req.query.target === 'string' ? req.query.target : 'en';
      const languages = await translationService.getSupportedLanguages(target);
      res.json({
        languages,
        count: languages.length,
        source: 'google-cloud-translation',
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/detect', async (req, res, next) => {
    try {
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      if (!text) {
        return res.status(400).json({
          error: 'Text is required for language detection.',
          code: 'VALIDATION_ERROR',
        });
      }
      if (text.length > maxTextLength) {
        return res.status(400).json({
          error: `Text exceeds maximum length of ${maxTextLength} characters.`,
          code: 'TEXT_TOO_LONG',
        });
      }

      const detection = await translationService.detectLanguage(text);
      return res.json(detection);
    } catch (error) {
      return next(error);
    }
  });

  router.post('/translate', async (req, res, next) => {
    try {
      const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
      const text = rawText.trim();
      const sourceLanguage =
        typeof req.body?.source === 'string' && req.body.source.trim()
          ? req.body.source.trim()
          : 'auto';
      const targetLanguage =
        typeof req.body?.target === 'string' ? req.body.target.trim() : '';

      if (!text) {
        return res.status(400).json({
          error: 'Please enter text to translate.',
          code: 'VALIDATION_ERROR',
        });
      }

      if (rawText.length > maxTextLength) {
        return res.status(400).json({
          error: `Text exceeds the ${maxTextLength} character limit.`,
          code: 'TEXT_TOO_LONG',
        });
      }

      if (!targetLanguage || targetLanguage === 'auto') {
        return res.status(400).json({
          error: 'A valid target language code is required.',
          code: 'INVALID_TARGET_LANGUAGE',
        });
      }

      const result = await translationService.translateText({
        text: rawText,
        sourceLanguage,
        targetLanguage,
      });

      return res.json(result);
    } catch (error) {
      return next(error);
    }
  });

  router.post('/tts', async (req, res, next) => {
    try {
      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const voiceName =
        typeof req.body?.voiceName === 'string' && req.body.voiceName.trim()
          ? req.body.voiceName.trim()
          : 'Kore';

      if (!rawText) {
        return res.status(400).json({
          error: 'Text is required for voice synthesis.',
          code: 'VALIDATION_ERROR',
        });
      }

      if (rawText.length > maxTextLength) {
        return res.status(400).json({
          error: `Text exceeds the ${maxTextLength} character limit.`,
          code: 'TEXT_TOO_LONG',
        });
      }

      const { audioBuffer, mimeType } = await translationService.synthesizeSpeech({
        text: rawText,
        voiceName,
      });

      res.setHeader('Content-Type', mimeType);
      res.setHeader('Content-Length', audioBuffer.length);
      return res.send(audioBuffer);
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
