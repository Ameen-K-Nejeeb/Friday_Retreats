from django.conf import settings
from django.core.mail import send_mail


def send_otp_email(*, to_email: str, first_name: str, otp: str, purpose: str = "verify") -> None:
    greeting = first_name or "there"
    label = "Password Reset" if purpose == "reset" else "Registration"
    subject = (
        "Friday Retreats - Password Reset Code"
        if purpose == "reset"
        else "Friday Retreats - Verify Your Email"
    )
    body = (
        f"Hi {greeting},\n\n"
        f"Your {label.lower()} OTP is: {otp}\n"
        f"It is valid for 5 minutes."
    )

    send_mail(
        subject=subject,
        message=body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[to_email],
        fail_silently=False,
    )
    print(f"[MAILTRAP + OTP {label}] To: {to_email} | OTP: {otp}")