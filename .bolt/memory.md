# Project memory

## Product intent & audience

- Order-management app (Vite + React) on Firebase, with two dashboard roles: **admin/agency** and **worker**.
- Core flows: creating/editing orders with multiple down payments (DPs), order validation, and payroll ("gajian") processing by admin/agency.

## Brand personality & voice

- Not yet established; UI copy is in Indonesian (e.g., "Payroll (Gajian)", "Proses").

## Visual design & UX direction

- Dashboard-style layout with tabs (e.g., Payroll as a separate tab in agency dashboard) and an order management table per role.
- Order table uses filters (date, week 1–5 combined with month/year) and a Payroll status column (Pending/Done).
- Pie chart patterns to keep: filter out zero-value entries, show percentage labels + legend below, and an empty state ("No data") when the selected period has no data — avoid zero values breaking the chart.
- Edit action for locked (validated) orders renders as a disabled lock icon to signal read-only state.

## Decisions, constraints & rationale

- Each DP stores its own **date and time** fields (form add + edit modal + detail).
- Orders with `validationStatus: "Valid"` are **edit-locked for workers** (edit button disabled); admin/agency retain edit rights.
- Order management tables (agency and worker) support **exact-date filter** and **weekly filter (week 1–5)**, combinable with month/year filters.
- Payroll feature (agency only): lists orders with status **Success** AND validation **Valid** only; multi-select (incl. Select All) auto-sums selected amounts; "Process Payroll" marks orders as paid.
- Payroll status column: **Pending** (not paid) / **Done** (paid); legacy orders without the field default to Pending — no migration needed.
- Payroll changes write directly to Firebase.

## Open questions & assumptions

- Exact week boundaries for the weekly filter (assumed weeks 1–5 within a month) — may need clarification.
- Whether payroll should track per-recipient (worker vs agency split) or just a global paid flag — currently a per-order paid status.
- Shell kills commands after ~1s; run typechecks/builds in background.