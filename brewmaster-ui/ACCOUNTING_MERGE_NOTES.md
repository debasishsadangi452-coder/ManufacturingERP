# Accounting Branches Merge — Frontend (brewmaster-ui)

**Date:** 2026-09-24
**Target:** `main`
**Rollback point:** local tag `pre-accounting-merge` (commit `csd4955856`)

## What was merged
fhfhf
The accounting feature branches form a linear stack. The,n ky were merged into `main` one at a time, in order, with `- -no-ff`:

| # | Branch | Merge commit | Adds |
|---|--------|--------------|------|
| 1 | `feature/accounting-01-foundation` | `c0e669e` | `pages/Accounting.tsx` (chart of accountsdfsdfsdfsdfss, fiscal years, periods), `/accounting` route, sidebar entry, API client functions |
| 2 | `feature/accounting-02-erp-context` | `7af3d8b` | ERP Context tab, telemetry, integration contracts | ngfjhgfvjfvjhvjn
| 3 | `feature/accounting-08-double-entry` | `9959ea6` | Journal Entries UI with double-entry validation |
| 4 | `feature/accounting-09-general-ledger` | `3d72236` | General Ledger UI, account statement, running balance |
| 5 | `feature/accounting-10-accounts-receivable` | `747e66e` | AR subledger UI, aging breakdown, statement modal |  
| 6 | `feature/accounting-11-accounts-payable` | `5d70cfe` | AP tab, KPI cards, payment/bill modals |
| 7 | `feature/accounting-12-sales-to-accounting` | `4a046cf` | Sales-to-Accounting UI: preview, post and reversal modals |

There were no merge conflicts. `App.tsx` and `.gitignore` were changed on both sides and git merged them automatically. `main`'s `useLiveSync` wiring in `App.tsx` is kept.

## Changes to existing files

| File | Change | Impact on existing behavior |
|------|--------|-----------------------------|
| `frontend/src/App.tsx` | Imports `Accounting`; adds the `/accounting` route (roles: admin, finance) | None. It is a new route only. |
| `frontend/src/components/layout/Sidebar.tsx` | Adds an "Accounting" nav item (admin, finance) | New menu entry only. |
| `frontend/src/lib/api.ts` | Appends about 228 lines of `/api/accounting/*` client functions | Additive. No existing exports are changed or removed. |
| `frontend/vite.config.ts` | Adds a dev-server proxy `/api` → `http://127.0.0.1:8000` | Affects `npm run dev` only. Production builds are not affected. |
| `.gitignore` | Ignores `.env` and `.env.*` (keeps `.env.example`) | Git hygiene only. No tracked env files are affected. |
| `.env.example` | Fixes the malformed line to `VITE_API_URL=http://127.0.0.1:8000` | Example file only. Production `VITE_API_URL` in Vercel is untouched. |
| `package.json` (repo root, new) | Convenience scripts that delegate to `frontend/` | `vercel.json` has explicit `buildCommand`/`installCommand`, so the Vercel build is unchanged. |

## Verification performed

- `tsc --noEmit`: **correction.** An earlier version of these notes said the merged files had no type errors. That was wrong: the check output had been truncated. The merged `Accounting.tsx` had 2 errors. One was a missing `AlertTriangle` import, which would crash the Accounts Payable tab at runtime. The other was a missing `MainLayout` title. Both are fixed in the follow-up below. `main` still has 12 other type errors in `Finance.tsx`, `Inventory.tsx`, `Settings.tsx`, `OrdersFromEmail.tsx` and `workforce/TrainingSafetyTab.tsx`. They were there before this merge and are untouched. `vite build` does not type-check, so they do not fail the build, but some are missing imports that can crash at runtime.
- `npm run build` (the command Vercel uses): **passes.** The main JS chunk is about 2.19 MB, and the existing "chunk > 500 kB" warning remains. Code-splitting `Accounting.tsx` with `React.lazy` would be a good follow-up.

