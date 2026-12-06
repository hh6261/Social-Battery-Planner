// Migration 010: the mood step becomes customisable (findings H-02 and UT-2: "tired" and "anxious"
// were in the mood table but not on the wheel, and users could not add their own emotions).
//   on_wheel  1 = shown on the mood step (wheel and list), 0 = hidden
//   position  order on the wheel, clockwise from the top
//   is_custom 1 = added by the user
// Keep docs/erd.md in sync with this file.
export const migration010 = {
  version: 10,
  sql: `
ALTER TABLE mood ADD COLUMN on_wheel INTEGER NOT NULL DEFAULT 0 CHECK (on_wheel IN (0, 1));
ALTER TABLE mood ADD COLUMN position INTEGER NOT NULL DEFAULT 0;
ALTER TABLE mood ADD COLUMN is_custom INTEGER NOT NULL DEFAULT 0 CHECK (is_custom IN (0, 1));

-- The seven wheel emotions from migration 003, plus three common ones that were missing.
UPDATE mood SET on_wheel = 1, position = CASE key
    WHEN 'bad' THEN 1 WHEN 'fearful' THEN 2 WHEN 'angry' THEN 3 WHEN 'disgusted' THEN 4
    WHEN 'sad' THEN 5 WHEN 'happy' THEN 6 WHEN 'surprised' THEN 7
    WHEN 'tired' THEN 8 WHEN 'anxious' THEN 9 WHEN 'calm' THEN 10
  END
WHERE key IN ('bad', 'fearful', 'angry', 'disgusted', 'sad', 'happy', 'surprised', 'tired', 'anxious', 'calm');

-- Everything else stays available under "Edit emotions", hidden for now.
UPDATE mood SET position = CASE key
    WHEN 'content' THEN 11 WHEN 'energised' THEN 12 WHEN 'irritable' THEN 13 WHEN 'overwhelmed' THEN 14
    ELSE 100 + id
  END
WHERE on_wheel = 0;
`,
};
