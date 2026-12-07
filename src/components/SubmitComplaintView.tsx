import { useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { CATEGORIES, SLA_MAP, TEAM_MAP } from '../data/complaints';
import type { CreateComplaintInput } from '../hooks/useComplaints';
import type { AttachmentMeta, Complaint, ComplaintCategory, UrgencyLevel } from '../types/complaint';

interface SubmitComplaintViewProps {
  onCreateComplaint: (input: CreateComplaintInput) => Promise<Complaint>;
  onOpenInTracker: (caseId?: string) => void;
}

export function SubmitComplaintView({
  onCreateComplaint,
  onOpenInTracker,
}: SubmitComplaintViewProps) {
  const [category, setCategory] = useState<ComplaintCategory>('Delivery & Fulfillment');
  const [subject, setSubject] = useState('');
  const [reference, setReference] = useState('');
  const [urgency, setUrgency] = useState<UrgencyLevel>('Standard');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<AttachmentMeta[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedCase, setSubmittedCase] = useState<Complaint | null>(null);

  const assignedTeam = TEAM_MAP[category] || 'Customer Care';
  const slaInfo = SLA_MAP[urgency] || SLA_MAP.Standard;

  const appendFileList = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const mapped: AttachmentMeta[] = Array.from(fileList).map((f) => ({
      name: f.name,
      sizeKb: Math.max(1, Math.round(f.size / 1024)),
    }));
    setFiles((prev) => [...prev, ...mapped]);
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    appendFileList(e.target.files);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    appendFileList(e.dataTransfer.files);
  };

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim() || submitting) return;
    try {
      setSubmitting(true);
      setSubmitError(null);
      const created = await onCreateComplaint({
        subject: subject.trim(),
        category,
        reference: reference.trim(),
        urgency,
        description: description.trim(),
        attachments: files,
        source: 'intake',
      });
      setSubmittedCase(created);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setCategory('Delivery & Fulfillment');
    setSubject('');
    setReference('');
    setUrgency('Standard');
    setDescription('');
    setFiles([]);
    setSubmitError(null);
    setSubmittedCase(null);
  };

  return (
    <main className="flex-1 w-full max-w-5xl mx-auto px-gutter-xl py-section flex flex-col gap-gutter-xl">
      <section className="flex flex-col gap-gutter-xs max-w-prose">
        <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
          Submit a formal complaint
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
          Provide the details below so our operations team can route your case to the right
          specialist with a guaranteed response window.
        </p>
      </section>

      {/* Two-Column Intake Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left: Interactive Complaint Form or Receipt */}
        <section className="lg:col-span-8">
          {!submittedCase ? (
            <form
              onSubmit={handleSubmit}
              className="p-gutter-xl rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-xl"
            >
              {submitError && (
                <div
                  role="alert"
                  className="p-gutter-md rounded bg-light-error-container text-light-on-error-container border border-light-outline-variant font-body text-body-sm"
                >
                  {submitError}
                </div>
              )}

              {/* Step 1: Category Selection Cards */}
              <div className="flex flex-col gap-gutter-sm">
                <span className="font-label text-label-sm text-light-on-surface">
                  1. Complaint category
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  {CATEGORIES.map((cat) => {
                    const checked = category === cat.value;
                    return (
                      <label
                        key={cat.value}
                        className={
                          checked
                            ? 'cursor-pointer p-gutter-md rounded-md border border-light-primary bg-light-surface-variant/40 flex items-start gap-gutter-md transition-colors duration-state-change'
                            : 'cursor-pointer p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low flex items-start gap-gutter-md transition-colors duration-state-change'
                        }
                      >
                        <input
                          type="radio"
                          name="category"
                          value={cat.value}
                          checked={checked}
                          onChange={() => setCategory(cat.value)}
                          className="mt-1 accent-light-primary text-light-primary focus:ring-light-primary shrink-0"
                        />
                        <div className="flex flex-col gap-0.5">
                          <span className="font-title text-title-md text-light-on-surface">
                            {cat.value}
                          </span>
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            {cat.subtitle}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Case Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="font-label text-label-sm text-light-on-surface">
                    2. Complaint subject
                  </span>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Missing espresso carafe in order #89120"
                    className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface placeholder:text-light-on-surface-variant font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Order or invoice reference
                  </span>
                  <input
                    type="text"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="e.g. ORD-89120"
                    className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface placeholder:text-light-on-surface-variant font-mono text-mono-sm focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Urgency level
                  </span>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                    className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  >
                    {(Object.keys(SLA_MAP) as UrgencyLevel[]).map((level) => (
                      <option key={level} value={level}>
                        {SLA_MAP[level].optionLabel}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Step 3: Description */}
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-light-on-surface">
                  3. Detailed description
                </span>
                <textarea
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what happened, relevant dates, and the outcome you are requesting..."
                  className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface placeholder:text-light-on-surface-variant font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>

              {/* Step 4: Evidence / Attachment Dropzone */}
              <div className="flex flex-col gap-gutter-sm">
                <span className="font-label text-label-sm text-light-on-surface">
                  4. Supporting evidence (optional)
                </span>
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`p-gutter-lg rounded-md border border-dashed transition-colors duration-state-change cursor-pointer flex flex-col items-center gap-gutter-xs text-center ${
                    isDragging
                      ? 'border-light-primary bg-light-surface-variant/30'
                      : 'border-light-outline bg-light-surface-container-low hover:bg-light-surface-container'
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-[24px] text-light-primary"
                    aria-hidden="true"
                  >
                    upload_file
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface">
                    Attach receipts, photos, or PDF statements
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    PNG, JPG, or PDF up to 10 MB
                  </span>
                  <input
                    type="file"
                    multiple
                    accept=".png,.jpg,.jpeg,.pdf"
                    onChange={handleFileInputChange}
                    className="sr-only"
                  />
                </label>

                {files.length > 0 && (
                  <ul className="flex flex-col gap-1 pt-1">
                    {files.map((f, index) => (
                      <li
                        key={`${f.name}-${index}`}
                        className="flex items-center justify-between px-gutter-md py-1.5 rounded bg-light-surface-container-low border border-light-outline-variant font-body text-body-sm text-light-on-surface"
                      >
                        <span className="truncate">{f.name}</span>
                        <div className="flex items-center gap-gutter-sm shrink-0 ml-2">
                          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                            {f.sizeKb} KB
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(index)}
                            aria-label={`Remove ${f.name}`}
                            className="text-light-on-surface-variant hover:text-light-error transition-colors"
                          >
                            <span
                              className="material-symbols-outlined text-[16px]"
                              aria-hidden="true"
                            >
                              close
                            </span>
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Submit Footer */}
              <div className="flex items-center justify-between gap-gutter-md pt-gutter-md border-t border-light-outline-variant flex-wrap">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  You will receive an instant Case ID upon submission.
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    send
                  </span>
                  <span>{submitting ? 'Submitting...' : 'Submit complaint'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="p-gutter-xl rounded-md bg-light-surface-container-lowest border border-light-secondary flex flex-col gap-gutter-lg">
              <div className="flex items-start gap-gutter-md">
                <div className="w-10 h-10 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                    check_circle
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                    #{submittedCase.id}
                  </span>
                  <h2 className="font-headline text-headline-md text-light-on-surface">
                    Complaint registered
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                    Your case has been saved to the ResolveDesk tracker and routed to{' '}
                    <strong className="text-light-on-surface">{submittedCase.team}</strong>.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-gutter-sm flex-wrap">
                <button
                  type="button"
                  onClick={() => onOpenInTracker(submittedCase.id)}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container"
                >
                  <span>Open in tracker</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low"
                >
                  <span>File another case</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Right: Live Routing & SLA Estimate Sidebar */}
        <aside className="lg:col-span-4 flex flex-col gap-gutter-lg">
          <article className="p-gutter-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-2">
              <h2 className="font-title text-title-md text-light-on-surface">Estimated routing</h2>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                Live SLA
              </span>
            </header>
            <div className="flex flex-col gap-gutter-sm pt-2 border-t border-light-outline-variant">
              <div className="flex items-center justify-between gap-2">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Assigned team
                </span>
                <span className="font-label text-label-sm text-light-on-surface">
                  {assignedTeam}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Target response
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                  {slaInfo.label}
                </span>
              </div>
            </div>
          </article>

          <article className="p-gutter-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-md text-light-on-surface">What happens next</h2>
            <ol className="flex flex-col gap-gutter-sm font-body text-body-sm text-light-on-surface-variant list-decimal list-inside">
              <li>Your complaint receives a unique Case ID immediately.</li>
              <li>A specialist reviews attached evidence and order logs.</li>
              <li>You can reply or track progress anytime in the Tracker.</li>
            </ol>
          </article>
        </aside>
      </div>
    </main>
  );
}
