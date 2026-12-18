import re
from django.core.exceptions import ValidationError

SPECIAL_CHAR_PATTERN = re.compile(r"[^A-Za-z0-9]")
REPEATED_RUN_PATTERN = re.compile(r"(.)\1{2,}")


class StrongPasswordValidator:
    def validate(self, password, user=None):
        errors = []

        if not password:
            raise ValidationError(["Password is required."])

        if len(password) < 8:
            errors.append("Password must be at least 8 characters long.")

        if not any(ch.isupper() for ch in password):
            errors.append("Password must contain at least one uppercase letter.")

        if not SPECIAL_CHAR_PATTERN.search(password):
            errors.append("Password must contain at least one special character (e.g. @, #, $, !).")

        lowered = password.lower()
        if len(set(lowered)) == 1 or REPEATED_RUN_PATTERN.search(lowered):
            errors.append("Password cannot contain repeated identical characters (e.g. 1111111111 or aaa).")

        if errors:
            raise ValidationError(errors)

    def get_help_text(self):
        return (
            "Your password must be at least 8 characters, include 1 uppercase letter and "
            "1 special character, and avoid repeated identical characters."
        )