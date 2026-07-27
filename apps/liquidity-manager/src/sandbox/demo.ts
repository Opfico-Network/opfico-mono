/** Guided sandbox demo identity — matches the operator desk profile. */
export const SANDBOX_DEMO = {
  email: 'asha@horizon-markets.com',
  password: 'sandbox',
  name: 'Asha Menon',
  org: 'Horizon Markets',
  role: 'Workspace Owner',
  exchangeName: 'Horizon Markets',
} as const;

export const SANDBOX_SESSION_KEY = 'opfico-lm-sandbox';
export const SANDBOX_WELCOME_KEY = 'opfico-lm-sandbox-welcome';
export const INTEGRATION_WALK_KEY = 'opfico-lm-integration-walked';

export function isSandboxSearch(search: string) {
  const params = new URLSearchParams(search);
  return params.get('sandbox') === '1' || params.get('demo') === '1';
}

export function markSandboxSession() {
  try {
    window.sessionStorage.setItem(SANDBOX_SESSION_KEY, '1');
    window.sessionStorage.setItem(SANDBOX_WELCOME_KEY, '1');
    // Fresh sandbox launch — walk Router integration again.
    window.sessionStorage.removeItem(INTEGRATION_WALK_KEY);
  } catch {
    /* ignore */
  }
}

export function clearSandboxWelcome() {
  try {
    window.sessionStorage.removeItem(SANDBOX_WELCOME_KEY);
  } catch {
    /* ignore */
  }
}

export function hasSandboxWelcome() {
  try {
    return window.sessionStorage.getItem(SANDBOX_WELCOME_KEY) === '1';
  } catch {
    return false;
  }
}

export function isSandboxSession() {
  try {
    return window.sessionStorage.getItem(SANDBOX_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export const INSTRUCTOR_DISMISS_KEY = 'opfico-lm-instructor-dismissed';
export const EXPLORE_MODE_KEY = 'opfico-lm-explore-mode';

export function markIntegrationWalked() {
  try {
    window.sessionStorage.setItem(INTEGRATION_WALK_KEY, '1');
  } catch {
    /* ignore */
  }
}

export function hasIntegrationWalked() {
  try {
    return window.sessionStorage.getItem(INTEGRATION_WALK_KEY) === '1';
  } catch {
    return false;
  }
}

export function clearIntegrationWalked() {
  try {
    window.sessionStorage.removeItem(INTEGRATION_WALK_KEY);
  } catch {
    /* ignore */
  }
}

export function markInstructorDismissed() {
  try {
    window.sessionStorage.setItem(INSTRUCTOR_DISMISS_KEY, '1');
  } catch {
    /* ignore */
  }
}

export function clearInstructorDismissed() {
  try {
    window.sessionStorage.removeItem(INSTRUCTOR_DISMISS_KEY);
  } catch {
    /* ignore */
  }
}

export function isInstructorDismissed() {
  try {
    return window.sessionStorage.getItem(INSTRUCTOR_DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

/** Self-explore: instructor off; user can resume guided sandbox anytime. */
export function setExploreMode(enabled: boolean) {
  try {
    if (enabled) {
      window.sessionStorage.setItem(EXPLORE_MODE_KEY, '1');
      window.sessionStorage.setItem(INSTRUCTOR_DISMISS_KEY, '1');
    } else {
      window.sessionStorage.removeItem(EXPLORE_MODE_KEY);
      window.sessionStorage.removeItem(INSTRUCTOR_DISMISS_KEY);
    }
  } catch {
    /* ignore */
  }
}

export function isExploreMode() {
  try {
    return window.sessionStorage.getItem(EXPLORE_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

/** Nav IDs that stay available before router integration. */
export const PRE_ROUTER_NAV = new Set([
  'workspace',
  'router',
  'settings',
  'profile',
  'members',
  'billings',
]);

export function isWorkflowNav(nav: string) {
  return !PRE_ROUTER_NAV.has(nav);
}
