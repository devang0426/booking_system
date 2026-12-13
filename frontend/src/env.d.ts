interface ImportMetaEnv {
  /** The API's origin, e.g. http://localhost:4000. Empty means same origin. */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
