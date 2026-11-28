# Database Schema and Data Flow: Mentor Bridge

> Database: Supabase PostgreSQL. All access is server-side with the service-role key.
> Migrations: `supabase/migrations/NNNN_description.sql`. Never edit an applied migration.

## 1. Entity relationships

```mermaid
erDiagram
  LISTINGS ||--o{ TAPS : "receives"
  LISTINGS ||--o{ TEACHING_ENTRIES : "Phase 8: has"
  LISTINGS ||--o{ EDIT_TOKENS : "Phase 8: has"

  LISTINGS {
    uuid id PK
    text slug UK
    text ref_code UK
    text kind
    text name
    text phone
    text[] subjects
    text[] classes
    text[] serves_areas
    text area
    text area_other
    text city
    text source
    bool published
    timestamptz consent_at
    timestamptz last_verified_at
  }
  TEACHING_ENTRIES {
    uuid id PK
    uuid listing_id FK
    text track
    text[] classes
    text[] subjects
    int sort
  }
  TAPS {
    bigint id PK
    uuid listing_id FK
    text channel
    text visitor
    timestamptz created_at
  }
  EDIT_TOKENS {
    uuid id PK
    uuid listing_id FK
    text token_hash UK
    timestamptz revoked_at
  }
  REQUESTS {
    uuid id PK
    text ref_code UK
    bool is_adult
    text name
    text phone
    text class
    text[] subjects
    text area
    text status
    timestamptz created_at
  }
```

- One listing has many taps. Deleting a listing deletes its taps (`on delete cascade`). In practice listings are unpublished, not deleted.
- `teaching_entries` and `edit_tokens` are designed here but created only in Phase 8 (migration `0002`). `requests` is standalone (no FK to `listings`), created in Phase 7 by the same migration.

## 2. Tables (V0)

### `listings`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| slug | text | no | | Unique. Public URL part, e.g. `sharma-maths-classes` |
| ref_code | text | no | | Unique. Short code in WhatsApp message, e.g. `D12`. Never reused |
| kind | text | no | | `check (kind in ('teacher','academy'))` |
| name | text | no | | |
| contact_person | text | yes | | |
| phone | text | no | | 10 digits, no country code |
| whatsapp | text | yes | | 10 digits; null = same as phone |
| subjects | text[] | no | `'{}'` | Values from `lib/config.ts` |
| classes | text[] | no | `'{}'` | e.g. `{"c9","c10","jee"}`. Values from `lib/config.ts` LEVEL_GROUPS — one of 6 grouped categories (School, College, Entrance exams, Government jobs, Study abroad) — plus the separate "skill" track; each option's `key` is stable, never renamed once data exists (CR1, collapsed from 10 groups to 6 by CR2). Government jobs' options are further split into 6 GOVT_SUBGROUPS (UPSC/PCS/SSC, Punjab Based, RRB, Banking/Insurance, Army, Teaching exams; CR4) — a UI-only grouping for picking and filtering, not a schema change: all 6 still save into the one `govt` track |
| boards | text[] | no | `'{}'` | `PSEB`, `CBSE`, `ICSE` |
| modes | text[] | no | `'{}'` | `academy`, `home`, `online` |
| area | text | no | | Locality from config list (`lib/config.ts` AREAS — Dhuri town plus nearby villages, see implementation_plan.md P0.9) |
| address | text | yes | | Landmark-level, optional |
| city | text | no | `'Dhuri'` | Enables more towns later |
| fee_min | integer | yes | | Rupees per month |
| fee_max | integer | yes | | `check (fee_min is null or fee_max is null or fee_min <= fee_max)` |
| fee_note | text | yes | | e.g. "per subject" |
| timings | text | yes | | Free text, e.g. "Mon–Sat 4–6 pm" |
| about | text | yes | | ≤ 600 chars |
| published | boolean | no | `false` | Only published rows appear publicly |
| consent_at | timestamptz | yes | | Set when teacher agrees; required to publish (`check (not published or consent_at is not null)`) |
| last_verified_at | timestamptz | yes | | Shown as "details confirmed X ago" |
| created_at | timestamptz | no | `now()` | |
| updated_at | timestamptz | no | `now()` | Set by trigger on update |

