import Avatar from '@/components/ui/Avatar';

// Avatar + bold name + muted email. Server-compatible. Uses the photo when `image` is given.
export default function PersonCell({ name, email, image }) {
  const label = name || email || 'Unknown';
  return (
    <span className="flex items-center gap-3 min-w-0">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="w-9 h-9 rounded-full object-cover flex-shrink-0" />
      ) : (
        <Avatar name={label} />
      )}
      <span className="min-w-0">
        <span className="block truncate font-semibold text-ink">{label}</span>
        {email ? <span className="block truncate text-xs text-muted">{email}</span> : null}
      </span>
    </span>
  );
}
