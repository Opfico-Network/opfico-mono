import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

type ScrollEdges = {
  overflowY: boolean;
  overflowX: boolean;
  top: boolean;
  bottom: boolean;
  left: boolean;
  right: boolean;
};

type Axis = 'y' | 'x' | 'both';

function readEdges(el: HTMLElement): ScrollEdges {
  const { scrollTop, scrollLeft, scrollHeight, scrollWidth, clientHeight, clientWidth } = el;
  const overflowY = scrollHeight > clientHeight + 1;
  const overflowX = scrollWidth > clientWidth + 1;
  return {
    overflowY,
    overflowX,
    top: overflowY && scrollTop > 2,
    bottom: overflowY && scrollTop + clientHeight < scrollHeight - 2,
    left: overflowX && scrollLeft > 2,
    right: overflowX && scrollLeft + clientWidth < scrollWidth - 2,
  };
}

export function ScrollHint({
  children,
  className = '',
  viewportClassName = '',
  fadeColor = '#ffffff',
  cue = 'More below',
  cueX = 'More',
  axis = 'y',
  role,
  'aria-label': ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  viewportClassName?: string;
  /** Matches the surface behind the fade so the cue blends correctly. */
  fadeColor?: string;
  cue?: string;
  cueX?: string;
  axis?: Axis;
  role?: string;
  'aria-label'?: string;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<ScrollEdges>({
    overflowY: false,
    overflowX: false,
    top: false,
    bottom: false,
    left: false,
    right: false,
  });

  const trackY = axis === 'y' || axis === 'both';
  const trackX = axis === 'x' || axis === 'both';

  const update = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    setEdges(readEdges(el));
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    update();
    el.addEventListener('scroll', update, { passive: true });

    const resizeObserver = new ResizeObserver(update);
    resizeObserver.observe(el);
    if (el.firstElementChild) {
      resizeObserver.observe(el.firstElementChild);
    }

    const mutationObserver = new MutationObserver(update);
    mutationObserver.observe(el, { childList: true, subtree: true, characterData: true });

    return () => {
      el.removeEventListener('scroll', update);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [update]);

  const showBottomCue = trackY && edges.bottom;
  const showRightCue = trackX && edges.right && !showBottomCue;
  const canScroll = (trackY && edges.overflowY) || (trackX && edges.overflowX);

  return (
    <div
      className={[
        'lm-scroll-hint',
        trackY && edges.top ? 'has-top' : '',
        trackY && edges.bottom ? 'has-bottom' : '',
        trackX && edges.left ? 'has-left' : '',
        trackX && edges.right ? 'has-right' : '',
        canScroll ? 'is-scrollable' : '',
        `lm-scroll-hint--${axis}`,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ '--lm-scroll-fade': fadeColor } as CSSProperties}
      aria-label={ariaLabel}
      data-scrollable={canScroll ? 'true' : undefined}
    >
      <div
        ref={viewportRef}
        className={['lm-scroll-hint__viewport', 'lm-scroll', viewportClassName]
          .filter(Boolean)
          .join(' ')}
        role={role}
      >
        {children}
      </div>
      {showBottomCue ? (
        <div className="lm-scroll-hint__cue lm-scroll-hint__cue--y" aria-hidden="true">
          <ChevronDown size={12} strokeWidth={2.25} />
          <span>{cue}</span>
        </div>
      ) : null}
      {showRightCue ? (
        <div className="lm-scroll-hint__cue lm-scroll-hint__cue--x" aria-hidden="true">
          <span>{cueX}</span>
          <ChevronRight size={12} strokeWidth={2.25} />
        </div>
      ) : null}
    </div>
  );
}