Indexes:
- `unique (slug)`, `unique (ref_code)`
- `(city, published)` for the public search
- GIN on `subjects`, `classes`, `modes` for array-contains filters

### `taps`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| id | bigserial | no | | PK |
| listing_id | uuid | no | | FK → `listings.id`, `on delete cascade` |
| channel | text | no | | `check (channel in ('whatsapp','call'))` |
| visitor | text | yes | | First 24 hex chars of `sha256(TAP_SALT|ip|user-agent)`. Never the raw IP |
| created_at | timestamptz | no | `now()` | |

Index: `(listing_id, created_at desc)`.

### View `listing_tap_counts` (security_invoker)

De-duplicates taps: same `listing_id` + `channel` + `visitor` + calendar day (Asia/Kolkata) counts once.

| Column | Meaning |
|---|---|
| listing_id | |
| whatsapp_total, call_total | Unique taps, all time |
| whatsapp_30d, call_30d | Unique taps, last 30 days |

```sql
create or replace view listing_tap_counts with (security_invoker = true) as
with unique_taps as (
  select distinct on (listing_id, channel, coalesce(visitor, id::text),
                      (created_at at time zone 'Asia/Kolkata')::date)
    listing_id, channel, created_at
  from taps
)
select
  l.id as listing_id,
  count(t.listing_id) filter (where t.channel = 'whatsapp') as whatsapp_total,
  count(t.listing_id) filter (where t.channel = 'call')     as call_total,
  count(t.listing_id) filter (where t.channel = 'whatsapp' and t.created_at > now() - interval '30 days') as whatsapp_30d,
  count(t.listing_id) filter (where t.channel = 'call'     and t.created_at > now() - interval '30 days') as call_30d
from listings l
left join unique_taps t on t.listing_id = l.id
group by l.id;
```

### Trigger

`set_updated_at` (before update on `listings`): `new.updated_at = now()`.

### Security

```sql
alter table listings enable row level security;
alter table taps     enable row level security;
-- No policies on purpose: only the service-role key (server-side) can read or write.
```

## 3. Tables and columns added in Phase 7–8 (migration `0002`)

### New columns on `listings`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| serves_areas | text[] | no | `'{}'` | Villages a home tutor also travels to, beyond `area`. Search matches `area = X or serves_areas @> {X}`. Shown on the listing page as "Comes to: Bamal, Kaheru" |
| area_other | text | yes | | Free text when "Other village (type name)" is picked instead of a list value; admin can later promote a common one into a new `lib/config.ts` AREAS entry |
| experience_years | integer | yes | | |
| qualification_level | text | yes | | Dropdown value, e.g. `graduate`, `postgraduate` |
| qualification | text | yes | | Free text detail, e.g. "B.Ed, M.Sc Maths" |
| languages | text[] | yes | | `{"punjabi","hindi","english"}` |
| headline | text | yes | | ≤ 80 chars |
| source | text | no | `'admin'` | `check (source in ('admin','self'))` — `self` = came in through `/join` |
| rejected_at | timestamptz | yes | | Migration `0004`. Set by the admin's "Reject" on a `/join` sign-up (A2 "New sign-ups"), so it stops reappearing there; never set on `source='admin'` listings |
| submission_token | text | yes | | Migration `0006`, CR3. Random token the `/join` client generates once per draft; `unique` (partial, where not null) so a resubmission after a step-5 error finds the listing already created instead of inserting a duplicate. Never set on `source='admin'` listings |

New index: GIN on `serves_areas` (array-contains search, same pattern as `subjects`/`classes`). Partial unique index on `submission_token` (migration `0006`).

### `teaching_entries`

