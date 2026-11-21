export default function Loading() {
  return (
    <main aria-live="polite">
      <p className="muted mb-6" role="status">
        Preparando tu próxima conexión…
      </p>
      <div className="skeleton skeleton-heading" aria-hidden="true" />
      <div className="workspace" aria-hidden="true">
        <div className="panel">
          <div className="skeleton skeleton-label" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton skeleton-field" />
          ))}
        </div>
        <div className="skeleton skeleton-map" />
      </div>
    </main>
  );
}
