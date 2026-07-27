export type StatusTone = 'info' | 'success' | 'warn' | 'danger' | 'progress';

export type StatusToast = {
  id: string;
  tone: StatusTone;
  title: string;
  detail?: string;
  /** Checklist of synced surfaces / counts — shown under detail */
  items?: string[];
  /** 0–100 when tone is progress or a fill cue */
  progress?: number;
  /** Remaining wait in ms — shown as ETA on progress toasts */
  remainingMs?: number;
  durationMs?: number;
  actionLabel?: string;
  onAction?: () => void;
};

export type StatusPushInput = Omit<StatusToast, 'id'> & { id?: string };