One row per "add to teaching list" entry in the `/join` form and the admin listing form's shared teaching-list component. CR1 (migration `0005`) widened `track` from 3 values to one per `lib/config.ts` LEVEL_GROUPS group, plus `skill` (which has no class/exam dimension — it pairs straight with the "Skills and extra classes" SUBJECTS group). CR2 then collapsed LEVEL_GROUPS from 10 groups to 6, including merging the old `central`/`punjab`/`railway`/`defence`/`teaching`/`banking` tracks into one `govt` track. CR4 split that `govt` track's options into 6 named GOVT_SUBGROUPS (UPSC/PCS/SSC, Punjab Based, RRB, Banking/Insurance, Army, Teaching exams) for picking (one tappable button per subgroup on `/join`) and filtering (one `<optgroup>` per subgroup on the public filter) — still no schema change, still the same single `govt` track/entry underneath. Migration `0005` was edited in place rather than adding a new one, since it had never been applied anywhere.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| listing_id | uuid | no | | FK → `listings.id`, `on delete cascade` |
| track | text | no | | `check (track in ('school','college','entrance','govt','abroad','skill'))` |
| classes | text[] | no | `'{}'` | The entry's picked LEVEL_GROUPS option keys, all from the same group as `track`; empty for `track = 'skill'` |
| subjects | text[] | no | `'{}'` | Required for `school`/`college`/`entrance`/`skill`; always empty for `govt`/`abroad` (CR2 §2 — the option picked already says enough, e.g. "SSC CGL", "IELTS") |
| sort | integer | no | `0` | Display order within the teaching list |

`listings.subjects` and `listings.classes` stay the union of all a listing's `teaching_entries`, rewritten on every save — the existing search (`subjects @> ...`, `classes @> ...`) keeps working unchanged.

### `requests`

One row per `/request` submission. No foreign key to `listings` — a request is matched to listings at read time (by `area`/`serves_areas` and `subjects`/`classes`), not linked permanently.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | `gen_random_uuid()` | PK |
| ref_code | text | no | | Unique, `R1`, `R2`, … — never reused |
| is_adult | boolean | no | | |
| name | text | no | | Name of the adult being contacted — the requester themselves if `is_adult`, otherwise their parent |
| student_name | text | yes | | Student's first name; set only when not `is_adult` |
| phone | text | no | | The same adult's 10-digit mobile (their own, or the parent's) |
| class | text | yes | | Value from `lib/config.ts` LEVEL_GROUPS |
| subjects | text[] | no | `'{}'` | |
| all_subjects | boolean | no | `false` | "All subjects for this class" |
| board | text | yes | | |
| mode | text | yes | | `academy` / `home` / `online` |
| area | text | yes | | |
| area_other | text | yes | | |
| timings | text[] | no | `'{}'` | `morning` / `afternoon` / `evening` / `weekends` |
| budget_min | integer | yes | | Rupees per month |
| budget_max | integer | yes | | |
| notes | text | yes | | ≤ 300 chars |
| consent_at | timestamptz | no | | Set when the consent checkbox is ticked; required before Send |
| share_number_consent | boolean | no | `false` | Ticked by the **admin** on `/admin/requests` (migration 0003), after confirming with the parent — not collected at R3. "Send to teacher" only includes `phone` in the WhatsApp message when this is `true` |
| status | text | no | `'new'` | `check (status in ('new','contacted','matched','closed'))` |
| created_at | timestamptz | no | `now()` | |
| updated_at | timestamptz | no | `now()` | |

RLS enabled, no policies — same pattern as `listings`/`taps`: only the service-role key can read or write.

### `edit_tokens`

Unchanged from the original V1 draft; now created by Phase 8 (not Phase 7) since the private edit link belongs to the `/join` sign-up flow.

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| listing_id | uuid FK → listings, cascade | |
| token_hash | text unique | SHA-256 of the token; the raw token is only ever in the WhatsApp message to the teacher |
| created_at | timestamptz | |
| revoked_at | timestamptz null | Set when a new link is issued |

`pending_changes` (previously drafted here for a V1 approval-queue model) is dropped: Phase 8's sign-ups and edits write directly to `listings`/`teaching_entries`, with the admin's Approve/Reject on the dashboard instead of a separate queue table.

## 4. Data flows

### 4.1 Search (read)

```
Parent submits filters (GET /?subject=Maths&level=c10&area=...&mode=...&q=...)
  → app/page.tsx validates each param against lib/config.ts lists (unknown values ignored)
     level is either an option key ("c10") or "group:<groupKey>" ("group:punjab");
     picking a group outside school/college drops the subject param server-side
  → data.searchListings(filters)
      select * from listings
      where published and city = :CITY
        and subjects @> {:subject} and modes @> {:mode} and area = :area
        and (classes @> {:level}  -- single option key
             or classes && {:groupOptionKeys})  -- "group:<key>": any option in that group
        and (name ilike %q% or contact_person ilike %q% or about ilike %q%)   -- q cleaned to letters/digits/spaces
      order by last_verified_at desc nulls last, name
  → server renders result cards
```

