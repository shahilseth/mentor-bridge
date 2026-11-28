"use server";

import { redirect } from "next/navigation";
import type { ListingFormState } from "@/components/ListingForm";
import { CITY } from "@/lib/config";
import { logIn, logOut, requireAdmin } from "@/lib/auth";
import {
  createEditToken,
  createListing,
  getListingById,
  getRequestById,
  nextRefCode,
  replaceTeachingEntries,
  setShareNumberConsent,
  uniqueSlug,
  updateListing,
  updateRequestStatus,
} from "@/lib/data";
import type { RequestStatus } from "@/lib/types";
import { parseListingFormData, validateListingInput } from "@/lib/validation";

const REQUEST_STATUSES: RequestStatus[] = ["new", "contacted", "matched", "closed"];

/**
 * CR6: sends the admin back to the tab/filter they were on (not always plain `/admin`) with a
 * short inline success message instead of an `alert()` — `returnTo` is the current page's own
 * query string (e.g. `tab=listings&status=stale`), built server-side where each row is rendered.
 */
function backWithMessage(returnTo: string, msg: string): string {
  const params = new URLSearchParams(returnTo);
  params.set("msg", msg);
  return `/admin?${params.toString()}`;
}

export async function loginAction(formData: FormData): Promise<void> {
  const password = formData.get("password");
  const ok = typeof password === "string" && (await logIn(password));
  if (!ok) redirect("/admin/login?error=1");
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await logOut();
  redirect("/admin/login");
}

export async function createListingAction(
  _prevState: ListingFormState,
  formData: FormData,
): Promise<ListingFormState> {
  await requireAdmin();

  const input = parseListingFormData(formData);
  const result = validateListingInput(input);
  if (!result.ok) {
    return { errors: result.errors, values: input };
  }

  const publish = formData.get("intent") === "publish";
  const consentGiven = formData.get("consent") === "yes";

  // rules.md §4: a listing can never be published without consent.
  if (publish && !consentGiven) {
    return {
      errors: {},
      values: input,
      formError: "The teacher must agree to be listed before you can publish.",
    };
  }

  const slug = await uniqueSlug(result.value.slug);
  const refCode = await nextRefCode();
  const { teaching_entries, ...listingFields } = result.value;

  const listing = await createListing({
    ...listingFields,
    slug,
    ref_code: refCode,
    city: CITY,
    // The fields below this line have no field in the admin form yet (app_flow.md's admin
    // listing form fields list, P8.8) — only set from the Phase 8 self-sign-up form.
    area_other: null,
    experience_years: null,
    qualification_level: null,
    qualification: null,
    languages: null,
    headline: null,
    source: "admin",
    published: publish,
    consent_at: consentGiven ? new Date().toISOString() : null,
    last_verified_at: null,
    rejected_at: null,
    submission_token: null,
  });

  await replaceTeachingEntries(listing.id, teaching_entries);

  redirect(`/admin/${listing.id}`);
}

/** Postgres check_violation (listings_publish_needs_consent): tried to clear consent while still published. */
function isConsentCheckViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "23514";
}

/** Bound with the listing id (`updateListingAction.bind(null, listing.id)`) before being passed to ListingForm. */
export async function updateListingAction(
  id: string,
  _prevState: ListingFormState,
  formData: FormData,
): Promise<ListingFormState> {
  await requireAdmin();

  const input = parseListingFormData(formData);
  const existing = await getListingById(id);
  if (!existing) {
    return { errors: {}, values: input, formError: "This listing no longer exists." };
  }

  const result = validateListingInput(input);
  if (!result.ok) {
    return { errors: result.errors, values: input };
  }

  const consentGiven = formData.get("consent") === "yes";
  // tech_spec.md §8: consent_at is set the first time it's ticked, and kept after.
  const consentAt = consentGiven ? existing.consent_at ?? new Date().toISOString() : null;
  const slug = result.value.slug === existing.slug ? existing.slug : await uniqueSlug(result.value.slug);
  const { teaching_entries, ...listingFields } = result.value;

  try {
    await updateListing(id, { ...listingFields, slug, consent_at: consentAt });
    await replaceTeachingEntries(id, teaching_entries);
  } catch (error) {
    if (isConsentCheckViolation(error)) {
      return {
        errors: {},
        values: input,
        formError: "You can't remove consent while this listing is published. Unpublish it first.",
      };
    }
    throw error;
  }

  redirect(`/admin/${id}`);
}

/** Bound with the listing id and the admin's current tab/filter (app_flow.md A2: "Mark verified today"). */
export async function markVerifiedAction(id: string, returnTo: string): Promise<void> {
  await requireAdmin();
  await updateListing(id, { last_verified_at: new Date().toISOString() });
  redirect(backWithMessage(returnTo, "verified"));
}

/** Bound with the listing id and the admin's current tab/filter (app_flow.md A2: "Publish/Unpublish"). */
export async function togglePublishedAction(id: string, returnTo: string): Promise<void> {
  await requireAdmin();

  const listing = await getListingById(id);
  if (!listing) redirect("/admin");

  if (!listing.published) {
    // rules.md §4: a listing can never be published without consent, or without its required fields.
    const hasRequiredFields = listing.subjects.length > 0 && listing.classes.length > 0 && listing.modes.length > 0;
    if (!listing.consent_at || !hasRequiredFields) {
      redirect(`/admin/${id}?publishError=1`);
    }
  }

  await updateListing(id, { published: !listing.published });
  redirect(backWithMessage(returnTo, listing.published ? "unpublished" : "published"));
}

/** Bound with the request id (app_flow.md A5: "change status"). */
export async function updateRequestStatusAction(id: string, formData: FormData): Promise<void> {
  await requireAdmin();

  const status = formData.get("status");
  if (typeof status === "string" && REQUEST_STATUSES.includes(status as RequestStatus)) {
    await updateRequestStatus(id, status as RequestStatus);
  }

  redirect("/admin/requests");
}

/**
 * Bound with the listing id (app_flow.md A2 "New sign-ups": Approve). Publishes the
 * sign-up and issues its private edit link (schema.md §4.9) — the raw token is shown once
 * on the edit page via the redirect's query param, for the admin to copy into WhatsApp.
 */
export async function approveSignupAction(id: string): Promise<void> {
  await requireAdmin();

  const listing = await getListingById(id);
  if (!listing) redirect("/admin");

  await updateListing(id, { published: true });
  const token = await createEditToken(id);

  redirect(`/admin/${id}?editToken=${token}`);
}

/** Bound with the listing id and the admin's current tab/filter (app_flow.md A2 "New sign-ups": Reject). Stays unpublished; marks rejected_at so it stops reappearing (migration 0004). */
export async function rejectSignupAction(id: string, returnTo: string): Promise<void> {
  await requireAdmin();
  await updateListing(id, { rejected_at: new Date().toISOString() });
  redirect(backWithMessage(returnTo, "rejected"));
}

/** Bound with the request id (app_flow.md A5: admin ticks this after confirming with the parent directly). */
export async function toggleShareNumberConsentAction(id: string): Promise<void> {
  await requireAdmin();

  const request = await getRequestById(id);
  if (!request) redirect("/admin/requests");

  await setShareNumberConsent(id, !request.share_number_consent);
  redirect("/admin/requests");
}
