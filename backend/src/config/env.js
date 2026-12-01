import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const DEFAULT_CORS_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
].join(',');

export function getEnvConfig() {
  const port = Number.parseInt(process.env.PORT || '5000', 10);
  const corsOrigins = (process.env.CORS_ORIGIN || DEFAULT_CORS_ORIGINS)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const apiKey = process.env.GOOGLE_TRANSLATE_API_KEY?.trim() || '';
  const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim() || '';
  const projectId = process.env.GOOGLE_CLOUD_PROJECT_ID?.trim() || '';

  return {
    port: Number.isNaN(port) ? 5000 : port,
    nodeEnv: process.env.NODE_ENV || 'development',
    corsOrigins,
    googleTranslateApiKey: apiKey,
    googleApplicationCredentials: credentialsPath,
    googleCloudProjectId: projectId,
    maxTextLength: 5000,
  };
}