`data.getLevelCounts()` (CR1 §4) does a second, simple `select classes` over published listings and tallies counts per option key and per group in application code — used to hide empty options/groups from the filter and to size the home page's quick-link row (§4.5 below).

### 4.2 Listing page (read)

```
GET /t/:slug → data.getListingBySlug(slug)   -- published only
  → found: render page + OG tags;  not found: 404 page
```

### 4.3 Contact tap (write)

```
Parent taps WhatsApp/Call
  ├─ browser: navigator.sendBeacon('/api/tap', {slug, channel})
  │     → route: reject bots → getListingBySlug → visitor = hash(salt|ip|ua) → insert into taps
  └─ browser: follows the button's href (wa.me / tel:) at the same time
```

### 4.4 Admin onboarding (write)

```
Admin submits A3 form → createListingAction
  → requireAdmin() → validate (lib/validation.ts)
  → slug = unique slugify(name); ref_code = nextRefCode()   -- 'D' + (max existing number + 1)
  → consent_at = now() if consent ticked
  → insert listings → redirect to /admin/[id]
```

### 4.5 Re-verification (write)

```
Admin taps "Mark verified today" → markVerifiedAction(id) → update listings set last_verified_at = now()
```

### 4.6 Admin stats (read)

```
/admin → listAllListings() + select * from listing_tap_counts → merge by listing_id → render
```

### 4.7 Parent request (write, Phase 7)

```
Parent reaches R4 Send → createRequestAction
  → validate (lib/validation.ts) → ref_code = nextRequestRefCode()  -- 'R' + next number
  → consent_at = now() → insert requests → render summary + WhatsApp button
```

### 4.8 Teacher sign-up (write, Phase 8)

```
Teacher reaches J5 Send → createSignupAction
  → validate (lib/validation.ts) → slug = unique slugify(name); ref_code = nextRefCode()
  → consent_at = now() → insert listings (published = false, source = 'self') + teaching_entries rows
  → render summary + WhatsApp button
```

### 4.9 Admin approves a sign-up (write, Phase 8)

```
Admin taps Approve on A2 → approveSignupAction(id)
  → requireAdmin() → update listings set published = true
  → insert edit_tokens (token_hash); raw token shown once, for the WhatsApp message
```

## 5. Migrations plan

| File | Contents | Phase |
|---|---|---|
| `0001_init.sql` | `pgcrypto`, `listings`, `taps`, indexes, checks, RLS, `set_updated_at` trigger, `listing_tap_counts` view | 1 |
| `0002_requests_teacher_signup.sql` | `teaching_entries`, `requests`, `edit_tokens` tables; new `listings` columns (`serves_areas`, `area_other`, `experience_years`, `qualification_level`, `qualification`, `languages`, `headline`, `source`) + GIN index on `serves_areas` | 7 (introduced here; `teaching_entries`/`edit_tokens` aren't used until Phase 8) |
| `0003_requests_share_number_consent.sql` | `requests.share_number_consent` (admin-ticked, gates whether "Send to teacher" includes the parent's phone) | 7 |
| `0004_signup_rejection.sql` | `listings.rejected_at` (set by the admin's "Reject" on a `/join` sign-up, so it stops reappearing in "New sign-ups") | 8 |
| `0005_level_groups.sql` | Widens `teaching_entries.track`'s check constraint to one value per `lib/config.ts` LEVEL_GROUPS group, plus `skill` (CR1: 10 groups + skill; edited in place by CR2, before ever being applied, to the final 6-group + skill set) | CR1/CR2 |
| `0006_join_submission_token.sql` | `listings.submission_token` + partial unique index — makes a `/join` submission idempotent (CR3) | CR3 |

`supabase/seed.sql` holds clearly fake sample listings (names starting with "Sample", phones `99999000xx`) and is run **only on the dev project**.
