export const WEBSITE_URL =
  import.meta.env.VITE_WEBSITE_URL ?? 'http://localhost:3000';

export const MANAGER_APP_URL =
  import.meta.env.VITE_MANAGER_APP_URL ?? 'http://localhost:5173';

export const DOCS_APP_URL =
  import.meta.env.VITE_DOCS_APP_URL ?? 'http://localhost:5175';

export const INSIGHTS_APP_URL =
  import.meta.env.VITE_INSIGHTS_APP_URL ?? 'http://localhost:5176';

/** Website sandbox lander (Manager complete → Protocol step). */
export const WEBSITE_SANDBOX_URL = `${WEBSITE_URL}/sandbox`;
