import { existsSync } from 'node:fs';

/**
 * Loads the first env file that exists, so one file is the single source.
 * Variables already set in the shell always win.
 */
export function loadFirstEnvFile(candidates: string[]): string | undefined {
  const found = candidates.find((path) => existsSync(path));

  if (found) {
    process.loadEnvFile(found);
  }

  return found;
}
