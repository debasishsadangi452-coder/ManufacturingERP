# Solinst multi-factory demo: script and comparison

Time: about 25 minutes. All names, prices, people and readings are invented demo data (nothing is Solinst's real data).

## Before you start (5 minutes)
1. Open the deployed site (your Railway address, login page at `/login`) and log in as `admin@solinstdemo` (password is the `SOLINST_PASSWORD` you set at deploy).
2. Run `python manage.py seed_solinst_suite` once if the deployment is older than today. It is safe to repeat.
3. Open these tabs ready: Factories, Instruments, Intelligence, Business Suite, HR & People, the chatbot.
4. Have a second login ready for a factory-restricted user (for example `victor.production@solinstdemo`) to show roles.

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
| 1 | 3 | **Factories** | `/factories` (sidebar: Factories) | Six sites, three legal entities, one login. The admin sees all; a plant user sees only their site. | Overview cards. Use the Factory bar to pick one site, then go to Instruments to show it narrowed. Then sign in as the restricted user. |
| 2 | 2 | **Admin controls factories** | `/factories`: Add factory form; Edit and Close on each card; Closed factories card at the bottom | The admin can add, rename, close and reopen a factory from the panel. A new factory gets its warehouses and line automatically. | Add factory form, Edit, Close (note it refuses while transfers are open). |
| 3 | 3 | **Stock moves between factories** | `/factories`: transfers section | Components and finished goods move site to site with a request, send and receive trail. Moves between different entities get a transfer price (cost + 15%). | Transfers list; open the intercompany one. |
| 4 | 4 | **Instruments: traceability and recall** | `/instruments` (sidebar: Instruments), tab Serialised instruments, search box | Search serial `LL5-M10-260006`. We see where it was built, firmware, component batch, calibration, and every other unit from that batch. | Open the serial; read "Recall scope". |
| 5 | 3 | **Field monitoring** | `/instruments`: open a serial, Field monitoring section | Loggers `...260001`, `...260002`, `...260003` show a normal, a spike and a stuck sensor. The system flags the faults and projects the level. | Open each; click **Printable report**. |
| 6 | 3 | **Intelligence: quote to order** | `/intelligence` (sidebar: Intelligence), tab Configure & quote; the order then appears on `/sales` | Configure a sonde with sensors and cable, the system rejects invalid combinations, prices it, and creates a sales order waiting for approval. | Configure & quote, pick customer, **Create order for approval**. |
| 7 | 2 | **RFQ from email** | `/intelligence`, tab RFQ to quotation; the inbox is also at `/orders-from-email` | Load an inbound RFQ email, match lines to products, draft the quotation, raise the order. | RFQ tab, "Load from an inbound email". |
| 8 | 2 | **Can we promise it?** | `/intelligence`, tab Can we promise it? | Ask for a quantity. It shows stock by factory, what is in production, and a yes or "after production". | Intelligence, ATP tab. |
| 9 | 4 | **Business Suite, Insights** | `/business` (sidebar: Business Suite), tab Insights | One page of what needs action: orders stock cannot cover, MRP (what to buy or make), line load, material risk, margin by entity, intercompany, fixed assets, open quality actions. | Insights; press **Raise a draft requisition**. Point out nothing is ordered until a person approves. |
| 10 | 2 | **HR & People** | `/people` (sidebar: HR & People), Candidates register; employees are at `/workforce` | Hiring a candidate creates the employee and onboarding tasks. Leave, training, safety, payroll are on the Workforce page. | Move a candidate to Hired. |
| 11 | 2 | **Chatbot** | The chat assistant, opened from any page | Plain questions, answered from live data, and role-checked. | Ask: "which calibrations are overdue", "can we promise 10 <product>", "run mrp", "margin by entity", "open ncrs". Then ask a finance question as the restricted user to show it is refused. |

Close with the executive summary (`/intelligence`, first tab) and ask what they want to see next.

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
| Financials | Full GL, multi-currency | Existing accounting, AP, AR, tax modules | **No multi-currency** |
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
