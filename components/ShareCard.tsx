import Link from "next/link";
import CopyLinkButton from "./CopyLinkButton";

/**
 * CR5: sits at the bottom of the listing page, below every details card and always above the
 * fixed WhatsApp/Call bar in document order (that bar is `position: fixed`, so its own screen
 * position never moves regardless) — compact on phones (120px QR), a side-by-side row on wider
 * screens, so it doesn't compete with the real contact buttons.
 */
export default function ShareCard({
  slug,
  name,
  publicUrl,
  shareWaUrl,
}: {
  slug: string;
  name: string;
  publicUrl: string;
  shareWaUrl: string;
}) {
  return (
    <div className="mt-4 flex flex-col gap-4 rounded-lg border border-line bg-white p-5 shadow-card md:flex-row md:items-center md:rounded-xl md:p-6">
      {/* eslint-disable-next-line @next/next/no-img-element -- small static QR, no need for next/image's pipeline */}
      <img
        src={`/api/qr/${slug}`}
        alt={`QR code to ${name}'s page`}
        width={120}
        height={120}
        className="h-[96px] w-[96px] shrink-0 rounded-sm md:h-[120px] md:w-[120px]"
      />
      <div className="flex flex-1 flex-col gap-2.5">
        <h2 className="text-[15px] font-bold text-ink">Share this profile</h2>
        <div className="flex flex-wrap gap-2">
          <CopyLinkButton url={publicUrl} />
          <a
            href={shareWaUrl}
            className="flex h-11 items-center rounded-md border-[1.5px] border-line bg-white px-4 text-[15px] font-bold text-blue-700"
          >
            Share on WhatsApp
          </a>
        </div>
        <Link href={`/t/${slug}/poster`} className="text-[14px] font-semibold text-blue-700 underline">
          Teacher? Print your QR poster →
        </Link>
      </div>
    </div>
  );
}
