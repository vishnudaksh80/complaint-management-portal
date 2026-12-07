import { useMemo, useState } from 'react';
import { CATEGORIES, statusPillClasses } from '../data/complaints';
import type { Complaint, ComplaintStatus, PortalRole } from '../types/complaint';

interface ComplaintTrackerViewProps {
  complaints: Complaint[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  role: PortalRole;
  onSelectCase: (caseId: string) => void;
  onOpenNewModal: () => void;
}

type StatusFilter = 'all' | ComplaintStatus;

export function ComplaintTrackerView({
  complaints,
  loading,
  error,
  onRetry,
  role,
  onSelectCase,
  onOpenNewModal,
}: ComplaintTrackerViewProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('all');

  const counts = useMemo(() => {
    const open = complaints.filter((c) => c.status === 'Open').length;
    const progress = complaints.filter((c) => c.status === 'In progress').length;
    const escalated = complaints.filter((c) => c.status === 'Escalated').length;
    const resolved = complaints.filter((c) => c.status === 'Resolved').length;
    return {
      all: complaints.length,
      open,
      progress,
      escalated,
      resolved,
      active: open + progress,
    };
  }, [complaints]);

  const filteredComplaints = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (category !== 'all' && c.category !== category) return false;
      if (q) {
        const hay = `${c.id} ${c.subject} ${c.reference} ${c.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [complaints, statusFilter, category, search]);

  const tabs: { value: StatusFilter; label: string; count: number }[] = [
    { value: 'all', label: 'All cases', count: counts.all },
    { value: 'Open', label: 'Open', count: counts.open },
    { value: 'In progress', label: 'In progress', count: counts.progress },
    { value: 'Escalated', label: 'Escalated', count: counts.escalated },
    { value: 'Resolved', label: 'Resolved', count: counts.resolved },
  ];

  const handleClearFilters = () => {
    setStatusFilter('all');
    setSearch('');
    setCategory('all');
  };

  return (
    <main className="flex-1 w-full max-w-5xl mx-auto px-gutter-xl py-section flex flex-col gap-gutter-xl">
      {/* Page Heading & Summary Strip */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-xs max-w-prose">
          <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
            {role === 'staff' ? 'Staff complaint triage' : 'Track your complaints'}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            {role === 'staff'
              ? 'Review incoming customer complaints, post resolution updates, and manage escalations.'
              : 'Follow live resolution progress, review staff updates, or submit a new case.'}
          </p>
        </div>

        <div className="flex items-center gap-gutter-lg px-gutter-lg py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant shrink-0">
          <div className="flex items-center gap-gutter-xs">
            <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
              {counts.active}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">Active</span>
          </div>
          <span className="text-light-outline-variant" aria-hidden="true">
            |
          </span>
          <div className="flex items-center gap-gutter-xs">
            <span className="font-mono text-mono-sm text-light-error tabular-nums">
              {counts.escalated}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">Escalated</span>
          </div>
          <span className="text-light-outline-variant" aria-hidden="true">
            |
          </span>
          <div className="flex items-center gap-gutter-xs">
            <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
              {counts.resolved}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">Resolved</span>
          </div>
        </div>
      </section>

      {/* Filter Tabs + Search Row */}
      <section className="flex flex-col gap-gutter-lg">
        <div className="w-full">
          <div
            role="tablist"
            aria-label="Complaint status filters"
            className="flex items-center gap-gutter-xs border-b border-light-outline-variant overflow-x-auto"
          >
            {tabs.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setStatusFilter(tab.value)}
                  className={
                    active
                      ? 'inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm border-b-2 border-light-primary text-light-primary font-label text-label-lg transition-colors duration-state-change whitespace-nowrap shrink-0'
                      : 'inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm border-b-2 border-transparent text-light-on-surface-variant hover:text-light-on-surface font-label text-label-lg transition-colors duration-state-change whitespace-nowrap shrink-0'
                  }
                >
                  <span>{tab.label}</span>
                  <span
                    className={
                      active
                        ? 'inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-light-surface-container-high text-light-on-surface font-mono text-mono-sm tabular-nums'
                        : 'inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant font-mono text-mono-sm tabular-nums'
                    }
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Category Filter */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-center">
          <div className="md:col-span-8">
            <label className="block w-full">
              <span className="sr-only">Search complaints</span>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
                >
                  search
                </span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by Case ID, subject, or order number..."
                  className="w-full pl-9 pr-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface placeholder:text-light-on-surface-variant font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </div>
            </label>
          </div>

          <div className="md:col-span-4">
            <label className="block w-full">
              <span className="sr-only">Filter by category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              >
                <option value="all">All categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.value}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </section>

      {/* Complaint Queue List */}
      <section aria-label="Complaint list" className="flex flex-col gap-gutter-md">
        {error && (
          <div
            role="alert"
            className="p-gutter-md rounded-md bg-light-error-container text-light-on-error-container border border-light-outline-variant flex items-center justify-between gap-gutter-md flex-wrap"
          >
            <span className="font-body text-body-md">{error}</span>
            <button
              type="button"
              onClick={onRetry}
              className="px-gutter-md py-1.5 rounded bg-light-error text-light-on-error font-label text-label-sm hover:opacity-90"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col gap-gutter-sm" aria-label="Loading complaints">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-[72px] p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant animate-pulse"
              />
            ))}
          </div>
        ) : filteredComplaints.length > 0 ? (
          <div className="flex flex-col gap-gutter-sm">
            {filteredComplaints.map((item) => (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectCase(item.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectCase(item.id);
                  }
                }}
                className="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant hover:bg-light-surface-container-low hover:border-light-outline transition-colors duration-state-change cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex items-center gap-gutter-sm flex-wrap">
                    {item.unread && (
                      <span
                        role="status"
                        aria-label="New activity"
                        className="inline-block w-2 h-2 rounded-full bg-light-primary shrink-0"
                      />
                    )}
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums shrink-0">
                      #{item.id}
                    </span>
                    <h3 className="font-title text-title-md text-light-on-surface text-balance">
                      {item.subject}
                    </h3>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {item.category} · {role === 'staff' ? `${item.reporter} · ` : ''}Updated{' '}
                    {item.updatedAt}
                  </p>
                </div>

                <div className="flex items-center gap-gutter-sm shrink-0">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full font-label text-label-sm whitespace-nowrap ${statusPillClasses(
                      item.status
                    )}`}
                  >
                    {item.status}
                  </span>
                  <span
                    className="material-symbols-outlined text-[18px] text-light-on-surface-variant"
                    aria-hidden="true"
                  >
                    chevron_right
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : complaints.length === 0 ? (
          <div className="p-section rounded-md bg-light-surface-container-low border border-light-outline-variant text-center flex flex-col items-center gap-gutter-md">
            <span
              className="material-symbols-outlined text-[32px] text-light-on-surface-variant"
              aria-hidden="true"
            >
              inbox
            </span>
            <div className="flex flex-col gap-gutter-xs max-w-md">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                No complaints filed yet
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Submit your first complaint and our team will assign a specialist and target SLA.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenNewModal}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container"
            >
              File a complaint
            </button>
          </div>
        ) : (
          <div className="p-section rounded-md bg-light-surface-container-low border border-light-outline-variant text-center flex flex-col items-center gap-gutter-md">
            <span
              className="material-symbols-outlined text-[32px] text-light-on-surface-variant"
              aria-hidden="true"
            >
              inbox
            </span>
            <div className="flex flex-col gap-gutter-xs max-w-md">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                No complaints match this filter
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Try clearing your search or status filter, or file a new complaint if you need help.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg transition-colors duration-state-change hover:bg-light-surface-container"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
