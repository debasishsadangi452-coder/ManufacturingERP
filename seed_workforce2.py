import requests
from datetime import date, timedelta

BASE = "https://manufacturingerp-production.up.railway.app/api"
r = requests.post(f"{BASE}/token/", json={"username": "admin", "password": "admin123"})
token = r.json()["access"]
h = {"Authorization": f"Bearer {token}"}
today = date.today()

def post(path, data):
    res = requests.post(f"{BASE}{path}", json=data, headers=h)
    print(f"POST {path} -> {res.status_code}: {res.text[:150]}")
    return res

def get(path):
    res = requests.get(f"{BASE}{path}", headers=h)
    return res.json() if res.status_code == 200 else []

# Departments
depts = {d["name"]: d["id"] for d in get("/workforce/departments/")}
print("Depts:", depts)

# Employees
existing_emps = get("/workforce/employees/")
existing_ids = {e["employee_id"] for e in existing_emps}
emp_data = [
    {"first_name": "Arjun",    "last_name": "Sharma",  "employee_id": "EMP001", "role": "operator",   "department": depts.get("Production", 12), "shift": "morning",   "salary": 45000, "email": "arjun@freshfizz.com",   "phone": "9876543210", "date_joined": "2022-03-15"},
    {"first_name": "Priya",    "last_name": "Nair",    "employee_id": "EMP002", "role": "supervisor", "department": depts.get("Quality", 14),    "shift": "morning",   "salary": 62000, "email": "priya@freshfizz.com",   "phone": "9876543211", "date_joined": "2021-07-01"},
    {"first_name": "Ravi",     "last_name": "Kumar",   "employee_id": "EMP003", "role": "operator",   "department": depts.get("Production", 12), "shift": "afternoon", "salary": 40000, "email": "ravi@freshfizz.com",    "phone": "9876543212", "date_joined": "2023-01-10"},
    {"first_name": "Sunita",   "last_name": "Reddy",   "employee_id": "EMP004", "role": "manager",    "department": depts.get("Sales", 13),      "shift": "morning",   "salary": 85000, "email": "sunita@freshfizz.com",  "phone": "9876543213", "date_joined": "2020-06-20"},
    {"first_name": "Mohammed", "last_name": "Ali",     "employee_id": "EMP005", "role": "operator",   "department": depts.get("Production", 12), "shift": "night",     "salary": 42000, "email": "mali@freshfizz.com",    "phone": "9876543214", "date_joined": "2023-04-05"},
    {"first_name": "Kavitha",  "last_name": "Menon",   "employee_id": "EMP006", "role": "technician", "department": depts.get("Production", 12), "shift": "afternoon", "salary": 52000, "email": "kavitha@freshfizz.com", "phone": "9876543215", "date_joined": "2022-09-12"},
    {"first_name": "Deepak",   "last_name": "Verma",   "employee_id": "EMP007", "role": "operator",   "department": depts.get("Store", 11),      "shift": "morning",   "salary": 38000, "email": "deepak@freshfizz.com",  "phone": "9876543216", "date_joined": "2023-08-01"},
    {"first_name": "Lakshmi",  "last_name": "Iyer",    "employee_id": "EMP008", "role": "supervisor", "department": depts.get("Admin", 10),      "shift": "morning",   "salary": 68000, "email": "lakshmi@freshfizz.com", "phone": "9876543217", "date_joined": "2021-02-28"},
]
for e in emp_data:
    if e["employee_id"] not in existing_ids:
        post("/workforce/employees/", e)

# Leave types
lt_existing = {lt["name"]: lt["id"] for lt in get("/workforce/leave-types/")}
leave_types = [
    {"name": "Annual Leave",    "code": "AL",  "annual_quota": 18, "carry_forward": True,  "is_paid": True},
    {"name": "Casual Leave",    "code": "CL",  "annual_quota": 6,  "carry_forward": False, "is_paid": True},
    {"name": "Maternity Leave", "code": "MAT", "annual_quota": 90, "carry_forward": False, "is_paid": True},
]
lt_ids = lt_existing.copy()
for lt in leave_types:
    if lt["name"] not in lt_existing:
        res = post("/workforce/leave-types/", lt)
        if res.status_code in (200, 201):
            lt_ids[lt["name"]] = res.json()["id"]

