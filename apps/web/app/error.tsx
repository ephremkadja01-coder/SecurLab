"use client";

import { ErrorState } from "@/components/data-state";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main-content" className="content-page">
      <div className="shell loading-shell">
        <ErrorState onRetry={reset} />
      </div>
    </main>
  );
}
