import cors from 'cors';
import express, { type Express } from 'express';

// Grows as features add dependencies (db, clock, tokens) from feature 02 on.
export type AppDeps = Record<string, never>;

export function createApp(_deps: Partial<AppDeps> = {}): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  return app;
}
