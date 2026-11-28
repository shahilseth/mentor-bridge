import Link from "next/link";
import { markVerifiedAction, togglePublishedAction } from "@/app/admin/actions";
import { areaLabel, isStale, levelsSummary, posterUrl, posterWhatsappMessage, subjectLabel, whatsappUrl } from "@/lib/format";
import type { Listing, TapCounts } from "@/lib/types";
import StatusBadge from "./StatusBadge";

/** design.md §6 "Admin": one ruled row in the Listings tab (CR6), incl. the Stale shortcut. */
export default function ListingRow({
  listing,
  taps,
  tap7d,
  returnTo,
}: {
  listing: Listing;
  taps: TapCounts | undefined;
  tap7d: { whatsapp: number; call: number } | undefined;
  returnTo: string;
}) {
  const verified = listing.last_verified_at !== null && !isStale(listing.last_verified_at);
  const stale = isStale(listing.last_verified_at);
  const teacherPoster = posterUrl(listing.slug);
  const sendPosterUrl = whatsappUrl(listing.whatsapp ?? listing.phone, posterWhatsappMessage(teacherPoster));

  return (
    <div className="border-b border-line py-4 first:pt-0 last:border-b-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="font-semibold text-ink">
          {listing.name} <span className="font-normal text-ink-3">Ref {listing.ref_code}</span>
        </p>
      </div>

      {(listing.classes.length > 0 || listing.subjects.length > 0 || listing.area) && (
        <p className="mt-1 text-[14px] text-ink-2">
          {[levelsSummary(listing.classes), listing.subjects.map(subjectLabel).join(", "), areaLabel(listing.area, listing.area_other)]
            .filter(Boolean)
            .join(" — ")}
        </p>
      )}

      <div className="mt-2 flex flex-wrap gap-1.5">
        <StatusBadge kind={listing.published ? "published" : "draft"} label={listing.published ? "Published" : "Draft"} />
        {verified && <StatusBadge kind="verified" label="Verified" />}
        {stale && <StatusBadge kind="stale" label="Stale" />}
      </div>

      <p className="mt-1.5 text-[13.5px] tabular-nums text-ink-2">
        WA {tap7d?.whatsapp ?? 0} · Call {tap7d?.call ?? 0} (7d) — {taps?.whatsapp_total ?? 0}, {taps?.call_total ?? 0} total
      </p>

      <details className="mt-2">
        <summary className="inline-flex h-10 min-w-[44px] cursor-pointer list-none items-center rounded-md border-[1.5px] border-line bg-white px-3 text-[14px] font-semibold text-blue-700 [&::-webkit-details-marker]:hidden">
          Actions
        </summary>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Link
            href={`/admin/${listing.id}`}
            className="flex h-11 items-center rounded-md border-[1.5px] border-line bg-white px-3 text-[14px] font-semibold text-blue-700"
          >
            Edit
          </Link>
          <a
            href={`/t/${listing.slug}`}
            target="_blank"
            rel="noreferrer"
            className="flex h-11 items-center rounded-md border-[1.5px] border-line bg-white px-3 text-[14px] font-semibold text-blue-700"
          >
            View public page
          </a>
          <a
            href={teacherPoster}
            target="_blank"
            rel="noreferrer"
            className="flex h-11 items-center rounded-md border-[1.5px] border-line bg-white px-3 text-[14px] font-semibold text-blue-700"
          >
            Poster
          </a>
          <a
            href={sendPosterUrl}
            target="_blank"
            rel="noreferrer"
            className="flex h-11 items-center rounded-md border-[1.5px] border-line bg-white px-3 text-[14px] font-semibold text-blue-700"
          >
            Send poster
          </a>
          <form action={togglePublishedAction.bind(null, listing.id, returnTo)}>
            <button
              type="submit"
              className={`flex h-11 w-full items-center rounded-md border-[1.5px] px-3 text-[14px] font-semibold sm:w-auto ${
                listing.published ? "border-danger bg-white text-danger" : "border-line bg-white text-blue-700"
              }`}
            >
              {listing.published ? "Unpublish" : "Publish"}
            </button>
          </form>
          <form action={markVerifiedAction.bind(null, listing.id, returnTo)}>
            <button
              type="submit"
              className="flex h-11 w-full items-center rounded-md border-[1.5px] border-line bg-white px-3 text-[14px] font-semibold text-blue-700 sm:w-auto"
            >
              Mark verified
            </button>
          </form>
        </div>
      </details>
    </div>
  );
}
