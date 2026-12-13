import './config/load-local-env.js';

import { parseEnv } from './config/env.js';
import { createApp } from './create-app.js';

// Local dev only. On Vercel, env vars come from the project settings.
const { PORT } = parseEnv(process.env);

createApp().listen(PORT);
