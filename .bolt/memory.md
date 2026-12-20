# Project memory

## Product intent & audience

- Order-management app (Vite + React) on Firebase, with two dashboard roles: **admin/agency** and **worker**.
- Core flows: creating/editing orders with multiple down payments (DPs), order validation, and payroll ("gajian") processing by admin/agency.
- Worker dashboard is **read-only** (view/filter/detail/download PDF only); no CRUD — add/edit/delete are admin/agency only.

## Brand personality & voice

- Not yet established; UI copy is in Indonesian (e.g., "Payroll (Gajian)", "Proses").

## Visual design & UX direction

- Dashboard-style layout with tabs (Payroll as a separate tab in agency dashboard) and an order management table per role.
- Order table filters: date, week 1–5 + month/year, plus **status** (Proses/Success), **validation** (Valid/Non Valid/Pending), and **payroll** (Pending/Done) dropdowns; Payroll tab adds a **worker** dropdown filter.
- **Pagination in order management**: 30 orders per page; page navigation (Prev / numbers / Next) with "Showing X–Y of Z" indicator appears only when exceeding 30. All filters apply; changing filters resets to page 1.
- Payroll has **period filters: Weekly / Monthly / Yearly** (week 1–5, month, year depending on period type); totals respond to active period + worker filters.
- Payroll totals shown in summary card(s) with count of paid orders.
- Pie chart patterns to keep: filter out zero-value entries, percentage labels + legend below, "No data" empty state per period — avoid zero values breaking the chart.
- Edit action for locked (validated) orders renders as a disabled lock icon to signal read-only state.

## Decisions, constraints & rationale

- Each DP has **required date and time** fields; orders cannot be saved (add or edit) if any DP date/time is empty — validation applies to added DPs during edit too.
- DP date/time is displayed in the order table (under each DP amount) and in the Order Details popup.
- Orders with `validationStatus: "Valid"` are **edit-locked for workers**; admin/agency retain edit rights.
- Payroll feature (agency only): lists orders with status **Success** AND validation **Valid**; multi-select (incl. Select All) auto-sums amounts; "Process Payroll" marks orders paid. Select All / header checkboxes respect the active worker filter.
- Payroll **total sums only orders with payroll status Done**, respecting active period and worker filters.
- Payroll status column: **Pending** / **Done**; legacy orders without the field default to Pending — no migration needed.
- Payroll changes write directly to Firebase.

## Open questions & assumptions

- Exact week boundaries for the weekly filter (assumed weeks 1–5 within a month) — may need clarification.
- Whether payroll should track per-recipient (worker vs agency split) or just a global paid flag — currently a per-order paid status.
- Shell kills commands after ~1s; run typechecks/builds in background.
- Known pre-existing build warnings: unused variables (not regressions).