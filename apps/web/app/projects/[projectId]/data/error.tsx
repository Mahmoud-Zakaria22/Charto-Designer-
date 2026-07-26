"use client";

export default function DataSetupError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="charto-route-state">
      <div role="alert">
        <span className="charto-eyebrow">Data Setup unavailable</span>
        <h1>We could not open this data workspace.</h1>
        <p>Your project and original files were not changed.</p>
        <button onClick={reset} type="button">
          Try again
        </button>
      </div>
    </main>
  );
}
