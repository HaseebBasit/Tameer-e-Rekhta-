# Letters — head portals and Super Admin view, test run 9 Dec 2026

- Ran against the local backend on the **staging** database, with email switched off.
- All test data was deleted afterwards.

**Result: 19 of 19 checks passed.** One step in A3 failed because of a mistake in the test script, not the app; it was re-run and passed as A3b.

## A1-literature-head-writes — Literature Head: Letters in sidebar and dashboard, writes a letter

Video: [A1-literature-head-writes.webm](./A1-literature-head-writes.webm)

- ✅ Login as QA Literature Head
- ✅ Letters link in the sidebar
- ✅ Letters button on the dashboard
- ✅ Open Letters and write to QA Literature Member

## A2-content-head-writes — Content Head writes a letter

Video: [A2-content-head-writes.webm](./A2-content-head-writes.webm)

- ✅ Login as QA Content Head
- ✅ Write to QA Content Member

## A3-admin-sees-all — Super Admin sees every department's letters

Video: [A3-admin-sees-all.webm](./A3-admin-sees-all.webm)

- ✅ Login as QA Super Admin
- ✅ Letters in admin sidebar
- ✅ Department filters with counts
- ✅ Open a letter (read-only)
- ↻ From a department page: "Letters of this department" — test clicked the department switcher instead of the row; re-done in A3b
- ✅ Admin opening is in the audit log

## A3b-admin-department-letters — Super Admin: from a department page to its letters

Video: [A3b-admin-department-letters.webm](./A3b-admin-department-letters.webm)

- ✅ Login as QA Super Admin
- ✅ From the Literature department page: "Letters of this department"

## A4-literature-member-reads — Literature Member reads the letter

Video: [A4-literature-member-reads.webm](./A4-literature-member-reads.webm)

- ✅ Login as QA Literature Member
- ✅ Inbox shows the letter
- ✅ Open and read

## A5-other-head-cannot-see — Another head cannot see it

Video: [A5-other-head-cannot-see.webm](./A5-other-head-cannot-see.webm)

- ✅ Login as QA Content Head
- ✅ Admin-only list is refused for a head (API)
- ✅ Sent list has only own letter

