export default function Loading() {
  return (
    <div className="p-6 max-w-screen-xl mx-auto space-y-4 animate-pulse" aria-busy="true">
      <div className="h-7 w-48 rounded bg-lilac/30" />
      <div className="h-10 w-full max-w-xl rounded bg-lilac/20" />
      <div className="h-64 rounded-xl bg-lilac/20" />
    </div>
  );
}
