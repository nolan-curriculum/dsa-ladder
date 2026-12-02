/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Address of the backend, for example https://ladder-api.example.com. Leave empty in local development. */
  readonly VITE_API_URL?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
