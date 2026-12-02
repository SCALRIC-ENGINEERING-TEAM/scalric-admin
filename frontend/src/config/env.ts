/** Frontend settings. Only variables prefixed `VITE_` are available in the browser, and none are secret. */
export const env = {
  adminBackendUrl: import.meta.env.VITE_ADMIN_BACKEND_URL ?? 'http://localhost:5000',
} as const;
