# ToronTronics demo: setup, sources and walkthrough

A second demo company on the `solinst-multi-factory` branch, beside the Solinst one. It shows the ERP
arranged for a contract electronics manufacturer: boards, harnesses, box builds, repair and testing.

## What is real and what is sample data

| From torontronics.com (read 30 December 2026) | Invented for the demo |
|---|---|
| Name and address: 110 Ironside Crescent Unit 20, Scarborough, ON M1X 1M2 | Customers and suppliers, all marked "(sample)" |
| Phone numbers 416 414 6204 and 416 291 1117 | Prices, costs, SKUs and quantities |
| The seven services below | Bills of material, routings, production lines and equipment |
| Wording of the knowledge-base articles, each linked to its page | Employees, orders, invoices, quality records, demand history |

The website names no customers and shows no prices, part numbers, suppliers, opening hours or industries.
It shows ISO 9001:2015, IPC and SMTA logos without certificate details, so the demo makes no certification claim.
Ask ToronTronics for a customer list, a price list and two or three typical bills of material to replace the samples.

## How the seven services map to the ERP

| Service on the website | Product in the ERP | Made on |
|---|---|---|
| PCB Assembly & Production | `TT-PCBA-LF` lead-free, `TT-PCBA-PB` leaded | SMT Line |
| SMT & Thru-Hole Assembly | `TT-SMT-THT` (serial number per board) | Thru-Hole & Mixed Assembly |
| PCB Repair & Rework | `TT-REPAIR` | Test, Repair & Rework |
| Cable & Wire Harness Assembly | `TT-HARNESS` | Cable & Harness Bench |
| Box Build PCB Assembly Services | `TT-BOXBUILD` (serial number per unit, uses an in-house board) | Box Build |
| Prototype, low-medium volume PCB Assembly Services | `TT-PROTO` | Prototype Cell |
| Testing | `TT-TESTING` | Test, Repair & Rework |

Repair and testing are services. The ERP sells and schedules products, so each is set up as a product with its own
consumables and labour steps, and completed jobs appear as stock until they are shipped.

## Create it

In the shell of the Solinst demo service (not the production service):

    sh generate_torontronics_demo.sh

It adds one company to that service's own schema, prints a password once, and stops if the company already exists.
Sign in as `admin@torontronicsdemo`. The same password works for `victor.production`, `sam.store`, `priya.sales`,
`omar.finance` and `lena.quality`, each followed by `@torontronicsdemo`.

## Walkthrough (about 20 minutes)

After signing in, accept the Non-Disclosure Agreement page to reach the menus.

| # | Go to | Show |
|---|---|---|
| 1 | Factories | One site at the Scarborough address, with stock value and items running low. |
| 2 | Inventory and recipes | The seven services as products. Open Box Build to see the board made in-house and its material list. |
| 3 | Intelligence, RFQ to quotation | Load the "Quick-turn prototype and harness" email, click **Draft quotation**, choose a customer, then **Create order for approval**. |
| 4 | Production | The 24-hour prototype job, and a 2,400-board run. |
| 5 | Business Suite, Insights | The capacity check shows that the 2,400-board run will miss its date. MRP lists what to buy for open orders. |
| 6 | Intelligence, Can we promise it? | Pick Box Build, enter `10`, click **Check**. |
| 7 | Fulfilment | A box build order that was picked, packed, dispatched and invoiced. |
| 8 | Instruments, Calibration due | The shop's own test equipment: one overdue, one due soon, one failed. |
| 9 | Business Suite registers | A soldering defect (NCR), its corrective action, a returned harness, and the sales pipeline. |
| 10 | Accounting | Bills, invoices, payments and journals from the same transactions. |
| 11 | Business Suite, Knowledge base | The website's service descriptions, each with a link to its page. |

## Limits

- The login page is shared by all demos and still says "purpose-built for refreshment beverage manufacturing".
- The factory card counts the shop's six pieces of test equipment as "instruments built".
- Amounts are in the system's base currency display ("$"). The CAD reporting rate is a sample value.
- Screens built for Solinst, such as Cloud billing and field monitoring, are still in the menu but hold no
  ToronTronics data. The Eureka sonde configurator is hidden for this company.
- The seven services are set up from their website descriptions, not from ToronTronics' real processes.
