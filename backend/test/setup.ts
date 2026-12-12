import { loadFirstEnvFile } from '../src/config/load-env-file.js';

// A separate .env.test, when present, keeps tests off the dev database.
loadFirstEnvFile(['.env.test', '.env.local', '.env']);
