import type { Metadata } from "next";
import Link from "next/link";
import AdminHeader from "@/components/AdminHeader";
import ListingRow from "@/components/ListingRow";
import RequestRow from "@/components/RequestRow";
import StatTile from "@/components/StatTile";
import Toast from "@/components/Toast";
import { requireAdmin } from "@/lib/auth";
import { countNewRequests, getTap7dCounts, getTapCounts, listAllListings, listNewSignups } from "@/lib/data";
import { isStale } from "@/lib/format";
import type { Listing } from "@/lib/types";

export const metadata: Metadata = { title: "Dashboard" };

type Tab = "requests" | "listings";
type Status = "all" | "published" | "draft" | "verified" | "stale";
const STATUSES: Status[] = ["all", "published", "draft", "verified", "stale"];
const STATUS_LABELS: Record<Status, string> = {
  all: "All",
  published: "Published",
  draft: "Draft",
  verified: "Verified",
  stale: "Stale",
};

function pick(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function matchesStatus(listing: Listing, status: Status): boolean {
  if (status === "all") return true;
  if (status === "published") return listing.published;
  if (status === "draft") return !listing.published;
  if (status === "verified") return listing.last_verified_at !== null && !isStale(listing.last_verified_at);
  return isStale(listing.last_verified_at);
}

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const params = await searchParams;

  const [allListings, tapCounts, tap7d, newRequestCount, newSignups] = await Promise.all([
    listAllListings(),
    getTapCounts(),
    getTap7dCounts(),
    countNewRequests(),
    listNewSignups(),
  ]);

  // "Requests" tab (below) is where an unreviewed /join sign-up lives; keep it out of the
  // Listings tab too, so it isn't shown twice with no Approve/Reject there.
  const newSignupIds = new Set(newSignups.map((l) => l.id));
  const listings = allListings.filter((l) => !newSignupIds.has(l.id));

  const pendingCount = newSignups.length;
  const publishedCount = listings.filter((l) => l.published).length;
  const staleCount = listings.filter((l) => isStale(l.last_verified_at)).length;
  const taps7dTotal = Object.values(tap7d).reduce((sum, t) => sum + t.whatsapp + t.call, 0);

  const requestedTab = pick(params.tab);
  const tab: Tab =
    requestedTab === "listings" || requestedTab === "requests" ? requestedTab : pendingCount > 0 ? "requests" : "listings";
  const statusParam = pick(params.status);
  const status: Status = STATUSES.includes(statusParam as Status) ? (statusParam as Status) : "all";
  const rawQ = pick(params.q)?.replace(/[^a-zA-Z0-9 ]/g, "").trim() ?? "";
  const q = rawQ.toLowerCase();

  const filteredListings = listings
    .filter((l) => matchesStatus(l, status))
    .filter((l) => (q ? `${l.name} ${l.phone} ${l.ref_code}`.toLowerCase().includes(q) : true));

  const tapsByListing = new Map(tapCounts.map((t) => [t.listing_id, t]));

  // Preserved on every row action's redirect, so Approve/Reject/Publish/Verify don't lose the
  // admin's place (CR6) — e.g. acting from the Stale tab lands back on the Stale tab.
  const returnParams = new URLSearchParams();
  returnParams.set("tab", tab);
  if (status !== "all") returnParams.set("status", status);
  if (rawQ) returnParams.set("q", rawQ);
  const returnTo = returnParams.toString();

  function tabHref(t: Tab): string {
    return `/admin?tab=${t}`;
  }
  const staleHref = "/admin?tab=listings&status=stale";
  const isStaleTab = tab === "listings" && status === "stale";
  const isListingsTab = tab === "listings" && !isStaleTab;

  return (
    <div className="pb-[84px] md:pb-6">
      <AdminHeader newRequestCount={newRequestCount} />
      <Toast code={pick(params.msg)} />

      <div className="mx-auto max-w-[48rem] px-4 py-5">
        <h1 className="sr-only">Admin dashboard</h1>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile label="Pending requests" value={pendingCount} href={tabHref("requests")} prominent={pendingCount > 0} />
          <StatTile label="Published" value={publishedCount} href="/admin?tab=listings&status=published" />
          <StatTile label="Taps (7d)" value={taps7dTotal} href={tabHref("listings")} />
          <StatTile label="Stale listings" value={staleCount} href={staleHref} />
        </div>

        <nav aria-label="Admin sections" className="mt-5 flex gap-5 border-b border-line text-[15px] font-semibold">
          <Link
            href={tabHref("requests")}
            aria-current={tab === "requests" ? "page" : undefined}
            className={`-mb-px border-b-2 pb-2 ${tab === "requests" ? "border-blue-700 text-blue-700" : "border-transparent text-ink-2"}`}
          >
            Requests{pendingCount > 0 ? ` (${pendingCount})` : ""}
          </Link>
          <Link
            href={tabHref("listings")}
            aria-current={isListingsTab ? "page" : undefined}
            className={`-mb-px border-b-2 pb-2 ${isListingsTab ? "border-blue-700 text-blue-700" : "border-transparent text-ink-2"}`}
          >
            Listings
          </Link>
          <Link
            href={staleHref}
            aria-current={isStaleTab ? "page" : undefined}
            className={`-mb-px border-b-2 pb-2 ${isStaleTab ? "border-blue-700 text-blue-700" : "border-transparent text-ink-2"}`}
          >
            Stale
          </Link>
        </nav>

        <div className="mt-4">
          {tab === "requests" ? (
            <div className="flex flex-col gap-3">
              {newSignups.length === 0 ? (
                <p className="rounded-lg border border-line bg-white p-6 text-center text-[15px] text-ink-2">
                  No pending requests.
                </p>
              ) : (
                newSignups.map((listing) => <RequestRow key={listing.id} listing={listing} returnTo={returnTo} />)
              )}
            </div>
          ) : (
            <div>
              <form method="get" className="flex flex-col gap-3 sm:flex-row">
                <input type="hidden" name="tab" value="listings" />
                <label className="flex-1">
                  <span className="sr-only">Search by name, phone or ref code</span>
                  <input
                    type="text"
                    name="q"
                    defaultValue={rawQ}
                    placeholder="Search name, phone or ref code"
                    className="h-11 w-full rounded-md border-[1.5px] border-line bg-white px-3 text-[15px] text-ink focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/15"
                  />
                </label>
                <label>
                  <span className="sr-only">Status</span>
                  <select
                    name="status"
                    defaultValue={status}
                    className="h-11 w-full rounded-md border-[1.5px] border-line bg-white px-3 text-[15px] text-ink focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/15 sm:w-auto"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="submit"
                  className="h-11 rounded-md border-[1.5px] border-line bg-white px-4 text-[14px] font-semibold text-blue-700"
                >
                  Filter
                </button>
              </form>

              <div className="mt-4 rounded-lg border border-line bg-white px-4 shadow-card">
                {filteredListings.length === 0 ? (
                  <p className="py-6 text-center text-[15px] text-ink-2">
                    {listings.length === 0 ? "No listings yet." : "No listings match these filters."}
                  </p>
                ) : (
                  filteredListings.map((listing) => (
                    <ListingRow
                      key={listing.id}
                      listing={listing}
                      taps={tapsByListing.get(listing.id)}
                      tap7d={tap7d[listing.id]}
                      returnTo={returnTo}
                    />
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
