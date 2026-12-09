# Letters feature — test run, 9 Dec 2026

Department leaders can send a private letter to one member of their own team. Only that member and the sender can read it.

- Ran against the local backend on the **staging** database, with email switched off.
- All test data was deleted afterwards.

**Result: 23 of 23 checks passed.**

## L1-content-head-writes — Content Head writes a private letter

Video: [L1-content-head-writes.webm](./L1-content-head-writes.webm)

- ✅ Login as QA Content Head
- ✅ Letters section opens from sidebar
- ✅ Recipient list has only own team (no Media member)
- ✅ Write and send letter (in-portal confirm)
- ✅ Sent list shows "Not read yet"
- ✅ Blocked: cannot write to another team member (API)

## L2-member-reads — Content Member receives and reads it

Video: [L2-member-reads.webm](./L2-member-reads.webm)

- ✅ Login as QA Content Member
- ✅ Notification arrives
- ✅ Inbox shows new letter
- ✅ Open and read the letter
- ✅ Member cannot send letters (API)

## L3-other-member-cannot-see — A member of another team cannot see it

Video: [L3-other-member-cannot-see.webm](./L3-other-member-cannot-see.webm)

- ✅ Login as QA Media Member
- ✅ Inbox is empty for a different member
- ✅ Opening the letter directly is refused (API)

## L4-content-head-sees-read — Content Head sees it was read

Video: [L4-content-head-sees-read.webm](./L4-content-head-sees-read.webm)

- ✅ Login as QA Content Head
- ✅ Sent list shows "Read"

## L5-hr-head-writes — HR Head writes to an HR member

Video: [L5-hr-head-writes.webm](./L5-hr-head-writes.webm)

- ✅ Login as QA HR Head
- ✅ Letters section in HR portal
- ✅ Write and send to QA HR Member

## L6-hr-member-reads — HR Member reads it

Video: [L6-hr-member-reads.webm](./L6-hr-member-reads.webm)

- ✅ Login as QA HR Member
- ✅ Inbox in HR portal shows the letter
- ✅ Open and read
- ✅ HR member cannot write letters (no Write button)

