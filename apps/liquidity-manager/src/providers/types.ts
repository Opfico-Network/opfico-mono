export type ProviderStatus =
  | 'active'
  | 'watch'
  | 'flagged'
  | 'paused'
  | 'banned';

export type ProviderSignalKind =
  | 'spoofing'
  | 'wash'
  | 'cancel_churn'
  | 'latency_abuse'
  | 'fill_poison'
  | 'identity_mismatch'
  | 'region_hop'
  | 'quote_stuffing'
  | 'offline';

export type ProviderSignalSeverity = 'info' | 'watch' | 'high' | 'critical';

export type ProviderSignal = {
  id: string;
  kind: ProviderSignalKind;
  severity: ProviderSignalSeverity;
  title: string;
  detail: string;
  at: string;
  marketTitle?: string;
  requestId?: string;
};

export type ProviderEnforcement =
  | 'none'
  | 'flagged'
  | 'paused'
  | 'banned'
  | 'reinstated';

/** Liquidity Protocol provider monitored for malicious / adverse activity. */
export type NetworkProvider = {
  id: string;
  name: string;
  region: string;
  desk: string;
  status: ProviderStatus;
  riskScore: number;
  fillSharePct: number;
  volume24hUsd: number;
  linkedRequestIds: string[];
  signals: ProviderSignal[];
  lastSeenAt: string;
  enforcement: ProviderEnforcement;
  note?: string;
};

export type ProviderAction =
  | 'flag'
  | 'pause'
  | 'ban'
  | 'reinstate'
  | 'watch';

export type ProviderMonitorState = {
  providers: NetworkProvider[];
  updatedAt: string;
};
