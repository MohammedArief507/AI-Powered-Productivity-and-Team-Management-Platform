export default function Spinner({ size = 20, className = '' }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

// Full-screen loader used while the app checks the saved login
export function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-page text-primary">
      <Spinner size={36} />
    </div>
  );
}
