"""
Seed workforce data into the FreshFizz ERP backend.
Run: python seed_workforce.py
"""
import requests
import json
from datetime import date, datetime, timedelta

BASE = "https://manufacturingerp-production.up.railway.app/api"

# --- Auth ---
r = requests.post(f"{BASE}/token/", json={"username": "admin", "password": "admin123"})
token = r.json().get("access")
headers = {"Authorization": f"Bearer {token}"}
print(f"Auth: {r.status_code} | token={'ok' if token else 'FAILED'}")

def post(path, data):
    res = requests.post(f"{BASE}{path}", json=data, headers=headers)
    print(f"POST {path} -> {res.status_code}: {res.text[:120]}")
    return res

def get(path):
    res = requests.get(f"{BASE}{path}", headers=headers)
    return res.json() if res.status_code == 200 else []

# --- Departments ---
dept_names = ["Production", "Quality", "Logistics", "Finance", "HR"]
dept_ids = {}
existing_depts = get("/workforce/departments/")
for d in existing_depts:
    dept_ids[d["name"]] = d["id"]

for name in dept_names:
    if name not in dept_ids:
        r = post("/workforce/departments/", {"name": name, "description": f"{name} department"})
        if r.status_code in (200, 201):
            dept_ids[name] = r.json()["id"]

print("Departments:", dept_ids)

# --- Shifts ---
shift_defs = [
    {"name": "Morning Shift", "start_time": "06:00:00", "end_time": "14:00:00"},
    {"name": "Afternoon Shift", "start_time": "14:00:00", "end_time": "22:00:00"},
    {"name": "Night Shift", "start_time": "22:00:00", "end_time": "06:00:00"},
]
shift_ids = {}
existing_shifts = get("/workforce/shifts/")
for s in existing_shifts:
    shift_ids[s["name"]] = s["id"]

for s in shift_defs:
    if s["name"] not in shift_ids:
        r = post("/workforce/shifts/", s)
        if r.status_code in (200, 201):
            shift_ids[s["name"]] = r.json()["id"]

print("Shifts:", shift_ids)

# --- Employees ---
employees_data = [
    {"name": "Arjun Sharma",    "employee_id": "EMP001", "role": "operator",    "department": dept_ids.get("Production"), "shift": shift_ids.get("Morning Shift"),   "salary": 45000, "email": "arjun@freshfizz.com",   "phone": "9876543210", "join_date": "2022-03-15"},
    {"name": "Priya Nair",      "employee_id": "EMP002", "role": "supervisor",  "department": dept_ids.get("Quality"),    "shift": shift_ids.get("Morning Shift"),   "salary": 62000, "email": "priya@freshfizz.com",   "phone": "9876543211", "join_date": "2021-07-01"},
    {"name": "Ravi Kumar",      "employee_id": "EMP003", "role": "operator",    "department": dept_ids.get("Logistics"),  "shift": shift_ids.get("Afternoon Shift"), "salary": 40000, "email": "ravi@freshfizz.com",    "phone": "9876543212", "join_date": "2023-01-10"},
    {"name": "Sunita Reddy",    "employee_id": "EMP004", "role": "manager",     "department": dept_ids.get("Finance"),    "shift": shift_ids.get("Morning Shift"),   "salary": 85000, "email": "sunita@freshfizz.com",  "phone": "9876543213", "join_date": "2020-06-20"},
    {"name": "Mohammed Ali",    "employee_id": "EMP005", "role": "operator",    "department": dept_ids.get("Production"), "shift": shift_ids.get("Night Shift"),     "salary": 42000, "email": "mali@freshfizz.com",    "phone": "9876543214", "join_date": "2023-04-05"},
    {"name": "Kavitha Menon",   "employee_id": "EMP006", "role": "technician",  "department": dept_ids.get("Production"), "shift": shift_ids.get("Afternoon Shift"), "salary": 52000, "email": "kavitha@freshfizz.com", "phone": "9876543215", "join_date": "2022-09-12"},
    {"name": "Deepak Verma",    "employee_id": "EMP007", "role": "operator",    "department": dept_ids.get("Logistics"),  "shift": shift_ids.get("Morning Shift"),   "salary": 38000, "email": "deepak@freshfizz.com",  "phone": "9876543216", "join_date": "2023-08-01"},
    {"name": "Lakshmi Iyer",    "employee_id": "EMP008", "role": "supervisor",  "department": dept_ids.get("HR"),         "shift": shift_ids.get("Morning Shift"),   "salary": 68000, "email": "lakshmi@freshfizz.com", "phone": "9876543217", "join_date": "2021-02-28"},
]

existing_emps = get("/workforce/employees/")
existing_emp_ids_set = {e.get("employee_id") for e in existing_emps}
emp_ids = [e["id"] for e in existing_emps]

for emp in employees_data:
    if emp["employee_id"] not in existing_emp_ids_set:
        r = post("/workforce/employees/", emp)
        if r.status_code in (200, 201):
            emp_ids.append(r.json()["id"])

all_emps = get("/workforce/employees/")
emp_ids = [e["id"] for e in all_emps]
print(f"Employees total: {len(emp_ids)}")

# --- Leave Types ---
leave_types_data = [
    {"name": "Annual Leave",    "days_allowed": 18},
    {"name": "Sick Leave",      "days_allowed": 12},
    {"name": "Casual Leave",    "days_allowed": 6},
    {"name": "Maternity Leave", "days_allowed": 90},
]
existing_lt = get("/workforce/leave-types/")
existing_lt_names = {lt["name"] for lt in existing_lt}
lt_ids = {lt["name"]: lt["id"] for lt in existing_lt}

