export default function Avatar({
  url,
  name,
  size = 36,
}: {
  url: string | null | undefined;
  name: string;
  size?: number;
}) {
  const dim = `${size}px`;
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={name}
        style={{ width: dim, height: dim }}
        className="rounded-full object-cover border border-line shrink-0"
      />
    );
  }
  return (
    <span
      style={{ width: dim, height: dim, fontSize: size * 0.4 }}
      className="rounded-full bg-violet/15 border border-violet/30 flex items-center justify-center text-violet font-display shrink-0"
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
