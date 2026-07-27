export const MANAGER_APP_URL =
  process.env.NEXT_PUBLIC_MANAGER_APP_URL ?? 'http://localhost:5173';

export const PROTOCOL_APP_URL =
  process.env.NEXT_PUBLIC_PROTOCOL_APP_URL ?? 'http://localhost:5174';

export const DOCS_APP_URL =
  process.env.NEXT_PUBLIC_DOCS_APP_URL ?? 'http://localhost:5175';

export const INSIGHTS_APP_URL =
  process.env.NEXT_PUBLIC_INSIGHTS_APP_URL ?? 'http://localhost:5176';

/** Liquidity Manager login with guided sandbox handoff. */
export const MANAGER_SANDBOX_URL = `${MANAGER_APP_URL}/login?sandbox=1`;

/** Liquidity Protocol connect with guided sandbox handoff. */
export const PROTOCOL_SANDBOX_URL = `${PROTOCOL_APP_URL}/?sandbox=1`;
