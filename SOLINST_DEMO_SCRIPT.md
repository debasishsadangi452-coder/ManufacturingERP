# Solinst multi-factory demo: script and comparison

Allow 45 minutes for the walkthrough and 5 minutes for setup. All names, prices, people and readings are invented demo data.

## Before you start (5 minutes)
1. On the Solinst Railway service, run `python manage.py seed_solinst_suite` if the sample RFQs, candidates, or quality actions are missing. The command is safe to repeat.
2. Open `/login` and sign in as `admin@solinstdemo` with the password used when the demo company was created. Accept the NDA if prompted.
3. Sign in as `victor.production@solinstdemo` in a separate browser profile for the factory-restricted portion.
4. Open Factories, Instruments, Intelligence, Business Suite, HR & People, and the chatbot. Start with **All factories** selected.

## The story in one line
"One administrator runs six factories in one system, and every number from the shop floor to the executive summary comes from the same data."

## Switching factories (admin)
At the top of every page the admin sees a **Factory** bar. Pick one factory (for example `GTN-LL`) and the pages narrow
to it: stock, transfers, instruments, calibration due, line load, fixed assets, quality actions, headcount and the chat
answers. Pick **All factories** to go back. Orders, MRP, supplier risk and finance stay company-wide on purpose.
The Factories page always lists all six so you can switch and manage them.

## Script

| # | Minutes | Show | Where to go | Say | Click |
|---|---|---|---|---|---|
| 1 | 3 | **Factories** | `/factories` (sidebar: Factories) | Six sites, three legal entities, one login. The admin sees all; a plant user sees only their site. | Pick `GTN-LL` in the Factory bar, go to Instruments, and show the filtered list. Switch to the restricted browser profile to show its single factory. Return to the admin profile and select **All factories**. |
| 2 | 2 | **Admin controls factories** | `/factories`: Add factory form; Edit and Close on each card; Closed factories card at the bottom | The admin can add, rename, close and reopen a factory from the panel. A new factory gets its warehouses and line automatically. | Open the Add factory and Edit forms. Use a rehearsal factory to show Close and Reopen. An open transfer blocks closure. |
| 3 | 3 | **Stock moves between factories** | `/factories` → Transfers between sites, then `/business` → Insights → Intercompany transfers | Components and finished goods move site to site with a request, send and receive trail. Moves between different entities get a transfer price of cost plus 15%. | Show the `AUS-EU` → `KIT-SV` received transfer, then show the corresponding intercompany value in Insights. |
| 4 | 4 | **Instruments: traceability and recall** | `/instruments` (sidebar: Instruments), tab Serialised instruments, search box | Search serial `LL5-M10-260006`. We see where it was built, firmware, component batch, calibration, and every other unit from that batch. | Open the serial; read "Recall scope". |
| 5 | 3 | **Field monitoring** | `/instruments`: open a serial, Field monitoring section | Loggers `...260001`, `...260002`, `...260003` show a normal, a spike and a stuck sensor. The system flags the faults and projects the level. | Open each; click **Printable report**. |
| 6 | 3 | **Intelligence: quote to order** | `/intelligence` (sidebar: Intelligence), tab Configure & quote; the order then appears on `/sales` | Configure a sonde with sensors and cable, the system rejects invalid combinations, prices it, and creates a sales order waiting for approval. | Configure & quote, pick customer, **Create order for approval**. |
| 7 | 2 | **RFQ from email** | `/intelligence`, tab RFQ to quotation; the inbox is also at `/orders-from-email` | Load an inbound RFQ email, match lines to products, draft the quotation, raise the order. | Select the Boreal Consulting email under **Load from an inbound email**, click **Draft quotation**, choose a customer, and click **Create order for approval**. |
| 8 | 2 | **Can we promise it?** | `/intelligence`, tab Can we promise it? | Ask for a quantity. It shows stock by factory, what is in production, and whether we can promise the order. | Select **Levelogger 5 M10**, enter `10`, and click **Check**. |
| 9 | 4 | **Business Suite, Insights** | `/business` (sidebar: Business Suite), tab Insights | One page of what needs action: orders stock cannot cover, MRP (what to buy or make), line load, material risk, margin by entity, intercompany, fixed assets, open quality actions. | Click **Raise a draft requisition for the MRP purchases**. Purchasing still requires approval. |
| 10 | 2 | **HR & People** | `/people` (sidebar: HR & People), Recruitment register; employees are at `/workforce` | Hiring a candidate creates the employee and onboarding tasks. Leave, training, safety, payroll are on the Workforce page. | Change Daniel Brooks from Offer to Hired, then show the new tasks under Onboarding. |
| 11 | 2 | **Chatbot** | The chat assistant, opened from any page | Plain questions, answered from live data, and role-checked. | Ask “which calibrations are overdue”, “can we promise 10 Levelogger 5 M10”, “run mrp”, “margin by entity”, and “open ncrs”. In the restricted browser profile, ask “margin by entity” to show the access check. |

