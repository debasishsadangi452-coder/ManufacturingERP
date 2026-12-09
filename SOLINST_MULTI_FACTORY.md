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

## Isolation guarantees
* `search_path` is set to **only** the app schema, never `public`; Django therefore sees no production table,
  including `django_migrations`.
* `ensure_schema` creates the schema and refuses `public`, `information_schema` and `pg_*`.
* The start command is `ensure_schema && migrate && gunicorn`; it cannot write to `public`.

## Deploying on Railway
1. New service from this repo, branch `solinst-multi-factory` (do not change the production service).
2. Variables: `DATABASE_URL` (the same database, reference variable), `DB_SCHEMA=solinst`,
   `SECRET_KEY`, `ALLOWED_HOSTS=<the new service domain>`, optional `GEMINI_API_KEY` / `GROQ_API_KEY`.
3. Deploy. In the service shell run `sh generate_solinst_demo.sh` once.
4. Log in as `admin@solinstdemo` with the printed password.

Product names, SKUs, prices and the six factory sites are illustrative demo data, not Solinst's real catalogue.
