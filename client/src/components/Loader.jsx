export default function Loader({ label = 'Loading...', fullScreen = false }) {
  const wrapperClass = fullScreen
    ? 'min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-3'
    : 'py-16 flex flex-col items-center justify-center gap-3';

  return (
    <div className={wrapperClass} role="status" aria-live="polite">
      <div className="h-9 w-9 animate-spin rounded-full border-3 border-indigo-200 border-t-indigo-600" />
      <p className="text-sm font-medium text-slate-500">{label}</p>
    </div>
  );
}
