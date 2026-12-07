import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth, type PortalUser, type UserRole } from '../contexts/AuthContext';
import { statusPillClasses } from '../data/complaints';
import type { Complaint, ComplaintStatus } from '../types/complaint';

interface AdminTriageViewProps {
  complaints: Complaint[];
  loading: boolean;
  onBulkAssignTeam: (ids: Set<string>, team: string) => Promise<void>;
  onBulkResolve: (ids: Set<string>) => Promise<void>;
  onSelectCase: (caseId: string) => void;
}

type StatusFilter = 'all' | ComplaintStatus;

const ASSIGNABLE_TEAMS = [
  'Fulfillment Ops',
  'Billing Specialists',
  'Hardware Support',
  'Identity & Security',
];

export function AdminTriageView({
  complaints,
  loading,
  onBulkAssignTeam,
  onBulkResolve,
  onSelectCase,
}: AdminTriageViewProps) {
  const { portalUser, getIdToken } = useAuth();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filterStatus, setFilterStatus] = useState<StatusFilter>('all');
  const [bulkTeam, setBulkTeam] = useState<string>('Fulfillment Ops');
  const [busy, setBusy] = useState(false);
  const [triageError, setTriageError] = useState<string | null>(null);
  const [users, setUsers] = useState<PortalUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [roleError, setRoleError] = useState<string | null>(null);
  const selectAllRef = useRef<HTMLInputElement>(null);

  const isAdmin = portalUser?.role === 'admin';

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;
    try {
      setUsersLoading(true);
      setRoleError(null);
      const token = await getIdToken();
      const res = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to load portal users.');
      }
      const data = await res.json();
      setUsers(Array.isArray(data.users) ? data.users : []);
    } catch (err) {
      setRoleError(err instanceof Error ? err.message : 'Unable to load users.');
    } finally {
      setUsersLoading(false);
    }
  }, [getIdToken, isAdmin]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (uid: string, role: UserRole) => {
    try {
      setRoleError(null);
      const token = await getIdToken();
      const res = await fetch(`/api/admin/users/${encodeURIComponent(uid)}/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to update role.');
      }
      const data = await res.json();
      setUsers((prev) => prev.map((u) => (u.uid === uid ? data.user : u)));
    } catch (err) {
      setRoleError(err instanceof Error ? err.message : 'Unable to update role.');
    }
  };

  const openCount = useMemo(
    () => complaints.filter((c) => c.status === 'Open').length,
    [complaints]
  );
  const resolvedCount = useMemo(
    () => complaints.filter((c) => c.status === 'Resolved').length,
    [complaints]
  );
  const escalatedCount = useMemo(
    () => complaints.filter((c) => c.status === 'Escalated').length,
    [complaints]
  );

  const rows = useMemo(() => {
    if (filterStatus === 'all') return complaints;
    return complaints.filter((c) => c.status === filterStatus);
  }, [complaints, filterStatus]);

  const allRowsSelected = rows.length > 0 && rows.every((r) => selectedIds.has(r.id));
  const someRowsSelected = rows.some((r) => selectedIds.has(r.id)) && !allRowsSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someRowsSelected;
    }
  }, [someRowsSelected]);

  const handleToggleRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(rows.map((r) => r.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleFilterChange = (nextFilter: StatusFilter) => {
    setFilterStatus(nextFilter);
    setSelectedIds(new Set());
  };

  const handleApplyTeam = async () => {
    if (selectedIds.size === 0 || busy) return;
    try {
      setBusy(true);
      setTriageError(null);
      await onBulkAssignTeam(selectedIds, bulkTeam);
      setSelectedIds(new Set());
    } catch (err) {
      setTriageError(err instanceof Error ? err.message : 'Unable to reassign selected cases.');
    } finally {
      setBusy(false);
    }
  };

  const handleBulkResolve = async () => {
    if (selectedIds.size === 0 || busy) return;
    try {
      setBusy(true);
      setTriageError(null);
      await onBulkResolve(selectedIds);
      setSelectedIds(new Set());
    } catch (err) {
      setTriageError(err instanceof Error ? err.message : 'Unable to resolve selected cases.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex-1 w-full max-w-5xl mx-auto px-gutter-xl py-section flex flex-col gap-gutter-xl">
      {/* Heading & SLA Alert Banner */}
      <section className="flex flex-col gap-gutter-lg">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs max-w-prose">
            <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
              Admin triage &amp; SLA queue
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Assign incoming complaints, monitor SLA deadlines, and resolve escalated cases in
              bulk.
            </p>
          </div>
          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            Shift: Dec 7, 2026
          </span>
        </div>

        {/* SLA Alert Banner */}
        {escalatedCount > 0 && (
          <div className="p-gutter-md rounded-md bg-light-error-container text-light-on-error-container border border-light-outline-variant flex items-center justify-between gap-gutter-md flex-wrap">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                warning
              </span>
              <p className="font-body text-body-md">
                <strong>
                  {escalatedCount} escalated {escalatedCount === 1 ? 'case' : 'cases'}
                </strong>{' '}
                requires supervisor sign-off before today&apos;s 17:00 SLA cutoff.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleFilterChange('Escalated')}
              className="px-gutter-md py-1.5 rounded bg-light-error text-light-on-error font-label text-label-sm hover:opacity-90 whitespace-nowrap shrink-0"
            >
              Focus escalated
            </button>
          </div>
        )}
      </section>

      {/* Operational Metrics Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
        <article className="p-gutter-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Unassigned / Open
          </span>
          <span className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {openCount}
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Awaiting first specialist review
          </span>
        </article>

        <article className="p-gutter-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            SLA compliance
          </span>
          <span className="font-headline text-headline-lg text-light-secondary tabular-nums">
            94.2%
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Median first reply in 3.4 hrs
          </span>
        </article>

        <article className="p-gutter-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Resolved this week
          </span>
          <span className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {resolvedCount}
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Closed with customer confirmation
          </span>
        </article>
      </section>

      {triageError && (
        <div
          role="alert"
          className="p-gutter-md rounded-md bg-light-error-container text-light-on-error-container border border-light-outline-variant font-body text-body-sm"
        >
          {triageError}
        </div>
      )}

      {/* Bulk Action Toolbar */}
      {selectedIds.size > 0 && (
        <section className="p-gutter-md rounded-md bg-light-inverse-surface text-light-inverse-on-surface flex items-center justify-between gap-gutter-md flex-wrap">
          <div className="flex items-center gap-gutter-sm">
            <span className="font-mono text-mono-sm tabular-nums">
              {selectedIds.size} selected
            </span>
            <span className="font-body text-body-sm opacity-80">Apply bulk triage action:</span>
          </div>
          <div className="flex items-center gap-gutter-sm flex-wrap">
            <select
              aria-label="Assign team"
              value={bulkTeam}
              onChange={(e) => setBulkTeam(e.target.value)}
              className="px-gutter-md py-1.5 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-body text-body-sm"
            >
              {ASSIGNABLE_TEAMS.map((team) => (
                <option key={team} value={team}>
                  Assign: {team}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleApplyTeam()}
              className="px-gutter-md py-1.5 rounded bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container-low disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {busy ? 'Applying...' : 'Apply team'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleBulkResolve()}
              className="px-gutter-md py-1.5 rounded bg-light-secondary text-light-on-secondary font-label text-label-sm hover:opacity-90 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              Mark resolved
            </button>
          </div>
        </section>
      )}

      {/* Triage Table */}
      <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden">
        <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant flex items-center justify-between gap-gutter-md flex-wrap bg-light-surface-container-low">
          <div className="flex items-center gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface">Active triage queue</h2>
            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-light-surface-container-high text-light-on-surface font-mono text-mono-sm tabular-nums">
              {rows.length}
            </span>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <select
              aria-label="Filter triage queue"
              value={filterStatus}
              onChange={(e) => handleFilterChange(e.target.value as StatusFilter)}
              className="px-gutter-md py-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-sm focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
            >
              <option value="all">All statuses</option>
              <option value="Open">Open</option>
              <option value="In progress">In progress</option>
              <option value="Escalated">Escalated</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low/50">
                <th className="py-gutter-sm px-gutter-md w-10">
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    aria-label="Select all cases"
                    checked={allRowsSelected}
                    onChange={(e) => handleToggleAll(e.target.checked)}
                    className="rounded border-light-outline accent-light-primary text-light-primary focus:ring-light-primary"
                  />
                </th>
                <th className="py-gutter-sm px-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
                  Case ID
                </th>
                <th className="py-gutter-sm px-gutter-md font-label text-label-sm text-light-on-surface-variant">
                  Subject &amp; Reporter
                </th>
                <th className="py-gutter-sm px-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
                  Assigned Team
                </th>
                <th className="py-gutter-sm px-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
                  SLA Target
                </th>
                <th className="py-gutter-sm px-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-section px-gutter-xl text-center">
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      Loading triage queue...
                    </span>
                  </td>
                </tr>
              ) : rows.length > 0 ? (
                rows.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-light-surface-container-low/60 transition-colors duration-state-change"
                  >
                    <td className="py-gutter-md px-gutter-md">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(item.id)}
                        onChange={() => handleToggleRow(item.id)}
                        aria-label={`Select ${item.id}`}
                        className="rounded border-light-outline accent-light-primary text-light-primary focus:ring-light-primary"
                      />
                    </td>
                    <td className="py-gutter-md px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                      #{item.id}
                    </td>
                    <td className="py-gutter-md px-gutter-md">
                      <button
                        type="button"
                        onClick={() => onSelectCase(item.id)}
                        className="flex flex-col gap-0.5 text-left group focus-visible:outline-none focus-visible:underline"
                      >
                        <span className="font-title text-title-md text-light-on-surface group-hover:text-light-primary transition-colors">
                          {item.subject}
                        </span>
                        <span className="font-body text-body-sm text-light-on-surface-variant">
                          {item.reporter || 'Customer'} · {item.category}
                        </span>
                      </button>
                    </td>
                    <td className="py-gutter-md px-gutter-md font-body text-body-sm text-light-on-surface whitespace-nowrap">
                      {item.team}
                    </td>
                    <td className="py-gutter-md px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                      {item.sla}
                    </td>
                    <td className="py-gutter-md px-gutter-md whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full font-label text-label-sm ${statusPillClasses(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-section px-gutter-xl text-center">
                    <div className="flex flex-col items-center gap-gutter-sm">
                      <span className="font-title text-title-md text-light-on-surface">
                        No cases match this status
                      </span>
                      <button
                        type="button"
                        onClick={() => handleFilterChange('all')}
                        className="px-gutter-md py-1.5 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-sm hover:bg-light-surface-container-low"
                      >
                        Show all statuses
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Admin-only Team Access Management */}
      {isAdmin && (
        <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden">
          <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant flex items-center justify-between gap-gutter-md flex-wrap bg-light-surface-container-low">
            <div className="flex flex-col gap-0.5">
              <h2 className="font-title text-title-md text-light-on-surface">
                Portal roles &amp; staff access
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Grant or revoke staff triage access for signed-in portal accounts.
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {users.length} accounts
            </span>
          </div>

          {roleError && (
            <div
              role="alert"
              className="m-gutter-md p-gutter-sm rounded bg-light-error-container text-light-on-error-container border border-light-outline-variant font-body text-body-sm"
            >
              {roleError}
            </div>
          )}

          <div className="divide-y divide-light-outline-variant">
            {usersLoading ? (
              <div className="p-gutter-lg font-body text-body-sm text-light-on-surface-variant">
                Loading accounts...
              </div>
            ) : (
              users.map((u) => (
                <div
                  key={u.uid}
                  className="px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md flex-wrap"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="font-title text-title-md text-light-on-surface">
                      {u.displayName}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      {u.email}
                    </span>
                  </div>
                  <select
                    aria-label={`Role for ${u.email}`}
                    value={u.role}
                    disabled={u.uid === portalUser?.uid}
                    onChange={(e) => void handleRoleChange(u.uid, e.target.value as UserRole)}
                    className="px-gutter-md py-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-sm disabled:opacity-60 focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  >
                    <option value="customer">Customer</option>
                    <option value="staff">Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </main>
  );
}
