-- CR1: the "Class / Exam" dimension is restructured into 10 grouped categories
-- (lib/config.ts LEVEL_GROUPS), replacing the old flat CLASSES list. listings.classes
-- keeps the same text[] column and keys are still just stable strings (now e.g. "c10"
-- instead of "10", "nursery_kg" instead of separate "nursery"/"lkg"/"ukg" keys), so no
-- column change is needed there. teaching_entries.track, however, had a check constraint
-- naming the old 3 tracks (school/exam/skill) — this widens it to one value per
-- LEVEL_GROUPS group, plus "skill" (which has no class/exam dimension at all).

alter table teaching_entries drop constraint teaching_entries_track_check;

alter table teaching_entries
  add constraint teaching_entries_track_check
  check (track in (
    'school', 'college', 'entrance', 'central', 'punjab',
    'banking', 'railway', 'defence', 'teaching', 'abroad', 'skill'
  ));
