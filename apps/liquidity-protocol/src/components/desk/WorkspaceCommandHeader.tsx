import { Cable, Coins, Scale, Target, Wallet } from 'lucide-react';
import { formatUsd } from '@opfico/liquidity-domain';
import { KpiStrip } from './BoardPrimitives';
import { useDesk } from '../../domain/DeskContext';

/** Workspace command strip — capital & book KPIs. */
export function WorkspaceCommandHeader() {
  const { state, offers, setActiveNav } = useDesk();

  const openPositions = state.positions.filter((p) => p.status !== 'closed');
  const claimable = state.wallet.claimableUsd;
  const connectedPorts = state.ports.filter((p) => p.status === 'connected');

  return (
    <header className="lm-command pp-overview__command">
      <KpiStrip
        label="Workspace KPIs"
        columns={5}
        className="lm-desk__kpis pp-workspace-kpis"
        items={[
          {
            id: 'ports',
            label: 'Ports',
            value: String(connectedPorts.length),
            icon: Cable,
            onClick: () => setActiveNav('ports'),
          },
          {
            id: 'makerbook',
            label: 'Makerbook',
            value: String(offers.length),
            icon: Target,
            onClick: () => setActiveNav('makerbook'),
          },
          {
            id: 'positions',
            label: 'Positions',
            value: String(openPositions.length),
            icon: Coins,
            onClick: () => setActiveNav('positions'),
          },
          {
            id: 'claimable',
            label: 'Claimable',
            value: formatUsd(claimable),
            warn: claimable > 0,
            icon: Scale,
            onClick: () => setActiveNav('clearance'),
          },
          {
            id: 'available',
            label: 'Available',
            value: formatUsd(state.wallet.availableUsd),
            icon: Wallet,
            onClick: () => setActiveNav('wallet'),
          },
        ]}
      />
    </header>
  );
}