for lt in leave_types_data:
    if lt["name"] not in existing_lt_names:
        r = post("/workforce/leave-types/", lt)
        if r.status_code in (200, 201):
            lt_ids[lt["name"]] = r.json()["id"]

print("Leave types:", lt_ids)

# --- Leave Requests ---
today = date.today()
leave_requests = [
    {"employee": emp_ids[0] if emp_ids else 1, "leave_type": lt_ids.get("Annual Leave", 1),  "start_date": str(today + timedelta(days=5)),  "end_date": str(today + timedelta(days=7)),  "reason": "Family vacation"},
    {"employee": emp_ids[1] if len(emp_ids)>1 else 1, "leave_type": lt_ids.get("Sick Leave", 1),    "start_date": str(today - timedelta(days=2)),  "end_date": str(today - timedelta(days=1)),  "reason": "Fever and rest"},
    {"employee": emp_ids[2] if len(emp_ids)>2 else 1, "leave_type": lt_ids.get("Casual Leave", 1),  "start_date": str(today + timedelta(days=10)), "end_date": str(today + timedelta(days=10)), "reason": "Personal work"},
    {"employee": emp_ids[3] if len(emp_ids)>3 else 1, "leave_type": lt_ids.get("Annual Leave", 1),  "start_date": str(today + timedelta(days=20)), "end_date": str(today + timedelta(days=25)), "reason": "Wedding"},
]
existing_lr = get("/workforce/leave-requests/")
if len(existing_lr) < 2:
    for lr in leave_requests:
        if all(lr.values()):
            post("/workforce/leave-requests/", lr)

# --- Attendance (last 5 days) ---
existing_att = get("/workforce/attendance/")
if len(existing_att) < 5:
    for i in range(1, 6):
        day = today - timedelta(days=i)
        if day.weekday() < 5:  # weekdays only
            for emp_id in emp_ids[:5]:
                post("/workforce/attendance/", {
                    "employee": emp_id,
                    "date": str(day),
                    "check_in": f"{day}T08:00:00",
                    "check_out": f"{day}T17:00:00",
                    "status": "present"
                })

# --- Training Programs ---
existing_training = get("/workforce/training/")
if len(existing_training) < 2:
    training_programs = [
        {"title": "Food Safety & HACCP",         "description": "Mandatory food safety certification for all production staff", "start_date": str(today - timedelta(days=10)), "end_date": str(today - timedelta(days=8)),  "trainer": "Dr. Ramesh Kumar",   "max_participants": 20, "status": "completed"},
        {"title": "Forklift Operation Safety",   "description": "Safe operation of forklifts in warehouse environment",         "start_date": str(today + timedelta(days=3)),  "end_date": str(today + timedelta(days=4)),  "trainer": "Suresh Logistics",   "max_participants": 10, "status": "upcoming"},
        {"title": "Quality Control Basics",      "description": "Introduction to QC procedures and documentation",              "start_date": str(today - timedelta(days=5)),  "end_date": str(today - timedelta(days=4)),  "trainer": "Priya Nair",         "max_participants": 15, "status": "completed"},
        {"title": "Fire Safety & Evacuation",    "description": "Emergency procedures and fire safety protocols",               "start_date": str(today + timedelta(days=7)),  "end_date": str(today + timedelta(days=7)),  "trainer": "Safety Officer",     "max_participants": 50, "status": "upcoming"},
        {"title": "ERP System Training",         "description": "Using the FreshFizz ERP system for daily operations",         "start_date": str(today - timedelta(days=2)),  "end_date": str(today - timedelta(days=1)),  "trainer": "IT Department",      "max_participants": 30, "status": "in_progress"},
    ]
    for tp in training_programs:
        post("/workforce/training/", tp)

# --- Safety Incidents ---
existing_si = get("/workforce/safety-incidents/")
if len(existing_si) < 2:
    safety_incidents = [
        {"title": "Slip near bottling station",   "description": "Employee slipped on wet floor near bottling line B",  "severity": "minor",    "date": str(today - timedelta(days=15)), "location": "Bottling Line B",  "reported_by": emp_ids[0] if emp_ids else 1, "status": "resolved"},
        {"title": "Forklift near-miss",           "description": "Forklift came within 1m of pedestrian walkway",       "severity": "moderate", "date": str(today - timedelta(days=7)),  "location": "Warehouse Zone C", "reported_by": emp_ids[2] if len(emp_ids)>2 else 1, "status": "open"},
        {"title": "Chemical spill (cleaning)",    "description": "Minor cleaning chemical spill, contained immediately","severity": "minor",    "date": str(today - timedelta(days=3)),  "location": "Cleaning Bay",     "reported_by": emp_ids[1] if len(emp_ids)>1 else 1, "status": "resolved"},
    ]
    for si in safety_incidents:
        post("/workforce/safety-incidents/", si)

# --- Payroll ---
existing_payroll = get("/workforce/payroll/")
if len(existing_payroll) < 2:
    print("Generating payroll for current month...")
    post("/workforce/payroll/generate/", {"month": today.month, "year": today.year})
    prev = today.replace(day=1) - timedelta(days=1)
    post("/workforce/payroll/generate/", {"month": prev.month, "year": prev.year})

print("\nDone! All workforce data seeded.")
