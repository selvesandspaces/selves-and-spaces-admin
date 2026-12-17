export default function OrderDetailLoading() {
  return (
    <div className="px-4 sm:px-6 pt-6 space-y-5 animate-pulse motion-reduce:animate-none" aria-busy="true" aria-label="Loading order">
      <div className="h-4 w-20 bg-lilac/30 rounded" />
      <div className="flex justify-between">
        <div className="space-y-2">
          <div className="h-6 w-32 bg-lilac/30 rounded" />
          <div className="h-4 w-48 bg-lilac/20 rounded" />
        </div>
        <div className="h-8 w-28 bg-lilac/30 rounded" />
      </div>
      <div className="h-32 bg-white/70 border border-lilac/30 rounded-xl" />
      <div className="h-48 bg-white/70 border border-lilac/30 rounded-xl" />
    </div>
  );
}
