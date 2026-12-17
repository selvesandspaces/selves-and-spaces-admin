export default function InvoiceDetailLoading() {
  return (
    <div className="px-4 sm:px-6 pt-6 space-y-5 animate-pulse motion-reduce:animate-none" aria-busy="true" aria-label="Loading invoice">
      <div className="h-4 w-20 bg-lilac/30 rounded" />
      <div className="h-7 w-56 bg-lilac/30 rounded" />
      <div className="h-48 bg-white/70 border border-lilac/30 rounded-xl" />
      <div className="h-32 bg-white/70 border border-lilac/30 rounded-xl" />
    </div>
  );
}
