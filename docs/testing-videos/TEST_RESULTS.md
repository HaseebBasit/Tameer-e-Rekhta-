# Portal test run — 9 Dec 2026

Automated browser walkthrough of every portal, recorded as one video per scene (`.webm`, opens in Chrome, Edge or VLC).

- Ran against the local backend on the **staging** database (`tameer_rekhta_staging`), with outgoing email switched off.
- Test accounts used the non-routable `@qa.rekhta.internal` domain.
- All test data was deleted after the run.

**Result: 85 of 85 checks passed.**

## 01-super-admin — Super Admin

Video: [01-super-admin.webm](./01-super-admin.webm)

- ✅ Login as QA Super Admin
- ✅ Overview dashboard loads
- ✅ Departments list shows all departments
- ✅ Clicking a department opens only that department
- ✅ User Directory search
- ✅ Open user panel
- ✅ Reset password (in-portal confirm)
- ✅ Suspend account
- ✅ Re-activate account
- ✅ Delete account (type email to confirm)
- ✅ Organization Tasks section
- ✅ Leave Management section
- ✅ Confidential Grading section
- ✅ System Audit Logs section
- ✅ Media Requests (admin view)
- ✅ HR portal (admin view)
- ✅ Finance portal (admin view)

## 02-content-head-assigns — Content Head assigns a task that needs media

Video: [02-content-head-assigns.webm](./02-content-head-assigns.webm)

- ✅ Login as QA Content Head
- ✅ Department overview
- ✅ Assign task with "Needs media production"
- ✅ Task Management section
- ✅ Review Submissions section
- ✅ Team Members section
- ✅ Blind Assessment section
- ✅ Department Leaves section
- ✅ Media Handoffs section
- ✅ Announcements section

## 03-member-submits — Content Member submits (auto-sent to Media) and requests leave

Video: [03-member-submits.webm](./03-member-submits.webm)

- ✅ Login as QA Content Member
- ✅ Member workspace shows the task
- ✅ Start task
- ✅ Submit deliverable → auto-forwarded to Media
- ✅ Request leave
- ✅ Announcements section

## 04-media-member-returns — Media Member takes it and sends it back for a re-record

Video: [04-media-member-returns.webm](./04-media-member-returns.webm)

- ✅ Login as QA Media Member
- ✅ Media Requests shows the submitted work
- ✅ Take it (I'll take it)
- ✅ Return to member for re-record (note required)
- ✅ Media Bank: member cannot publish to website

## 05-member-resubmits — Content Member sees the Media note and resubmits

Video: [05-member-resubmits.webm](./05-member-resubmits.webm)

- ✅ Login as QA Content Member
- ✅ Media feedback is shown on the task
- ✅ Resume work
- ✅ Resubmit → back to Media

## 06-media-head — Media Head finishes production; website-gallery upload option

Video: [06-media-head.webm](./06-media-head.webm)

- ✅ Login as QA Media Head
- ✅ Media overview
- ✅ Media Requests: round 2 is waiting
- ✅ Head marks production done with final link
- ✅ Everything filter shows finished item
- ✅ Upload form offers "Publish straight to the website Gallery" (Head only)
- ✅ Creative Tasks section
- ✅ Review Deliverables section
- ✅ Media Team section
- ✅ Department Leaves section
- ✅ Blind Assessment section

## 07-content-head-approves — Content Head gives final approval and approves leave

Video: [07-content-head-approves.webm](./07-content-head-approves.webm)

- ✅ Login as QA Content Head
- ✅ Media Handoffs shows "Media done"
- ✅ Final approval from Review Submissions
- ✅ Approve member leave

## 08-hr-head-assigns — HR Head assigns a candidate to an HR member

Video: [08-hr-head-assigns.webm](./08-hr-head-assigns.webm)

- ✅ Login as QA HR Head
- ✅ HR overview
- ✅ Candidate pipeline with stages
- ✅ Open candidate panel
- ✅ Assign to HR member (confirm with note)
- ✅ Account Provisioning section
- ✅ Campaigns & Openings section
- ✅ Staff Directory section
- ✅ Leave Management section
- ✅ Export HR Data section
- ✅ Announcements section

## 09-hr-member-schedules — HR Member schedules a Google Meet interview and sends the invite

Video: [09-hr-member-schedules.webm](./09-hr-member-schedules.webm)

- ✅ Login as QA HR Member
- ✅ Assigned to me filter
- ✅ Open candidate (assigned to you)
- ✅ Fill time, duration, Meet link, message
- ✅ Save & email invite (confirm)
- ✅ Interview feedback

## 10-hr-head-decides — HR Head shortlists and closes the application

Video: [10-hr-head-decides.webm](./10-hr-head-decides.webm)

- ✅ Login as QA HR Head
- ✅ Candidate shows interview + invite
- ✅ Shortlist
- ✅ Reject with reason (in-portal confirm)

## 11-finance — Finance records a donation and an expense

Video: [11-finance.webm](./11-finance.webm)

- ✅ Login as QA Finance
- ✅ Finance overview
- ✅ Record income
- ✅ Submit expense claim
- ✅ Expense Claims section
- ✅ Department Budgets section
- ✅ Reports section

## Not covered

- **Uploading a picture to the website Gallery.** The Google Drive connection stored in staging has expired. The OAuth app is still in Google "Testing" mode, where tokens last 7 days. The upload form and the Head-only "Publish straight to the website Gallery" option were tested, but the upload itself needs a Super Admin to reconnect Google Drive first.
- **Real email delivery.** The interview invite email was built correctly for the candidate, but sending was switched off on purpose for testing.
- **The public volunteer form.** It was not submitted, because it would email the organisation and write to the live Google Sheet. The test candidate was created through the backend instead.
