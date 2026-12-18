// Shown while a Settings page (staff, services, audit log...) fetches its data, so the click answers at once.
export default function SettingsLoading() {
  return (
    <div className="p-6 max-w-5xl mx-auto animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="space-y-2 mb-6">
        <div className="h-7 w-36 bg-lilac/40 rounded" />
        <div className="h-4 w-72 bg-lilac/30 rounded" />
      </div>
      <div className="flex gap-2 mb-4">
        {Array.from({ length: 5 }, (_, i) => <div key={i} className="h-8 w-24 bg-lilac/30 rounded-full" />)}
      </div>
      <div className="bg-white/70 border border-lilac/50 rounded-xl divide-y divide-lilac/30">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 p-4">
            <div className="w-9 h-9 rounded-full bg-lilac/40" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-48 bg-lilac/40 rounded" />
              <div className="h-3 w-64 bg-lilac/30 rounded" />
            </div>
            <div className="h-6 w-20 bg-lilac/30 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
