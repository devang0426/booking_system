import { loadFirstEnvFile } from './load-env-file.js';

// server.ts imports this first. ES imports run before the importing file's own code, and
// db/client.ts reads the env the moment it is imported, so the file must be loaded here.
loadFirstEnvFile(['.env.local', '.env']);
