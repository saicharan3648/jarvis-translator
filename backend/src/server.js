import { createApp } from './app.js';
import { getEnvConfig } from './config/env.js';

const config = getEnvConfig();
const app = createApp({ config });

app.listen(config.port, () => {
  const mode = config.googleTranslateApiKey
    ? 'API Key'
    : config.googleApplicationCredentials
      ? 'Service Account'
      : 'Not Configured';

  console.log(`JARVIS Translator API listening on http://localhost:${config.port}`);
  console.log(`Google Cloud Translation credentials: ${mode}`);
});
