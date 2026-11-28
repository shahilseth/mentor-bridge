import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PrintButton from "@/components/PrintButton";
import { APP_NAME, SITE_URL } from "@/lib/config";
import { getListingBySlug } from "@/lib/data";
import { areaLabel, levelsSummary, subjectLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const listing = await getListingBySlug(slug);
  if (!listing) return {};
  return {
    title: `${listing.name} — poster`,
    robots: { index: false, follow: false },
  };
}

/**
 * CR5: a printable poster for the teacher to put up at their academy or home, so parents can
 * scan the QR and find them. Public (no login) — same visibility as the listing itself. Screen
 * shows Print/Download QR buttons; `@media print` hides everything else, one page, fits A5/A4
 * portrait. design.md's current blue/white card direction, not the older "register" look this
 * CR's own wording describes — that version was replaced before any screen was built with it,
 * and the current design.md explicitly rules out red accents (see tracker.md's decision log).
 */
export default async function PosterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const listing = await getListingBySlug(slug);
  if (!listing) notFound();

  const publicUrl = `${SITE_URL}/t/${listing.slug}`;
  const shortUrl = publicUrl.replace(/^https?:\/\//, "");
  const subjectsText = listing.subjects.map(subjectLabel).join(", ");
  const classesText = levelsSummary(listing.classes);
  const area = areaLabel(listing.area, listing.area_other);

  return (
    <div className="mx-auto flex min-h-screen max-w-[28rem] flex-col items-center bg-bg px-4 py-8 print:min-h-0 print:bg-white print:py-0">
      <div className="flex w-full flex-col gap-3 print:hidden">
        <PrintButton />
        <a
          href={`/api/qr/${listing.slug}`}
          download={`${listing.slug}-qr.png`}
          className="flex h-[54px] items-center justify-center rounded-md border-[1.5px] border-line bg-white text-[16px] font-bold text-blue-700"
        >
          Download QR (PNG)
        </a>
      </div>

      <div className="mt-6 flex w-full flex-col items-center rounded-xl border border-line bg-white p-8 text-center shadow-card print:mt-0 print:w-[400px] print:rounded-none print:border-0 print:p-6 print:shadow-none">
        <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-blue-600">{APP_NAME}</p>
        <h1 className="mt-2 text-[24px] font-extrabold leading-[1.15] text-ink">{listing.name}</h1>
        {(subjectsText || classesText) && (
          <p className="mt-1 text-[15px] text-ink-2">{[classesText, subjectsText].filter(Boolean).join(" — ")}</p>
        )}
        {area && <p className="mt-0.5 text-[15px] text-ink-2">{area}</p>}

        {/* eslint-disable-next-line @next/next/no-img-element -- a printed poster needs a real <img>, not next/image's lazy/optimized pipeline */}
        <img
          src={`/api/qr/${listing.slug}`}
          alt={`QR code to ${listing.name}'s page`}
          width={240}
          height={240}
          className="mt-6 h-[240px] w-[240px]"
        />

        <p className="mt-4 text-[16px] font-bold text-ink">Scan to see details and contact on WhatsApp</p>
        <p className="mt-2 break-all text-[14px] text-blue-700">{shortUrl}</p>
        <p className="mt-4 text-[12px] text-ink-3">Ref {listing.ref_code}</p>
      </div>

      <style>{`
        @media print {
          @page { size: A5 portrait; margin: 10mm; }
          body { background: white; }
        }
      `}</style>
    </div>
  );
}
