import { LoadingState } from "@/components/data-state";

export default function Loading() {
  return (
    <main id="main-content" className="content-page">
      <div className="shell loading-shell">
        <LoadingState label="la page" />
      </div>
    </main>
  );
}
