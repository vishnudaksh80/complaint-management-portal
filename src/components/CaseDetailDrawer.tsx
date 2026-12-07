import { useEffect, useState, type FormEvent } from 'react';
import { statusPillClasses } from '../data/complaints';
import type { Complaint, PortalRole } from '../types/complaint';

interface CaseDetailDrawerProps {
  complaint: Complaint | null;
  role: PortalRole;
  onClose: () => void;
  onAddReply: (caseId: string, text: string) => Promise<void>;
  onToggleResolve: (caseId: string) => Promise<void>;
}

export function CaseDetailDrawer({
  complaint,
  role,
  onClose,
  onAddReply,
  onToggleResolve,
}: CaseDetailDrawerProps) {
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setReplyText('');
    setActionError(null);
  }, [complaint?.id]);

  useEffect(() => {
    if (!complaint) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [complaint, submitting, onClose]);

  if (!complaint) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || submitting) return;
    try {
      setSubmitting(true);
      setActionError(null);
      await onAddReply(complaint.id, replyText);
      setReplyText('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to post update.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async () => {
    if (submitting) return;
    try {
      setSubmitting(true);
      setActionError(null);
      await onToggleResolve(complaint.id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update case status.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-light-inverse-surface/40 flex justify-end"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        className="w-full max-w-xl bg-light-surface-container-lowest border-l border-light-outline-variant h-full flex flex-col overflow-y-auto shadow-xl"
      >
        <div className="px-gutter-xl py-gutter-lg border-b border-light-outline-variant flex items-start justify-between gap-gutter-md sticky top-0 bg-light-surface-container-lowest z-10">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-gutter-sm flex-wrap">
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                #{complaint.id}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-label-sm ${statusPillClasses(
                  complaint.status
                )}`}
              >
                {complaint.status}
              </span>
            </div>
            <h2
              id="drawer-title"
              className="font-headline text-headline-md text-light-on-surface text-balance"
            >
              {complaint.subject}
            </h2>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close case details"
            className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant transition-colors duration-state-change hover:bg-light-surface-container-low hover:text-light-on-surface shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="p-gutter-xl flex-1 flex flex-col gap-gutter-xl">
          {/* Case Metadata Grid */}
          <div className="grid grid-cols-2 gap-gutter-md p-gutter-lg rounded-md bg-light-surface-container-low border border-light-outline-variant">
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Category
              </span>
              <span className="font-body text-body-md text-light-on-surface">
                {complaint.category}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Assigned team
              </span>
              <span className="font-body text-body-md text-light-on-surface">{complaint.team}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Reference
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                {complaint.reference || 'N/A'}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Target resolution
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                {complaint.sla}
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-title text-title-md text-light-on-surface">Complaint summary</h3>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              {complaint.description}
            </p>
          </div>

          {/* Attached Evidence (if any) */}
          {complaint.attachments && complaint.attachments.length > 0 && (
            <div className="flex flex-col gap-gutter-xs">
              <h3 className="font-title text-title-md text-light-on-surface">
                Supporting evidence
              </h3>
              <ul className="flex flex-col gap-1">
                {complaint.attachments.map((file, idx) => (
                  <li
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between px-gutter-md py-1.5 rounded bg-light-surface-container-low border border-light-outline-variant font-body text-body-sm text-light-on-surface"
                  >
                    <span className="truncate">{file.name}</span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums shrink-0 ml-2">
                      {file.sizeKb} KB
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Timeline */}
          <div className="flex flex-col gap-gutter-md">
            <h3 className="font-title text-title-md text-light-on-surface">Case timeline</h3>
            <ol className="flex flex-col gap-gutter-md border-l border-light-outline-variant pl-gutter-lg ml-2">
              {complaint.timeline.map((entry, idx) => (
                <li key={`${entry.time}-${idx}`} className="relative flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-label text-label-sm text-light-on-surface">
                      {entry.author}
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {entry.time}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                    {entry.text}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          {/* Post Update Form */}
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-variant"
          >
            {actionError && (
              <div
                role="alert"
                className="p-gutter-sm rounded bg-light-error-container text-light-on-error-container border border-light-outline-variant font-body text-body-sm"
              >
                {actionError}
              </div>
            )}
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">
                Add a follow-up note
              </span>
              <textarea
                rows={3}
                required
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={
                  role === 'staff'
                    ? 'Post an internal or customer-facing resolution update...'
                    : 'Write an update or question for this case...'
                }
                className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface placeholder:text-light-on-surface-variant font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </label>
            <div className="flex items-center justify-between gap-gutter-md pt-1 flex-wrap">
              <button
                type="button"
                disabled={submitting}
                onClick={handleToggleStatus}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-sm hover:bg-light-surface-container-low disabled:opacity-60 transition-colors duration-state-change"
              >
                <span>{complaint.status === 'Resolved' ? 'Reopen case' : 'Mark resolved'}</span>
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors duration-state-change"
              >
                <span>{submitting ? 'Saving...' : 'Post update'}</span>
              </button>
            </div>
          </form>
        </div>
      </aside>
    </div>
  );
}
