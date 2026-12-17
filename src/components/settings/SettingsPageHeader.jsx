import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

// Shared top of every settings sub-page: a way back to the hub, then the title.
export default function SettingsPageHeader({ title, description, count }) {
  return (
    <div className="mb-6">
      <Link
        href="/settings"
        className="inline-flex items-center gap-1.5 text-sm text-plum-muted hover:text-plum transition-colors mb-3"
      >
        <ArrowLeft className="w-4 h-4" />
        Settings
      </Link>
      <h2 className="t-page-title">
        {title}
        {count !== undefined && count !== null && <span className="ml-2 text-sm font-sans font-normal text-plum-muted">{count}</span>}
      </h2>
      {description && <p className="text-sm text-plum-muted mt-0.5">{description}</p>}
    </div>
  );
}