# Training programs
existing_tr = get("/workforce/training/")
if len(existing_tr) < 3:
    programs = [
        {"name": "Food Safety & HACCP",      "program_type": "safety",    "description": "Mandatory food safety cert for all production staff", "due_date": str(today + timedelta(days=30)), "mandatory": True,  "status": "planned"},
        {"name": "Forklift Operation Safety", "program_type": "safety",    "description": "Safe forklift operation in warehouse",                "due_date": str(today + timedelta(days=14)), "mandatory": True,  "status": "planned"},
        {"name": "Quality Control Basics",    "program_type": "quality",   "description": "QC procedures and documentation",                    "due_date": str(today + timedelta(days=21)), "mandatory": False, "status": "planned"},
        {"name": "Fire Safety & Evacuation",  "program_type": "safety",    "description": "Emergency fire procedures and evacuation drills",     "due_date": str(today + timedelta(days=7)),  "mandatory": True,  "status": "planned"},
        {"name": "ERP System Training",       "program_type": "technical", "description": "Using the FreshFizz ERP for daily operations",        "due_date": str(today + timedelta(days=45)), "mandatory": False, "status": "planned"},
    ]
    for p in programs:
        post("/workforce/training/", p)

# Safety incidents
existing_si = get("/workforce/safety-incidents/")
dept_id = depts.get("Production", 12)
if len(existing_si) < 3:
    incidents = [
        {"title": "Slip near bottling station", "description": "Employee slipped on wet floor near bottling line B", "severity": "medium", "incident_date": str(today - timedelta(days=15)) + "T09:00:00Z", "department": dept_id, "status": "resolved", "resolution_notes": "Floor dried and warning sign placed"},
        {"title": "Forklift near-miss",         "description": "Forklift came within 1m of pedestrian walkway",    "severity": "high",   "incident_date": str(today - timedelta(days=7))  + "T14:30:00Z", "department": dept_id, "status": "open"},
        {"title": "Chemical spill cleaning",    "description": "Minor cleaning chemical spill, contained quickly",  "severity": "low",    "incident_date": str(today - timedelta(days=3))  + "T11:00:00Z", "department": dept_id, "status": "resolved", "resolution_notes": "Area cleaned and documented"},
    ]
    for si in incidents:
        post("/workforce/safety-incidents/", si)

# Leave requests
existing_lr = get("/workforce/leave-requests/")
emp_list = get("/workforce/employees/")
lt_list = get("/workforce/leave-types/")
if len(existing_lr) < 3 and emp_list and lt_list:
    leave_reqs = [
        {"employee": emp_list[0]["id"], "leave_type": lt_list[0]["id"], "start_date": str(today + timedelta(days=5)),  "end_date": str(today + timedelta(days=7)),  "reason": "Family vacation"},
        {"employee": emp_list[1]["id"], "leave_type": lt_list[0]["id"], "start_date": str(today - timedelta(days=2)), "end_date": str(today - timedelta(days=1)), "reason": "Fever and rest"},
        {"employee": emp_list[2]["id"], "leave_type": lt_list[0]["id"], "start_date": str(today + timedelta(days=10)), "end_date": str(today + timedelta(days=10)), "reason": "Personal work"},
        {"employee": emp_list[3]["id"], "leave_type": lt_list[0]["id"], "start_date": str(today + timedelta(days=20)), "end_date": str(today + timedelta(days=25)), "reason": "Wedding"},
    ]
    for lr in leave_reqs:
        post("/workforce/leave-requests/", lr)

# Regenerate payroll with new employees
print("Generating payroll...")
post("/workforce/payroll/generate/", {"month": today.month, "year": today.year})
prev = (today.replace(day=1) - timedelta(days=1))
post("/workforce/payroll/generate/", {"month": prev.month, "year": prev.year})

print("Done!")
