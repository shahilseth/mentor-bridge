import Link from "next/link";
import { approveSignupAction, rejectSignupAction } from "@/app/admin/actions";
import { ago, areaLabel, levelsSummary, subjectLabel } from "@/lib/format";
import type { Listing } from "@/lib/types";
import ConfirmSubmitButton from "./ConfirmSubmitButton";

const KIND_LABELS: Record<Listing["kind"], string> = { teacher: "Teacher", academy: "Academy" };

/** design.md §6 "Admin": one row in the Requests tab (CR6) — a pending /join sign-up. */
export default function RequestRow({ listing, returnTo }: { listing: Listing; returnTo: string }) {
  return (
    <div className="rounded-lg border border-line bg-white p-4 shadow-card">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="font-semibold text-ink">{listing.name}</p>
        <p className="text-[13px] text-ink-3">submitted {ago(listing.created_at)}</p>
      </div>
      <p className="mt-1 text-[14px] text-ink-2">
        {KIND_LABELS[listing.kind]} · {listing.phone} · {areaLabel(listing.area, listing.area_other)}
      </p>
      {(listing.classes.length > 0 || listing.subjects.length > 0) && (
        <p className="mt-1 text-[14px] text-ink-2">
          {[levelsSummary(listing.classes), listing.subjects.map(subjectLabel).join(", ")].filter(Boolean).join(" — ")}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <form action={approveSignupAction.bind(null, listing.id)}>
          <button
            type="submit"
            className="flex h-11 items-center rounded-md bg-gradient-to-b from-blue-600 to-blue-700 px-4 text-[14px] font-bold text-white shadow-btn"
          >
            Approve
          </button>
        </form>
        <Link
          href={`/admin/${listing.id}`}
          className="flex h-11 items-center rounded-md border-[1.5px] border-line bg-white px-4 text-[14px] font-semibold text-blue-700"
        >
          Edit
        </Link>
        <form action={rejectSignupAction.bind(null, listing.id, returnTo)}>
          <ConfirmSubmitButton
            confirmMessage={`Reject ${listing.name}'s sign-up? This can't be undone.`}
            className="flex h-11 items-center rounded-md border-[1.5px] border-danger bg-white px-4 text-[14px] font-semibold text-danger"
          >
            Reject
          </ConfirmSubmitButton>
        </form>
      </div>
    </div>
  );
}
