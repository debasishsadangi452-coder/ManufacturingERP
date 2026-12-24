"""Declarative definition of every register: who sees it, its fields and its
status flow. The API validates against this and the UI builds itself from it."""

HR = ("admin", "hr")
EVERYONE = ("admin", "hr", "sales", "store", "production", "quality", "finance")


def f(name, label, type="text", choices=None, required=False):
    return {"name": name, "label": label, "type": type, "choices": choices, "required": required}


def register(group, label, about, prefix, flow, fields, read, write=None, move=None, self_service=False):
    """flow maps a status to the statuses it may move to; the first key is the start."""
    return {"group": group, "label": label, "about": about, "prefix": prefix, "flow": flow, "fields": fields,
            "read": read, "write": write or read, "move": move or write or read, "self_service": self_service}


def title(label):
    return f("title", label, required=True)


SITE = f("site", "Factory", "site")
EMPLOYEE = f("employee", "Employee", "employee")
PERSON = f("employee", "Employee", "employee", required=True)

REGISTERS = {
    # ------------------------------------------------------------------ HR (Infor HCM, simplified)
    "job_opening": register(
        "hr", "Job openings", "Open positions per factory with budgeted salary.", "JOB",
        {"open": ["on_hold", "filled", "cancelled"], "on_hold": ["open", "cancelled"], "filled": [], "cancelled": []},
        [title("Position"), SITE, f("headcount", "Headcount", "number"),
         f("amount", "Budget salary / year", "number"), f("due", "Needed by", "date")], HR),
    "candidate": register(
        "hr", "Recruitment", "Applicant pipeline. Marking someone Hired creates the employee record.", "CAN",
        {"applied": ["screening", "rejected"], "screening": ["interview", "rejected"],
         "interview": ["offer", "rejected"], "offer": ["hired", "rejected"], "hired": [], "rejected": []},
        [title("Candidate name"), f("position", "Position applied for", required=True), SITE, f("email", "Email"),
         f("source", "Source", "select", ["Website", "Referral", "Agency", "Job board"])], HR),
    "onboarding": register(
        "hr", "Onboarding", "Checklist tasks for new starters.", "ONB",
        {"to_do": ["in_progress", "done"], "in_progress": ["done"], "done": []},
        [title("Task"), EMPLOYEE, SITE, f("due", "Due", "date")], HR),
    "review": register(
        "hr", "Performance reviews", "Goals and ratings.", "REV",
        {"draft": ["submitted"], "submitted": ["acknowledged", "draft"], "acknowledged": []},
        [title("Review period"), PERSON, f("rating", "Rating (1-5)", "select", ["1", "2", "3", "4", "5"]),
         f("goals", "Goals", "textarea"), f("due", "Review date", "date")], HR),
    "succession": register(
        "hr", "Succession plan", "Who can step into critical roles, and how ready they are.", "SUC",
        {"planned": ["developing", "ready"], "developing": ["ready", "planned"], "ready": []},
        [title("Critical role"), f("employee", "Successor", "employee", required=True), SITE,
         f("readiness", "Ready in", "select", ["Now", "1 year", "2+ years"])], HR),
    "compensation": register(
        "hr", "Compensation", "Salary changes awaiting approval.", "CMP",
        {"proposed": ["approved", "rejected"], "approved": [], "rejected": []},
        [title("Reason"), PERSON, f("amount", "New salary / year", "number", required=True),
         f("due", "Effective", "date")], HR, move=("admin",)),
    "benefit": register(
        "hr", "Benefits", "Plan enrolments and employer cost.", "BEN",
        {"enrolled": ["ended"], "ended": []},
        [title("Plan"), PERSON, f("amount", "Employer cost / month", "number")], HR),
    "hr_case": register(
        "hr", "HR helpdesk", "Self-service questions and requests. Staff see only their own.", "HRC",
        {"open": ["in_progress", "closed"], "in_progress": ["closed"], "closed": []},
        [title("Subject"), f("category", "Category", "select", ["Payroll", "Leave", "Benefits", "Safety", "Other"]),
         f("details", "Details", "textarea")], EVERYONE, move=HR, self_service=True),
    # ------------------------------------------------------------------ Business modules
    "opportunity": register(
        "business", "CRM pipeline", "Leads and opportunities.", "OPP",
        {"lead": ["qualified", "lost"], "qualified": ["quoted", "lost"], "quoted": ["won", "lost"],
         "won": [], "lost": []},
        [title("Opportunity"), f("customer", "Customer", required=True), f("amount", "Value", "number"),
         f("due", "Expected close", "date")], ("admin", "sales", "finance"), ("admin", "sales")),
    "project": register(
        "business", "Projects", "Delivery projects with budget and progress.", "PRJ",
        {"planned": ["active"], "active": ["on_hold", "completed"], "on_hold": ["active"], "completed": []},
        [title("Project"), SITE, f("customer", "Customer"), f("amount", "Budget", "number"),
         f("spent", "Spent to date", "number"), f("due", "Target date", "date")],
        ("admin", "sales", "production", "finance"), ("admin", "production", "sales")),
    "service_order": register(
        "business", "Service & repairs", "Repairs and field service, classified by failure mode.", "RMA",
        {"open": ["scheduled", "cancelled"], "scheduled": ["done", "cancelled"], "done": [], "cancelled": []},
        [title("Issue"), f("serial", "Instrument serial"),
         f("failure_mode", "Failure mode", "select",
           ["Pressure sensor drift", "Battery", "Cable / connector", "Water ingress", "Firmware", "No fault found", "Recalibration"]),
         SITE, f("notes", "Inspection notes", "textarea"), f("due", "Scheduled", "date")],
        ("admin", "sales", "quality", "production", "store")),
    "engineering_change": register(
        "business", "Engineering changes", "Product design changes (PLM).", "ECO",
        {"draft": ["review"], "review": ["approved", "draft"], "approved": ["released"], "released": []},
        [title("Change"), f("product", "Product", required=True), f("reason", "Reason", "textarea"),
         f("due", "Effective", "date")], ("admin", "production", "quality"), move=("admin", "quality")),
    "transition": register(
        "business", "Product transitions", "Phase out an old product and plan its replacement.", "TRN",
        {"planned": ["running_out"], "running_out": ["complete"], "complete": []},
        [title("Replacement product"), f("old_sku", "SKU being replaced", required=True),
         f("reserved_spares", "Protected service spares", "number"),
         f("starting_stock", "Stock at start of changeover", "number"),
         f("due", "Launch date", "date", required=True)], ("admin", "production", "sales", "store")),
    "subscription": register(
        "business", "Device subscriptions", "Cloud and SIM data plans to renew.", "SUB",
        {"active": ["renewal_due", "cancelled"], "renewal_due": ["active", "cancelled"], "cancelled": []},
        [title("Plan"), f("customer", "Customer", required=True),
         f("tier", "Tier", "select", ["Standard", "Premium analytics"]), f("devices", "Devices", "number"),
         f("amount", "Revenue / year", "number"), f("due", "Renews", "date")],
        ("admin", "sales", "finance"), ("admin", "sales")),
    "sustainability": register(
        "business", "Sustainability (ESG)", "Monthly energy, water and waste per factory.", "ESG",
        {"draft": ["verified"], "verified": []},
        [title("Period"), SITE, f("energy_kwh", "Energy (kWh)", "number"), f("water_m3", "Water (m3)", "number"),
         f("waste_kg", "Waste (kg)", "number")], ("admin", "finance", "production", "quality")),
    "fixed_asset": register(
        "business", "Fixed assets", "Machines and equipment with straight-line depreciation.", "FA",
        {"in_service": ["disposed"], "disposed": []},
        [title("Asset"), SITE, f("amount", "Cost", "number", required=True),
         f("in_service_on", "In service from", "date", required=True),
         f("life_years", "Useful life (years)", "number", required=True)], ("admin", "finance", "production")),
    "ncr": register(
        "business", "Non-conformances (NCR)", "Defects found in goods or processes, to contain and fix.", "NCR",
        {"open": ["contained", "closed"], "contained": ["closed", "open"], "closed": []},
        [title("What went wrong"), SITE, f("product", "Product"), f("batch", "Batch or serial"),
         f("severity", "Severity", "select", ["Minor", "Major", "Critical"]), f("due", "Contain by", "date")],
        ("admin", "quality", "production", "store")),
    "capa": register(
        "business", "Corrective actions (CAPA)", "Root cause and the fix that stops it happening again.", "CAPA",
        {"open": ["verifying"], "verifying": ["closed", "open"], "closed": []},
        [title("Action"), SITE, f("ncr", "Related NCR number"), f("root_cause", "Root cause", "textarea"),
         f("due", "Due", "date")], ("admin", "quality", "production")),
    "article": register(
        "business", "Knowledge base", "Troubleshooting notes used to answer support questions.", "KB",
        {"published": ["archived"], "archived": ["published"]},
        [title("Topic"), f("product", "Product"), f("body", "Answer", "textarea", required=True),
         f("source_url", "Manual URL"), f("source_section", "Manual section")],
        EVERYONE, ("admin", "quality", "sales")),
}
