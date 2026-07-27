import { useState } from 'react';
import { formatUsd } from '@opfico/liquidity-domain';
import { Coins, X } from 'lucide-react';
import { ColHead, Eyebrow, TextLink } from '../components/desk/BoardPrimitives';
import { DeskPager, usePagination } from '../components/desk/DeskPager';
import { EmptyGuide } from '../components/desk/EmptyGuide';
import { InspectSplit } from '../components/desk/InspectSplit';
import { StatusProgress } from '../components/desk/StatusPrimitives';
import { useDesk } from '../domain/DeskContext';

export function PositionsView() {
  const { state, setActiveNav, openCommitWizard } = useDesk();
  const positions = state.positions;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const pager = usePagination(positions.length, 10, positions.length);
  const pageItems = pager.slice(positions);
  const allocPager = usePagination(state.allocations.length, 8, state.allocations.length);
  const allocPage = allocPager.slice(state.allocations);
  const selected = positions.find((p) => p.id === selectedId) ?? null;

  return (
    <div className="pp-view" data-protocol-tour="dash-allocate">
      <div className="lm-board__toolbar">
        <p className="pp-command__meta" style={{ margin: 0 }}>
          <span data-numeric>{positions.length} open</span>
          <span aria-hidden="true">·</span>
          <TextLink onClick={() => setActiveNav('makerbook')}>Open Makerbook →</TextLink>
        </p>
      </div>

      {!positions.length ? (
        <EmptyGuide
          icon={Coins}
          title="No commitments yet"
          description="Commit capital from Makerbook. When Manager is open, Force will show your provider slot."
          tone="accent"
          actions={[
            {
              label: 'Open Makerbook',
              primary: true,
              onClick: () => setActiveNav('makerbook'),
            },
          ]}
        />
      ) : (
        <InspectSplit
          open={Boolean(selected)}
          className="pp-positions__split"
          main={
            <section className="pp-plane">
              <ColHead title="Open positions" meta={`${positions.length}`} />
              <div className="lm-table-wrap">
                <table className="lm-table">
                  <thead>
                    <tr>
                      <th>Position</th>
                      <th>Venue</th>
                      <th>Capacity</th>
                      <th>Fill</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.map((p) => {
                      const active = selectedId === p.id;
                      return (
                        <tr
                          key={p.id}
                          className={active ? 'is-active' : undefined}
                          onClick={() => setSelectedId((cur) => (cur === p.id ? null : p.id))}
                          style={{ cursor: 'pointer' }}
                        >
                          <td>
                            <strong>{p.title}</strong>
                            <small className="lm-row-meta">
                              {p.kind} · {p.marketIds.length} market(s)
                            </small>
                          </td>
                          <td>
                            <span className="lm-pill lm-pill--live">{p.venueName ?? '—'}</span>
                          </td>
                          <td data-numeric>{formatUsd(p.capacityUsd)}</td>
                          <td style={{ minWidth: '7rem' }}>
                            <StatusProgress
                              value={p.fillPct}
                              compact
                              tone={p.fillPct >= 70 ? 'success' : 'info'}
                            />
                          </td>
                          <td>
                            <span className="lm-pill lm-pill--live">{p.status}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <DeskPager
                page={pager.page}
                pageCount={pager.pageCount}
                total={pager.total}
                from={pager.from}
                to={pager.to}
                onPage={pager.setPage}
                onPrev={pager.prev}
                onNext={pager.next}
                noun="positions"
              />
            </section>
          }
          inspect={
            selected ? (
              <article className="pp-inspect">
                <header className="pp-inspect__head">
                  <div className="pp-inspect__head-row">
                    <Eyebrow>
                      {selected.venueName ?? 'Venue'} · {selected.kind}
                    </Eyebrow>
                    <button
                      type="button"
                      className="lm-btn lm-btn--ghost lm-btn--compact"
                      onClick={() => setSelectedId(null)}
                      aria-label="Close"
                    >
                      <X size={14} strokeWidth={2} />
                    </button>
                  </div>
                  <h2 className="lm-row-title">{selected.title}</h2>
                  <p className="pp-muted">
                    {selected.marketIds.length} market
                    {selected.marketIds.length === 1 ? '' : 's'} · {selected.status}
                  </p>
                </header>

                <StatusProgress
                  value={selected.fillPct}
                  label="Fill"
                  tone={selected.fillPct >= 70 ? 'success' : 'info'}
                />

                <ul className="lm-sheet__facts">
                  <li>
                    <span>Capacity</span>
                    <strong data-numeric>{formatUsd(selected.capacityUsd)}</strong>
                  </li>
                  <li>
                    <span>Filled</span>
                    <strong data-numeric>{formatUsd(selected.filledUsd)}</strong>
                  </li>
                  <li>
                    <span>Headroom</span>
                    <strong data-numeric>
                      {formatUsd(Math.max(0, selected.capacityUsd - selected.filledUsd))}
                    </strong>
                  </li>
                  <li>
                    <span>Offer</span>
                    <strong>{selected.offerId}</strong>
                  </li>
                </ul>

                <button
                  type="button"
                  className="lm-btn lm-btn--primary"
                  onClick={() => openCommitWizard(selected.offerId)}
                >
                  Top up capacity
                </button>
                <TextLink onClick={() => setActiveNav('trading')}>Open Trading →</TextLink>
              </article>
            ) : null
          }
        />
      )}

      {state.allocations.length ? (
        <section className="pp-plane">
          <ColHead title="Force mirrors" meta={`${state.allocations.length}`} />
          <ul className="pp-feed">
            {allocPage.map((a) => (
              <li key={a.id}>
                <strong className="lm-row-title">{a.providerName}</strong>
                <span className="lm-row-meta">
                  {a.offerId} · {formatUsd(a.capacityUsd)} · {a.status}
                </span>
              </li>
            ))}
          </ul>
          <DeskPager
            page={allocPager.page}
            pageCount={allocPager.pageCount}
            total={allocPager.total}
            from={allocPager.from}
            to={allocPager.to}
            onPage={allocPager.setPage}
            onPrev={allocPager.prev}
            onNext={allocPager.next}
            noun="slots"
          />
        </section>
      ) : null}
    </div>
  );
}
