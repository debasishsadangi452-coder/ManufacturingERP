"""JWT login that also reads the admin's chosen factory from the X-Factory header.

The choice only narrows what the admin sees. It never widens access, and anyone who is not an admin is ignored.
"""
from rest_framework_simplejwt.authentication import JWTAuthentication

from .models import Site


class FactoryJWTAuthentication(JWTAuthentication):
    def authenticate(self, request):
        result = super().authenticate(request)
        if result:
            user = result[0]
            raw = (request.headers.get("X-Factory") or "").strip()
            if raw.isdigit() and getattr(user, "role", None) == "admin" and user.company_id:
                user._active_site = Site.objects.filter(company_id=user.company_id, is_active=True, pk=int(raw)).first()
        return result
