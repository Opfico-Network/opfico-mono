export const WEBSITE_URL =
  import.meta.env.VITE_WEBSITE_URL ?? 'http://localhost:3000';

export const MANAGER_APP_URL =
  import.meta.env.VITE_MANAGER_APP_URL ?? 'http://localhost:5173';

export const DOCS_APP_URL =
  import.meta.env.VITE_DOCS_APP_URL ?? 'http://localhost:5175';

export const INSIGHTS_APP_URL =
  import.meta.env.VITE_INSIGHTS_APP_URL ?? 'http://localhost:5176';

/** Website sandbox lander. */
export const WEBSITE_SANDBOX_URL = `${WEBSITE_URL}/sandbox`;

/** Manager login with guided sandbox handoff. */
export const MANAGER_SANDBOX_URL = `${MANAGER_APP_URL}/login?sandbox=1`;

/** Manager desk (direct). */
export const MANAGER_DESK_URL = `${MANAGER_APP_URL}/dashboard`;
