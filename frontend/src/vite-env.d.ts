/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Where the frontend reaches the admin backend. */
  readonly VITE_ADMIN_BACKEND_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
