import express from 'express';

import { createApp } from './create-app.js';

// Vercel's Express detector requires the entrypoint file to import 'express' directly.
const app = express();
createApp({ app });

export default app;
