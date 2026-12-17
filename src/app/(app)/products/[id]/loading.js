export default function ProductDetailLoading() {
  return (
    <div className="p-4 sm:p-6 space-y-5 animate-pulse motion-reduce:animate-none" aria-busy="true" aria-label="Loading product">
      <div className="h-4 w-20 bg-lilac/30 rounded" />
      <div className="h-8 w-64 bg-lilac/30 rounded" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="aspect-square bg-white/70 border border-lilac/30 rounded-xl" />
        <div className="space-y-4">
          <div className="h-32 bg-white/70 border border-lilac/30 rounded-xl" />
          <div className="h-40 bg-white/70 border border-lilac/30 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
