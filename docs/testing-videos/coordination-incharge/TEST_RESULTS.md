# HR Coordination In-charge access — test run, 10 Dec 2026

Test account set up like Saima Fatima: role HR, designation "coordination_incharge". Run on the **staging** database; test data deleted afterwards.

**Result: 12 of 12 checks passed.**

- ✅ Login as QA HR Coordination
- ✅ Sidebar shows Candidate Pipeline, All Departments, Letters
- ✅ Candidate pipeline loads
- ✅ Assign candidate to an HR member
- ✅ All Departments: list, open Literature (read-only)
- ✅ Write a letter to a Literature member
- ✅ Login as QA Literature Member
- ✅ Inbox shows the HR letter and opens it
- ✅ Login as QA HR Member
- ✅ No All Departments link; API refuses
- ✅ Login as QA Literature Head
- ✅ API refuses department list

Videos: C1 (coordination in-charge), C2 (literature member reads), C3 (HR member limits), C4 (department head limits).
