import Link from "next/link";
import { logoutAction } from "@/app/admin/actions";
import { APP_NAME } from "@/lib/config";

/**
 * design.md §6 "Admin" (CR6 redesign): app name + "Admin", a primary "Add teacher" button
 * (inline on desktop, sticky at the bottom on mobile — most of the admin's work happens on a
 * phone), a small link to the separate parent-requests page (`/admin/requests`, from Phase 7 —
 * CR6's tabs cover /join sign-ups, not parent requests, so this stays its own page), and log out.
 */
export default function AdminHeader({ newRequestCount = 0 }: { newRequestCount?: number }) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line bg-white px-4 py-3">
        <div className="flex items-baseline gap-2">
          <span className="font-extrabold text-ink">{APP_NAME}</span>
          <span className="text-[13px] font-semibold text-ink-3">Admin</span>
        </div>
        <nav className="flex items-center gap-4 text-[14px] font-semibold">
          <Link
            href="/admin/new"
            className="hidden h-10 items-center rounded-md bg-gradient-to-b from-blue-600 to-blue-700 px-4 text-white shadow-btn md:inline-flex"
          >
            Add teacher
          </Link>
          <Link href="/admin/requests" className="text-ink-2 underline-offset-2 hover:underline">
            Parent requests{newRequestCount > 0 ? ` (${newRequestCount})` : ""}
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="text-blue-700 underline-offset-2 hover:underline">
              Log out
            </button>
          </form>
        </nav>
      </div>

      <div
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white/96 p-3 md:hidden"
        style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}
      >
        <Link
          href="/admin/new"
          className="flex h-[52px] items-center justify-center rounded-md bg-gradient-to-b from-blue-600 to-blue-700 text-[16px] font-bold text-white shadow-btn"
        >
          Add teacher
        </Link>
      </div>
    </>
  );
}
