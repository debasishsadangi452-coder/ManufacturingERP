import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'freshfizz_erp.settings')
django.setup()

from workforce.models import LeaveType

def setup_leave_types():
    protocols = [
        {
            "name": "Annual Strategic Respite",
            "code": "ASR",
            "annual_quota": 20,
            "is_paid": True,
            "carry_forward": True
        },
        {
            "name": "Medical Deployment Recovery",
            "code": "MDR",
            "annual_quota": 10,
            "is_paid": True,
            "carry_forward": False
        },
        {
            "name": "Critical Emergency Intervention",
            "code": "CEI",
            "annual_quota": 5,
            "is_paid": True,
            "carry_forward": False
        },
        {
            "name": "Tactical Sabbatical",
            "code": "TSAB",
            "annual_quota": 30,
            "is_paid": False,
            "carry_forward": False
        },
        {
            "name": "Operational Leave of Absence",
            "code": "OLA",
            "annual_quota": 15,
            "is_paid": True,
            "carry_forward": True
        },
        {
            "name": "Personnel Development Phase",
            "code": "PDP",
            "annual_quota": 12,
            "is_paid": True,
            "carry_forward": False
        }
    ]

    print("--- Initializing Strategic Absence Protocols ---")
    for p in protocols:
        lt, created = LeaveType.objects.get_or_create(
            code=p['code'],
            defaults={
                'name': p['name'],
                'annual_quota': p['annual_quota'],
                'is_paid': p['is_paid'],
                'carry_forward': p['carry_forward']
            }
        )
        if created:
            print(f"[NEW] Protocol Authorized: {p['name']} ({p['code']})")
        else:
            lt.name = p['name']
            lt.annual_quota = p['annual_quota']
            lt.is_paid = p['is_paid']
            lt.carry_forward = p['carry_forward']
            lt.save()
            print(f"[SYNC] Protocol Updated: {p['name']} ({p['code']})")

    print("\n[SUCCESS] Strategic Absence Protocols Synchronized with Command Backend.")

if __name__ == "__main__":
    setup_leave_types()
