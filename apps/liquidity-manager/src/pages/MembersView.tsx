import { useMemo, useState } from 'react';
import { Mail, Search, UserCheck, UserPlus, Users } from 'lucide-react';
import { EmptyGuide } from '../components/EmptyGuide';
import { Sheet } from '../components/OverlayPrimitives';
import { useOptionalStatus } from '../status/StatusContext';

type Member = {
  name: string;
  role: string;
  desk: string;
  status: 'Active' | 'Invited';
  email: string;
};

const SEED: Member[] = [
  {
    name: 'Asha Menon',
    role: 'Workspace Owner',
    desk: 'Procurement Lead',
    status: 'Active',
    email: 'asha@horizon-markets.com',
  },
  {
    name: 'Jonah Reed',
    role: 'Operator',
    desk: 'Routing Desk',
    status: 'Active',
    email: 'jonah@horizon-markets.com',
  },
  {
    name: 'Priya Shah',
    role: 'Approver',
    desk: 'Risk & Capital',
    status: 'Active',
    email: 'priya@horizon-markets.com',
  },
  {
    name: 'Luis Ortega',
    role: 'Analyst',
    desk: 'Fill Quality',
    status: 'Invited',
    email: 'luis@horizon-markets.com',
  },
];

export function MembersView() {
  const status = useOptionalStatus();
  const [query, setQuery] = useState('');
  const [members, setMembers] = useState<Member[]>(SEED);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Operator');
  const [inviteDesk, setInviteDesk] = useState('Procurement Desk');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (member) =>
        member.name.toLowerCase().includes(q) ||
        member.role.toLowerCase().includes(q) ||
        member.desk.toLowerCase().includes(q) ||
        member.status.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q),
    );
  }, [query, members]);

  function sendInvite() {
    const email = inviteEmail.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      status?.push({
        tone: 'warn',
        title: 'Valid email required',
        detail: 'Invite someone who can approve or operate liquidity procurement.',
      });
      return;
    }
    if (members.some((m) => m.email.toLowerCase() === email)) {
      status?.push({
        tone: 'warn',
        title: 'Already on roster',
        detail: `${email} is already invited or active.`,
      });
      return;
    }
    const name = email
      .split('@')[0]
      .split(/[._-]/)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
    setMembers((current) => [
      ...current,
      {
        name,
        role: inviteRole,
        desk: inviteDesk,
        status: 'Invited',
        email,
      },
    ]);
    setInviteOpen(false);
    setInviteEmail('');
    status?.push({
      tone: 'success',
      title: 'Invite sent',
      detail: `${name} can join Lab consensus and Requestbook approvals once they accept.`,
    });
  }

  return (
    <div className="lm-board lm-board--nested lm-members">
      <div className="lm-board__toolbar">
        <div className="lm-board__meta">
          <span className="lm-chip">
            <Users size={12} strokeWidth={2} />
            Roster <strong>{members.length}</strong>
          </span>
          <span className="lm-chip">
            <UserCheck size={12} strokeWidth={2} />
            Active <strong>{members.filter((m) => m.status === 'Active').length}</strong>
          </span>
          <span className="lm-chip">
            <Mail size={12} strokeWidth={2} />
            Invited <strong>{members.filter((m) => m.status === 'Invited').length}</strong>
          </span>
        </div>
        <div className="lm-board__toolbar-actions">
          <label className="lm-inline-search">
            <Search size={14} strokeWidth={1.75} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter members…"
              aria-label="Filter members"
            />
          </label>
          <button
            type="button"
            className="lm-btn lm-btn--primary lm-btn--compact"
            onClick={() => setInviteOpen(true)}
          >
            <UserPlus size={15} strokeWidth={1.75} />
            Invite
          </button>
        </div>
      </div>

      <Sheet
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        eyebrow="Access"
        title="Invite desk member"
        width="sm"
        footer={
          <>
            <button
              type="button"
              className="lm-btn lm-btn--ghost lm-btn--compact"
              onClick={() => setInviteOpen(false)}
            >
              Cancel
            </button>
            <button type="button" className="lm-btn lm-btn--primary lm-btn--compact" onClick={sendInvite}>
              <Mail size={14} strokeWidth={1.8} />
              Send invite
            </button>
          </>
        }
      >
        <p className="lm-settings__hint">
          Operators publish demand; Approvers sign Lab multisig and settlement releases.
        </p>
        <div className="lm-overlay-form">
          <label>
            <span>Work email</span>
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="name@exchange.com"
              autoFocus
            />
          </label>
          <label>
            <span>Role</span>
            <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}>
              <option>Operator</option>
              <option>Approver</option>
              <option>Analyst</option>
              <option>Billing Admin</option>
            </select>
          </label>
          <label>
            <span>Desk</span>
            <input
              value={inviteDesk}
              onChange={(e) => setInviteDesk(e.target.value)}
              placeholder="Desk name"
            />
          </label>
        </div>
      </Sheet>

      <section className="lm-panel lm-panel--fill">
        <div className="lm-panel__head">
          <div>
            <h2>Team roster</h2>
            <p>Operators, approvers, and desk leads with workspace access</p>
          </div>
          <Users size={16} color="#9ca3af" strokeWidth={1.75} />
        </div>
        {filtered.length === 0 ? (
          <EmptyGuide
            compact
            tone="neutral"
            eyebrow="No matches"
            icon={Users}
            title="No members match this filter"
            description={`Nothing matched “${query.trim()}”. Clear the search or invite someone new to this desk.`}
            hints={[
              'Try filtering by role (Owner, Operator, Approver) or desk name.',
              'Invited members appear here until they accept.',
            ]}
            actions={[
              {
                label: 'Clear filter',
                onClick: () => setQuery(''),
                primary: true,
              },
              {
                label: 'Invite member',
                onClick: () => setInviteOpen(true),
              },
            ]}
          />
        ) : (
          <div className="lm-table-wrap lm-table-wrap--fill">
            <table className="lm-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Role</th>
                  <th>Desk</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((member) => (
                  <tr key={member.email}>
                    <td>
                      <div className="lm-person">
                        <span className="lm-person__avatar" aria-hidden="true">
                          {member.name
                            .split(' ')
                            .map((part) => part[0])
                            .join('')
                            .slice(0, 2)}
                        </span>
                        <div>
                          <strong>{member.name}</strong>
                          <small>{member.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>{member.role}</td>
                    <td>{member.desk}</td>
                    <td>
                      <span
                        className={[
                          'lm-pill',
                          member.status === 'Active' ? 'lm-pill--live' : 'lm-pill--draft',
                        ].join(' ')}
                      >
                        {member.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
