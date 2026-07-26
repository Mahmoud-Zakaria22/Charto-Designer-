export default function DataSetupLoading() {
  return (
    <main aria-busy="true" aria-live="polite" className="charto-route-state">
      <div>
        <span className="charto-eyebrow">Data Setup</span>
        <h1>Preparing your secure data workspace…</h1>
        <p>Loading project authorization and source options.</p>
      </div>
    </main>
  );
}
