// Serif page title with a muted count and optional description / right-hand actions. Server-compatible.
export default function PageHeader({ title, count, description, actions }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 mb-5">
      <div className="min-w-0">
        <h1 className="t-page-title">
          {title}
          {count !== undefined && count !== null ? (
            <span className="ml-2 text-sm font-sans font-normal text-plum-muted">{count}</span>
          ) : null}
        </h1>
        {description ? <p className="mt-1 text-sm text-plum-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
