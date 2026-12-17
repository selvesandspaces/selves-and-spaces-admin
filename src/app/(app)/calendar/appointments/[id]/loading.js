export default function AppointmentLoading() {
  return (
    <div className="flex-1 px-4 sm:px-8 pt-6 sm:pt-8 space-y-5 animate-pulse" aria-busy="true" aria-label="Loading appointment">
      <div className="h-4 w-24 bg-lilac/30 rounded" />
      <div className="h-8 w-64 bg-lilac/30 rounded" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="h-48 bg-white/70 border border-lilac/30 rounded-xl" />
        <div className="h-48 bg-white/70 border border-lilac/30 rounded-xl" />
      </div>
    </div>
  );
}
