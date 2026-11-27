"""Small helpers shared by the rule-based chat modules."""
import difflib
import re


def allowed(user, *roles):
    return getattr(user, "role", None) in ("admin", *roles)


def denied(what):
    return f"⚠️ Unauthorized: your role cannot {what}."


def clean_name(text):
    text = re.sub(r"\s+", " ", (text or "")).strip(" .?!,:\"'“”")
    return re.sub(r"^(?:the|a|an)\s+", "", text, flags=re.I)


def find_one(queryset, name, field="name"):
    """(object, None) for a clear match, else (None, explanation). Never guesses
    between several records."""
    name = clean_name(name)
    if not name:
        return None, "Please give a name."
    singular = name[:-1] if len(name) > 3 and name.lower().endswith("s") else name
    for lookup, value in (("iexact", name), ("iexact", singular), ("icontains", name), ("icontains", singular)):
        found = list(queryset.filter(**{f"{field}__{lookup}": value})[:6])
        if len(found) == 1:
            return found[0], None
        if found:
            options = "\n".join(f"• {getattr(o, field)}" for o in found)
            return None, f"“{name}” matches more than one record. Say which one:\n{options}"
    names = {str(getattr(o, field)).lower(): o for o in queryset[:2000]}
    close = difflib.get_close_matches(name.lower(), names, n=3, cutoff=0.6)
    if close:
        options = "\n".join(f"• {getattr(names[c], field)}" for c in close)
        return None, f"I found no “{name}”. Did you mean:\n{options}\nRepeat your request with the exact name."
    return None, f"I found no “{name}”."
