export const WEBSITE_URL =
  import.meta.env.VITE_WEBSITE_URL ?? 'http://localhost:3000';

export const PROTOCOL_APP_URL =
  import.meta.env.VITE_PROTOCOL_APP_URL ?? 'http://localhost:5174';

export const DOCS_APP_URL =
  import.meta.env.VITE_DOCS_APP_URL ?? 'http://localhost:5175';

export const INSIGHTS_APP_URL =
  import.meta.env.VITE_INSIGHTS_APP_URL ?? 'http://localhost:5176';

/** Website sandbox lander. */
export const WEBSITE_SANDBOX_URL = `${WEBSITE_URL}/sandbox`;

/** Website sandbox bridge after Manager tour — unlocks Protocol step. */
export const WEBSITE_SANDBOX_PROTOCOL_URL = `${WEBSITE_URL}/sandbox?next=protocol&from=manager`;

/** Protocol connect with guided sandbox handoff. */
export const PROTOCOL_SANDBOX_URL = `${PROTOCOL_APP_URL}/?sandbox=1`;

/** Protocol dashboard (direct). */
export const PROTOCOL_DESK_URL = `${PROTOCOL_APP_URL}/dashboard`;
