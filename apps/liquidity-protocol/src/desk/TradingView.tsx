import { useMemo } from 'react';
import { formatUsd } from '@opfico/liquidity-domain';
import { Activity, Gauge, Network, Radio, Route, TerminalSquare } from 'lucide-react';
import { ColHead, KpiStrip } from '../components/desk/BoardPrimitives';
import { ImbalanceMeter, SparkArea } from '../components/desk/LiquidityCharts';
import { EmptyGuide } from '../components/desk/EmptyGuide';
import { NetworkTape } from '../components/desk/NetworkPulseStrip';
import { fillSeries, quoteImbalance } from '../domain/analytics';
import { useDesk } from '../domain/DeskContext';
import { useNetworkPulse } from '../live/NetworkPulseContext';
import { formatNetworkUsd } from '../live/networkPulse';

/** Execution telemetry desk — quoting/fills live in the floating terminal. */
export function TradingView() {
  const { state, setActiveNav, execution, openExecTerminal, execTerminalOpen } = useDesk();
  const openPositions = state.positions.filter((p) => p.status !== 'closed');
  const { tick, metrics, volumeSpark } = useNetworkPulse();
  const router = state.routers.find((r) => r.id === state.activeRouterId);

  const notionalSpark = useMemo(() => {
    if (!state.trades.length) {
      return volumeSpark.map((v) => v * 1.1e6);
    }
    const last = state.trades[0]?.notionalUsd ?? 1200;
    return fillSeries(Math.min(90, last / 80), tick, 5).map((v) => v * 40);
  }, [state.trades, tick, volumeSpark]);
  const imbalance = useMemo(() => quoteImbalance(state), [state]);

  if (!openPositions.length) {
    return (
      <div className="pp-view" data-protocol-tour="dash-trading">
        <EmptyGuide
          icon={Radio}
          title="Join the live plane"
          description={`${formatNetworkUsd(metrics.vol24hUsd)} routed network-wide. Commit from Makerbook, then quote from the floating terminal.`}
          actions={[
            {
              label: 'Open Makerbook',
              primary: true,
              onClick: () => setActiveNav('makerbook'),
            },
          ]}
        />
        <section className="pp-plane">
          <ColHead title="Network tape" meta={`${metrics.tps} tps`} />
          <NetworkTape limit={8} />
        </section>
      </div>
    );
  }

  return (
    <div className="pp-view" data-protocol-tour="dash-trading">
      <div className="lm-board__toolbar">
        <KpiStrip
          label="Your session"
          columns={5}
          items={[
            {
              id: 'vol',
              label: 'Your volume',
              value: formatUsd(execution.volumeTradedUsd),
              icon: Radio,
            },
            {
              id: 'eff',
              label: 'Efficiency',
              value: `${execution.fillEfficiencyPct.toFixed(0)}%`,
              icon: Gauge,
            },
            {
              id: 'lat',
              label: 'Your latency',
              value: `${execution.avgLatencyMs || metrics.pathMs}ms`,
              icon: Network,
            },
            {
              id: 'perf',
              label: 'Performance',
              value: `${Math.round(execution.performanceScore)}`,
              icon: Route,
            },
            {
              id: 'quotes',
              label: 'Your quotes',
              value: String(execution.activeQuotes),
              icon: Activity,
            },
          ]}
        />
        <div className="lm-board__toolbar-actions">
          <button
            type="button"
            className="lm-btn lm-btn--primary lm-btn--compact"
            onClick={() => openExecTerminal()}
          >
            <TerminalSquare size={15} strokeWidth={1.75} />
            {execTerminalOpen ? 'Focus terminal' : 'Open terminal'}
          </button>
        </div>
      </div>

      <p className="pp-command__meta" style={{ margin: 0 }}>
        <span>{router?.shortName ?? 'Standard'} path</span>
        <span aria-hidden="true">·</span>
        <span data-numeric>{formatNetworkUsd(metrics.vol24hUsd)} 24h</span>
        <span aria-hidden="true">·</span>
        <span data-numeric>{metrics.pathMs}ms median</span>
      </p>

      <section className="pp-analytics pp-analytics--compact">
        <div className="pp-spark-block">
          <div className="pp-spark-block__meta">
            <span>{state.trades.length ? 'Your fill notional' : 'Network flow'}</span>
            <em data-numeric>
              {state.trades.length
                ? `${execution.fillsSession} fills`
                : formatNetworkUsd(metrics.routedSessionUsd)}
            </em>
          </div>
          <SparkArea
            values={notionalSpark}
            tone="bid"
            label={state.trades.length ? 'Fill notional' : 'Network flow'}
          />
        </div>
        <ImbalanceMeter value={imbalance} />
      </section>

      <div className="pp-trading-split">
        <section className="pp-plane">
          <ColHead title="Your tape" meta={`${state.trades.length}`} />
          {!state.trades.length ? (
            <p className="lm-empty-inline">No fills yet — open the terminal to post quotes.</p>
          ) : (
            <ul className="pp-tape">
              {state.trades.slice(0, 8).map((t) => (
                <li key={t.id}>
                  <i aria-hidden="true" />
                  <div>
                    <strong data-numeric>{formatUsd(t.notionalUsd)}</strong>
                    <span>
                      {t.latencyMs}ms ·{' '}
                      {state.routers.find((r) => r.id === t.routerId)?.shortName ?? 'Std'}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="pp-plane">
          <ColHead title="Network tape" meta={`${metrics.tps} tps`} />
          <NetworkTape limit={8} />
        </section>
      </div>
    </div>
  );
}
