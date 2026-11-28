import Link from "next/link";

/**
 * design.md §6 "Admin": one of the dashboard's 4 compact stat tiles (CR6). `prominent` gives
 * "Pending requests" the "New" treatment (solid blue-700, white text) when count > 0, so it
 * reads as needing attention before anything else — the one tile allowed to look different.
 */
export default function StatTile({
  label,
  value,
  href,
  prominent = false,
}: {
  label: string;
  value: number;
  href: string;
  prominent?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex min-h-[72px] flex-col justify-center rounded-lg p-3.5 ${
        prominent ? "bg-blue-700 text-white" : "border border-line bg-white text-ink"
      }`}
    >
      <span className="text-[26px] font-extrabold leading-tight tabular-nums">{value}</span>
      <span className={`text-[12.5px] font-semibold ${prominent ? "text-white/85" : "text-ink-3"}`}>{label}</span>
    </Link>
  );
}
