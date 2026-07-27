export type ForceSlot = {
  id: string;
  requestId: string;
  providerId: string;
  providerName: string;
  capacityUsd: number;
  assignedAt: string;
};

export type ForceState = {
  slots: ForceSlot[];
  updatedAt: string;
};

export const FORCE_STORAGE_KEY = 'opfico.lm.force.v1';

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`;
}

export function emptyForceState(): ForceState {
  return { slots: [], updatedAt: new Date().toISOString() };
}

export function loadForce(): ForceState {
  try {
    const raw = window.localStorage.getItem(FORCE_STORAGE_KEY);
    if (!raw) return emptyForceState();
    const parsed = JSON.parse(raw) as ForceState;
    return {
      slots: Array.isArray(parsed.slots) ? parsed.slots : [],
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return emptyForceState();
  }
}

export function persistForce(state: ForceState) {
  try {
    window.localStorage.setItem(FORCE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function slotsForRequest(state: ForceState, requestId: string) {
  return state.slots.filter((s) => s.requestId === requestId);
}

export function assignedCapacity(state: ForceState, requestId: string) {
  return slotsForRequest(state, requestId).reduce((sum, s) => sum + s.capacityUsd, 0);
}

export function assignProviderSlot(
  state: ForceState,
  input: {
    requestId: string;
    providerId: string;
    providerName: string;
    capacityUsd: number;
  },
): ForceState {
  const existing = state.slots.find(
    (s) => s.requestId === input.requestId && s.providerId === input.providerId,
  );
  if (existing) {
    return {
      ...state,
      slots: state.slots.map((s) =>
        s.id === existing.id
          ? { ...s, capacityUsd: input.capacityUsd, assignedAt: new Date().toISOString() }
          : s,
      ),
      updatedAt: new Date().toISOString(),
    };
  }
  return {
    slots: [
      {
        id: uid('slot'),
        requestId: input.requestId,
        providerId: input.providerId,
        providerName: input.providerName,
        capacityUsd: input.capacityUsd,
        assignedAt: new Date().toISOString(),
      },
      ...state.slots,
    ],
    updatedAt: new Date().toISOString(),
  };
}

/** Seed Force slots for a newly launched request from invite list / top eligible. */
export function seedForceForRequest(
  state: ForceState,
  input: {
    requestId: string;
    targetUsd: number;
    providers: Array<{ id: string; name: string }>;
    minSlots?: number;
  },
): ForceState {
  const picks = input.providers.slice(0, Math.max(input.minSlots ?? 2, 2));
  if (!picks.length || input.targetUsd <= 0) return state;
  const each = Math.max(5_000, Math.round(input.targetUsd / picks.length));
  return picks.reduce(
    (next, provider) =>
      assignProviderSlot(next, {
        requestId: input.requestId,
        providerId: provider.id,
        providerName: provider.name,
        capacityUsd: each,
      }),
    state,
  );
}

export function removeProviderSlot(
  state: ForceState,
  requestId: string,
  providerId: string,
): ForceState {
  return {
    slots: state.slots.filter(
      (s) => !(s.requestId === requestId && s.providerId === providerId),
    ),
    updatedAt: new Date().toISOString(),
  };
}

/** Drop slots for paused/banned providers so Force stays coherent with enforcement. */
export function pruneIneligibleSlots(
  state: ForceState,
  eligibleProviderIds: Set<string>,
): ForceState {
  const next = state.slots.filter((s) => eligibleProviderIds.has(s.providerId));
  if (next.length === state.slots.length) return state;
  return { slots: next, updatedAt: new Date().toISOString() };
}

export function rebalanceThinLine(
  state: ForceState,
  requestId: string,
  eligible: { id: string; name: string }[],
  targetCapacity: number,
): ForceState {
  const current = assignedCapacity(state, requestId);
  if (current >= targetCapacity * 0.85 || eligible.length === 0) return state;
  const need = Math.max(25_000, Math.round((targetCapacity - current) / 2));
  const already = new Set(slotsForRequest(state, requestId).map((s) => s.providerId));
  const pick = eligible.find((p) => !already.has(p.id)) ?? eligible[0];
  if (!pick) return state;
  return assignProviderSlot(state, {
    requestId,
    providerId: pick.id,
    providerName: pick.name,
    capacityUsd: need,
  });
}
