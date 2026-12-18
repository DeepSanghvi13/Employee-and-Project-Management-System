export default function Loader({ label = 'Loading...', fullScreen = false }) {
  const wrapperClass = fullScreen
    ? 'min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-950 gap-2.5'
    : 'py-12 flex flex-col items-center justify-center gap-2.5';

  return (
    <div className={wrapperClass} role="status" aria-live="polite">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600 dark:border-gray-700 dark:border-t-blue-400" />
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
    </div>
  );
}
