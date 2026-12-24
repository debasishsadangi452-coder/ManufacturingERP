# Solinst multi-factory edition (branch `solinst-multi-factory`)

One company, six factories, one administrator, in its **own Postgres schema** in the same
database as production. The `main` branch and the `public` schema are untouched.

## What is on this branch
| Area | Where |
|---|---|
| Factory layer (Site, per-user site access, inter-site transfers) | `solinst/` |
| Serialised instruments, calibration certificates, field readings | `solinst/models.py` |
| Forecasting, calibration due, recall scope, anomaly detection, configurator, RFQ drafting, executive summary | `solinst/services.py` |
| Schema isolation | `DB_SCHEMA` in `freshfizz_erp/settings.py`, `core/.../ensure_schema.py` |
| Frontend merged from brewmaster-ui (without its unofficial `backend/`) | `brewmaster-ui/frontend` |
| One-service deploy (React build served by Django) | `Dockerfile`, `railway.json` |
| Demo data | `seed_solinst_demo`, `generate_solinst_demo.sh` |

## Mapping to the Venus Global Technology proposal
| Proposal item | Implemented as |
|---|---|
| Multi-entity visibility | Factories page: stock, value, low stock, work orders per site |
| Inventory intelligence | Seasonal forecast vs stock, replenishment advice |
| Serialized traceability | Instruments: build site, firmware, component batch, certificates, recall scope |
| Quality and calibration | Calibration-due list (overdue, due soon, failed) |
| Configure-to-order quoting | Eureka sonde configurator: ports, electrode conflicts, cable length, price |
| RFQ automation | Paste RFQ text, get a draft quotation (needs approval) |
| Distributor intelligence | Sell-through by distributor and region |
| Executive copilot | Executive tab (admin and finance): headline exceptions |
| Predictive monitoring, anomaly detection, reporting | Per-logger trend projection, spike/stuck-sensor detection, summary |

Not built: the SyteLine connector (the proposal runs beside SyteLine; here the ERP is the system of record),
Solinst Cloud ingestion, email and manual retrieval for technical support, supplier lead-time risk scoring beyond
the item lead times. The standard ERP modules (production, procurement, quality, sales, accounting, QuickBooks)
come from the shared codebase.

## HR and business suite (Infor-style coverage, simplified)
Compared with the product areas listed on infor.com/apac. "Simple register" means one list with a few fields and a
status flow (`suite/registry.py`), not a full module.

| Infor area | Here |
|---|---|
| Core HR, payroll, workforce management | Existing Workforce page: employees, shifts, attendance, leave, training, safety, payroll records |
| Talent: recruitment, onboarding, performance, succession | HR & People registers; hiring creates the employee and checklist |
| Compensation, benefits, HR service delivery | HR & People registers; helpdesk is self-service |
| Financials, supply chain, manufacturing, WMS, quality, asset maintenance | Existing ERP pages (Business Suite > All modules) |
| CPQ, demand planning, multi-site | Intelligence and Factories pages |
| CRM, project management, service, PLM, ESG | Simple registers in Business Suite |
| Analytics | Business Suite > Insights |

Not covered: payroll tax calculation, benefits carrier integration, learning content, talent assessments,
AI hiring analytics, labour-forecast scheduling, a full WMS (bins, picking waves), MES machine connection,
full PLM/CAD, and Infor's platform products (OS, RPA, process mining).

Support answers are a keyword search over the knowledge base. The seeded notes are invented examples and must be
replaced with real manuals.

## Isolation guarantees
* `search_path` is set to **only** the app schema, never `public`; Django therefore sees no production table,
  including `django_migrations`.
* `ensure_schema` creates the schema and refuses `public`, `information_schema` and `pg_*`.
* The start command is `ensure_schema && migrate && gunicorn`; it cannot write to `public`.

## Deploying on Railway
1. New service from this repo, branch `solinst-multi-factory` (do not change the production service).
2. Set `DATABASE_URL` to the Postgres reference variable, `DB_SCHEMA` to the isolated demo schema,
   `DJANGO_SECRET_KEY` to a service-specific randomly generated secret of at least 32 bytes, and
   `ALLOWED_HOSTS` to the service domain. New installations default to `solinst`. The existing
   Railway service **ManufacturingERP Copy** uses `solonist`, so retain that value when redeploying it.
   `GEMINI_API_KEY` and `GROQ_API_KEY` are optional for the rule-based walkthrough.