Close with the executive summary (`/intelligence`, first tab) and ask what they want to see next.


## Extended customer workflows (15 minutes)

Prepare these examples in the isolated Solinst demo service with `python manage.py migrate` and
`python manage.py seed_solinst_workflows`. The seed command is repeatable and adds an illustrative UK
entity/site, a Levelogger work order and serials, subscription plans, calibration readings, configured demo
exchange and tax rates, and a sourced guide answer.

| # | Workflow | Where and action |
|---|---|---|
| 12 | Entity and currency control tower | In Intelligence, open Executive. Filter to Solinst UK, change the reporting currency to GBP, and review invoiced sales, inventory by entity, due calibration and demand/changeover suggestions. |
| 13 | Eureka CPQ quote | In Intelligence, Configure & quote. Select the Manta+ model, 150 m cable, Fluorometer and LevelSender. Save and print the quote; create the hardware order for approval. The Cloud offer remains a quote line until a serial is activated in billing. |
| 14 | Warehouse routing | In Fulfilment, open the Pacific Basin routing demo order. Compare split warehouses, select the single warehouse option, simulate a site stockout, then create pick lists for the recommended source warehouses. Distances are hub-to-destination estimates. |
| 15 | Build, serial and calibration | In Instruments, open Build & calibration. Inspect component lots, select the Levelogger work order and finished lot, record firmware and generate serials. Enter measured/reference readings, sign the calibration and print its internal certificate. |
| 16 | Subscription, invoice and GL | In Business Suite, Cloud billing. Activate a plan for a serial, then prepare the annual invoice. Include the sample delivered hardware order to show equipment, freight, subscription, configured tax, and posted accounting entries together. Review the due-to/due-from intercompany journal. |
| 17 | Service and support | In Instruments, Service portal. Search the serial ending `-8841`, review its lifecycle, log a repair and create a repair quote or warranty replacement. Ask about barometric compensation to show the linked Solinst guide. |

Invoices, subscriptions and calibration certificates are internal demo records. The certificate records results
and a technician's sign-off; it does not claim independent lab accreditation. The manual response is a short
paraphrase linked to the official guide.

## Comparison with Infor (SyteLine / CloudSuite Industrial)

Honest position: this is a working, focused prototype of the core manufacturing flow. Infor is a mature suite with decades of depth. Do not claim equivalence.

| Area | Infor | This demo | Gap to be honest about |
|---|---|---|---|
| Multi-site, multi-entity | Yes, full | Yes: six sites, entities, transfer price, margin by entity | No consolidation accounting or eliminations |
| MRP | Full, with planning rules | Net requirements through the multi-level BOM, draft requisition | One unit per item, work in progress not counted, no planning calendars |
| Capacity and scheduling | Finite scheduling (APS) | Capacity check per line, flags late orders | Not a scheduler |
| Available to promise | Yes | Yes, per factory plus open production | No allocation to customers |
| Serial, batch, recall | Yes | Yes, with calibration and field monitoring | Built for this use case |
| CPQ | Yes | Configure-and-quote, RFQ to order | Small rule set |
| Financials | Full GL, multi-currency | Existing GL, AP, AR and tax modules; configured reporting conversion for CAD, USD and GBP | GL journals stay in the tenant base currency; no consolidation eliminations |
| Fixed assets | Yes | Straight line only | No residual value or disposal accounting |
| Quality | Full QMS | NCR and CAPA registers, calibration | No inspection plans or SPC |
| HR | Separate Infor HCM | Simple registers plus Workforce | No payroll tax, benefits carriers, learning content |
| Warehouse | Full WMS | Warehouses and transfers | No bins or picking waves |
| MES, PLM, CAD | Yes | No | Not built |
| Analytics and AI | Infor OS, process mining, RPA | Rule-based insights and chat, no LLM | The language model is off because the AI key is out of credits |
| Integration | ION, many connectors | QuickBooks sync exists | No Solinst system connector (needs their credentials) |
| Cost and time to deploy | Large project | Runs on one Railway service | Prototype scale, not load-tested |

**Where this demo is stronger:** quick to deploy, one login across factories, traceability and calibration are built into the same data, the chatbot works without an AI service, and it can be changed quickly.

**Likely questions and plain answers**
- "Is this our data?" No, all of it is invented.
- "Can it replace our ERP?" Not today. It shows the flow; a real rollout needs data migration, finance depth and testing.
- "What does it need from us?" Their product list and BOMs, factory list, customer list, and access to their current system if they want a connector.
- "Is production affected?" No. It runs in its own database schema and branch, separate from the existing production app.

## Do not show
- The `.env` file or any API key.
- The Gemini or AI-assistant free-form answers (the key is out of credits; the rule-based chat is fine).
- Anything on the `main` branch's live app.
