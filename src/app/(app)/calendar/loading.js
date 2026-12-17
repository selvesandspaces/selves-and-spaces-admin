export default function Loading() {
  return (
    <div className="flex-1 p-8 animate-pulse space-y-4" aria-busy="true">
      <div className="h-7 w-40 rounded bg-lilac/30" />
      <div className="h-9 w-2/3 rounded bg-lilac/20" />
      <div className="h-96 rounded-xl bg-lilac/20" />
    </div>
  );
}
