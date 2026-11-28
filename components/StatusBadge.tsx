const STYLES = {
  published: "bg-tint text-blue-700",
  draft: "border border-line bg-white text-ink-2",
  verified: "bg-tint text-blue-700",
  stale: "bg-amber-tint text-amber",
  pending: "bg-blue-700 text-white",
  rejected: "border border-danger bg-white text-danger",
} as const;

/** design.md §6 "Admin" status pills (CR6) — square-ish corners (`radius-sm`), text + subtle background, no color used for meaning alone. */
export default function StatusBadge({ kind, label }: { kind: keyof typeof STYLES; label: string }) {
  return <span className={`rounded-sm px-2 py-0.5 text-[12.5px] font-semibold ${STYLES[kind]}`}>{label}</span>;
}
