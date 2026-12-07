import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import type {
  AttachmentMeta,
  Complaint,
  ComplaintCategory,
  PortalRole,
  UrgencyLevel,
} from '../types/complaint';

export interface CreateComplaintInput {
  subject: string;
  category: ComplaintCategory;
  reference: string;
  urgency?: UrgencyLevel;
  description: string;
  attachments?: AttachmentMeta[];
  source?: 'intake' | 'modal';
}

export function useComplaints(scope: 'all' | 'mine' = 'all') {
  const { portalUser, getIdToken } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const token = await getIdToken();
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Request failed');
      }
      return res;
    },
    [getIdToken]
  );

  const refresh = useCallback(async () => {
    if (!portalUser) {
      setComplaints([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await authFetch(`/api/complaints?scope=${scope}`);
      const data = await res.json();
      setComplaints(Array.isArray(data.complaints) ? data.complaints : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load complaints.');
    } finally {
      setLoading(false);
    }
  }, [authFetch, portalUser, scope]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createComplaint = useCallback(
    async (input: CreateComplaintInput): Promise<Complaint> => {
      const res = await authFetch('/api/complaints', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      const data = await res.json();
      const created: Complaint = data.complaint;
      setComplaints((prev) => [created, ...prev]);
      return created;
    },
    [authFetch]
  );

  const markAsRead = useCallback(
    async (caseId: string) => {
      setComplaints((prev) =>
        prev.map((c) => (c.id === caseId && c.unread ? { ...c, unread: false } : c))
      );
      try {
        await authFetch(`/api/complaints/${encodeURIComponent(caseId)}/read`, {
          method: 'POST',
        });
      } catch {
        // Non-critical read receipt update
      }
    },
    [authFetch]
  );

  const addTimelineReply = useCallback(
    async (caseId: string, text: string, _role: PortalRole) => {
      const res = await authFetch(`/api/complaints/${encodeURIComponent(caseId)}/timeline`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      const updated: Complaint = data.complaint;
      setComplaints((prev) => prev.map((c) => (c.id === caseId ? updated : c)));
    },
    [authFetch]
  );

  const toggleResolvedStatus = useCallback(
    async (caseId: string, _role: PortalRole) => {
      const res = await authFetch(`/api/complaints/${encodeURIComponent(caseId)}/toggle-status`, {
        method: 'POST',
      });
      const data = await res.json();
      const updated: Complaint = data.complaint;
      setComplaints((prev) => prev.map((c) => (c.id === caseId ? updated : c)));
    },
    [authFetch]
  );

  const bulkAssignTeam = useCallback(
    async (ids: Set<string>, team: string) => {
      await authFetch('/api/triage/bulk-assign', {
        method: 'PATCH',
        body: JSON.stringify({ caseCodes: Array.from(ids), team }),
      });
      await refresh();
    },
    [authFetch, refresh]
  );

  const bulkResolve = useCallback(
    async (ids: Set<string>) => {
      await authFetch('/api/triage/bulk-resolve', {
        method: 'PATCH',
        body: JSON.stringify({ caseCodes: Array.from(ids) }),
      });
      await refresh();
    },
    [authFetch, refresh]
  );

  return {
    complaints,
    loading,
    error,
    refresh,
    createComplaint,
    markAsRead,
    addTimelineReply,
    toggleResolvedStatus,
    bulkAssignTeam,
    bulkResolve,
  };
}
