-- CR3: makes a /join submission idempotent. JoinStepSend generates one random token per
-- draft (the first time it needs to save) and sends it on every createSignupAction call,
-- including retries after an error. createSignup() checks this column before inserting, so a
-- resubmission that reaches the server a second time (the first attempt's response never made
-- it back to the browser, but the write actually landed) returns the listing already created
-- instead of inserting a duplicate. Null and never set for source='admin' listings.
-- See tracker.md's 2026-11-29 decision log and schema.md §3.

alter table listings
  add column submission_token text;

create unique index listings_submission_token_key
  on listings (submission_token)
  where submission_token is not null;  -- partial: many rows legitimately have no token (admin-created)
