# Selves & Spaces — staff app

Staff-facing UI for the clinic (Next.js 16, App Router). It talks to the FastAPI backend; the shop
(products, orders) is covered too but is not part of the clinical flow below.

```
npm run dev      # uses .env.development.local (API at http://localhost:8000)
npm run build
npm run lint
```

Sign-in is Supabase Auth; every API call sends `Authorization: Bearer <access token>` from the server
(tokens never reach client components). `GET /me` supplies the roles. The app lives at the site root
(`/`, `/cases`, `/calendar` …); old `/admin/...` links redirect.

## Roles
| Role | Does |
|---|---|
| `coordinator` (**Selves and Spaces Coordinator**) | leads, triage, cases + moving a case to its next step, assignments, scheduling. No clinical content, no billing. |
| `specialist`, `fellow` (**Specialist**, **Fellow**) | therapy only: own clients' sessions and notes, assessments they handle, therapy invoices, own calendar. No consultations or prescriptions. |
| `consultant` (**Selves and Spaces Consultant**) | everything a specialist does, plus consultations with prescriptions. Assessments are billed under a consultant (or the admin). |
| `admin` (**Selves and Spaces Admin**) | everything, plus services, revenue report, audit log, staff. |

An **assessment** collects no clinical data: it is a booked session with a *handler* (any clinician or the admin), paid on an invoice issued under the case's *assessment coordinator* (a consultant or the admin), with a completed count ("2 of 4 done"). The flow: the consultation's consultant is cleared from the case when it completes; confirming an assessment recommendation names the coordinator; the assessment invoice (issued under the coordinator) can only be created once one is set; when it is paid, each session is booked by picking its handler first (shown with their next free time, and assigned to the client by the booking), then a slot. A service's **buffer** (Settings → Services, default 15 min) is kept free before and after bookings when the calendar offers slots of the service's duration.

`src/lib/access.js` is the single map of role → area; the sidebar, page guards (`requireArea`) and Server
Actions (`hasRole`) all read it. The server stays the authority.

## The flow
`CALL → LEAD → Triage (POST /cases) → mark the step paid → book (calendar) → consultation → recommendation → coordinator confirms → mark paid → book assessment | therapy → … → close`

Every step (consultation, assessment, therapy) is paid or waived **by hand** on the case before it can be booked; therapy is a package of N sessions. One client can't be in two places at once, but different therapists can share an hour for different clients.

| Step | Where |
|---|---|
| Leads, status, search | `/leads` |
| Triage (lead → client + case) | lead page → **Triage** (disabled for disqualified / converted) |
| Case hub, stage tracker, queue, confirm / decline | `/cases`, `/cases/[id]` |
| Assign a therapist | case page and client page |
| Payment per step, package size, close case | case page → Payment, **Close case** (closing cancels booked appointments) |
| Book (needs an open, paid case) | `/calendar` (slot picker hides the client's busy times; `?book=1&contact=&case=` prefill) |
| Consultation / assessment → recommended next step | the record booking creates (client page tabs) → **Complete and recommend** |
| Assessment, therapy sessions, notes (append-only) | client page tabs |
| Invoices from completed records | `/invoices`, `/invoices/new?contact=&consultation=` |

Error handling (`src/lib/api/errors.js`): 403 "no access", 404 "not found" (also "not yours" for therapists),
409 shows the message and refetches, 422 maps to form fields, 502 generic retry. No optimistic UI; no
clinical data in browser storage.

`src/lib/api/enums.js` mirrors the status enums in `/openapi.json`. There is no generated client: the app is
plain JavaScript and the services in `src/lib/services` map each response by hand.

## Lists and record pages
Every list is a full-width table (`src/components/ui/DataTable.jsx`): search, a Filter button, sortable
columns, row checkboxes, CSV export (not on clinical tables) and paging. Search, filter, sort and page live in
the URL, so Back from a record returns to the same view. A row opens its own page:
`/leads/[id]`, `/cases/[id]`, `/clients/[id]`, `/orders/[id]`, `/invoices/[id]`, `/products/[id]`,
`/calendar/appointments/[id]`, and for clinical records `/clients/[id]/[consultations|assessments|sessions]/[recordId]`
(new ones at `.../new`). Old links such as `/clients/{id}?tab=consultations&case=&new=1` and
`/clients/{id}?appointment=` redirect to the new record page. Short dialogs stay as dialogs: new appointment,
triage, "complete and recommend", confirmations and the settings tables.

## Onboarding tutorial
First time someone opens the app, a short spotlight tour starts by itself; its steps follow the screens that
person's role can open (`src/lib/tour.js`). The **Tutorial** switch in the sidebar, directly above Sign Out,
shows On until the tour is finished or skipped, then turns Off. Switching it On again replays the tour.
The state is saved per person as `user_metadata.tutorial_done` and read from the verified token claims
(`getSessionState`), so it follows them across browsers. Code: `src/components/tutorial/*`,
`src/lib/actions/tutorialActions.js`.

## Admin dashboard and reports
- **Overview:** business KPIs for a date range (invoiced, collected, outstanding and overdue, shop revenue, leads, clients, tasks) plus a 12-month revenue trend. **Orders** holds the shop numbers and recent orders, **CRM** the clinic activity, open tasks and therapist table.
- **Reports** (admin only, `/?tab=reports&report=...`, each with a date range of up to 366 days and CSV export): therapist revenue, revenue summary, invoices and ageing, leads, clients, appointments (no-show and cancellation rates), cases, tasks. Served by `GET /admin/reports/*` and `GET /dashboard/admin`.

## Backend rules the UI mirrors (the API has the last word)
- Invoices have no online payment: staff email the PDF and record payment by hand (Mark paid / Waive). Razorpay is for shop orders only.
- A session can be marked completed only after it has a note (409 "add a session note before completing the session").
- Assessment services are one unit; a case has an `assessment_count` (default 3, 1-20) plus a final review. `PATCH /cases/{id}/assessment-plan` edits it until the review is booked.
- Prescriptions (`/consultations/{id}/prescriptions`) are admin and consultant only; frequency like `1-0-0-1`, 1-365 days, before/after/with food.
- Tasks (`/tasks`): everyone sees tasks they created or are assigned; only the admin can assign to someone else; an assignee who isn't the creator can only change status.
- `POST /appointments` needs `case_id`; 409 "Payment is pending", "can't be booked while the case is at …", "already has a … booked", "All paid therapy sessions are booked".
- A client double booking is 409; booking creates the scheduled record, so records on a case are never created by hand (409 "Book an appointment instead").
- A declined recommendation can be revised by the therapist.

## Differences from the brief, and what the schema doesn't provide
- **`GET /staff` is admin-only**, so coordinators can't list staff; case pages show the coordinator only as
  "You / Another coordinator / Unassigned".
- **Cases have no client name**, so lists resolve it from `GET /contacts` (the API's name for clients) (a therapist only receives their own
  clients, so unresolved rows fall back to a short id).
- **Dashboard lists** (`todays_appointments`, `upcoming_*`) are untyped objects; the UI reads only known keys.
- **No "already billed" flag** on clinical records; a billed record is only discovered on save (409).
- **Invoice `status` is a plain string** in the schema, so its values are listed from the backend docs.
- **Clients (`/contacts`) `status` filter** only accepts active|inactive, so On hold / Discharged filter client-side.
- **`/calendar`** is limited to 62 days; the client page loads appointments in 60-day windows.
- Revising a session note by a different person copies the previous author's `private_notes` on the backend
  (`revise_note`) — report to the backend owner.
