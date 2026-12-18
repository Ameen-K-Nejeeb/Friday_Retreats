import re
from datetime import datetime

import requests
from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import filters, generics, status
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView


from .models import CustomUser, OTPRecord, Permission, StaffRole
from .permissions import IsAdminUser, IsHotelStaffUser
from .serializers import (
    AdminUserListSerializer,
    CustomTokenObtainPairSerializer,
    PermissionSerializer,
    StaffRoleSerializer,
    UserSignupSerializer,
)


from datetime import date
from properties.models import RoomInventory


# ==============================================================================
# 1. AUTHENTICATION, REGISTRATION, OTP & GOOGLE OAUTH
# ==============================================================================


class CustomTokenObtainView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class RegisterUserView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = UserSignupSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()

            otp = OTPRecord.generate_otp(user.email)

            send_mail(
                subject='Friday Retreats - Verify Your Email',
                message=(
                    f"Hi {user.first_name or 'there'},\n\n"
                    f"Your OTP for registration is: {otp}\n"
                    f"It is valid for 5 minutes."
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=False,
            )

            return Response(
                {"message": "Registration successful. Please check your email for the OTP."},
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class VerifyOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email')
        otp_submitted = request.data.get('otp')

        if not email or not otp_submitted:
            return Response(
                {"error": "Email and OTP are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            otp_record = OTPRecord.objects.get(email=email)
        except OTPRecord.DoesNotExist:
            return Response(
                {"error": "No OTP found for this email."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if otp_record.otp != str(otp_submitted).strip():
            return Response(
                {"error": "Invalid OTP."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not otp_record.is_valid():
            otp_record.delete()
            return Response(
                {"error": "OTP has expired. Please request a new one."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = get_object_or_404(CustomUser, email=email)
        user.is_active = True
        user.save()

        otp_record.delete()

        return Response(
            {"message": "Email verified successfully! You can now log in."},
            status=status.HTTP_200_OK,
        )


class ResendOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email')

        if not email:
            return Response(
                {"error": "Email is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            user = CustomUser.objects.get(email=email)
        except CustomUser.DoesNotExist:
            return Response(
                {"error": "No account found with this email."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if user.is_active:
            return Response(
                {"error": "This account is already verified. Please log in."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        otp = OTPRecord.generate_otp(user.email)

        send_mail(
            subject='Friday Retreats - Your New Verification OTP',
            message=(
                f"Hi {user.first_name or 'there'},\n\n"
                f"Your new OTP for registration is: {otp}\n"
                f"It is valid for 5 minutes."
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )

        return Response(
            {"message": "A fresh OTP has been sent to your email."},
            status=status.HTTP_200_OK,
        )


class ForgotPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email', '').strip().lower()
        if not email:
            return Response({"error": "Email is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = CustomUser.objects.get(email=email)
        except CustomUser.DoesNotExist:
            return Response({"error": "No account found with this email."}, status=status.HTTP_404_NOT_FOUND)

        otp = OTPRecord.generate_otp(user.email)

        send_mail(
            subject='Friday Retreats - Password Reset Code',
            message=(
                f"Hi {user.first_name or 'there'},\n\n"
                f"Your password reset OTP is: {otp}\n"
                f"It is valid for 5 minutes."
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )

        return Response({"message": "Password reset OTP sent to your email."}, status=status.HTTP_200_OK)


class ResetPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email', '').strip().lower()
        otp_submitted = request.data.get('otp', '').strip()
        new_password = request.data.get('new_password', '')

        if not email or not otp_submitted or not new_password:
            return Response(
                {"error": "Email, OTP, and new password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            otp_record = OTPRecord.objects.get(email=email)
        except OTPRecord.DoesNotExist:
            return Response({"error": "No OTP found for this email."}, status=status.HTTP_404_NOT_FOUND)

        if otp_record.otp != otp_submitted:
            return Response({"error": "Invalid OTP."}, status=status.HTTP_400_BAD_REQUEST)

        if not otp_record.is_valid():
            otp_record.delete()
            return Response({"error": "OTP has expired. Please request a new one."}, status=status.HTTP_400_BAD_REQUEST)

        user = get_object_or_404(CustomUser, email=email)
        user.set_password(new_password)
        user.save()
        otp_record.delete()

        return Response({"message": "Password updated successfully."}, status=status.HTTP_200_OK)


class GoogleAuthView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        access_token = request.data.get('access_token')
        if not access_token:
            return Response(
                {"error": "Google access token is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        google_response = requests.get(
            'https://www.googleapis.com/oauth2/v3/userinfo',
            headers={'Authorization': f'Bearer {access_token}'},
            timeout=10,
        )

        if google_response.status_code != 200:
            return Response(
                {"error": "Invalid or expired Google token."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user_data = google_response.json()
        email = user_data.get('email', '').strip().lower()
        first_name = user_data.get('given_name', '').strip()
        last_name = user_data.get('family_name', '').strip()

        if not email:
            return Response(
                {"error": "Google account does not have an email address."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user, created = CustomUser.objects.get_or_create(
            email=email,
            defaults={
                'first_name': first_name,
                'last_name': last_name,
                'role': CustomUser.Role.USER,
                'is_active': True,
            },
        )

        if created:
            user.set_unusable_password()
            user.save(update_fields=['password'])
        elif not user.is_active:
            return Response(
                {"error": "This account has been blocked or deactivated."},
                status=status.HTTP_403_FORBIDDEN,
            )

        user.last_login = timezone.now()
        user.save(update_fields=['last_login'])

        refresh = CustomTokenObtainPairSerializer.get_token(user)
        has_phone = bool(user.phone_number and user.phone_number.strip())

        return Response(
            {
                'refresh': str(refresh),
                'access': str(refresh.access_token),
                'role': user.role,
                'phone_number': user.phone_number or '',
                'requires_phone_verification': (user.role == CustomUser.Role.USER) and not has_phone,
            },
            status=status.HTTP_200_OK,
        )


# ==============================================================================
# 2. CUSTOMER PROFILE & PASSWORD
# ==============================================================================


class UserProfileView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def _serialize_user_profile(self, request, user):
        full_name = f"{user.first_name} {user.last_name}".strip()
        avatar_url = (
            request.build_absolute_uri(user.avatar.url)
            if getattr(user, 'avatar', None)
            else None
        )
        dob_display = (
            user.date_of_birth.strftime("%d %b %Y")
            if user.date_of_birth
            else ""
        )
        dob_iso = (
            user.date_of_birth.strftime("%Y-%m-%d")
            if user.date_of_birth
            else ""
        )
        return {
            "id": user.id,
            "full_name": full_name,
            "email": user.email,
            "phone_number": user.phone_number or "",
            "date_of_birth": dob_iso,
            "date_of_birth_display": dob_display,
            "gender": user.gender or "",
            "nationality": user.nationality or "",
            "primary_address": user.primary_address or "",
            "avatar_url": avatar_url,
            "two_factor_enabled": user.two_factor_enabled,
            "member_since": user.date_joined.year if user.date_joined else 2026,
            "fr_coins_balance": user.fr_coins_balance,
            "has_usable_password": user.has_usable_password(),
        }

    def get(self, request):
        return Response(
            self._serialize_user_profile(request, request.user),
            status=status.HTTP_200_OK,
        )

    def patch(self, request):
        user = request.user
        data = request.data

        if 'full_name' in data:
            raw_name = str(data.get('full_name', '')).strip()
            if not raw_name:
                return Response(
                    {"error": "Full name cannot be empty."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if any(ch.isdigit() for ch in raw_name) or not re.match(r"^[A-Za-z\s.'-]+$", raw_name):
                return Response(
                    {"error": "Full name must contain only letters (no numbers)."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            parts = raw_name.split(' ', 1)
            user.first_name = parts[0]
            user.last_name = parts[1] if len(parts) > 1 else ''

        if 'phone_number' in data:
            phone = str(data.get('phone_number', '')).strip()
            if phone:
                compact = re.sub(r"[\s-]", "", phone)
                if not re.match(r"^\+?\d{10,15}$", compact):
                    return Response(
                        {"error": "Enter a valid phone number (10 to 15 digits)."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
            user.phone_number = phone

        if 'date_of_birth' in data:
            dob_val = str(data.get('date_of_birth') or '').strip()
            if not dob_val:
                user.date_of_birth = None
            else:
                try:
                    user.date_of_birth = datetime.strptime(dob_val, "%Y-%m-%d").date()
                except ValueError:
                    return Response(
                        {"error": "Invalid date format. Use YYYY-MM-DD."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

        if 'gender' in data:
            user.gender = str(data.get('gender') or '').strip()

        if 'nationality' in data:
            user.nationality = str(data.get('nationality') or '').strip()

        if 'primary_address' in data:
            user.primary_address = str(data.get('primary_address') or '').strip()

        if 'avatar' in request.FILES:
            user.avatar = request.FILES['avatar']

        if 'two_factor_enabled' in data:
            val = data.get('two_factor_enabled')
            if isinstance(val, str):
                val = val.lower() in ['true', '1', 'yes']
            user.two_factor_enabled = bool(val)

        user.save()
        return Response(
            {
                "message": "Profile updated successfully.",
                "profile": self._serialize_user_profile(request, user),
            },
            status=status.HTTP_200_OK,
        )


class UserChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        current_password = request.data.get('current_password', '')
        new_password = request.data.get('new_password', '')
        confirm_password = request.data.get('confirm_password', '')

        if user.has_usable_password():
            if not current_password:
                return Response(
                    {"error": "Current password is required."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if not user.check_password(current_password):
                return Response(
                    {"error": "Current password is incorrect."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        if len(new_password) < 8:
            return Response(
                {"error": "New password must be at least 8 characters long."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if new_password != confirm_password:
            return Response(
                {"error": "New passwords do not match."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(new_password)
        user.save()
        return Response({"message": "Password updated successfully."}, status=status.HTTP_200_OK)


# ==============================================================================
# 3. ADMIN PROFILE & PASSWORD
# ==============================================================================


class AdminProfileView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def _serialize_profile(self, request, user):
        full_name = f"{user.first_name} {user.last_name}".strip()
        role_label = (
            user.assigned_role.name
            if getattr(user, 'assigned_role', None)
            else 'Administrator'
        )
        avatar_url = (
            request.build_absolute_uri(user.avatar.url)
            if getattr(user, 'avatar', None)
            else None
        )
        return {
            "id": user.id,
            "full_name": full_name,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "email": user.email,
            "phone_number": user.phone_number or "",
            "role_display": role_label,
            "avatar_url": avatar_url,
            "two_factor_enabled": user.two_factor_enabled,
            "email_notifications": user.email_notifications,
            "push_notifications": user.push_notifications,
            "sms_alerts": user.sms_alerts,
        }

    def get(self, request):
        if request.user.role != 'ADMIN':
            return Response(
                {"error": "Admin privileges required."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return Response(self._serialize_profile(request, request.user), status=status.HTTP_200_OK)

    def patch(self, request):
        if request.user.role != 'ADMIN':
            return Response(
                {"error": "Admin privileges required."},
                status=status.HTTP_403_FORBIDDEN,
            )

        user = request.user
        data = request.data

        if 'full_name' in data:
            raw_name = str(data.get('full_name', '')).strip()
            if not raw_name:
                return Response(
                    {"error": "Full name cannot be empty."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if any(ch.isdigit() for ch in raw_name) or not re.match(r"^[A-Za-z\s.'-]+$", raw_name):
                return Response(
                    {"error": "Full name must contain only letters (no numbers)."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            parts = raw_name.split(' ', 1)
            user.first_name = parts[0]
            user.last_name = parts[1] if len(parts) > 1 else ''

        if 'email' in data:
            new_email = str(data.get('email', '')).strip().lower()
            if not new_email:
                return Response(
                    {"error": "Email address is required."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if CustomUser.objects.filter(email=new_email).exclude(pk=user.pk).exists():
                return Response(
                    {"error": "This email address is already in use."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            user.email = new_email

        if 'avatar' in request.FILES:
            user.avatar = request.FILES['avatar']

        for field in ['two_factor_enabled', 'email_notifications', 'push_notifications', 'sms_alerts']:
            if field in data:
                val = data.get(field)
                if isinstance(val, str):
                    val = val.lower() in ['true', '1', 'yes']
                setattr(user, field, bool(val))

        user.save()
        return Response(
            {
                "message": "Profile updated successfully.",
                "profile": self._serialize_profile(request, user),
            },
            status=status.HTTP_200_OK,
        )


class AdminChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if request.user.role != 'ADMIN':
            return Response(
                {"error": "Admin privileges required."},
                status=status.HTTP_403_FORBIDDEN,
            )

        current_password = request.data.get('current_password', '')
        new_password = request.data.get('new_password', '')
        confirm_password = request.data.get('confirm_password', '')

        if not current_password or not new_password:
            return Response(
                {"error": "Current and new passwords are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not request.user.check_password(current_password):
            return Response(
                {"error": "Current password is incorrect."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(new_password) < 8:
            return Response(
                {"error": "New password must be at least 8 characters long."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if new_password != confirm_password:
            return Response(
                {"error": "New passwords do not match."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        request.user.set_password(new_password)
        request.user.save()
        return Response({"message": "Password changed successfully."}, status=status.HTTP_200_OK)


# ==============================================================================
# 4. ADMIN USER & STAFF MANAGEMENT
# ==============================================================================


class StandardResultsSetPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100


class AdminUserListView(generics.ListAPIView):
    queryset = CustomUser.objects.all().order_by('-date_joined')
    serializer_class = AdminUserListSerializer
    permission_classes = [IsAdminUser]
    pagination_class = StandardResultsSetPagination
    filter_backends = [filters.SearchFilter]
    search_fields = ['email', 'first_name', 'last_name', 'phone_number']


class AdminUserDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def _serialize_user(self, request, target):
        full_name = f"{target.first_name or ''} {target.last_name or ''}".strip()
        avatar_url = (
            request.build_absolute_uri(target.avatar.url)
            if getattr(target, 'avatar', None)
            else None
        )
        dob_iso = (
            target.date_of_birth.strftime("%Y-%m-%d")
            if getattr(target, 'date_of_birth', None)
            else ""
        )

        managed_hotel = getattr(target, 'managed_hotel', None) or getattr(target, 'hotel', None)
        hotel_name = getattr(managed_hotel, 'name', '') if managed_hotel else ''
        hotel_location = getattr(managed_hotel, 'location', '') if managed_hotel else ''

        return {
            "id": target.id,
            "first_name": target.first_name or "",
            "last_name": target.last_name or "",
            "full_name": full_name,
            "email": target.email,
            "phone_number": target.phone_number or "",
            "date_of_birth": dob_iso,
            "gender": getattr(target, 'gender', "") or "",
            "nationality": getattr(target, 'nationality', "") or "",
            "primary_address": getattr(target, 'primary_address', "") or "",
            "avatar_url": avatar_url,
            "role": target.role,
            "fr_coins_balance": target.fr_coins_balance,
            "is_active": target.is_active,
            "is_superuser": target.is_superuser,
            "is_invite_pending": getattr(target, 'is_invite_pending', False),
            "two_factor_enabled": getattr(target, 'two_factor_enabled', False),
            "has_usable_password": target.has_usable_password(),
            "hotel_name": hotel_name,
            "hotel_location": hotel_location,
            "date_joined": target.date_joined,
            "last_login": target.last_login,
        }

    def get(self, request, pk=None, user_id=None):
        if request.user.role != 'ADMIN':
            return Response(
                {"error": "Admin privileges required."},
                status=status.HTTP_403_FORBIDDEN,
            )
        target_id = pk if pk is not None else user_id
        target = get_object_or_404(CustomUser, pk=target_id)
        return Response(self._serialize_user(request, target), status=status.HTTP_200_OK)

    def patch(self, request, pk=None, user_id=None):
        if request.user.role != 'ADMIN':
            return Response(
                {"error": "Admin privileges required."},
                status=status.HTTP_403_FORBIDDEN,
            )

        target_id = pk if pk is not None else user_id
        target = get_object_or_404(CustomUser, pk=target_id)
        data = request.data

        if target.pk == request.user.pk and data.get('is_active') is False:
            return Response(
                {"error": "You cannot deactivate your own admin account."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if 'first_name' in data:
            first = str(data.get('first_name') or '').strip()
            if any(ch.isdigit() for ch in first):
                return Response(
                    {"error": "First name cannot contain numbers."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            target.first_name = first

        if 'last_name' in data:
            last = str(data.get('last_name') or '').strip()
            if any(ch.isdigit() for ch in last):
                return Response(
                    {"error": "Last name cannot contain numbers."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            target.last_name = last

        if 'phone_number' in data:
            phone = str(data.get('phone_number') or '').strip()
            if phone:
                compact = re.sub(r"[\s-]", "", phone)
                if not re.match(r"^\+?\d{10,15}$", compact):
                    return Response(
                        {"error": "Enter a valid phone number (10 to 15 digits)."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if CustomUser.objects.filter(phone_number=phone).exclude(pk=target.pk).exists():
                    return Response(
                        {"error": "This phone number is already used by another account."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
            target.phone_number = phone

        if 'date_of_birth' in data:
            dob_val = str(data.get('date_of_birth') or '').strip()
            if not dob_val:
                target.date_of_birth = None
            else:
                try:
                    target.date_of_birth = datetime.strptime(dob_val, "%Y-%m-%d").date()
                except ValueError:
                    return Response(
                        {"error": "Invalid date format. Use YYYY-MM-DD."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

        if 'gender' in data:
            target.gender = str(data.get('gender') or '').strip()

        if 'nationality' in data:
            target.nationality = str(data.get('nationality') or '').strip()

        if 'primary_address' in data:
            target.primary_address = str(data.get('primary_address') or '').strip()

        if 'role' in data and target.pk != request.user.pk:
            new_role = data.get('role')
            if new_role in ['USER', 'STAFF', 'HOTEL_STAFF', 'ADMIN']:
                target.role = new_role
                target.is_staff = (new_role == 'ADMIN')

        if 'fr_coins_balance' in data and target.role == 'USER':
            try:
                coins = int(data.get('fr_coins_balance', 0))
                if coins < 0:
                    raise ValueError()
                target.fr_coins_balance = coins
            except (ValueError, TypeError):
                return Response(
                    {"error": "FR Coins balance must be a non-negative integer."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        if 'is_active' in data and target.role != 'ADMIN' and not target.is_superuser:
            target.is_active = bool(data.get('is_active'))

        target.save()
        return Response(self._serialize_user(request, target), status=status.HTTP_200_OK)


class ToggleUserStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def _toggle(self, request, user_id=None, pk=None):
        if request.user.role != 'ADMIN':
            return Response(
                {"error": "Admin privileges required."},
                status=status.HTTP_403_FORBIDDEN,
            )

        target_id = user_id if user_id is not None else pk
        target = get_object_or_404(CustomUser, pk=target_id)

        if target.role == 'ADMIN' or target.is_superuser or target.pk == request.user.pk:
            return Response(
                {"error": "Administrator accounts cannot be blocked."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if 'is_active' in request.data:
            target.is_active = bool(request.data.get('is_active'))
        else:
            target.is_active = not target.is_active

        target.save(update_fields=['is_active'])

        return Response(
            {
                "id": target.id,
                "email": target.email,
                "message": f"Account {'activated' if target.is_active else 'blocked'} successfully.",
                "is_active": target.is_active,
            },
            status=status.HTTP_200_OK,
        )

    def patch(self, request, user_id=None, pk=None):
        return self._toggle(request, user_id=user_id, pk=pk)

    def post(self, request, user_id=None, pk=None):
        return self._toggle(request, user_id=user_id, pk=pk)



    

class AdminDeleteUserView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, user_id=None, pk=None):
        if request.user.role != 'ADMIN':
            return Response(
                {"error": "Admin privileges required."},
                status=status.HTTP_403_FORBIDDEN,
            )

        target_id = pk if pk is not None else user_id
        target = get_object_or_404(CustomUser, pk=target_id)

        if target.pk == request.user.pk or target.is_superuser:
            return Response(
                {"error": "You cannot delete your own account or a superuser."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        target.delete()
        return Response(
            {"message": "User account deleted permanently."},
            status=status.HTTP_200_OK,
        )


INDIAN_PHONE_REGEX = re.compile(r"^\+91[6-9]\d{9}$")


def normalize_indian_phone(raw_phone):
    compact = re.sub(r"[\s-]", "", str(raw_phone or "").strip())
    if re.match(r"^[6-9]\d{9}$", compact):
        compact = f"+91{compact}"
    return compact


class SendPhoneOTPView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        phone = normalize_indian_phone(request.data.get('phone_number'))
        if not INDIAN_PHONE_REGEX.match(phone):
            return Response(
                {"error": "Enter a valid Indian mobile number (+91 followed by 10 digits)."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if CustomUser.objects.filter(phone_number=phone).exclude(pk=request.user.pk).exists():
            return Response(
                {"error": "This mobile number is already registered with another account."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        otp_code = OTPRecord.generate_otp(phone)
        print(f"\n[FRIDAY RETREATS SMS OTP] Phone: {phone} | OTP: {otp_code}\n")

        payload = {
            "message": f"Verification code sent to {phone}.",
            "phone_number": phone,
        }
        if settings.DEBUG:
            payload["dev_otp"] = otp_code

        return Response(payload, status=status.HTTP_200_OK)


class VerifyPhoneOTPView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        phone = normalize_indian_phone(request.data.get('phone_number'))
        otp_input = str(request.data.get('otp', '')).strip()

        if not INDIAN_PHONE_REGEX.match(phone):
            return Response(
                {"error": "Invalid Indian mobile number format."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not re.match(r"^\d{6}$", otp_input):
            return Response(
                {"error": "Enter the 6-digit verification code."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        record = (
            OTPRecord.objects.filter(phone_number=phone, is_verified=False)
            .order_by('-created_at')
            .first()
        )
        if not record or not record.is_valid() or record.otp != otp_input:
            return Response(
                {"error": "Invalid or expired OTP. Please request a new code."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if CustomUser.objects.filter(phone_number=phone).exclude(pk=request.user.pk).exists():
            return Response(
                {"error": "This mobile number is already linked to another account."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        record.is_verified = True
        record.save(update_fields=['is_verified'])

        user = request.user
        user.phone_number = phone
        user.save(update_fields=['phone_number'])

        return Response(
            {
                "message": "Mobile number verified and saved to your profile.",
                "phone_number": user.phone_number,
            },
            status=status.HTTP_200_OK,
        )





class AdminInviteStaffView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if request.user.role != 'ADMIN':
            return Response(
                {"error": "Admin privileges required."},
                status=status.HTTP_403_FORBIDDEN,
            )

        full_name = request.data.get('full_name', '').strip()
        email = request.data.get('email', '').strip().lower()
        phone_number = request.data.get('phone_number', '').strip()
        assigned_role_id = request.data.get('assigned_role_id')
        fallback_role = request.data.get('role', 'HOTEL_STAFF').upper()

        if not full_name or not email:
            return Response(
                {"error": "Full name and email address are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if CustomUser.objects.filter(email=email).exists():
            return Response(
                {"error": "An account with this email already exists."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        staff_role = None
        if assigned_role_id:
            staff_role = get_object_or_404(StaffRole, pk=assigned_role_id, is_active=True)
            base_role = staff_role.base_role
        else:
            if fallback_role not in ['STAFF', 'HOTEL_STAFF', 'ADMIN']:
                return Response({"error": "Invalid staff role."}, status=status.HTTP_400_BAD_REQUEST)
            base_role = fallback_role
            staff_role = StaffRole.objects.filter(base_role=base_role, is_custom=False).first()

        name_parts = full_name.split(' ', 1)
        first_name = name_parts[0]
        last_name = name_parts[1] if len(name_parts) > 1 else ''

        user = CustomUser.objects.create_user(
            email=email,
            password=None,
            first_name=first_name,
            last_name=last_name,
            phone_number=phone_number,
            role=base_role,
            assigned_role=staff_role,
            is_active=False,
            is_invite_pending=True,
            is_staff=(base_role == 'ADMIN'),
        )
        user.set_unusable_password()
        user.save()

        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173')
        invite_link = f"{frontend_url}/set-password/{uid}/{token}"

        send_mail(
            subject='Friday Retreats - Activate Your Staff Account',
            message=(
                f"Hi {first_name},\n\n"
                f"You have been invited to join Friday Retreats as {staff_role.name if staff_role else base_role}.\n\n"
                f"Click the link below to set your password and activate your account:\n"
                f"{invite_link}\n\n"
                f"This link is valid for 24 hours and can only be used once."
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[email],
            fail_silently=False,
        )

        return Response(
            {
                "message": "Staff invitation link sent successfully.",
                "id": user.id,
                "email": user.email,
                "role": user.role,
                "assigned_role": staff_role.name if staff_role else None,
            },
            status=status.HTTP_201_CREATED,
        )


class AdminResendInviteView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        if request.user.role != 'ADMIN':
            return Response(
                {"error": "Admin privileges required."},
                status=status.HTTP_403_FORBIDDEN,
            )

        user = get_object_or_404(CustomUser, pk=pk)

        if not user.is_invite_pending:
            return Response(
                {"error": "This account has already been activated."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173')
        invite_link = f"{frontend_url}/set-password/{uid}/{token}"

        send_mail(
            subject='Friday Retreats - Reminder: Activate Your Staff Account',
            message=(
                f"Hi {user.first_name or 'there'},\n\n"
                f"Here is your fresh activation link for the Friday Retreats Portal:\n"
                f"{invite_link}\n\n"
                f"This link is valid for 24 hours and can only be used once."
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )

        return Response(
            {"message": f"Invitation resent to {user.email}."},
            status=status.HTTP_200_OK,
        )


class SetInvitedPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        uid = request.data.get('uid', '')
        token = request.data.get('token', '')
        new_password = request.data.get('new_password', '')

        if not uid or not token or not new_password:
            return Response(
                {"error": "Invalid request. Missing token or password."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(new_password) < 8:
            return Response(
                {"error": "Password must be at least 8 characters long."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = CustomUser.objects.get(pk=user_id)
        except (TypeError, ValueError, OverflowError, CustomUser.DoesNotExist):
            return Response(
                {"error": "This invitation link is invalid."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not default_token_generator.check_token(user, token):
            return Response(
                {"error": "This invitation link has expired or has already been used."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(new_password)
        user.is_active = True
        user.is_invite_pending = False
        user.save()

        return Response(
            {"message": "Password set successfully. You can now sign in."},
            status=status.HTTP_200_OK,
        )


# ==============================================================================
# 5. RBAC (ROLES & PERMISSIONS)
# ==============================================================================


class AdminPermissionListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != 'ADMIN':
            return Response({"error": "Admin privileges required."}, status=status.HTTP_403_FORBIDDEN)

        permissions = Permission.objects.all()
        serializer = PermissionSerializer(permissions, many=True)
        return Response(
            {
                "total_permissions": permissions.count(),
                "permissions": serializer.data,
            },
            status=status.HTTP_200_OK,
        )


class AdminRoleListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != 'ADMIN':
            return Response({"error": "Admin privileges required."}, status=status.HTTP_403_FORBIDDEN)

        roles = StaffRole.objects.prefetch_related('permissions', 'users').all()
        total_permissions = Permission.objects.count()
        total_staff_assigned = CustomUser.objects.filter(
            role__in=['ADMIN', 'STAFF', 'HOTEL_STAFF']
        ).count()

        serializer = StaffRoleSerializer(roles, many=True)
        return Response(
            {
                "stats": {
                    "total_roles": roles.count(),
                    "active_roles": roles.filter(is_active=True).count(),
                    "custom_roles": roles.filter(is_custom=True).count(),
                    "staff_assigned": total_staff_assigned,
                    "total_permissions": total_permissions,
                },
                "roles": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        if request.user.role != 'ADMIN':
            return Response({"error": "Admin privileges required."}, status=status.HTTP_403_FORBIDDEN)

        serializer = StaffRoleSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            role = serializer.save(created_by=request.user)

        return Response(StaffRoleSerializer(role).data, status=status.HTTP_201_CREATED)


class AdminRoleDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        if request.user.role != 'ADMIN':
            return Response({"error": "Admin privileges required."}, status=status.HTTP_403_FORBIDDEN)

        role = get_object_or_404(StaffRole.objects.prefetch_related('permissions', 'users'), pk=pk)
        return Response(StaffRoleSerializer(role).data, status=status.HTTP_200_OK)

    def patch(self, request, pk):
        if request.user.role != 'ADMIN':
            return Response({"error": "Admin privileges required."}, status=status.HTTP_403_FORBIDDEN)

        role = get_object_or_404(StaffRole, pk=pk)

        if role.base_role == 'ADMIN' and not role.is_custom and request.data.get('is_active') is False:
            return Response(
                {"error": "The primary Admin system role cannot be deactivated."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = StaffRoleSerializer(role, data=request.data, partial=True)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            updated_role = serializer.save()

        return Response(StaffRoleSerializer(updated_role).data, status=status.HTTP_200_OK)

    def delete(self, request, pk):
        if request.user.role != 'ADMIN':
            return Response({"error": "Admin privileges required."}, status=status.HTTP_403_FORBIDDEN)

        role = get_object_or_404(StaffRole, pk=pk)
        if not role.is_custom:
            return Response(
                {"error": "Standard system roles cannot be deleted."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        role.delete()
        return Response({"message": "Custom role deleted."}, status=status.HTTP_200_OK)


# ==============================================================================
# 6. DASHBOARD OVERVIEWS & PORTAL VIEWS
# ==============================================================================


class AdminDashboardOverviewView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != 'ADMIN':
            return Response(
                {"error": "Admin privileges required."},
                status=status.HTTP_403_FORBIDDEN,
            )

        period = request.query_params.get('period', 'this_month')

        active_members = CustomUser.objects.filter(role='USER', is_active=True).count()
        total_coins = (
            CustomUser.objects.filter(role='USER').aggregate(total=Sum('fr_coins_balance'))['total']
            or 0
        )

        recent_users = CustomUser.objects.order_by('-date_joined')[:5]
        recent_activity = []
        for u in recent_users:
            full_name = f"{u.first_name} {u.last_name}".strip() or u.email.split('@')[0]
            if u.role == 'USER':
                recent_activity.append({
                    "id": f"usr-{u.id}",
                    "type": "MEMBER",
                    "title": f"New member registration: {full_name} joined FR Club.",
                    "subtitle": f"Member ID: #FR-{str(u.id).zfill(5)} • {u.email}",
                    "timestamp": u.date_joined,
                })
            else:
                role_label = u.role.replace('_', ' ').title()
                recent_activity.append({
                    "id": f"stf-{u.id}",
                    "type": "STAFF",
                    "title": f"Staff onboarding: {full_name} ({role_label}).",
                    "subtitle": f"Status: {'Pending Activation' if getattr(u, 'is_invite_pending', False) else 'Active'} • {u.email}",
                    "timestamp": u.date_joined,
                })

        return Response(
            {
                "period": period,
                "kpis": {
                    "total_revenue": 0,
                    "revenue_growth_pct": 12.5,
                    "total_bookings": 0,
                    "bookings_growth_pct": 8.2,
                    "active_members": active_members,
                    "members_growth_pct": 4.1,
                    "fr_coins_issued": total_coins,
                    "coins_growth_pct": 0.0,
                },
                "revenue_growth": [
                    {"month": "Jun", "value": 42000},
                    {"month": "Jul", "value": 64000},
                    {"month": "Aug", "value": 51000},
                    {"month": "Sep", "value": 82000},
                    {"month": "Oct", "value": 71000},
                    {"month": "Nov", "value": 98000},
                ],
                "booking_status": {
                    "confirmed": 68,
                    "pending": 22,
                    "cancelled": 10,
                },
                "recent_activity": recent_activity,
            },
            status=status.HTTP_200_OK,
        )
















class StaffDashboardOverviewView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role not in ['STAFF', 'ADMIN']:
            return Response(
                {"error": "Staff privileges required."},
                status=status.HTTP_403_FORBIDDEN,
            )

        period = request.query_params.get('period', 'this_week')
        staff_name = request.user.first_name or request.user.email.split('@')[0].capitalize()

        return Response(
            {
                "staff_name": staff_name,
                "period": period,
                "kpis": {
                    "total_bookings": 0,
                    "bookings_growth_pct": 12,
                    "pending_bookings": 0,
                    "confirmed_bookings": 0,
                    "revenue": 0,
                    "revenue_growth_pct": 5,
                    "pending_payments": 0,
                    "refund_requests": 0,
                },
                "booking_overview": [
                    {"day": "Mon", "count": 14},
                    {"day": "Tue", "count": 22},
                    {"day": "Wed", "count": 31},
                    {"day": "Thu", "count": 18},
                    {"day": "Fri", "count": 26},
                    {"day": "Sat", "count": 11},
                    {"day": "Sun", "count": 7},
                ],
                "booking_status": {
                    "total": 0,
                    "confirmed_pct": 75,
                    "pending_pct": 15,
                    "cancelled_pct": 10,
                },
                "recent_bookings": [],
            },
            status=status.HTTP_200_OK,
        )

class StaffProfileView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def _serialize_profile(self, request, user):
        full_name = f"{user.first_name or ''} {user.last_name or ''}".strip()
        role_label = (
            user.assigned_role.name
            if getattr(user, 'assigned_role', None)
            else 'Operations Staff'
        )
        avatar_url = (
            request.build_absolute_uri(user.avatar.url)
            if getattr(user, 'avatar', None)
            else None
        )

        if user.role == 'ADMIN' or user.is_superuser:
            permission_codes = list(Permission.objects.values_list('code', flat=True))
        elif getattr(user, 'assigned_role', None) and user.assigned_role.is_active:
            permission_codes = list(
                user.assigned_role.permissions.values_list('code', flat=True)
            )
        else:
            permission_codes = []

        return {
            "id": user.id,
            "full_name": full_name,
            "first_name": user.first_name or "",
            "last_name": user.last_name or "",
            "email": user.email,
            "phone_number": user.phone_number or "",
            "role_display": role_label,
            "permissions": permission_codes,
            "avatar_url": avatar_url,
            "two_factor_enabled": user.two_factor_enabled,
            "email_notifications": user.email_notifications,
            "push_notifications": user.push_notifications,
            "sms_alerts": user.sms_alerts,
            "date_joined": user.date_joined,

            "role": user.role,
            "role_display": role_label,
            "permissions": permission_codes,    
        }

    def get(self, request):
        if request.user.role not in ['STAFF', 'ADMIN']:
            return Response(
                {"error": "Staff privileges required."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return Response(self._serialize_profile(request, request.user), status=status.HTTP_200_OK)

    def patch(self, request):
        if request.user.role not in ['STAFF', 'ADMIN']:
            return Response(
                {"error": "Staff privileges required."},
                status=status.HTTP_403_FORBIDDEN,
            )

        user = request.user
        data = request.data

        if 'full_name' in data:
            raw_name = str(data.get('full_name', '')).strip()
            if not raw_name:
                return Response(
                    {"error": "Full name cannot be empty."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if any(ch.isdigit() for ch in raw_name) or not re.match(r"^[A-Za-z\s.'-]+$", raw_name):
                return Response(
                    {"error": "Full name must contain only letters (no numbers)."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            parts = raw_name.split(' ', 1)
            user.first_name = parts[0]
            user.last_name = parts[1] if len(parts) > 1 else ''

        if 'email' in data:
            new_email = str(data.get('email', '')).strip().lower()
            if not new_email:
                return Response(
                    {"error": "Email address is required."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if CustomUser.objects.filter(email=new_email).exclude(pk=user.pk).exists():
                return Response(
                    {"error": "This email address is already in use."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            user.email = new_email

        if 'phone_number' in data:
            phone = str(data.get('phone_number', '')).strip()
            if phone:
                compact = re.sub(r"[\s-]", "", phone)
                if not re.match(r"^\+91[6-9]\d{9}$", compact):
                    return Response(
                        {"error": "Enter a valid Indian mobile number (+91 followed by 10 digits)."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if CustomUser.objects.filter(phone_number=compact).exclude(pk=user.pk).exists():
                    return Response(
                        {"error": "This phone number is already linked to another account."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                user.phone_number = compact
            else:
                user.phone_number = ""

        if 'avatar' in request.FILES:
            user.avatar = request.FILES['avatar']

        for field in ['two_factor_enabled', 'email_notifications', 'push_notifications', 'sms_alerts']:
            if field in data:
                val = data.get(field)
                if isinstance(val, str):
                    val = val.lower() in ['true', '1', 'yes']
                setattr(user, field, bool(val))

        user.save()
        return Response(
            {
                "message": "Staff profile updated successfully.",
                "profile": self._serialize_profile(request, user),
            },
            status=status.HTTP_200_OK,
        )

class StaffChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if request.user.role not in ['STAFF', 'ADMIN']:
            return Response(
                {"error": "Staff privileges required."},
                status=status.HTTP_403_FORBIDDEN,
            )

        current_password = request.data.get('current_password', '')
        new_password = request.data.get('new_password', '')
        confirm_password = request.data.get('confirm_password', '')

        if not current_password or not new_password:
            return Response(
                {"error": "Current and new passwords are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not request.user.check_password(current_password):
            return Response(
                {"error": "Current password is incorrect."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(new_password) < 8:
            return Response(
                {"error": "New password must be at least 8 characters long."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if new_password != confirm_password:
            return Response(
                {"error": "New passwords do not match."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        request.user.set_password(new_password)
        request.user.save()
        return Response({"message": "Password changed successfully."}, status=status.HTTP_200_OK)


























class HotelDashboardOverviewView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role not in ['HOTEL_STAFF', 'ADMIN']:
            return Response(
                {"error": "Hotel staff privileges required."},
                status=status.HTTP_403_FORBIDDEN,
            )

        from datetime import date, timedelta
        from bookings.models import HotelBooking
        from properties.models import RoomInventory

        today = date.today()
        manager_name = request.user.first_name or request.user.email.split('@')[0].capitalize()
        assigned_hotel = getattr(request.user, 'assigned_hotel', None)
        hotel_name = getattr(assigned_hotel, 'name', None) or "My Assigned Property"

        available_rooms = 0
        blocked_rooms = 0
        total_physical = 0
        todays_checkins = 0
        todays_checkouts = 0
        active_bookings = 0
        breakdown = {"FR_ONLINE": 0, "WALK_IN": 0, "PHONE": 0, "OTHER": 0}
        upcoming_availability = []
        upcoming_checkins = []
        upcoming_checkouts = []
        alerts = []

        if assigned_hotel:
            active_rooms = list(assigned_hotel.room_types.filter(is_active=True))
            total_physical = sum(rt.total_rooms for rt in active_rooms)

            inv_today = {
                inv.room_type_id: inv
                for inv in RoomInventory.objects.filter(hotel=assigned_hotel, date=today)
            }
            for rt in active_rooms:
                inv = inv_today.get(rt.id)
                if inv:
                    available_rooms += inv.available_rooms
                    blocked_rooms += inv.blocked_rooms
                else:
                    available_rooms += rt.total_rooms

            hotel_bookings = HotelBooking.objects.filter(hotel=assigned_hotel).exclude(status='CANCELLED')
            active_qs = hotel_bookings.filter(status__in=['CONFIRMED', 'CHECKED_IN'])
            active_bookings = active_qs.count()
            todays_checkins = hotel_bookings.filter(check_in=today).count()
            todays_checkouts = hotel_bookings.filter(check_out=today).count()

            for b in active_qs:
                breakdown[b.source] = breakdown.get(b.source, 0) + 1

            for b in hotel_bookings.filter(check_in__gte=today).order_by('check_in')[:5]:
                upcoming_checkins.append({
                    "id": b.id,
                    "booking_code": b.booking_code,
                    "guest_name": b.guest_name,
                    "room_type": b.room_type.name,
                    "num_rooms": b.num_rooms,
                    "date": b.check_in.strftime("%Y-%m-%d"),
                    "source": b.get_source_display(),
                })

            for b in hotel_bookings.filter(check_out__gte=today).order_by('check_out')[:5]:
                upcoming_checkouts.append({
                    "id": b.id,
                    "booking_code": b.booking_code,
                    "guest_name": b.guest_name,
                    "room_type": b.room_type.name,
                    "num_rooms": b.num_rooms,
                    "date": b.check_out.strftime("%Y-%m-%d"),
                    "source": b.get_source_display(),
                })

            # 7-day Upcoming Availability
            week_dates = [today + timedelta(days=i) for i in range(7)]
            week_invs = {
                (inv.room_type_id, inv.date): inv
                for inv in RoomInventory.objects.filter(hotel=assigned_hotel, date__range=(today, week_dates[-1]))
            }
            for d in week_dates:
                day_avail = 0
                day_booked = 0
                day_blocked = 0
                for rt in active_rooms:
                    inv = week_invs.get((rt.id, d))
                    if inv:
                        day_avail += inv.available_rooms
                        day_booked += inv.booked_rooms
                        day_blocked += inv.blocked_rooms
                    else:
                        day_avail += rt.total_rooms
                occ_pct = round(((day_booked + day_blocked) / total_physical) * 100) if total_physical else 0
                upcoming_availability.append({
                    "date": d.strftime("%Y-%m-%d"),
                    "available": day_avail,
                    "booked": day_booked,
                    "blocked": day_blocked,
                    "total": total_physical,
                    "occupancy_pct": occ_pct,
                })

            if total_physical > 0 and (available_rooms / total_physical) < 0.10:
                alerts.append({
                    "type": "LOW_AVAILABILITY",
                    "title": "Low Room Availability",
                    "subtitle": f"Only {available_rooms} of {total_physical} rooms open today (<10% threshold).",
                })
            if blocked_rooms > 0:
                alerts.append({
                    "type": "BLOCKED_ROOMS",
                    "title": "Active Room Blocks",
                    "subtitle": f"{blocked_rooms} room(s) currently held under maintenance or manual block.",
                })

        return Response(
            {
                "manager_name": manager_name,
                "hotel_name": hotel_name,
                "kpis": {
                    "available_rooms": available_rooms,
                    "todays_checkins": todays_checkins,
                    "todays_checkouts": todays_checkouts,
                    "active_bookings": active_bookings,
                    "blocked_rooms": blocked_rooms,
                },
                "booking_breakdown": breakdown,
                "upcoming_availability": upcoming_availability,
                "upcoming_checkins": upcoming_checkins,
                "upcoming_checkouts": upcoming_checkouts,
                "alerts": alerts,
            },
            status=status.HTTP_200_OK,
        )

class HotelInventoryView(APIView):
    permission_classes = [IsHotelStaffUser]

    def get(self, request):
        return Response({"message": "Welcome to the Hotel Staff portal."})


class GlobalSettingsView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request):
        return Response({"message": "Platform settings updated."})
    

class HotelProfileView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def _serialize_profile(self, request, user):
        full_name = f"{user.first_name or ''} {user.last_name or ''}".strip()
        assigned_hotel = getattr(user, 'assigned_hotel', None) or getattr(user, 'managed_hotel', None)
        hotel_name = getattr(assigned_hotel, 'name', None) or "My Assigned Property"
        role_label = (
            user.assigned_role.name
            if getattr(user, 'assigned_role', None)
            else "Hotel Staff"
        )
        avatar_url = (
            request.build_absolute_uri(user.avatar.url)
            if getattr(user, 'avatar', None)
            else None
        )

        if user.role == 'ADMIN' or user.is_superuser:
            permission_codes = list(Permission.objects.values_list('code', flat=True))
        elif getattr(user, 'assigned_role', None) and user.assigned_role.is_active:
            permission_codes = list(
                user.assigned_role.permissions.values_list('code', flat=True)
            )
        else:
            permission_codes = []

        return {
            "id": user.id,
            "employee_id": f"HS-{1000 + user.id}",
            "full_name": full_name,
            "first_name": user.first_name or "",
            "last_name": user.last_name or "",
            "email": user.email,
            "phone_number": user.phone_number or "",
            "assigned_hotel": hotel_name,
            "department": "Hotel Operations",
            "role": user.role,
            "role_display": role_label,
            "permissions": permission_codes,
            "is_active": user.is_active,
            "avatar_url": avatar_url,
        }

    def get(self, request):
        if request.user.role not in ['HOTEL_STAFF', 'ADMIN']:
            return Response(
                {"error": "Hotel staff privileges required."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return Response(self._serialize_profile(request, request.user), status=status.HTTP_200_OK)

    def patch(self, request):
        if request.user.role not in ['HOTEL_STAFF', 'ADMIN']:
            return Response(
                {"error": "Hotel staff privileges required."},
                status=status.HTTP_403_FORBIDDEN,
            )

        user = request.user
        data = request.data

        if 'full_name' in data:
            raw_name = str(data.get('full_name', '')).strip()
            if not raw_name:
                return Response(
                    {"error": "Full name cannot be empty."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if any(ch.isdigit() for ch in raw_name) or not re.match(r"^[A-Za-z\s.'-]+$", raw_name):
                return Response(
                    {"error": "Full name must contain only letters (no numbers)."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            parts = raw_name.split(' ', 1)
            user.first_name = parts[0]
            user.last_name = parts[1] if len(parts) > 1 else ''

        if 'email' in data:
            new_email = str(data.get('email', '')).strip().lower()
            if not new_email:
                return Response(
                    {"error": "Email address is required."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if CustomUser.objects.filter(email=new_email).exclude(pk=user.pk).exists():
                return Response(
                    {"error": "This email address is already in use."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            user.email = new_email

        if 'phone_number' in data:
            phone = str(data.get('phone_number', '')).strip()
            if phone:
                compact = re.sub(r"[\s-]", "", phone)
                if not re.match(r"^\+91[6-9]\d{9}$", compact):
                    return Response(
                        {"error": "Enter a valid Indian mobile number (+91 followed by 10 digits)."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if CustomUser.objects.filter(phone_number=compact).exclude(pk=user.pk).exists():
                    return Response(
                        {"error": "This mobile number is already linked to another account."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                user.phone_number = compact
            else:
                user.phone_number = ""

        remove_avatar = str(data.get('remove_avatar', '')).lower() in ['true', '1', 'yes']
        if remove_avatar and getattr(user, 'avatar', None):
            user.avatar.delete(save=False)
            user.avatar = None
        elif 'avatar' in request.FILES:
            user.avatar = request.FILES['avatar']

        user.save()
        return Response(
            {
                "message": "Hotel staff profile updated successfully.",
                "profile": self._serialize_profile(request, user),
            },
            status=status.HTTP_200_OK,
        )