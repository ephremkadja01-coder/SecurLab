"use client";
import { ErrorState } from "@/components/data-state";
export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) { return <main className="directory-page"><div className="shell loading-shell"><ErrorState onRetry={reset} /></div></main>; }
