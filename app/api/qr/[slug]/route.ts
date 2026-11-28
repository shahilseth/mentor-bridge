import QRCode from "qrcode";
import { isAdmin } from "@/lib/auth";
import { getListingBySlug, getListingBySlugForAdmin } from "@/lib/data";
import { qrTargetUrl } from "@/lib/format";

/**
 * PNG QR code of a listing's public page (CR5: `?src=qr`, so a future pass can tell QR scans
 * apart from other taps) — for the teacher's poster, the listing page's share card, and the
 * admin's own download. Public (not just admin) since CR4/CR5 put it on public pages; a
 * published listing's slug and public URL are themselves already public, so this leaks
 * nothing new. Unpublished drafts stay admin-only, same as every other admin-only view of them.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await params;
  let listing = await getListingBySlug(slug);
  if (!listing && (await isAdmin())) listing = await getListingBySlugForAdmin(slug);
  if (!listing) return new Response(null, { status: 404 });

  const png = await QRCode.toBuffer(qrTargetUrl(listing.slug), {
    type: "png",
    width: 600,
    margin: 2,
  });

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `attachment; filename="${listing.slug}-qr.png"`,
    },
  });
}
