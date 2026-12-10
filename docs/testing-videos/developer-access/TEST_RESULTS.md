# Developer access (15-minute impersonation) — test run, 10 Dec 2026

Video: [D1-developer-impersonation.webm](./D1-developer-impersonation.webm)

- Ran against the local backend on the **staging** database.
- All test data was deleted afterwards.

**Result: 7 of 7 checks passed.**

- ✅ Login as QA Developer
- ✅ Super Admin account is refused
- ✅ Request access with a reason
- ✅ Enter account → lands on the member workspace with a banner
- ✅ Acts as the member (API identity)
- ✅ Exit returns to the developer console
- ✅ Audit log records the session

Both the session and the blocked Super Admin attempt were confirmed in the audit log.
