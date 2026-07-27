/** Find ancestors that can actually scroll vertically. */
function scrollParentsOf(el: HTMLElement): HTMLElement[] {
  const parents: HTMLElement[] = [];
  let node: HTMLElement | null = el.parentElement;
  while (node && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    const canOverflow =
      overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay';
    if (canOverflow && node.scrollHeight > node.clientHeight + 2) {
      parents.push(node);
    }
    node = node.parentElement;
  }
  return parents;
}

function preferredPanes(el: HTMLElement): HTMLElement[] {
  const picks = [
    el.closest('.lm-router__form-scroll'),
    el.closest('.lm-scroll-hint__viewport'),
    el.closest('.lm-router__profile'),
    el.closest('.lm-router__tech'),
    el.closest('.lm-router__endpoint-inspector'),
    el.closest('.lm-router__iface-terminal-body'),
    el.closest('[data-lm-tour="rb-wizard"]'),
    document.querySelector('.lm-router__form-scroll'),
    document.querySelector('.lm-canvas-scroll__viewport'),
  ];
  return picks.filter((node): node is HTMLElement => node instanceof HTMLElement);
}

function alignInParent(parent: HTMLElement, el: HTMLElement, behavior: ScrollBehavior) {
  if (parent.scrollHeight <= parent.clientHeight + 2) return false;
  const parentRect = parent.getBoundingClientRect();
  const elRect = el.getBoundingClientRect();
  // Keep the target in the upper-middle of the pane (above the instructor dialog).
  const idealCenter = parentRect.top + parentRect.height * 0.32;
  const elCenter = elRect.top + Math.min(elRect.height, parentRect.height * 0.4) / 2;
  const delta = elCenter - idealCenter;
  if (Math.abs(delta) < 6) return false;
  const maxScroll = parent.scrollHeight - parent.clientHeight;
  const next = Math.max(0, Math.min(maxScroll, parent.scrollTop + delta));
  if (Math.abs(next - parent.scrollTop) < 2) return false;
  parent.scrollTo({ top: next, behavior });
  return true;
}

/** Resolve first matching element from a comma-separated selector list. */
export function queryTourTarget(selector: string): HTMLElement | null {
  const parts = selector
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  for (const part of parts) {
    const el = document.querySelector(part);
    if (el instanceof HTMLElement) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 || rect.height > 0 || el.offsetParent !== null) {
        return el;
      }
    }
  }
  for (const part of parts) {
    const el = document.querySelector(part);
    if (el instanceof HTMLElement) return el;
  }
  return null;
}

/**
 * Scroll every relevant pane so a tour target is visible, then the overlay
 * spotlight can track it. Handles nested ScrollHint / canvas / profile rails.
 */
export function scrollTourTarget(selector: string) {
  const el = queryTourTarget(selector);
  if (!el) return;

  const unique = Array.from(
    new Set<HTMLElement>([...scrollParentsOf(el), ...preferredPanes(el)]),
  );

  const run = (behavior: ScrollBehavior) => {
    let moved = false;
    for (const parent of unique) {
      if (alignInParent(parent, el, behavior)) moved = true;
    }
    if (!moved) {
      el.scrollIntoView({ behavior, block: 'center', inline: 'nearest' });
    }
  };

  // Instant first so the highlight lands on-screen, then smooth polish.
  run('auto');
  window.requestAnimationFrame(() => run('smooth'));
  window.setTimeout(() => run('smooth'), 320);
}