## Deployment notes

- Deploy the backend (ManufacturingERP) **first or together with this**. The Accounting page calls `/api/accounting/*`, which only exists after the backend merge. The rest of the app does not depend on these endpoints.
- No new npm dependencies or environment variables are needed.
- To roll back: `git reset --hard pre-accounting-merge`.

## Not included

- `seo/crawlable-landing-pages` is not an accounting branch, so it was left out.
- The `.gitignore` line `lerna-debug.log*x` came from a recent `main` commit (`4955856`) and looks like a typo. It was left as-is.

## Follow-up: Automatic GL posting UI + fixes

| File | Change |
|---|---|
| `frontend/src/pages/Accounting.tsx` | New **Automatic GL Posting** card on the Accounting Settings tab: on/off switch, the event → debit/credit rules, a recent activity log (posted/skipped/failed with the journal entry number), and Retry / Retry all failed buttons |
| `frontend/src/pages/Accounting.tsx` | Fix: import `AlertTriangle`, which the Accounts Payable tab uses (it previously crashed that tab at runtime) |
| `frontend/src/pages/Accounting.tsx` | Fix: pass `title`/`subtitle` to `MainLayout`, so the page header is no longer blank |
| `frontend/src/lib/api.ts` | `getAutoPostingLogs`, `retryAutoPosting`, `retryFailedAutoPostings` |

This needs the backend follow-up (`/api/accounting/auto-posting/`). `npm run build` passes.

## Follow-up: Fiscal year lifecycle UI

- The Fiscal Years tab now works like this:
  - While a year is open, the tab shows **Current year: FY 2026** instead of "New Fiscal Year".
  - On the open year, **End Year** asks for confirmation, then closes the year.
  - Once the year is closed, a **Start FY 2027** button appears.
  - **Reopen** only shows when no other year is open.
  - Backend errors now appear in the toast messages.
- `lib/api.ts`: `startNextFiscalYear`.

## Follow-up: Add Client in Sales

- `pages/Sales.tsx`:
  - The **Client Registry** tab has an **Add Client** button and an empty state.
  - The New Sales Order form has a **+ New client** shortcut. A client created there is selected in the order automatically.
  - The form has name (required), email, phone, payment terms and address. It uses the existing `createCustomer` API, which previously had no UI.

## Follow-up: Vendor assignment (Procurement) and Price List (Sales)

- `pages/Procurement.tsx`, **Catalog** tab:
  - A new **Vendors** column shows each ingredient's suppliers with their price.
  - **+ Assign vendor** opens a form for vendor, unit price (pre-filled from the catalogue cost), minimum order quantity and lead time.
  - Clicking a vendor edits that entry, and × removes it.
  - Choosing a vendor that already supplies the ingredient edits the existing entry instead of creating a duplicate.
- `pages/Sales.tsx`, new **Price List** tab:
  - Lists every finished good with its standard cost, selling price and margin.
  - Prices are edited inline (Enter saves, Esc cancels). Items without a price are marked "Not set".
- `lib/api.ts`: `getPriceList`, `updateSellingPrice`. The vendor-price client functions already existed and are now used.
- Invoices already generated keep their prices. Any invoice generated after a price change uses the new price, including invoices for orders placed before the change.

## Follow-up: Scheduled purchase orders UI

- `components/procurement/ScheduledOrdersPanel.tsx` (new):
  - Lists schedules with their order date, ingredient, quantity, vendor (or "Best price"), repeat, status and last result.
  - Each schedule can be edited, placed now or cancelled.
  - The **Schedule order** form has ingredient, quantity, date, vendor (optional), repeat and notes.
- The panel appears in two places:
  - **AI Automation → Scheduled Orders.** This replaces the old "Autonomous Orders" placeholder, which was browser-only and never had data. The page's KPI tile now counts active schedules.
  - **Procurement → Scheduled** (new tab), because Store users, who do the purchasing, can't open the AI page.
