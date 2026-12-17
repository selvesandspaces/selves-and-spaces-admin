export default function RecordLoading() {
  return (
    <div className="px-4 sm:px-8 pt-8 space-y-5 animate-pulse max-w-3xl mx-auto w-full" aria-busy="true" aria-label="Loading record">
      <div className="h-4 w-28 bg-lilac/30 rounded" />
      <div className="h-8 w-64 bg-lilac/30 rounded" />
      <div className="h-96 bg-white/70 border border-lilac/30 rounded-xl" />
    </div>
  );
}
