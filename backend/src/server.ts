import './config/load-local-env.js';

import { createApp } from './app.js';
import { parseEnv } from './config/env.js';

// Local dev only. On Vercel, env vars come from the project settings.
const { PORT } = parseEnv(process.env);

createApp().listen(PORT);