- Users without procurement rights see a short "available to Store and Admin users" message instead of an error.
- `lib/api.ts`: scheduled-order client functions.

---

# Second merge: Accounting Blueprints #13–#21 (2026-09-26/27)

**Rollback point:** local tag `pre-accounting-merge-2`.

- Merged `feature/accounting-13-purchase-to-accounting`, then `feature/accounting` (#14–#21).
- New Accounting tabs: Purchase-to-Accounting, Inventory-to-Accounting, Manufacturing-to-Accounting, Expenses, Cash & Bank, Payments & Allocations and Tax Layer, plus Journal enhancements and Period Closing. There are new components in `components/accounting/`.
- Conflicts resolved: `Accounting.tsx` (imports and tab loaders) and `api.ts` (fiscal-year functions). All of `main`'s earlier additions are kept: the auto-posting card, fiscal-year lifecycle, the `AlertTriangle` fix and the page title.
- Fixes made while merging:
  - **Fiscal year:** "Reopen" now asks for the reason the backend requires. The "End Year" confirmation explains that every month must be closed first and that a year-end closing entry is generated.
  - **Manufacturing-to-Accounting (branch bug):** the preview and post sent `completed_quantity_override`, `labor_cost_override`, `overhead_cost_override` and `transaction_date`, which the backend ignores. All user overrides were therefore silently dropped. It now sends `completed_quantity`, `labor_cost`, `overhead_cost` and `accounting_date`.
  - **Two branch type errors:** a `BankAccount` type that isn't exported, and a `reversal_entry` field missing from the type. Both are fixed. The frontend is back to the 12 old type errors in other pages, and `npm run build` passes.
- The auto-posting rules table notes that production is posted through Manufacturing-to-Accounting.
- `seo/crawlable-landing-pages` is still left out, because it isn't an accounting branch.

---

# Third merge: Accounting Blueprints #26–#27 (2026-09-29)

**Rollback point:** local tag `pre-accounting-merge-3`.

- #22–#25 (Financial Reports and three more) were already merged into `main` on 2026-09-28, outside this session. Only #26 (UI architecture) and #27 (roles and permissions) were new.
- **Backend:**
  - Adds `accounting/ui_architecture.py`, `roles_permissions.py` and `permissions.py`, plus two read-only endpoints for Finance and Admin: `/api/accounting/ui-architecture/` and `/api/accounting/roles-permissions/`.
  - The new permission classes are **not** applied to any existing endpoint, so nobody's access changes.
  - There are no migrations.
  - The one conflict was in `views.py`, where both sides appended a section at the end. Both are kept.
- **Frontend:**
  - Adds `RolesPermissionsTab` and `UIArchitectureTab`. It merged cleanly.
  - Fixed a bug from the #22 merge: `FinancialReportsTab` called `getAccountingPeriods(fyId)` with a bare ID, so the period picker loaded every period rather than the chosen year's. It now passes `{ fiscal_year: fyId }`.
  - The frontend is back to the 12 old type errors, and `npm run build` passes.
- **`seo/crawlable-landing-pages` was not merged, on purpose.** Its only commit (`6e2746a`) is identical (same patch-id) to `d67397e`, which is already on `main`, and `main` has four follow-up commits improving those pages since. Merging would add nothing and would risk the old version overwriting the newer pages during conflict resolution. It is safe to delete on GitHub.

## Follow-up: Base prices always settable from Sales and Procurement

- **Sales → New Sales Order:**
  - Each line shows the product's base selling price and the line total. The form shows the order total at base prices.
  - A product with no price gets an inline **Set base price** field, and a priced product has **Change base price**. Both save to the Price List, so the order and its invoice use the price.
  - Store users see prices but not the edit controls. Every row on the Price List tab is marked "View only" for them.
- **Procurement → New Purchase Order:** when the typed unit price differs from the ingredient's catalogue cost, a **Set $X as base price for …** button saves it as the base price. Ingredients with no base price show a warning.
- **Setup banners:** Sales shows "N finished goods have no base selling price", and Procurement shows "N ingredients have no base price". Each has a **Set up prices** button that opens the Price List or Catalog tab.

## Follow-up: Vendor bill on goods receipt (setting)

- Accounting → Accounting Settings → Automatic GL Posting has a new switch, **Create vendor bill on goods receipt** (on by default).
- The rules table shows "Vendor bill (created on goods receipt)".

## Follow-up: Payment status per purchase order, and paying from Procurement

- `pages/Procurement.tsx`:
  - The **Orders** and **History** tables have a new **Payment** column. Each order shows one of: Not billed, Unpaid · due <date>, Part paid · $X due, Overdue, or Paid <date>.
  - The order details view has a **Billing & payment** section with the bill number, total, paid, balance due, bill and due dates, and last payment date.
  - **Admins** get **Pay** buttons (in the table and in the details view). They open a dialog with amount (defaults to the balance), date, method and reference. After paying, the order refreshes and a toast confirms that Accounting was updated.
  - Other users see the status only, with a note that Admin or Finance makes payments.
- `lib/api.ts`: `payPurchaseOrderBill`.

## Follow-up: Accounting → QuickBooks tab

- New `components/accounting/QuickBooksTab.tsx`, shown as **Accounting → QuickBooks**. It has:
  - connect and disconnect;
  - **Send everything to QuickBooks**;
  - sync status per record type (in the ERP, in QuickBooks, waiting);
  - a table showing how each kind of activity reaches QuickBooks;
  - a list of records that weren't sent, with **Retry all**;
  - **Account mapping**, with auto-map and a QuickBooks account chooser per ERP account;
  - **Import from QuickBooks**;
  - sync history.
- `/accounting?tab=quickbooks` opens the tab. Returning from the QuickBooks connection lands there and then continues to the QuickBooks onboarding wizard, as before.
- **Settings → QuickBooks** now only points to Accounting → QuickBooks.
- `lib/api.ts`: overview, accounts, account-mapping, auto-map and retry functions. `connectQuickBooks` accepts `/accounting`.

---

# Fourth merge: Accounting hub navigation (2026-09-30)

**Rollback point:** local tag `pre-accounting-merge-4`.

- Pulled `origin/main` first. It had one commit (`fadf9d3`, a README wording tweak).
- Merged `feature/accounting` (`758ef31`): the Accounting page now opens on a **hub** of module cards grouped by category. Each module opens as its own page (`?section=<id>`) with a Back button. The chart of accounts gains search and a category filter.
- **Conflicts** (3, all in `Accounting.tsx`) were resolved by keeping both sides:
  - `main`'s fiscal-year and auto-posting constants are kept, and **QuickBooks** is added to the hub as an "Integration" module.
  - The hub's `?section=` state is used. It also accepts the older `?tab=` links (Settings → QuickBooks) and the `?quickbooks=connected` return from the QuickBooks connection.
  - The hub card grid replaces the old tab bar.
- **Fixes made while merging:**
  - A duplicate `AlertTriangle` import (both sides added it).
  - Two type errors from the branch in the Manufacturing module's `mfgOrders?.results` fallback.
  - The frontend is back to the 12 old type errors, and `npm run build` passes.
- **Note:** following the branch's design, the hub has no cards for **ERP Context**, **Database Architecture**, **API Architecture** or **UI Architecture**. Their screens are still in the code but can't be opened.

## Fix: "Send everything to QuickBooks" (production CORS error)

- The backend now runs "Send everything" and "Import" in the background. The QuickBooks tab shows that a job has started, refreshes every 4 seconds while it runs ("Sending… N processed"), disables both buttons until it finishes, and then shows the result. "Retry all" reports how many failed records remain.
- `lib/api.ts`: `syncQuickBooks(type, background)`; the onboarding pages still call it without `background`.
