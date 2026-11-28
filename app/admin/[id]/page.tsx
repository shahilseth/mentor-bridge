import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import AdminHeader from "@/components/AdminHeader";
import CopyLinkButton from "@/components/CopyLinkButton";
import ListingForm from "@/components/ListingForm";
import { requireAdmin } from "@/lib/auth";
import { SITE_URL } from "@/lib/config";
import { getListingById, listTeachingEntriesByListingId } from "@/lib/data";
import { posterUrl, posterWhatsappMessage, whatsappUrl } from "@/lib/format";
import { listingToFormInput } from "@/lib/validation";
import { updateListingAction } from "../actions";

export const metadata: Metadata = { title: "Edit listing" };

export default async function EditListingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ publishError?: string; editToken?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const { publishError, editToken } = await searchParams;

  const [listing, teachingEntries] = await Promise.all([
    getListingById(id),
    listTeachingEntriesByListingId(id),
  ]);
  if (!listing) notFound();

  const publicUrl = `${SITE_URL}/t/${listing.slug}`;
  const editUrl = editToken ? `${SITE_URL}/edit/${editToken}` : null;
  const teacherPoster = posterUrl(listing.slug);
  const sendPosterUrl = whatsappUrl(listing.whatsapp ?? listing.phone, posterWhatsappMessage(teacherPoster));
  const boundUpdateAction = updateListingAction.bind(null, listing.id);

  return (
    <div>
      <AdminHeader />
      <div className="mx-auto max-w-[32rem] px-4 py-6">
        <h1 className="text-[22px] font-bold text-ink">{listing.name}</h1>
        <p className="mt-1 text-[15px] text-ink-2">Ref {listing.ref_code}</p>

        {publishError && (
          <p className="mt-4 rounded-md border-[1.5px] border-danger bg-white p-4 text-[14px] text-danger">
            Tick &ldquo;The teacher agreed to be listed on this site&rdquo; and save before publishing this
            listing.
          </p>
        )}

        {editUrl && (
          <div className="mt-4 rounded-md border-[1.5px] border-tint-2 bg-amber-tint p-4">
            <p className="text-[14px] font-semibold text-ink">
              Approved. Send the teacher these two links now — the edit link won&apos;t be shown again.
            </p>
            <p className="mt-3 text-[13px] font-semibold text-ink-2">Private edit link</p>
            <div className="mt-1 flex items-center gap-3">
              <a
                href={editUrl}
                target="_blank"
                rel="noreferrer"
                className="flex-1 truncate text-[15px] font-semibold text-blue-700 underline"
              >
                {editUrl}
              </a>
              <CopyLinkButton url={editUrl} />
            </div>
            <p className="mt-3 text-[13px] font-semibold text-ink-2">QR poster, for their academy or home</p>
            <div className="mt-1 flex items-center gap-3">
              <a
                href={teacherPoster}
                target="_blank"
                rel="noreferrer"
                className="flex-1 truncate text-[15px] font-semibold text-blue-700 underline"
              >
                {teacherPoster}
              </a>
              <CopyLinkButton url={teacherPoster} />
            </div>
          </div>
        )}

        <div className="mt-4 flex items-center gap-3 rounded-md border border-line bg-white p-4">
          <a
            href={publicUrl}
            target="_blank"
            rel="noreferrer"
            className="flex-1 truncate text-[15px] font-semibold text-blue-700 underline"
          >
            {publicUrl}
          </a>
          <CopyLinkButton url={publicUrl} />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-md border border-line bg-white p-4">
          <Image
            src={`/api/qr/${listing.slug}`}
            alt="QR code linking to the public listing page"
            width={96}
            height={96}
            unoptimized
            className="rounded-sm"
          />
          <div className="flex flex-wrap gap-2">
            <a
              href={`/api/qr/${listing.slug}`}
              className="flex h-10 items-center rounded-md border-[1.5px] border-line bg-white px-3 text-[14px] font-semibold text-blue-700"
            >
              Download QR
            </a>
            <a
              href={`/t/${listing.slug}/poster`}
              target="_blank"
              rel="noreferrer"
              className="flex h-10 items-center rounded-md border-[1.5px] border-line bg-white px-3 text-[14px] font-semibold text-blue-700"
            >
              View poster
            </a>
            <a
              href={sendPosterUrl}
              target="_blank"
              rel="noreferrer"
              className="flex h-10 items-center rounded-md bg-gradient-to-b from-blue-600 to-blue-700 px-3 text-[14px] font-bold text-white shadow-btn"
            >
              Send poster to teacher
            </a>
          </div>
        </div>

        <div className="mt-6">
          <ListingForm
            formAction={boundUpdateAction}
            initialValues={listingToFormInput(listing, teachingEntries)}
            consentAt={listing.consent_at}
            mode="edit"
          />
        </div>
      </div>
    </div>
  );
}
