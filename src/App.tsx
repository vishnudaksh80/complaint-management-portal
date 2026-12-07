import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminTriageView } from './components/AdminTriageView';
import { CaseDetailDrawer } from './components/CaseDetailDrawer';
import { ComplaintTrackerView } from './components/ComplaintTrackerView';
import { FileComplaintModal } from './components/FileComplaintModal';
import { SignInGate } from './components/SignInGate';
import { SubmitComplaintView } from './components/SubmitComplaintView';
import { TopHeader } from './components/TopHeader';
import { useAuth } from './contexts/AuthContext';
import { useComplaints } from './hooks/useComplaints';
import type { PortalPage, PortalRole } from './types/complaint';

function getPageFromHash(): PortalPage {
  const hash = window.location.hash.replace('#', '');
  if (hash === 'submit' || hash === 'admin' || hash === 'tracker') {
    return hash;
  }
  return 'tracker';
}

export default function App() {
  const { portalUser, loading: authLoading, authError, signInWithGoogle, signOut, getIdToken } =
    useAuth();

  const [activePage, setActivePage] = useState<PortalPage>(getPageFromHash);
  const [role, setRole] = useState<PortalRole>('user');
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [exportPrepared, setExportPrepared] = useState(false);

  const isStaffOrAdmin = portalUser?.role === 'staff' || portalUser?.role === 'admin';
  const queryScope = isStaffOrAdmin && (activePage === 'admin' || role === 'staff') ? 'all' : 'mine';

  const {
    complaints,
    loading: complaintsLoading,
    error: complaintsError,
    refresh,
    createComplaint,
    markAsRead,
    addTimelineReply,
    toggleResolvedStatus,
    bulkAssignTeam,
    bulkResolve,
  } = useComplaints(queryScope);

  useEffect(() => {
    const onHashChange = () => {
      setActivePage(getPageFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!isStaffOrAdmin) {
      if (role !== 'user') setRole('user');
      if (activePage === 'admin') {
        setActivePage('tracker');
        window.location.hash = 'tracker';
      }
    }
  }, [isStaffOrAdmin, role, activePage]);

  const handleNavigate = useCallback(
    (page: PortalPage) => {
      if (page === 'admin' && !isStaffOrAdmin) {
        setActivePage('tracker');
        window.location.hash = 'tracker';
        return;
      }
      setActivePage(page);
      setActiveCaseId(null);
      if (window.location.hash !== `#${page}`) {
        window.location.hash = page;
      }
    },
    [isStaffOrAdmin]
  );

  const handleSelectCase = useCallback(
    (caseId: string) => {
      void markAsRead(caseId);
      setActiveCaseId(caseId);
    },
    [markAsRead]
  );

  const handleOpenInTracker = useCallback(
    (caseId?: string) => {
      setActivePage('tracker');
      window.location.hash = 'tracker';
      if (caseId) {
        void markAsRead(caseId);
        setActiveCaseId(caseId);
      }
    },
    [markAsRead]
  );

  const handleExportCsv = useCallback(async () => {
    try {
      const token = await getIdToken();
      const res = await fetch('/api/triage/export', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) return;
      const csvText = await res.text();
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'resolvedesk-triage-log.csv';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setExportPrepared(true);
      window.setTimeout(() => setExportPrepared(false), 1800);
    } catch {
      // Ignore transient download cancel
    }
  }, [getIdToken]);

  const activeCase = useMemo(
    () => complaints.find((c) => c.id === activeCaseId) ?? null,
    [complaints, activeCaseId]
  );

  if (authLoading || !portalUser) {
    return <SignInGate loading={authLoading} error={authError} onSignIn={signInWithGoogle} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <TopHeader
        activePage={activePage}
        onNavigate={handleNavigate}
        role={role}
        onRoleChange={setRole}
        onOpenNewModal={() => setIsNewModalOpen(true)}
        onExportCsv={() => void handleExportCsv()}
        exportPrepared={exportPrepared}
        portalUser={portalUser}
        onSignOut={() => void signOut()}
      />

      {activePage === 'tracker' && (
        <ComplaintTrackerView
          complaints={complaints}
          loading={complaintsLoading}
          error={complaintsError}
          onRetry={() => void refresh()}
          role={isStaffOrAdmin ? role : 'user'}
          onSelectCase={handleSelectCase}
          onOpenNewModal={() => setIsNewModalOpen(true)}
        />
      )}

      {activePage === 'submit' && (
        <SubmitComplaintView
          onCreateComplaint={createComplaint}
          onOpenInTracker={handleOpenInTracker}
        />
      )}

      {activePage === 'admin' && isStaffOrAdmin && (
        <AdminTriageView
          complaints={complaints}
          loading={complaintsLoading}
          onBulkAssignTeam={bulkAssignTeam}
          onBulkResolve={bulkResolve}
          onSelectCase={handleSelectCase}
        />
      )}

      <CaseDetailDrawer
        complaint={activeCase}
        role={activePage === 'admin' || (isStaffOrAdmin && role === 'staff') ? 'staff' : 'user'}
        onClose={() => setActiveCaseId(null)}
        onAddReply={(caseId, text) =>
          addTimelineReply(
            caseId,
            text,
            activePage === 'admin' || (isStaffOrAdmin && role === 'staff') ? 'staff' : 'user'
          )
        }
        onToggleResolve={(caseId) =>
          toggleResolvedStatus(
            caseId,
            activePage === 'admin' || (isStaffOrAdmin && role === 'staff') ? 'staff' : 'user'
          )
        }
      />

      <FileComplaintModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        onSubmit={async (data) => {
          await createComplaint({
            ...data,
            source: 'modal',
          });
        }}
      />
    </div>
  );
}
