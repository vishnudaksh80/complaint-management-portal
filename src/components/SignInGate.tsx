interface SignInGateProps {
  loading: boolean;
  error: string | null;
  onSignIn: () => Promise<void>;
}

export function SignInGate({ loading, error, onSignIn }: SignInGateProps) {
  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-5xl mx-auto px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-lg">
          <div className="flex items-center gap-gutter-md">
            <div className="w-9 h-9 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                fact_check
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-headline-md text-light-on-surface leading-tight">
                ResolveDesk
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Complaint Portal
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-gutter-xl py-section flex items-center justify-center">
        <section className="w-full max-w-md p-gutter-xl rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
              Sign in to ResolveDesk
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Access your personal complaint tracker, file new cases with guaranteed SLA routing,
              or manage the staff triage queue.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-gutter-md rounded bg-light-error-container text-light-on-error-container border border-light-outline-variant font-body text-body-sm"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={() => void onSignIn()}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              login
            </span>
            <span>{loading ? 'Checking session...' : 'Sign in with Google'}</span>
          </button>

          <p className="font-body text-body-sm text-light-on-surface-variant border-t border-light-outline-variant pt-gutter-md">
            Your account determines whether you see your personal cases or the staff operations
            triage queue.
          </p>
        </section>
      </main>
    </div>
  );
}
