export default function VerifiedBadge({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0" aria-label="Təsdiqlənmiş">
      <path
        fill="#4c8c86"
        d="M12 1.5l2.6 1.5 3-.5 1.3 2.7 2.7 1.3-.5 3 1.5 2.6-1.5 2.6.5 3-2.7 1.3-1.3 2.7-3-.5L12 22.5l-2.6-1.5-3 .5-1.3-2.7-2.7-1.3.5-3L1.5 12l1.5-2.6-.5-3 2.7-1.3L6.5 2.4l3 .5z"
      />
      <path fill="none" d="M9.8 12.4l1.8 1.8 3.6-4.4" stroke="#14130f" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
