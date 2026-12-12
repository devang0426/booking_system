import { createApp } from './app.js';
import { parseEnv } from './config/env.js';
import { loadFirstEnvFile } from './config/load-env-file.js';

// Local dev only. On Vercel, env vars come from the project settings.
loadFirstEnvFile(['.env.local', '.env']);
const { PORT } = parseEnv(process.env);

createApp().listen(PORT);
