// Shown while a client page loads.
export default function ClientDetailLoading() {
  return (
    <div className="flex-1 px-4 sm:px-8 pt-8 space-y-5 animate-pulse" aria-busy="true" aria-label="Loading client">
      <div className="h-4 w-20 bg-lilac/30 rounded" />
      <div className="flex items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-lilac/30" />
        <div className="space-y-2">
          <div className="h-6 w-48 bg-lilac/30 rounded" />
          <div className="h-4 w-32 bg-lilac/20 rounded" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="h-40 bg-white/70 border border-lilac/30 rounded-xl" />
        <div className="h-40 bg-white/70 border border-lilac/30 rounded-xl" />
      </div>
    </div>
  );
}
