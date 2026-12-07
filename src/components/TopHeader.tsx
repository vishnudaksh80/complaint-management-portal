import type { PortalUser } from '../contexts/AuthContext';
import type { PortalPage, PortalRole } from '../types/complaint';

interface TopHeaderProps {
  activePage: PortalPage;
  onNavigate: (page: PortalPage) => void;
  role: PortalRole;
  onRoleChange: (role: PortalRole) => void;
  onOpenNewModal: () => void;
  onExportCsv: () => void;
  exportPrepared: boolean;
  portalUser: PortalUser;
  onSignOut: () => void;
}

export function TopHeader({
  activePage,
  onNavigate,
  role,
  onRoleChange,
  onOpenNewModal,
  onExportCsv,
  exportPrepared,
  portalUser,
  onSignOut,
}: TopHeaderProps) {
  const isStaffOrAdmin = portalUser.role === 'staff' || portalUser.role === 'admin';

  const navItems: { id: PortalPage; label: string }[] = [
    { id: 'tracker', label: 'Tracker' },
    { id: 'submit', label: 'Submit complaint' },
    ...(isStaffOrAdmin ? [{ id: 'admin' as PortalPage, label: 'Admin triage' }] : []),
  ];

  return (
    <header className="sticky top-0 z-20 bg-light-surface-container-lowest border-b border-light-outline-variant">
      <div className="max-w-5xl mx-auto px-gutter-xl py-gutter-md flex flex-wrap items-center justify-between gap-gutter-lg">
        <div className="flex items-center gap-gutter-xl flex-wrap">
          <button
            type="button"
            onClick={() => onNavigate('tracker')}
            className="flex items-center gap-gutter-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded"
          >
            <div className="w-9 h-9 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                fact_check
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-headline-md text-light-on-surface leading-tight whitespace-nowrap">
                ResolveDesk
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant whitespace-nowrap">
                Complaint Portal
              </span>
            </div>
          </button>

          <nav aria-label="Portal sections" className="flex items-center gap-gutter-xs">
            {navItems.map((item) => {
              const isCurrent = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={
                    isCurrent
                      ? 'px-gutter-md py-1.5 rounded bg-light-surface-variant text-light-on-surface-variant font-label text-label-sm whitespace-nowrap shrink-0'
                      : 'px-gutter-md py-1.5 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface font-label text-label-sm transition-colors duration-state-change whitespace-nowrap shrink-0'
                  }
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-gutter-md flex-wrap">
          {activePage === 'tracker' && (
            <>
              {isStaffOrAdmin && (
                <div
                  role="tablist"
                  aria-label="Portal perspective"
                  className="inline-flex items-center p-1 rounded bg-light-surface-container border border-light-outline-variant gap-1"
                >
                  <button
                    role="tab"
                    type="button"
                    aria-selected={role === 'user'}
                    tabIndex={role === 'user' ? 0 : -1}
                    onClick={() => onRoleChange('user')}
                    className={
                      role === 'user'
                        ? 'inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-sm bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm border border-light-outline-variant transition-colors duration-state-change whitespace-nowrap shrink-0'
                        : 'inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-sm text-light-on-surface-variant hover:text-light-on-surface font-label text-label-sm border border-transparent transition-colors duration-state-change whitespace-nowrap shrink-0'
                    }
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      person
                    </span>
                    <span>My complaints</span>
                  </button>
                  <button
                    role="tab"
                    type="button"
                    aria-selected={role === 'staff'}
                    tabIndex={role === 'staff' ? 0 : -1}
                    onClick={() => onRoleChange('staff')}
                    className={
                      role === 'staff'
                        ? 'inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-sm bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm border border-light-outline-variant transition-colors duration-state-change whitespace-nowrap shrink-0'
                        : 'inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-sm text-light-on-surface-variant hover:text-light-on-surface font-label text-label-sm border border-transparent transition-colors duration-state-change whitespace-nowrap shrink-0'
                    }
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      support_agent
                    </span>
                    <span>Staff triage</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={onOpenNewModal}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 active:opacity-90 whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  add
                </span>
                <span>File a complaint</span>
              </button>
            </>
          )}

          {activePage === 'submit' && (
            <button
              type="button"
              onClick={() => onNavigate('tracker')}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg transition-colors duration-state-change hover:bg-light-surface-container-low whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                list_alt
              </span>
              <span>View my cases</span>
            </button>
          )}

          {activePage === 'admin' && (
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg transition-colors duration-state-change hover:bg-light-surface-container-low whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {exportPrepared ? 'check' : 'download'}
              </span>
              <span>{exportPrepared ? 'Log prepared' : 'Export triage log'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onSignOut}
            title={`Signed in as ${portalUser.email} (${portalUser.role})`}
            className="inline-flex items-center justify-center gap-1.5 px-gutter-md py-gutter-sm rounded bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant font-label text-label-sm hover:text-light-on-surface hover:bg-light-surface-container transition-colors whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              logout
            </span>
            <span className="max-w-[120px] truncate">{portalUser.displayName}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