3. Deploy. In the service shell run `sh generate_solinst_demo.sh` once.
4. Log in as `admin@solinstdemo` with the printed password.

Product names, SKUs, prices and the six factory sites are illustrative demo data, not Solinst's real catalogue.

## Order-to-plan additions

| Capability | Where | Notes |
|---|---|---|
| Configured quote or RFQ becomes a sales order | Intelligence page, "Create order for approval" | Order is created as `pending_approval`; a person approves it on the Sales page. A configured sonde becomes a `CFG-` finished good. |
| RFQ from inbound email | Intelligence, RFQ tab, "Load from an inbound email" | Reads the existing `InboundOrderEmail` inbox. |
| Procurement assistant | Business Suite, Insights, "Raise a draft purchase requisition" | Draft only. Nothing is ordered until a person submits and approves it. |
| Capacity check | Insights, "Production line load" | Queued units against units per hour × 8 h; flags a backlog over 5 days or an order that will miss its planned end. |
| Intercompany and entity margin | Insights (admin and finance) | A transfer between sites of different entities records a transfer price (cost + 15 %). |
| Subscription tiers | Subscription register, Insights | Standard and Premium analytics. |
| Printable monitoring report | Instruments, "Printable report" | HTML to print or save as PDF. |
| Chat | Chatbot | Calibration due, factories, "<item> by factory", replenishment, supplier risk, late orders, line capacity, transitions, executive summary, intercompany, entity margins, headcount, troubleshooting. Rule-based, no LLM. |

On an existing deployment, run `python manage.py seed_solinst_suite` in the Solinst service to add the sample RFQs, intercompany transfer, line load, candidates, fixed assets, and quality actions. The command is safe to repeat. The migration `solinst/0002` adds `transfer_price`.

Still not built: a live connector to Solinst's own systems (needs credentials), real manuals (need the content), an LLM over manuals (needs working AI credits), and measured impact targets (need baselines).

## Infor parity review (SyteLine-style capabilities)

| Infor capability | Status |
|---|---|
| Multi-site, multi-entity, intercompany | Built: six sites, entities, transfer price, margin by entity |
| MRP (net requirements, multi-level BOM) | Built, simplified: open orders and reorder points less stock and open POs; one unit per item; WIP not counted; draft requisition from the result |
| Available to promise | Built: per factory on hand plus open production |
| Capacity check | Built: per line, one shift |
| Inventory ABC analysis | Built (by stock value) |
| Fixed assets and depreciation | Built: straight line, no residual value, no disposals accounting |
| Quality: NCR and CAPA | Built as registers with status flow and overdue flags |
| Serial and lot traceability, recall scope | Built |
| CPQ, RFQ to order, approval | Built |
| Financials (GL, AP, AR, bank, tax) | Existing accounting, procurement and sales modules |
| Not built | Multi-currency and exchange rates, finite-capacity scheduling (APS), warehouse bins and picking waves, MES machine data, PLM/CAD, Infor OS/ION connectors |

## Factory selector (admin)

An admin sees a **Factory** bar at the top of every page. Choose one factory and the pages narrow to it; choose
**All factories** to remove the filter. The choice is remembered in the browser.

The Operations Dashboard uses the selected factory for SKU count, work orders, low-stock alerts, and inventory.
Its financial charts cover the whole company.

How it works: the browser sends the chosen factory id in the `X-Factory` header. `solinst/auth.py` reads it after
login and only for admins; it can narrow what is shown and never widens access. A closed, unknown or non-numeric id
is ignored. Non-admins are never affected (they stay limited by their `SiteAccess` rows).

| Narrowed to the chosen factory | Stays company-wide |
|---|---|
| Factory overview and stock, transfers, instruments, calibration due, available to promise | Sales orders, MRP, supplier and material risk, late-order check |
| Line load, fixed assets, NCR and CAPA, ABC analysis, headcount, executive summary, register lists | Margins, cash flow, entity margins, intercompany, subscriptions, demand forecast |
| Chat answers for the same items | |

Why company-wide: orders, purchase orders and reorder points belong to the company, not to one factory, so a
per-factory version would be misleading.

The **Factories** page always lists every factory (so the admin can add, edit, close and switch). Choosing a
factory there takes effect on the other pages. Stock transfers can still name any two factories while one is chosen.
