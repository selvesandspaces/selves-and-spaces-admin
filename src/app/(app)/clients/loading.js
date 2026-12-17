import DataTableSkeleton from '@/components/ui/DataTableSkeleton';

export default function ClientsLoading() {
  return (
    <div className="p-4 sm:p-8" aria-busy="true">
      <div className="h-9 w-40 mb-5 rounded bg-lilac/30 animate-pulse" />
      <DataTableSkeleton columns={5} />
    </div>
  );
}
