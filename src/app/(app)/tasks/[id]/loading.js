export default function TaskDetailLoading() {
  return (
    <div className="px-4 sm:px-6 pt-6 space-y-5 animate-pulse motion-reduce:animate-none" aria-busy="true" aria-label="Loading task">
      <div className="h-4 w-16 bg-lilac/30 rounded" />
      <div className="h-7 w-64 bg-lilac/30 rounded" />
      <div className="h-48 bg-white/70 border border-lilac/30 rounded-xl" />
    </div>
  );
}
